import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Save,
  RotateCcw,
  Check,
  Phone,
  Instagram,
  MapPin,
  Clock,
  Navigation,
  Link2,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';
import { StoreConfig } from '../types';
import { DEFAULT_STORE_CONFIG, saveStoreConfig } from '../config/storeConfig';

interface StoreConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentConfig: StoreConfig;
  onSave: (newConfig: StoreConfig) => void;
}

function resizeLogoFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar logo.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (file.type === 'image/svg+xml' || file.size <= 160 * 1024) {
        resolve(rawUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const maxSide = 400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const StoreConfigModal: React.FC<StoreConfigModalProps> = ({
  isOpen,
  onClose,
  currentConfig,
  onSave,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<StoreConfig>(currentConfig);
  const [isSaved, setIsSaved] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setForm(currentConfig);
      setIsSaved(false);
      setLogoError(null);
    }
  }, [isOpen, currentConfig]);

  if (!isOpen) return null;

  const handleLogoFileChange = async (file: File | undefined) => {
    if (!file) return;
    setLogoError(null);
    try {
      const dataUrl = await resizeLogoFileToDataUrl(file);
      setForm(prev => ({ ...prev, logoUrl: dataUrl }));
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Gagal memproses file logo.');
    } finally {
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = saveStoreConfig(form);
    onSave(updated);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 900);
  };

  const handleReset = () => {
    setForm(DEFAULT_STORE_CONFIG);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#3E1004]/60 backdrop-blur-xs transition-opacity"
      />

      <div className="min-h-full flex items-center justify-center p-4">
        <div className="relative bg-[#FCF6E0] border border-[#EAD29C] rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
          {/* Terracotta Gradient Header Band */}
          <div
            className="px-6 py-5 flex items-start justify-between gap-4 text-[#FCF6E0] shrink-0"
            style={{
              background: 'linear-gradient(115deg, #A12606 0%, #C7320B 60%, #FF8234 100%)',
            }}
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5E7B8]">
                Konfigurasi Toko
              </p>
              <h3 className="font-heading text-xl font-black text-[#FCF6E0] leading-tight mt-0.5">
                Pengaturan Informasi &amp; Logo Toko
              </h3>
              <p className="text-xs text-[#F5E7B8] mt-1">
                Atur logo brand, nomor WhatsApp, jam buka, alamat, dan titik Google Maps
              </p>
            </div>
            <button
              onClick={onClose}
              type="button"
              className="p-1.5 text-[#FCF6E0] hover:bg-[#FCF6E0]/15 rounded-xl transition-colors cursor-pointer shrink-0"
              aria-label="Tutup pengaturan"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
            {/* Brand Logo Picker */}
            <div className="p-4 bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-full bg-[#FCF6E0] border border-[#EAD29C] overflow-hidden flex items-center justify-center shrink-0 p-0.5">
                    {form.logoUrl && form.logoUrl !== '__svg__' ? (
                      <img
                        src={form.logoUrl}
                        alt="Pratinjau logo"
                        className="w-full h-full object-contain rounded-full"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-[#C7320B]/50" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-[#3E1004]">
                      Logo Brand Website
                    </p>
                    <p className="text-[11px] text-[#6E2C1B]">
                      {form.logoUrl === '__svg__'
                        ? 'Memakai ikon emblem vektor cadangan'
                        : 'Memakai gambar logo resmi toko'}
                    </p>
                  </div>
                </div>

                {form.logoUrl && form.logoUrl !== '/images/logo.png' && (
                  <button
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, logoUrl: '/images/logo.png' }))}
                    className="text-[11px] font-bold text-[#C7320B] hover:underline shrink-0 cursor-pointer"
                  >
                    Pakai Logo Resmi
                  </button>
                )}
              </div>

              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={e => void handleLogoFileChange(e.target.files?.[0])}
                className="hidden"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#C7320B] hover:bg-[#A12606] text-[#FCF6E0] text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah Gambar Logo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, logoUrl: '/images/logo.png' }))}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#FCF6E0] hover:bg-[#F5E7B8] text-[#3E1004] border border-[#EAD29C] text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  <span>Logo Resmi (/images/logo.png)</span>
                </button>
              </div>

              <input
                type="text"
                value={
                  form.logoUrl?.startsWith('data:image/') || form.logoUrl === '__svg__'
                    ? ''
                    : (form.logoUrl ?? '')
                }
                onChange={e => setForm(prev => ({ ...prev, logoUrl: e.target.value }))}
                placeholder={
                  form.logoUrl?.startsWith('data:image/')
                    ? 'Gambar logo dari perangkat siap disimpan'
                    : 'Atau tempel URL / path logo (misal: /images/logo.png)'
                }
                className="w-full text-xs font-mono p-2 bg-[#FCF6E0] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] text-[#3E1004]"
              />

              {logoError && (
                <p className="text-[11px] font-bold text-[#DC2626]">{logoError}</p>
              )}
            </div>

            {/* WhatsApp Number */}
            <div>
              <label className="text-xs font-bold text-[#3E1004] mb-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#C7320B]" />
                <span>Nomor WhatsApp Bisnis (Format Internasional):</span>
              </label>
              <input
                type="text"
                value={form.whatsappNumber}
                onChange={e => setForm({ ...form, whatsappNumber: e.target.value })}
                placeholder="Contoh: 6281234567890 (tanpa tanda + atau spasi)"
                className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004]"
                required
              />
              <p className="text-[11px] text-[#6E2C1B] mt-1">
                Gunakan format 628... agar tautan wa.me langsung mengarah ke nomor HP Anda.
              </p>
            </div>

            {/* WhatsApp Display Label */}
            <div>
              <label className="block text-xs font-bold text-[#3E1004] mb-1">
                Teks Tampilan Nomor WhatsApp:
              </label>
              <input
                type="text"
                value={form.whatsappDisplay}
                onChange={e => setForm({ ...form, whatsappDisplay: e.target.value })}
                placeholder="Contoh: +62 812-3456-7890"
                className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004]"
                required
              />
            </div>

            {/* Instagram Handle */}
            <div>
              <label className="text-xs font-bold text-[#3E1004] mb-1 flex items-center gap-1.5">
                <Instagram className="w-3.5 h-3.5 text-[#C7320B]" />
                <span>Akun Instagram:</span>
              </label>
              <input
                type="text"
                value={form.instagramHandle}
                onChange={e => setForm({ ...form, instagramHandle: e.target.value })}
                placeholder="Contoh: @seruputkunyah"
                className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004]"
              />
            </div>

            {/* Store Address */}
            <div className="pt-3 border-t border-[#EAD29C] space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C7320B]">
                Lokasi &amp; Google Maps
              </p>

              <div>
                <label className="text-xs font-bold text-[#3E1004] mb-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#C7320B]" />
                  <span>Alamat Lengkap Toko / Booth:</span>
                </label>
                <input
                  type="text"
                  value={form.storeAddress}
                  onChange={e => setForm({ ...form, storeAddress: e.target.value })}
                  placeholder="Contoh: Jl. Mujair 1 No. 22, Pasar Minggu"
                  className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004]"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#3E1004] mb-1 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-[#C7320B]" />
                  <span>Query Pencarian / Koordinat Google Maps:</span>
                </label>
                <input
                  type="text"
                  value={form.gmapsQuery}
                  onChange={e => setForm({ ...form, gmapsQuery: e.target.value })}
                  placeholder="Contoh: Jl. Mujair 1 No. 22, Pasar Minggu atau -6.2845, 106.8441"
                  className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004]"
                  required
                />
                <p className="text-[11px] text-[#6E2C1B] mt-1">
                  Isi nama jalan lengkap atau koordinat (lat, lng) agar pin peta otomatis pindah.
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-[#3E1004] mb-1 flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5 text-[#C7320B]" />
                  <span>Link Share Google Maps (Opsional):</span>
                </label>
                <input
                  type="url"
                  value={form.gmapsUrl ?? ''}
                  onChange={e => setForm({ ...form, gmapsUrl: e.target.value })}
                  placeholder="https://maps.app.goo.gl/..."
                  className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004]"
                />
              </div>
            </div>

            {/* Campus Service Area */}
            <div>
              <label className="text-xs font-bold text-[#3E1004] mb-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C7320B]" />
                <span>Keterangan Area Pelayanan / COD:</span>
              </label>
              <input
                type="text"
                value={form.campusArea}
                onChange={e => setForm({ ...form, campusArea: e.target.value })}
                placeholder="Contoh: Pasar Minggu, Jakarta Selatan & Area Kampus (COD / Antar)"
                className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004]"
              />
            </div>

            {/* Operational Hours */}
            <div>
              <label className="text-xs font-bold text-[#3E1004] mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#C7320B]" />
                <span>Waktu Operasional:</span>
              </label>
              <input
                type="text"
                value={form.operationalHours}
                onChange={e => setForm({ ...form, operationalHours: e.target.value })}
                placeholder="Contoh: Senin – Sabtu, 10.00 – 19.30 WIB"
                className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004]"
              />
            </div>

            {/* Action buttons */}
            <div className="pt-4 flex items-center justify-between border-t border-[#EAD29C]">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs text-[#6E2C1B] hover:text-[#C7320B] font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-bold text-[#6E2C1B] hover:bg-[#F5E7B8]/70 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-black text-[#FCF6E0] bg-[#C7320B] hover:bg-[#A12606] rounded-xl transition-colors cursor-pointer"
                >
                  {isSaved ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Tersimpan!</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan Perubahan</span>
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
