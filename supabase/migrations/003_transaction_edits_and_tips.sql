-- ============================================================================
-- SERUPUT & KUNYAH — Migration 003: Edit Transaksi, Input Susulan & Bonus Kembalian
-- ============================================================================
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> New Query -> Run.
-- Aman dijalankan ulang (idempotent).
--
-- Menambahkan:
--   1. Kolom tip_total (bonus / uang kembalian tidak diambil) & notes di public.transactions
--   2. Update process_pos_checkout agar mendukung tip_total dan notes
--   3. RPC admin_update_transaction (edit metode bayar, item, qty, diskon, bonus, tanggal)
--   4. RPC admin_create_manual_transaction (catat transaksi susulan / koreksi)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. KOLOM TAMBAHAN DI PUBLIC.TRANSACTIONS
-- ----------------------------------------------------------------------------
alter table public.transactions
  add column if not exists tip_total integer not null default 0;

alter table public.transactions
  drop constraint if exists transactions_tip_total_check;

alter table public.transactions
  add constraint transactions_tip_total_check check (tip_total >= 0);

alter table public.transactions
  add column if not exists notes text not null default '';

-- ----------------------------------------------------------------------------
-- 2. UPDATE ATOMIC POS CHECKOUT (Mendukung tip_total & notes)
-- ----------------------------------------------------------------------------
drop function if exists public.process_pos_checkout(jsonb, text, text, integer, text);
drop function if exists public.process_pos_checkout(jsonb, text, text, integer, text, integer, text);

