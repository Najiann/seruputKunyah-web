import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ShoppingCart,
  Receipt,
} from 'lucide-react';
import {
  AdminProduct,
  Category,
  PaymentMethod,
  TransactionRecord,
} from '../../types';
import { useAdminAuth } from './AdminAuthContext';
import { submitPosCheckout } from '../../services/adminBackendService';
import { formatRupiah } from '../../utils/currency';

interface AdminPosViewProps {
  products: AdminProduct[];
  categories: Category[];
  onCheckoutSuccess: () => Promise<void>;
}

interface PosCartLine {
  product: AdminProduct;
  quantity: number;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pos-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export const AdminPosView: React.FC<AdminPosViewProps> = ({
  products,
  categories,
  onCheckoutSuccess,
}) => {
  const { profile } = useAdminAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<PosCartLine[]>([]);
  const [discountInput, setDiscountInput] = useState<string>('0');
  const [tipInput, setTipInput] = useState<string>('0');
  const [notesInput, setNotesInput] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'pending'>('paid');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createIdempotencyKey());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receiptTx, setReceiptTx] = useState<TransactionRecord | null>(null);

  const activeProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.is_active) return false;
      if (selectedCategory !== 'all' && p.category_id !== selectedCategory) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, selectedCategory, searchQuery]);

  const subtotal = useMemo(
    () => cart.reduce((sum, line) => sum + line.product.price * line.quantity, 0),
    [cart]
  );

  const parsedDiscount = useMemo(() => {
    const num = Number.parseInt(discountInput.replace(/[^0-9]/g, ''), 10);
    if (!Number.isFinite(num) || num < 0) return 0;
    return Math.min(num, subtotal);
  }, [discountInput, subtotal]);

  const parsedTip = useMemo(() => {
    const num = Number.parseInt(tipInput.replace(/[^0-9]/g, ''), 10);
    if (!Number.isFinite(num) || num < 0) return 0;
    return num;
  }, [tipInput]);

  const grandTotal = Math.max(0, subtotal - parsedDiscount + parsedTip);

  const addProductToCart = (product: AdminProduct) => {
    setErrorMsg(null);
    if (product.quantity_on_hand <= 0) {
      setErrorMsg(`Stok "${product.name}" sedang habis.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        if (existing.quantity + 1 > product.quantity_on_hand) {
          setErrorMsg(
            `Maksimal pembelian "${product.name}" adalah ${product.quantity_on_hand} sesuai stok tersedia.`
          );
          return prev;
        }
        return prev.map((l) =>
          l.product.id === product.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateLineQty = (productId: string, delta: number) => {
    setErrorMsg(null);
    setCart((prev) =>
      prev
        .map((line) => {
          if (line.product.id !== productId) return line;
          const nextQty = line.quantity + delta;
          if (nextQty <= 0) return null;
          const latestProduct = products.find((p) => p.id === productId) || line.product;
          if (nextQty > latestProduct.quantity_on_hand) {
            setErrorMsg(`Stok "${latestProduct.name}" hanya tersisa ${latestProduct.quantity_on_hand}.`);
            return line;
          }
          return { ...line, product: latestProduct, quantity: nextQty };
        })
        .filter((item): item is PosCartLine => item !== null)
    );
  };

  const removeLine = (productId: string) => {
    setCart((prev) => prev.filter((l) => l.product.id !== productId));
  };

  const addQuickTip = (amount: number) => {
    const next = parsedTip + amount;
    setTipInput(String(next));
  };

  const resetCartForNextOrder = () => {
    setCart([]);
    setDiscountInput('0');
    setTipInput('0');
    setNotesInput('');
    setPaymentMethod('cash');
    setPaymentStatus('paid');
    setIdempotencyKey(createIdempotencyKey());
    setErrorMsg(null);
  };

  const handleCheckout = async () => {
    if (!profile) return;
    if (cart.length === 0) {
      setErrorMsg('Pilih minimal 1 produk sebelum menyimpan transaksi.');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const result = await submitPosCheckout(
        {
          items: cart.map((line) => ({
            product_id: line.product.id,
            quantity: line.quantity,
          })),
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          discount_total: parsedDiscount,
          tip_total: parsedTip,
          notes: notesInput.trim(),
          idempotency_key: idempotencyKey,
        },
        profile
      );

      setReceiptTx(result.transaction);
      resetCartForNextOrder();
      await onCheckoutSuccess();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div
        className="rounded-3xl p-5 sm:p-6 text-[#FCF6E0] shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        style={{
          background: 'linear-gradient(115deg, #A12606 0%, #C7320B 58%, #FF8234 100%)',
        }}
      >
        <div>
          <p className="text-xs font-semibold italic text-[#F5E7B8]">
            Kasir Cepat &amp; Pengurangan Stok Otomatis
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-black text-[#FCF6E0] tracking-tight">
            Point of Sale (POS)
          </h1>
          <p className="text-xs text-[#FCF6E0]/90 mt-0.5">
            Pilih produk, catat diskon atau bonus kembalian tidak diambil, pilih metode bayar, dan simpan ke database.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Product Picker */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6E2C1B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama produk..."
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FCF6E0] border border-[#EAD29C] rounded-xl text-[#3E1004] focus:outline-none focus:border-[#FF8234]"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === 'all'
                    ? 'bg-[#C7320B] text-[#FCF6E0]'
                    : 'bg-[#F5E7B8]/70 text-[#3E1004] hover:bg-[#F5E7B8]'
                }`}
              >
                Semua
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat.id
                      ? 'bg-[#C7320B] text-[#FCF6E0]'
                      : 'bg-[#F5E7B8]/70 text-[#3E1004] hover:bg-[#F5E7B8]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {activeProducts.length === 0 ? (
            <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl p-8 text-center text-xs text-[#6E2C1B]">
              Tidak ada produk aktif yang cocok dengan pencarianmu.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {activeProducts.map((product) => {
                const outOfStock = product.quantity_on_hand <= 0;
                const inCart = cart.find((c) => c.product.id === product.id);
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => addProductToCart(product)}
                    className={`text-left bg-[#FFFDF5] border rounded-2xl p-3.5 flex gap-3 transition-all duration-150 ${
                      outOfStock
                        ? 'border-[#EAD29C]/60 opacity-60 cursor-not-allowed'
                        : inCart
                        ? 'border-[#C7320B] bg-[#F5E7B8]/40 cursor-pointer'
                        : 'border-[#EAD29C] hover:border-[#FF8234] hover:-translate-y-0.5 cursor-pointer'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-xl bg-[#F5E7B8] border border-[#EAD29C] overflow-hidden shrink-0 flex items-center justify-center">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <span className="font-heading font-black text-lg text-[#C7320B]">
                          {product.name.slice(0, 1)}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <p className="font-heading font-black text-sm text-[#3E1004] truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-[#6E2C1B] truncate">
                          {product.category_name} ·{' '}
                          <span
                            className={`font-mono tabular-nums font-bold ${
                              outOfStock ? 'text-[#DC2626]' : 'text-[#6E2C1B]'
                            }`}
                          >
                            {outOfStock ? 'Stok Habis' : `Stok ${product.quantity_on_hand}`}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-1.5">
                        <span className="font-mono tabular-nums font-black text-sm text-[#C7320B]">
                          {formatRupiah(product.price)}
                        </span>
                        {inCart && (
                          <span className="font-mono tabular-nums text-xs font-black text-[#3E1004] bg-[#FF8234]/35 px-2 py-0.5 rounded-md">
                            {inCart.quantity}×
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Signature Terracotta Header Checkout Cart */}
        <div className="lg:col-span-5 bg-[#FFFDF5] border border-[#EAD29C] rounded-3xl overflow-hidden shadow-sm lg:sticky lg:top-20">
          <div
            className="px-5 py-4 flex items-center justify-between text-[#FCF6E0]"
            style={{
              background: 'linear-gradient(115deg, #A12606 0%, #C7320B 65%, #FF8234 100%)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FCF6E0] text-[#C7320B] flex items-center justify-center">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <h2 className="font-heading font-black text-base text-[#FCF6E0]">
                Keranjang Kasir
              </h2>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={resetCartForNextOrder}
                className="text-xs font-bold text-[#F5E7B8] hover:text-[#FCF6E0] underline cursor-pointer"
              >
                Kosongkan
              </button>
            )}
          </div>

          <div className="p-5 space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/30 text-xs font-semibold text-[#DC2626] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {cart.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#6E2C1B] space-y-1">
                <p className="font-bold text-[#3E1004]">Keranjang masih kosong</p>
                <p>Klik produk di sebelah kiri untuk menambahkan ke pesanan.</p>
              </div>
            ) : (
              <div className="divide-y divide-[#EAD29C]/60 max-h-56 overflow-y-auto pr-1">
                {cart.map((line) => (
                  <div key={line.product.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#3E1004] truncate">
                        {line.product.name}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-[#6E2C1B]">
                        {formatRupiah(line.product.price)} × {line.quantity} ={' '}
                        <strong className="text-[#C7320B]">
                          {formatRupiah(line.product.price * line.quantity)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center border border-[#EAD29C] rounded-lg bg-[#FCF6E0]">
                        <button
                          type="button"
                          onClick={() => updateLineQty(line.product.id, -1)}
                          className="p-1.5 text-[#C7320B] hover:bg-[#F5E7B8] rounded-l-lg cursor-pointer"
                          aria-label="Kurangi jumlah"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono tabular-nums text-xs font-black text-[#3E1004]">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateLineQty(line.product.id, 1)}
                          className="p-1.5 text-[#C7320B] hover:bg-[#F5E7B8] rounded-r-lg cursor-pointer"
                          aria-label="Tambah jumlah"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLine(line.product.id)}
                        className="p-1.5 text-[#6E2C1B] hover:text-[#DC2626] cursor-pointer"
                        aria-label={`Hapus ${line.product.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-[#EAD29C] space-y-3">
              {/* Diskon */}
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="pos-discount" className="text-xs font-bold text-[#3E1004]">
                  Diskon (Rp)
                </label>
                <input
                  id="pos-discount"
                  type="text"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value.replace(/[^0-9]/g, '') || '0')}
                  className="w-32 text-right px-2.5 py-1.5 font-mono tabular-nums text-xs font-bold bg-[#FCF6E0] border border-[#EAD29C] rounded-lg text-[#3E1004] focus:outline-none focus:border-[#FF8234]"
                />
              </div>

              {/* Bonus / Kembalian Tidak Diambil */}
              <div className="p-3 bg-[#FCF6E0] border border-[#EAD29C] rounded-xl space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="pos-tip" className="text-xs font-bold text-[#3E1004]">
                    Bonus / Kembalian Lebih (Rp)
                  </label>
                  <input
                    id="pos-tip"
                    type="text"
                    value={tipInput}
                    onChange={(e) => setTipInput(e.target.value.replace(/[^0-9]/g, '') || '0')}
                    className="w-28 text-right px-2.5 py-1 font-mono tabular-nums text-xs font-black bg-[#FFFDF5] border border-[#EAD29C] rounded-lg text-[#16A34A] focus:outline-none focus:border-[#FF8234]"
                  />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[500, 1000, 2000, 5000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => addQuickTip(amt)}
                      className="px-2 py-1 text-[11px] font-bold font-mono tabular-nums bg-[#FFFDF5] hover:bg-[#F5E7B8] border border-[#EAD29C] text-[#3E1004] rounded-lg cursor-pointer"
                    >
                      +{amt.toLocaleString('id-ID')}
                    </button>
                  ))}
                  {parsedTip > 0 && (
                    <button
                      type="button"
                      onClick={() => setTipInput('0')}
                      className="px-2 py-1 text-[11px] font-bold text-[#DC2626] hover:underline cursor-pointer ml-auto"
                    >
                      Reset
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#6E2C1B]">
                  Catat uang kembalian yang tidak diambil pembeli (Rp500 / Rp1.000 / Rp2.000) agar masuk ke omzet.
                </p>
              </div>

              {/* Catatan Opsional */}
              <div>
                <label htmlFor="pos-notes" className="block text-xs font-bold text-[#3E1004] mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  id="pos-notes"
                  type="text"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Contoh: Kembalian 2rb ikhlas / Pedas lv 2"
                  className="w-full px-3 py-1.5 text-xs bg-[#FCF6E0] border border-[#EAD29C] rounded-lg text-[#3E1004] focus:outline-none focus:border-[#FF8234]"
                />
              </div>

              <div>
                <span className="block text-xs font-bold text-[#3E1004] mb-1.5">
                  Metode Pembayaran
                </span>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F5E7B8]/70 border border-[#EAD29C] rounded-xl">
                  {(
                    [
                      { id: 'cash', label: 'Tunai' },
                      { id: 'qris', label: 'QRIS' },
                      { id: 'transfer', label: 'Transfer' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`py-1.5 px-2 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        paymentMethod === m.id
                          ? 'bg-[#C7320B] text-[#FCF6E0]'
                          : 'text-[#3E1004] hover:text-[#C7320B]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-[#3E1004]">Status Pembayaran</span>
                <div className="inline-flex p-0.5 bg-[#F5E7B8]/70 border border-[#EAD29C] rounded-lg gap-0.5">
                  <button
                    type="button"
                    onClick={() => setPaymentStatus('paid')}
                    className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer ${
                      paymentStatus === 'paid'
                        ? 'bg-[#16A34A] text-white'
                        : 'text-[#6E2C1B]'
                    }`}
                  >
                    Lunas
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentStatus('pending')}
                    className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer ${
                      paymentStatus === 'pending'
                        ? 'bg-[#D97706] text-white'
                        : 'text-[#6E2C1B]'
                    }`}
                  >
                    Pending
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#EAD29C] space-y-2 text-xs">
              <div className="flex justify-between text-[#6E2C1B]">
                <span>Subtotal Menu</span>
                <span className="font-mono tabular-nums font-bold">{formatRupiah(subtotal)}</span>
              </div>
              {parsedDiscount > 0 && (
                <div className="flex justify-between text-[#DC2626]">
                  <span>Diskon</span>
                  <span className="font-mono tabular-nums font-bold">-{formatRupiah(parsedDiscount)}</span>
                </div>
              )}
              {parsedTip > 0 && (
                <div className="flex justify-between text-[#16A34A]">
                  <span>Bonus / Kembalian Lebih</span>
                  <span className="font-mono tabular-nums font-bold">+{formatRupiah(parsedTip)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline text-base pt-2 border-t border-[#EAD29C]">
                <span className="font-heading font-black text-[#3E1004]">Total Uang Masuk</span>
                <span className="font-mono tabular-nums font-black text-lg text-[#C7320B]">
                  {formatRupiah(grandTotal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={isSubmitting || cart.length === 0}
              onClick={() => void handleCheckout()}
              className="w-full py-3.5 px-4 bg-[#C7320B] hover:bg-[#A12606] disabled:opacity-50 text-[#FCF6E0] text-sm font-extrabold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Receipt className="w-4 h-4" />
              <span>{isSubmitting ? 'Menyimpan Transaksi...' : 'Simpan Transaksi'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Receipt Confirmation Modal */}
      {receiptTx && (
        <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
          <div
            onClick={() => setReceiptTx(null)}
            className="fixed inset-0 bg-[#3E1004]/55 backdrop-blur-xs"
          />
          <div className="min-h-full flex items-center justify-center p-4">
            <div className="relative bg-[#FFFDF5] border border-[#EAD29C] rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
              <div
                className="px-6 py-4 flex items-center gap-3 text-[#FCF6E0]"
                style={{
                  background: 'linear-gradient(115deg, #A12606 0%, #C7320B 60%, #FF8234 100%)',
                }}
              >
                <div className="p-2 bg-[#FCF6E0] text-[#16A34A] rounded-xl">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-heading text-lg font-black text-[#FCF6E0]">
                    Transaksi Tersimpan
                  </h3>
                  <p className="font-mono tabular-nums text-xs font-bold text-[#F5E7B8]">
                    {receiptTx.transaction_number}
                  </p>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div className="space-y-1.5 text-xs text-[#6E2C1B]">
                  <div className="flex justify-between">
                    <span>Waktu</span>
                    <span className="font-mono tabular-nums text-[#3E1004]">
                      {new Date(receiptTx.created_at).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Metode &amp; Status</span>
                    <span className="uppercase font-bold text-[#3E1004]">
                      {receiptTx.payment_method} · {receiptTx.payment_status === 'paid' ? 'Lunas' : 'Pending'}
                    </span>
                  </div>
                  {receiptTx.notes && (
                    <div className="flex justify-between gap-2">
                      <span>Catatan</span>
                      <span className="text-[#3E1004] text-right">{receiptTx.notes}</span>
                    </div>
                  )}
                </div>

                <div className="border-y border-[#EAD29C] py-3 space-y-2">
                  {receiptTx.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-xs gap-2">
                      <span className="text-[#3E1004] font-medium">
                        {item.product_name_snapshot} × {item.quantity}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-[#3E1004]">
                        {formatRupiah(item.line_total)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-[#6E2C1B]">
                    <span>Subtotal Menu</span>
                    <span className="font-mono tabular-nums">{formatRupiah(receiptTx.subtotal)}</span>
                  </div>
                  {receiptTx.discount_total > 0 && (
                    <div className="flex justify-between text-[#DC2626]">
                      <span>Diskon</span>
                      <span className="font-mono tabular-nums">-{formatRupiah(receiptTx.discount_total)}</span>
                    </div>
                  )}
                  {receiptTx.tip_total > 0 && (
                    <div className="flex justify-between text-[#16A34A]">
                      <span>Bonus / Kembalian Lebih</span>
                      <span className="font-mono tabular-nums">+{formatRupiah(receiptTx.tip_total)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-black text-[#C7320B] pt-1">
                    <span>Total Uang Masuk</span>
                    <span className="font-mono tabular-nums">{formatRupiah(receiptTx.grand_total)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setReceiptTx(null)}
                  className="w-full py-2.5 bg-[#C7320B] hover:bg-[#A12606] text-[#FCF6E0] text-xs font-extrabold rounded-xl cursor-pointer"
                >
                  Transaksi Baru
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
