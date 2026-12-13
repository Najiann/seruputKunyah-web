import React, { useState } from 'react';
import { X, Save, RotateCcw, Check, Sparkles, Utensils, Coffee } from 'lucide-react';
import { useProducts } from '../context/ProductContext';
import { BUNDLES_ENABLED } from '../data/products';
import { formatRupiah } from '../utils/currency';

interface ProductPriceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProductPriceModal: React.FC<ProductPriceModalProps> = ({ isOpen, onClose }) => {
  const { products, bundles, updateProductPrice, resetToDefault } = useProducts();
  const [editedPrices, setEditedPrices] = useState<Record<string, number>>({});
  const [isSaved, setIsSaved] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      const initial: Record<string, number> = {};
      products.forEach(p => {
        initial[p.id] = p.price;
      });
      setEditedPrices(initial);
      setIsSaved(false);
    }
  }, [isOpen, products]);

  if (!isOpen) return null;

  const handlePriceChange = (productId: string, val: string) => {
    const num = parseInt(val.replace(/[^0-9]/g, ''), 10);
    setEditedPrices(prev => ({
      ...prev,
      [productId]: isNaN(num) ? 0 : num,
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    Object.entries(editedPrices).forEach(([id, price]) => {
      updateProductPrice(id, price);
    });
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 900);
  };

  const handleReset = () => {
    resetToDefault();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#3E1004]/60 backdrop-blur-xs transition-opacity"
      />

      <div className="min-h-full flex items-center justify-center p-4">
        <div className="relative bg-[#FCF6E0] border border-[#EAD29C] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
          {/* Terracotta Gradient Header Band */}
          <div
            className="px-6 py-5 flex items-start justify-between gap-4 text-[#FCF6E0]"
            style={{
              background: 'linear-gradient(115deg, #A12606 0%, #C7320B 60%, #FF8234 100%)',
            }}
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5E7B8]">
                Single Source of Truth
              </p>
              <h3 className="font-heading text-xl font-black text-[#FCF6E0] leading-tight mt-0.5">
                Modul Harga Produk Terpusat
              </h3>
              <p className="text-xs text-[#F5E7B8] mt-1">
                Ubah harga di sini, seluruh katalog &amp; keranjang langsung sinkron.
              </p>
            </div>
            <button
              onClick={onClose}
              type="button"
              className="p-1.5 text-[#FCF6E0] hover:bg-[#FCF6E0]/15 rounded-xl transition-colors cursor-pointer shrink-0"
              aria-label="Tutup modal harga"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="p-6 space-y-4">
            <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
              <p className="text-[11px] font-bold text-[#6E2C1B] uppercase tracking-wider">
                Daftar Menu &amp; Harga Satuan
              </p>

              {products.map(product => {
                const currentVal = editedPrices[product.id] ?? product.price;
                return (
                  <div
                    key={product.id}
                    className="p-3.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#F5E7B8] flex items-center justify-center text-[#C7320B] shrink-0">
                        {product.category === 'food' ? (
                          <Utensils className="w-4 h-4 text-[#C7320B]" />
                        ) : (
                          <Coffee className="w-4 h-4 text-[#FF8234]" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-heading font-black text-sm text-[#3E1004]">
                          {product.name}
                        </h4>
                        <span className="text-[11px] font-semibold text-[#6E2C1B]">
                          {product.categoryLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#6E2C1B]">Rp</span>
                      <input
                        type="text"
                        value={currentVal.toLocaleString('id-ID')}
                        onChange={e => handlePriceChange(product.id, e.target.value)}
                        className="w-24 text-right px-2.5 py-1.5 text-sm font-black text-[#C7320B] bg-[#FCF6E0] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 tabular-nums"
                      />
                    </div>
                  </div>
                );
              })}

              {BUNDLES_ENABLED && bundles.length > 0 && (
                <div className="p-3.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl space-y-2 mt-4">
                  <p className="text-[11px] font-black text-[#C7320B] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF8234]" />
                    <span>Kalkulasi Otomatis Paket Kombo:</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {bundles.map(b => (
                      <div key={b.id} className="p-2.5 bg-[#FCF6E0] rounded-xl border border-[#EAD29C]">
                        <p className="font-bold text-[#3E1004] truncate">{b.name}</p>
                        <p className="text-[11px] text-[#C7320B] font-black mt-0.5 tabular-nums">
                          {formatRupiah(b.bundlePrice)}{' '}
                          <span className="line-through text-[#6E2C1B] text-[10px] font-normal">
                            {formatRupiah(b.originalPrice)}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-[#EAD29C]">
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#6E2C1B] hover:text-[#C7320B] rounded-xl hover:bg-[#F5E7B8]/70 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-bold text-[#6E2C1B] hover:bg-[#F5E7B8]/70 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaved}
                  className="flex items-center gap-2 px-5 py-2.5 bg-[#C7320B] hover:bg-[#A12606] text-[#FCF6E0] text-xs font-black rounded-xl transition-all active:scale-95 cursor-pointer"
                >
                  {isSaved ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Tersimpan &amp; Sinkron!</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Simpan &amp; Terapkan</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