create or replace function public.process_pos_checkout(
  p_items jsonb,
  p_payment_method text,
  p_payment_status text default 'paid',
  p_discount_total integer default 0,
  p_idempotency_key text default gen_random_uuid()::text,
  p_tip_total integer default 0,
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_existing_tx public.transactions%rowtype;
  v_tx_id uuid;
  v_tx_number text;
  v_subtotal integer := 0;
  v_discount integer := greatest(0, coalesce(p_discount_total, 0));
  v_tip integer := greatest(0, coalesce(p_tip_total, 0));
  v_grand_total integer;
  v_raw_item jsonb;
  v_raw_qty integer;
  v_agg record;
  v_product public.products%rowtype;
  v_on_hand integer;
  v_line_total integer;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan untuk transaksi POS.';
  end if;

  select role into v_role from public.profiles where id = v_user_id;
  if v_role not in ('admin', 'cashier') then
    raise exception 'Akses ditolak: role tidak memiliki izin POS.';
  end if;

  if p_payment_method not in ('cash', 'qris', 'transfer') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;

  if p_payment_status not in ('paid', 'pending') then
    raise exception 'Status pembayaran tidak valid.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang POS kosong.';
  end if;

  for v_raw_item in select * from jsonb_array_elements(p_items)
  loop
    v_raw_qty := (v_raw_item ->> 'quantity')::integer;
    if v_raw_qty is null or v_raw_qty <= 0 then
      raise exception 'Kuantitas item harus lebih dari 0.';
    end if;
    if nullif(trim(v_raw_item ->> 'product_id'), '') is null then
      raise exception 'product_id tidak valid.';
    end if;
  end loop;

  select * into v_existing_tx from public.transactions where idempotency_key = p_idempotency_key;
  if found then
    return jsonb_build_object(
      'transaction_id', v_existing_tx.id,
      'transaction_number', v_existing_tx.transaction_number,
      'grand_total', v_existing_tx.grand_total,
      'idempotent_replay', true
    );
  end if;

  for v_agg in
    select
      (elem ->> 'product_id')::uuid as product_id,
      sum((elem ->> 'quantity')::integer)::integer as total_qty
    from jsonb_array_elements(p_items) as elem
    group by 1
    order by 1
  loop
    select * into v_product from public.products where id = v_agg.product_id;
    if not found then
      raise exception 'Produk tidak ditemukan.';
    end if;
    if not v_product.is_active then
      raise exception 'Produk % sedang nonaktif dan tidak dapat dijual.', v_product.name;
    end if;

    select quantity_on_hand into v_on_hand
    from public.inventory
    where product_id = v_product.id
    for update;

    if not found or v_on_hand < v_agg.total_qty then
      raise exception 'Stok tidak mencukupi untuk produk % (tersisa %).', v_product.name, coalesce(v_on_hand, 0);
    end if;

    v_subtotal := v_subtotal + (v_product.price * v_agg.total_qty);
  end loop;

  if v_discount > v_subtotal then
    raise exception 'Diskon tidak boleh melebihi subtotal.';
  end if;

  v_grand_total := v_subtotal - v_discount + v_tip;
  v_tx_number := 'TRX-' || to_char(now() at time zone 'Asia/Jakarta', 'YYYYMMDD-HH24MISS') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 4));

  insert into public.transactions (
    transaction_number, created_by, status, payment_method, payment_status,
    subtotal, discount_total, tip_total, grand_total, notes, idempotency_key
  ) values (
    v_tx_number, v_user_id, 'completed', p_payment_method, p_payment_status,
    v_subtotal, v_discount, v_tip, v_grand_total, coalesce(trim(p_notes), ''), p_idempotency_key
  ) returning id into v_tx_id;

  for v_agg in
    select
      (elem ->> 'product_id')::uuid as product_id,
      sum((elem ->> 'quantity')::integer)::integer as total_qty
    from jsonb_array_elements(p_items) as elem
    group by 1
    order by 1
  loop
    select * into v_product from public.products where id = v_agg.product_id;
    v_line_total := v_product.price * v_agg.total_qty;

    insert into public.transaction_items (
      transaction_id, product_id, product_name_snapshot, unit_price_snapshot, quantity, line_total
    ) values (
      v_tx_id, v_product.id, v_product.name, v_product.price, v_agg.total_qty, v_line_total
    );

    update public.inventory
    set quantity_on_hand = quantity_on_hand - v_agg.total_qty,
        updated_at = now()
    where product_id = v_product.id;

    insert into public.stock_movements (
      product_id, movement_type, quantity_delta, reason, reference_transaction_id, created_by
    ) values (
      v_product.id, 'sale', -v_agg.total_qty, 'Penjualan POS ' || v_tx_number, v_tx_id, v_user_id
    );
  end loop;

  return jsonb_build_object(
    'transaction_id', v_tx_id,
    'transaction_number', v_tx_number,
    'grand_total', v_grand_total,
    'idempotent_replay', false
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. RPC EDIT TRANSAKSI OLEH ADMIN (Koreksi metode bayar, item, bonus, tanggal)
-- ----------------------------------------------------------------------------
create or replace function public.admin_update_transaction(
  p_transaction_id uuid,
  p_payment_method text,
  p_payment_status text,
  p_status text,
  p_discount_total integer,
  p_tip_total integer,
  p_notes text,
  p_created_at timestamptz,
  p_items jsonb,
  p_adjust_inventory boolean default true
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_tx public.transactions%rowtype;
  v_old_item record;
  v_new_item jsonb;
  v_prod_id uuid;
  v_prod_name text;
  v_unit_price integer;
  v_qty integer;
  v_line_total integer;
  v_subtotal integer := 0;
  v_discount integer := greatest(0, coalesce(p_discount_total, 0));
  v_tip integer := greatest(0, coalesce(p_tip_total, 0));
  v_grand_total integer;
  v_delta record;
  v_on_hand integer;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select role into v_role from public.profiles where id = v_user_id;
  if v_role <> 'admin' then
    raise exception 'Akses ditolak: hanya admin yang berwenang mengedit transaksi.';
  end if;

  if p_payment_method not in ('cash', 'qris', 'transfer') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;

  if p_payment_status not in ('paid', 'pending', 'refunded') then
    raise exception 'Status pembayaran tidak valid.';
  end if;

  if p_status not in ('completed', 'cancelled', 'refunded') then
    raise exception 'Status transaksi tidak valid.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Transaksi harus memiliki minimal 1 item produk.';
  end if;

  select * into v_tx from public.transactions where id = p_transaction_id for update;
  if not found then
    raise exception 'Transaksi tidak ditemukan.';
  end if;

  -- Hitung perubahan stok per produk secara bersih (net delta) jika p_adjust_inventory = true
  if coalesce(p_adjust_inventory, true) then
    for v_delta in
      with old_q as (
        select product_id, sum(quantity)::integer as qty
        from public.transaction_items
        where transaction_id = p_transaction_id
          and v_tx.status = 'completed'
        group by product_id
      ),
      new_q as (
        select
          (elem ->> 'product_id')::uuid as product_id,
          sum((elem ->> 'quantity')::integer)::integer as qty
        from jsonb_array_elements(p_items) as elem
        where p_status = 'completed'
        group by 1
      ),
      combined as (
        select
          coalesce(o.product_id, n.product_id) as product_id,
          (coalesce(o.qty, 0) - coalesce(n.qty, 0))::integer as net_delta
        from old_q o
        full outer join new_q n on n.product_id = o.product_id
      )
      select product_id, net_delta
      from combined
      where net_delta <> 0
      order by product_id
    loop
      select quantity_on_hand into v_on_hand
      from public.inventory
      where product_id = v_delta.product_id
      for update;

      if not found then
        if v_delta.net_delta < 0 then
          raise exception 'Stok produk tidak mencukupi untuk koreksi transaksi.';
        end if;
        insert into public.inventory (product_id, quantity_on_hand)
        values (v_delta.product_id, v_delta.net_delta);
      else
        if v_on_hand + v_delta.net_delta < 0 then
          raise exception 'Stok produk tidak mencukupi untuk penambahan item (sisa stok %).', v_on_hand;
        end if;
        update public.inventory
        set quantity_on_hand = quantity_on_hand + v_delta.net_delta,
            updated_at = now()
        where product_id = v_delta.product_id;
      end if;

      insert into public.stock_movements (
        product_id, movement_type, quantity_delta, reason, reference_transaction_id, created_by
      ) values (
        v_delta.product_id,
        case when v_delta.net_delta > 0 then 'return' else 'adjustment' end,
        v_delta.net_delta,
        'Edit transaksi ' || v_tx.transaction_number,
        p_transaction_id,
        v_user_id
      );
    end loop;
  end if;

  -- Ganti daftar item snapshot transaksi
  delete from public.transaction_items where transaction_id = p_transaction_id;

  for v_new_item in select * from jsonb_array_elements(p_items)
  loop
    v_prod_id := (v_new_item ->> 'product_id')::uuid;
    v_qty := (v_new_item ->> 'quantity')::integer;
    v_unit_price := greatest(0, coalesce((v_new_item ->> 'unit_price')::integer, 0));
    v_prod_name := coalesce(nullif(trim(v_new_item ->> 'product_name'), ''), '');

    if v_qty is null or v_qty <= 0 then
      raise exception 'Kuantitas item harus lebih dari 0.';
    end if;

    if v_prod_name = '' then
      select name into v_prod_name from public.products where id = v_prod_id;
      v_prod_name := coalesce(v_prod_name, 'Produk');
    end if;

    v_line_total := v_unit_price * v_qty;
    v_subtotal := v_subtotal + v_line_total;

    insert into public.transaction_items (
      transaction_id, product_id, product_name_snapshot, unit_price_snapshot, quantity, line_total
    ) values (
      p_transaction_id, v_prod_id, v_prod_name, v_unit_price, v_qty, v_line_total
    );
  end loop;

  if v_discount > v_subtotal then
    raise exception 'Diskon tidak boleh melebihi subtotal.';
  end if;

  v_grand_total := v_subtotal - v_discount + v_tip;

  update public.transactions
  set
    payment_method = p_payment_method,
    payment_status = p_payment_status,
    status = p_status,
    subtotal = v_subtotal,
    discount_total = v_discount,
    tip_total = v_tip,
    grand_total = v_grand_total,
    notes = coalesce(trim(p_notes), ''),
    created_at = coalesce(p_created_at, created_at)
  where id = p_transaction_id;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. RPC INPUT TRANSAKSI SUSULAN OLEH ADMIN (Rekonsiliasi / Backdated)
-- ----------------------------------------------------------------------------
create or replace function public.admin_create_manual_transaction(
  p_items jsonb,
  p_payment_method text,
  p_payment_status text default 'paid',
  p_discount_total integer default 0,
  p_tip_total integer default 0,
  p_notes text default '',
  p_created_at timestamptz default now(),
  p_adjust_inventory boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_tx_id uuid;
  v_tx_number text;
  v_subtotal integer := 0;
  v_discount integer := greatest(0, coalesce(p_discount_total, 0));
  v_tip integer := greatest(0, coalesce(p_tip_total, 0));
  v_grand_total integer;
  v_item jsonb;
  v_prod_id uuid;
  v_prod_name text;
  v_unit_price integer;
  v_qty integer;
  v_line_total integer;
  v_agg record;
  v_on_hand integer;
  v_ts timestamptz := coalesce(p_created_at, now());
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select role into v_role from public.profiles where id = v_user_id;
  if v_role <> 'admin' then
    raise exception 'Akses ditolak: hanya admin yang dapat mencatat transaksi susulan.';
  end if;

  if p_payment_method not in ('cash', 'qris', 'transfer') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;

  if p_payment_status not in ('paid', 'pending', 'refunded') then
    raise exception 'Status pembayaran tidak valid.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Minimal 1 item produk wajib dipilih.';
  end if;

  -- Hitung subtotal dari item yang dimasukkan
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    v_unit_price := greatest(0, coalesce((v_item ->> 'unit_price')::integer, 0));
    if v_qty is null or v_qty <= 0 then
      raise exception 'Kuantitas item harus lebih dari 0.';
    end if;
    v_subtotal := v_subtotal + (v_unit_price * v_qty);
  end loop;

  if v_discount > v_subtotal then
    raise exception 'Diskon tidak boleh melebihi subtotal.';
  end if;

  -- Validasi & kurangi stok jika diminta
  if coalesce(p_adjust_inventory, true) then
    for v_agg in
      select
        (elem ->> 'product_id')::uuid as product_id,
        sum((elem ->> 'quantity')::integer)::integer as total_qty
      from jsonb_array_elements(p_items) as elem
      group by 1
      order by 1
    loop
      select quantity_on_hand into v_on_hand
      from public.inventory
      where product_id = v_agg.product_id
      for update;

      if not found or v_on_hand < v_agg.total_qty then
        raise exception 'Stok tidak mencukupi (tersisa %). Matikan opsi potong stok jika stok sudah disesuaikan manual.', coalesce(v_on_hand, 0);
      end if;
    end loop;
  end if;

  v_grand_total := v_subtotal - v_discount + v_tip;
  v_tx_number := 'TRX-' || to_char(v_ts at time zone 'Asia/Jakarta', 'YYYYMMDD-HH24MISS') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 4));

  insert into public.transactions (
    transaction_number, created_by, status, payment_method, payment_status,
    subtotal, discount_total, tip_total, grand_total, notes, idempotency_key, created_at
  ) values (
    v_tx_number, v_user_id, 'completed', p_payment_method, p_payment_status,
    v_subtotal, v_discount, v_tip, v_grand_total, coalesce(trim(p_notes), ''), 'manual-' || gen_random_uuid()::text, v_ts
  ) returning id into v_tx_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_prod_id := (v_item ->> 'product_id')::uuid;
    v_qty := (v_item ->> 'quantity')::integer;
    v_unit_price := greatest(0, coalesce((v_item ->> 'unit_price')::integer, 0));
    v_prod_name := coalesce(nullif(trim(v_item ->> 'product_name'), ''), '');

    if v_prod_name = '' then
      select name into v_prod_name from public.products where id = v_prod_id;
      v_prod_name := coalesce(v_prod_name, 'Produk');
    end if;

    v_line_total := v_unit_price * v_qty;

    insert into public.transaction_items (
      transaction_id, product_id, product_name_snapshot, unit_price_snapshot, quantity, line_total
    ) values (
      v_tx_id, v_prod_id, v_prod_name, v_unit_price, v_qty, v_line_total
    );

    if coalesce(p_adjust_inventory, true) then
      update public.inventory
      set quantity_on_hand = quantity_on_hand - v_qty,
          updated_at = now()
      where product_id = v_prod_id;

      insert into public.stock_movements (
        product_id, movement_type, quantity_delta, reason, reference_transaction_id, created_by
      ) values (
        v_prod_id, 'sale', -v_qty, 'Input transaksi susulan ' || v_tx_number, v_tx_id, v_user_id
      );
    end if;
  end loop;

  return jsonb_build_object(
    'transaction_id', v_tx_id,
    'transaction_number', v_tx_number,
    'grand_total', v_grand_total
  );
end;
$$;

-- Hak eksekusi RPC
revoke all on function public.process_pos_checkout(jsonb, text, text, integer, text, integer, text) from public;
grant execute on function public.process_pos_checkout(jsonb, text, text, integer, text, integer, text) to authenticated;

revoke all on function public.admin_update_transaction(uuid, text, text, text, integer, integer, text, timestamptz, jsonb, boolean) from public;
grant execute on function public.admin_update_transaction(uuid, text, text, text, integer, integer, text, timestamptz, jsonb, boolean) to authenticated;

revoke all on function public.admin_create_manual_transaction(jsonb, text, text, integer, integer, text, timestamptz, boolean) from public;
grant execute on function public.admin_create_manual_transaction(jsonb, text, text, integer, integer, text, timestamptz, boolean) to authenticated;
