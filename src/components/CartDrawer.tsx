import React, { useEffect, useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, Send, AlertCircle, ArrowLeft, User } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatRupiah } from '../utils/currency';
import { getWhatsAppOrderUrl } from '../utils/whatsapp';
import { StoreConfig } from '../types';

interface CartDrawerProps {
  storeConfig: StoreConfig;
  onOpenConfig: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ storeConfig, onOpenConfig }) => {
  const {
    items,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalItems,
    totalPrice,
    customerName,
    setCustomerName,
    customerNote,
    setCustomerNote,
  } = useCart();

  const [nameError, setNameError] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCartOpen) {
        closeCart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartOpen, closeCart]);

  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  const handleCheckout = () => {
    if (items.length === 0) return;

    if (!customerName || !customerName.trim()) {
      setNameError(true);
      const nameInput = document.getElementById('customer-order-name');
      if (nameInput) {
        nameInput.focus();
      }
      return;
    }

    setNameError(false);
    const checkoutUrl = getWhatsAppOrderUrl(
      storeConfig.whatsappNumber,
      items,
      customerNote,
      customerName
    );
    const link = document.createElement('a');
    link.href = checkoutUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isConfigPlaceholder = storeConfig.whatsappNumber === '6281234567890';

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang Pesanan"
    >
      {/* Dimmed Backdrop */}
      <div
        onClick={closeCart}
        className="fixed inset-0 bg-[#3E1004]/55 backdrop-blur-xs transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div className="w-screen max-w-md bg-[#FCF6E0] shadow-2xl flex flex-col border-l border-[#EAD29C]">
          {/* Signature Terracotta-Orange Header */}
          <div
            className="px-6 py-5 flex items-center justify-between text-[#FCF6E0]"
            style={{
              background: 'linear-gradient(120deg, #A12606 0%, #C7320B 60%, #FF8234 100%)',
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FCF6E0] text-[#C7320B] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-heading text-lg sm:text-xl font-black text-[#FCF6E0] leading-tight">
                  Keranjang Pesanan
                </h2>
                <p className="text-xs font-semibold text-[#F5E7B8] tabular-nums">
                  {totalItems > 0 ? `${totalItems} porsi dipilih` : 'Belum ada menu dipilih'}
                </p>
              </div>
            </div>

            <button
              onClick={closeCart}
              type="button"
              className="p-2 text-[#FCF6E0] hover:bg-[#FCF6E0]/15 rounded-xl transition-colors cursor-pointer"
              aria-label="Tutup keranjang"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Placeholder WhatsApp Config Notice */}
          {isConfigPlaceholder && (
            <div className="bg-[#FFFDF5] border-b border-[#EAD29C] px-5 py-2.5 flex items-center justify-between text-xs text-[#6E2C1B]">
              <div className="flex items-center gap-1.5 font-medium">
                <AlertCircle className="w-4 h-4 text-[#FF8234] shrink-0" />
                <span>Nomor WA masih default placeholder.</span>
              </div>
              <button
                onClick={onOpenConfig}
                type="button"
                className="font-bold underline text-[#C7320B] hover:text-[#A12606] ml-2 cursor-pointer"
              >
                Ubah
              </button>
            </div>
          )}

          {/* Cart Items & Customer Info */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4 space-y-4">
                <div className="w-20 h-20 rounded-full bg-[#FFFDF5] flex items-center justify-center text-[#C7320B] border border-[#EAD29C]">
                  <ShoppingBag className="w-9 h-9 stroke-[1.5]" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-heading text-lg font-black text-[#3E1004]">
                    Keranjangmu Masih Kosong
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6E2C1B] max-w-xs leading-relaxed">
                    Yuk pilih makaroni gurih atau es teh segar favoritmu untuk mulai memesan!
                  </p>
                </div>
                <button
                  onClick={closeCart}
                  type="button"
                  className="px-6 py-2.5 bg-[#C7320B] hover:bg-[#A12606] text-[#FCF6E0] text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Lihat Katalog Menu
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {items.map(item => {
                    const subtotal = item.product.price * item.quantity;
                    return (
                      <div
                        key={item.product.id}
                        className="bg-[#FFFDF5] rounded-2xl border border-[#EAD29C] p-3.5 flex gap-3.5 items-start"
                      >
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-xl object-cover border border-[#EAD29C] shrink-0"
                        />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-heading font-black text-sm text-[#3E1004] truncate">
                              {item.product.name}
                            </h4>
                            <button
                              onClick={() => removeFromCart(item.product.id)}
                              type="button"
                              className="text-[#6E2C1B] hover:text-[#DC2626] transition-colors p-1 cursor-pointer"
                              title="Hapus produk"
                              aria-label={`Hapus ${item.product.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {item.notes && (
                            <p className="text-xs font-semibold text-[#C7320B] truncate">
                              {item.notes}
                            </p>
                          )}

                          <p className="text-xs text-[#6E2C1B] mt-0.5 tabular-nums">
                            {formatRupiah(item.product.price)} / porsi
                          </p>

                          <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#EAD29C]/70">
                            <div className="flex items-center border border-[#EAD29C] rounded-lg bg-[#FCF6E0]">
                              <button
                                onClick={() => updateQuantity(item.product.id, -1)}
                                type="button"
                                className="p-1.5 hover:bg-[#F5E7B8] text-[#C7320B] rounded-l-lg transition-colors cursor-pointer"
                                aria-label="Kurangi kuantitas"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-7 text-center text-xs font-black text-[#3E1004] tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(item.product.id, 1)}
                                type="button"
                                className="p-1.5 hover:bg-[#F5E7B8] text-[#C7320B] rounded-r-lg transition-colors cursor-pointer"
                                aria-label="Tambah kuantitas"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <span className="font-heading font-black text-sm text-[#C7320B] tabular-nums">
                              {formatRupiah(subtotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex justify-end pt-1">
                    <button
                      onClick={clearCart}
                      type="button"
                      className="text-xs text-[#6E2C1B] hover:text-[#DC2626] underline font-semibold transition-colors cursor-pointer"
                    >
                      Kosongkan Keranjang
                    </button>
                  </div>
                </div>

                {/* Customer Name & Notes */}
                <div className="pt-4 border-t border-[#EAD29C] space-y-3.5">
                  <div>
                    <label
                      htmlFor="customer-order-name"
                      className="text-xs font-bold text-[#3E1004] mb-1.5 flex items-center justify-between"
                    >
                      <span className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#C7320B]" />
                        <span>Nama Pemesan / Atas Nama</span>
                      </span>
                      <span className="text-[11px] font-bold text-[#C7320B]">Wajib diisi</span>
                    </label>
                    <input
                      id="customer-order-name"
                      type="text"
                      value={customerName}
                      onChange={e => {
                        setCustomerName(e.target.value);
                        if (nameError && e.target.value.trim()) setNameError(false);
                      }}
                      placeholder="Contoh: Jihan / Kak Dimas"
                      className={`w-full text-xs sm:text-sm p-2.5 rounded-xl border bg-[#FFFDF5] focus:outline-none text-[#3E1004] placeholder:text-[#6E2C1B]/50 ${
                        nameError
                          ? 'border-[#DC2626] ring-2 ring-[#DC2626]/20'
                          : 'border-[#EAD29C] focus:border-[#FF8234]'
                      }`}
                    />
                    {nameError && (
                      <p className="text-xs font-bold text-[#DC2626] mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Mohon isi nama pemesan sebelum mengirim pesanan ke WhatsApp.</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-order-note"
                      className="block text-xs font-bold text-[#3E1004] mb-1.5"
                    >
                      Catatan Pesanan (Opsional)
                    </label>
                    <textarea
                      id="customer-order-note"
                      rows={2}
                      value={customerNote}
                      onChange={e => setCustomerNote(e.target.value)}
                      placeholder="Contoh: Makaroni basah pedas level 2, es teh jangan terlalu manis..."
                      className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-[#EAD29C] bg-[#FFFDF5] focus:outline-none focus:border-[#FF8234] text-[#3E1004] placeholder:text-[#6E2C1B]/50"
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Grounded Terracotta Checkout Footer */}
          {items.length > 0 && (
            <div className="p-5 sm:p-6 border-t border-[#EAD29C] bg-[#FFFDF5] space-y-3.5">
              <div className="space-y-1.5 text-xs text-[#6E2C1B]">
                <div className="flex justify-between">
                  <span>Jumlah Item</span>
                  <span className="font-bold text-[#3E1004] tabular-nums">{totalItems} porsi</span>
                </div>
                <div className="flex justify-between items-baseline text-sm pt-2 border-t border-[#EAD29C]">
                  <span className="font-heading font-black text-[#3E1004]">Total Sementara</span>
                  <span className="font-heading font-black text-xl text-[#C7320B] tabular-nums">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-[#6E2C1B] leading-relaxed">
                Konfirmasi ketersediaan, titik temu/ongkir, dan pembayaran dilakukan via chat WhatsApp tim kami.
              </p>

              <button
                onClick={handleCheckout}
                type="button"
                className="w-full py-3.5 px-4 bg-[#C7320B] hover:bg-[#A12606] text-[#FCF6E0] font-extrabold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Checkout via WhatsApp</span>
              </button>

              <button
                onClick={closeCart}
                type="button"
                className="w-full py-2 text-xs font-bold text-[#6E2C1B] hover:text-[#C7320B] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Lanjut Pilih Menu Lain</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
