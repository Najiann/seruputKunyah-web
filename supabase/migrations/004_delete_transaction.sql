-- ============================================================================
-- SERUPUT & KUNYAH — Migration 004: Hapus Transaksi Permanen oleh Admin
-- ============================================================================
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> New Query -> Run.
-- Aman dijalankan ulang (idempotent).
--
-- Menambahkan:
--   RPC admin_delete_transaction(p_transaction_id, p_restore_inventory)
--   - Khusus role 'admin'
--   - Opsional mengembalikan stok produk ke inventori & mencatat mutasi stok
--     jika transaksi berstatus 'completed'
--   - Menghapus permanen transaksi beserta transaction_items (ON DELETE CASCADE)
-- ============================================================================

create or replace function public.admin_delete_transaction(
  p_transaction_id uuid,
  p_restore_inventory boolean default true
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
  v_item record;
begin
  if v_user_id is null then
    raise exception 'Autentikasi diperlukan.';
  end if;

  select role into v_role from public.profiles where id = v_user_id;
  if v_role <> 'admin' then
    raise exception 'Akses ditolak: hanya admin yang berwenang menghapus transaksi.';
  end if;

  select * into v_tx from public.transactions where id = p_transaction_id for update;
  if not found then
    raise exception 'Transaksi tidak ditemukan atau sudah dihapus.';
  end if;

  -- Kembalikan stok jika transaksi berstatus completed & p_restore_inventory = true
  if coalesce(p_restore_inventory, true) and v_tx.status = 'completed' then
    for v_item in
      select product_id, sum(quantity)::integer as total_qty
      from public.transaction_items
      where transaction_id = p_transaction_id
      group by product_id
      order by product_id
    loop
      update public.inventory
      set quantity_on_hand = quantity_on_hand + v_item.total_qty,
          updated_at = now()
      where product_id = v_item.product_id;

      insert into public.stock_movements (
        product_id, movement_type, quantity_delta, reason, reference_transaction_id, created_by
      ) values (
        v_item.product_id,
        'return',
        v_item.total_qty,
        'Hapus transaksi salah input ' || v_tx.transaction_number,
        null,
        v_user_id
      );
    end loop;
  end if;

  -- Hapus transaksi (transaction_items terhapus otomatis via ON DELETE CASCADE,
  -- dan stock_movements lama aman via ON DELETE SET NULL)
  delete from public.transactions where id = p_transaction_id;
end;
$$;

revoke all on function public.admin_delete_transaction(uuid, boolean) from public;
grant execute on function public.admin_delete_transaction(uuid, boolean) to authenticated;
