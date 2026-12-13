import React, { useState } from 'react';
import { X, Code2, Settings2, ShieldCheck, Terminal, Tag, LayoutDashboard, Camera, ArrowRight } from 'lucide-react';
import { StoreConfig } from '../types';
import { StoreConfigModal } from './StoreConfigModal';
import { VuePortfolioModal } from './VuePortfolioModal';
import { ProductPriceModal } from './ProductPriceModal';
import { QuickPhotoManagerModal } from './QuickPhotoManagerModal';

interface DevAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentConfig: StoreConfig;
  onSaveConfig: (newConfig: StoreConfig) => void;
  onOpenAdminPortal?: () => void;
}

export const DevAdminModal: React.FC<DevAdminModalProps> = ({
  isOpen,
  onClose,
  currentConfig,
  onSaveConfig,
  onOpenAdminPortal,
}) => {
  const [activeModal, setActiveModal] = useState<'none' | 'vue' | 'config' | 'price' | 'photos'>('none');

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
        {/* Backdrop */}
        <div
          onClick={onClose}
          className="fixed inset-0 bg-[#3E1004]/60 backdrop-blur-xs transition-opacity"
        />

        <div className="min-h-full flex items-center justify-center p-4">
          <div className="relative bg-[#FCF6E0] border border-[#EAD29C] rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
            {/* Terracotta Gradient Header Band */}
            <div
              className="px-6 py-5 flex items-start justify-between gap-4 text-[#FCF6E0]"
              style={{
                background: 'linear-gradient(115deg, #A12606 0%, #C7320B 60%, #FF8234 100%)',
              }}
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-[#FCF6E0]/15 border border-[#FCF6E0]/25 text-[#FCF6E0] rounded-xl shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#F5E7B8]">
                    Akses Rahasia · Shift + A
                  </p>
                  <h3 className="font-heading text-lg font-black text-[#FCF6E0] leading-tight mt-0.5">
                    Developer &amp; Admin Panel
                  </h3>
                </div>
              </div>
              <button
                onClick={onClose}
                type="button"
                className="p-1.5 text-[#FCF6E0] hover:bg-[#FCF6E0]/15 rounded-xl transition-colors cursor-pointer shrink-0"
                aria-label="Tutup panel admin"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-[#6E2C1B] leading-relaxed">
                Menu ini tersembunyi dari pembeli umum dan diakses lewat kombinasi tombol atau 5 ketukan rahasia di footer untuk konfigurasi &amp; kasir toko.
              </p>

              {/* Action Cards */}
              <div className="space-y-2.5">
                {onOpenAdminPortal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdminPortal();
                    }}
                    className="w-full text-left p-4 rounded-2xl text-[#FCF6E0] shadow-sm hover:opacity-95 transition-all flex items-center justify-between gap-3 cursor-pointer"
                    style={{
                      background: 'linear-gradient(115deg, #A12606 0%, #C7320B 60%, #FF8234 100%)',
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-[#FCF6E0]/15 text-[#FCF6E0] shrink-0 mt-0.5">
                        <LayoutDashboard className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-heading font-black text-sm text-[#FCF6E0]">
                          Buka Dashboard Admin &amp; POS (/admin)
                        </h4>
                        <p className="text-[11px] text-[#F5E7B8] mt-0.5">
                          Login kasir/admin untuk POS, kelola produk &amp; stok, riwayat transaksi, dan laporan penjualan.
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 shrink-0 text-[#FCF6E0]" />
                  </button>
                )}

                {/* Option 1: Vue.js 3 Code & Portfolio */}
                <button
                  type="button"
                  onClick={() => setActiveModal('vue')}
                  className="w-full text-left p-3.5 rounded-2xl bg-[#FFFDF5] border border-[#EAD29C] hover:border-[#FF8234] transition-colors flex items-start gap-3 group cursor-pointer"
                >
                  <div className="p-2.5 rounded-xl bg-[#F5E7B8]/70 text-[#C7320B] group-hover:bg-[#C7320B] group-hover:text-[#FCF6E0] transition-colors shrink-0 mt-0.5">
                    <Code2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-heading font-black text-sm text-[#3E1004]">
                      Kode Sumber &amp; Panduan Vue.js 3
                    </h4>
                    <p className="text-[11px] text-[#6E2C1B] mt-0.5">
                      Lihat &amp; salin struktur modular Vue 3 (Composition API) untuk portofolio &amp; laporan tugas.
                    </p>
                  </div>
                </button>

                {/* Option 2: Store & WhatsApp Config */}
                <button
                  type="button"
                  onClick={() => setActiveModal('config')}
                  className="w-full text-left p-3.5 rounded-2xl bg-[#FFFDF5] border border-[#EAD29C] hover:border-[#FF8234] transition-colors flex items-start gap-3 group cursor-pointer"
                >
                  <div className="p-2.5 rounded-xl bg-[#F5E7B8]/70 text-[#C7320B] group-hover:bg-[#C7320B] group-hover:text-[#FCF6E0] transition-colors shrink-0 mt-0.5">
                    <Settings2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-heading font-black text-sm text-[#3E1004]">
                      Pengaturan Toko, WhatsApp &amp; Maps
                    </h4>
                    <p className="text-[11px] text-[#6E2C1B] mt-0.5">
                      Ubah nomor WhatsApp admin, link Instagram, alamat &amp; Google Maps, area antar, dan jam buka.
                    </p>
                  </div>
                </button>

                {/* Option 3: Centralized Product & Price Management */}
                <button
                  type="button"
                  onClick={() => setActiveModal('price')}
                  className="w-full text-left p-3.5 rounded-2xl bg-[#FFFDF5] border border-[#EAD29C] hover:border-[#FF8234] transition-colors flex items-start gap-3 group cursor-pointer"
                >
                  <div className="p-2.5 rounded-xl bg-[#F5E7B8]/70 text-[#C7320B] group-hover:bg-[#C7320B] group-hover:text-[#FCF6E0] transition-colors shrink-0 mt-0.5">
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-heading font-black text-sm text-[#3E1004]">
                      Kelola Produk &amp; Harga (Modul Terpusat)
                    </h4>
                    <p className="text-[11px] text-[#6E2C1B] mt-0.5">
                      Ubah harga produk kapan saja; seluruh katalog, keranjang &amp; kasir langsung ikut berubah.
                    </p>
                  </div>
                </button>

                {/* Option 4: Quick Product Photo Modal */}
                <button
                  type="button"
                  onClick={() => setActiveModal('photos')}
                  className="w-full text-left p-3.5 rounded-2xl bg-[#FFFDF5] border border-[#EAD29C] hover:border-[#FF8234] transition-colors flex items-start gap-3 group cursor-pointer"
                >
                  <div className="p-2.5 rounded-xl bg-[#F5E7B8]/70 text-[#C7320B] group-hover:bg-[#C7320B] group-hover:text-[#FCF6E0] transition-colors shrink-0 mt-0.5">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-heading font-black text-sm text-[#3E1004]">
                      Ganti Foto Produk (Upload &amp; URL)
                    </h4>
                    <p className="text-[11px] text-[#6E2C1B] mt-0.5">
                      Unggah foto baru dari HP/Laptop ke Supabase Storage atau tempel URL foto langsung.
                    </p>
                  </div>
                </button>
              </div>

              {/* Footer tip */}
              <div className="pt-2 border-t border-[#EAD29C] text-center">
                <p className="text-[11px] text-[#6E2C1B] flex items-center justify-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-[#C7320B]" />
                  <span>
                    Tekan <kbd className="px-1.5 py-0.5 bg-[#F5E7B8] rounded text-[#C7320B] font-mono text-[10px]">Esc</kbd> untuk menutup panel kapan saja
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-modals */}
      <VuePortfolioModal
        isOpen={activeModal === 'vue'}
        onClose={() => setActiveModal('none')}
      />

      <StoreConfigModal
        isOpen={activeModal === 'config'}
        onClose={() => setActiveModal('none')}
        currentConfig={currentConfig}
        onSave={onSaveConfig}
      />

      <ProductPriceModal
        isOpen={activeModal === 'price'}
        onClose={() => setActiveModal('none')}
      />

      <QuickPhotoManagerModal
        isOpen={activeModal === 'photos'}
        onClose={() => setActiveModal('none')}
        onOpenAdminPortal={onOpenAdminPortal}
      />
    </>
  );
};
