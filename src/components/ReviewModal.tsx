import React, { useState } from 'react';
import { X, Star, Send, Check, AlertCircle, Plus } from 'lucide-react';
import { CustomerReview, StoreConfig } from '../types';
import { submitPublicReview } from '../services/reviewService';
import { useProducts } from '../context/ProductContext';

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReviewAdded: (reviews: CustomerReview[]) => void;
  storeConfig: StoreConfig;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  isOpen,
  onClose,
  onReviewAdded,
  storeConfig,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [name, setName] = useState<string>('');
  const [role, setRole] = useState<string>('');
  const [selectedMenus, setSelectedMenus] = useState<string[]>(['Makaroni Basah']);
  const [comment, setComment] = useState<string>('');
  const [suggestion, setSuggestion] = useState<string>('');
  const [sendToWa, setSendToWa] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const { menuOptions } = useProducts();

  if (!isOpen) return null;

  const toggleMenu = (menuName: string) => {
    setSelectedMenus(prevSelected => {
      if (prevSelected.includes(menuName)) {
        return prevSelected.filter(item => item !== menuName);
      } else {
        return [...prevSelected, menuName];
      }
    });
  };

  const ratingLabels: Record<number, string> = {
    1: 'Kecewa',
    2: 'Kurang Enak',
    3: 'Cukup Lumayan',
    4: 'Enak & Puas',
    5: 'Mantap, Nagih Banget!',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setErrorMessage('Mohon isi nama atau panggilan kamu.');
      return;
    }
    if (selectedMenus.length === 0) {
      setErrorMessage('Mohon pilih minimal satu menu yang kamu beli.');
      return;
    }
    if (!comment.trim()) {
      setErrorMessage('Mohon tuliskan ulasan atau pengalaman rasa pesananmu.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    const menuSummary = selectedMenus.join(', ');

    try {
      const result = await submitPublicReview({
        name: name.trim(),
        roleOrAffiliation: role.trim() || 'Pelanggan',
        rating,
        menuBought: menuSummary,
        comment: comment.trim(),
        suggestion: suggestion.trim() || undefined,
      });

      onReviewAdded(result.reviews);
      setIsSuccess(true);

      if (sendToWa) {
        const waText = [
          'Halo admin SERUPUT & KUNYAH! Saya baru saja mengisi ulasan & saran di website:\n',
          `Nama: ${name.trim()}`,
          `Menu yang dibeli: ${menuSummary}`,
          `Rating: ${'⭐'.repeat(rating)} (${rating}/5)`,
          `Ulasan: ${comment.trim()}`,
          suggestion.trim() ? `Kritik & Saran: ${suggestion.trim()}` : '',
          '\nTerima kasih dan sukses selalu untuk usahanya!',
        ]
          .filter(Boolean)
          .join('\n');

        const cleanPhone = storeConfig.whatsappNumber.replace(/[^0-9]/g, '');
        const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waText)}`;
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      setTimeout(() => {
        setIsSuccess(false);
        setName('');
        setRole('');
        setComment('');
        setSuggestion('');
        setSelectedMenus([menuOptions[0] || 'Makaroni Basah']);
        setRating(5);
        onClose();
      }, 1200);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan ulasan. Silakan coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#3E1004]/60 backdrop-blur-xs transition-opacity"
      />

      <div className="min-h-full flex items-center justify-center p-3 sm:p-5">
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
                Suara Pelanggan
              </p>
              <h3 className="font-heading text-xl sm:text-2xl font-black text-[#FCF6E0] leading-tight mt-0.5">
                Tulis Ulasan, Kritik &amp; Saran
              </h3>
              <p className="text-xs text-[#F5E7B8] mt-1">
                Bantu usaha kami terus berkembang menjadi lebih baik!
              </p>
            </div>

            <button
              onClick={onClose}
              type="button"
              className="p-1.5 text-[#FCF6E0] hover:bg-[#FCF6E0]/15 rounded-xl transition-colors cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Utama */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Input Bintang (1 - 5) */}
            <div className="bg-[#FFFDF5] p-4 rounded-2xl border border-[#EAD29C] text-center space-y-1.5">
              <label className="block text-[11px] font-bold text-[#6E2C1B] uppercase tracking-wider">
                Berapa Bintang Untuk Pesananmu? *
              </label>
              <div className="flex items-center justify-center gap-2 py-1">
                {[1, 2, 3, 4, 5].map(star => {
                  const active = star <= (hoverRating || rating);
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 transition-transform hover:scale-125 focus:outline-none cursor-pointer"
                      aria-label={`Beri bintang ${star}`}
                    >
                      <Star
                        className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                          active
                            ? 'text-[#FF8234] fill-[#FF8234]'
                            : 'text-[#EAD29C] fill-transparent'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="text-xs font-black text-[#C7320B] tabular-nums">
                {hoverRating || rating}/5 · {ratingLabels[hoverRating || rating]}
              </p>
            </div>

            {/* Input Nama & Fakultas/Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#3E1004] mb-1">
                  Nama / Panggilan Kamu *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Contoh: Nabila / Dimas"
                  required
                  className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3E1004] mb-1">
                  Fakultas / Status (Opsional)
                </label>
                <input
                  type="text"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                  placeholder="Contoh: Mahasiswa FEB / Kos Melati"
                  className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004]"
                />
              </div>
            </div>

            {/* Pilihan Menu Multiple Choice */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-[#3E1004]">
                  Menu Yang Kamu Pesan *
                </label>
                <span className="text-[11px] font-bold text-[#C7320B] tabular-nums">
                  {selectedMenus.length} dipilih
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-0.5">
                {menuOptions.map(opt => {
                  const isSelected = selectedMenus.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleMenu(opt)}
                      className={`px-2.5 py-2 rounded-xl text-xs font-bold border text-left transition-all flex items-center justify-between gap-1.5 cursor-pointer active:scale-95 ${
                        isSelected
                          ? 'bg-[#C7320B] text-[#FCF6E0] border-[#C7320B]'
                          : 'bg-[#FFFDF5] text-[#3E1004] border-[#EAD29C] hover:border-[#FF8234]'
                      }`}
                      aria-pressed={isSelected}
                    >
                      <span className="truncate">{opt}</span>
                      {isSelected ? (
                        <Check className="w-3.5 h-3.5 shrink-0 text-[#FCF6E0]" />
                      ) : (
                        <Plus className="w-3.5 h-3.5 shrink-0 text-[#6E2C1B]/60" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Kolom Ulasan & Pengalaman Rasa */}
            <div>
              <label className="block text-xs font-bold text-[#3E1004] mb-1">
                Ulasan &amp; Pengalaman Rasa *
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder="Bagikan ceritamu: bagaimana rasa makaroni, tingkat pedasnya, atau kesegaran es tehnya..."
                required
                className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004] placeholder:text-[#6E2C1B]/50"
              />
            </div>

            {/* Kolom Khusus Kritik & Saran */}
            <div>
              <label className="block text-xs font-bold text-[#3E1004] mb-1">
                Kritik &amp; Saran Perbaikan (Opsional)
              </label>
              <textarea
                rows={2}
                value={suggestion}
                onChange={e => setSuggestion(e.target.value)}
                placeholder="Contoh saran: Tambah varian rasa baru, pengemasan, atau titik kumpul COD..."
                className="w-full text-xs font-medium p-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl focus:outline-none focus:border-[#FF8234] focus:ring-2 focus:ring-[#FF8234]/20 text-[#3E1004] placeholder:text-[#6E2C1B]/50"
              />
            </div>

            {/* Opsi Kirim ke WhatsApp Admin */}
            <div className="flex items-center gap-2 pt-1">
              <input
                id="send-to-wa-checkbox"
                type="checkbox"
                checked={sendToWa}
                onChange={e => setSendToWa(e.target.checked)}
                className="w-4 h-4 rounded text-[#C7320B] focus:ring-[#FF8234] accent-[#C7320B] cursor-pointer"
              />
              <label htmlFor="send-to-wa-checkbox" className="text-xs text-[#6E2C1B] select-none cursor-pointer">
                Teruskan juga kritik &amp; saran ini ke chat WhatsApp Admin
              </label>
            </div>

            {/* Pesan Validasi Error */}
            {errorMessage && (
              <p className="text-xs text-[#DC2626] font-bold flex items-center gap-1.5 pt-1">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </p>
            )}

            {/* Tombol Aksi */}
            <div className="pt-4 border-t border-[#EAD29C] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-bold text-[#6E2C1B] hover:bg-[#F5E7B8]/70 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>

              <button
                type="submit"
                disabled={isSuccess || isSubmitting}
                className="px-5 py-2.5 text-xs font-black text-[#FCF6E0] bg-[#C7320B] hover:bg-[#A12606] rounded-xl transition-all active:scale-95 flex items-center gap-2 cursor-pointer disabled:opacity-75"
              >
                {isSuccess ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Ulasan Berhasil Disimpan!</span>
                  </>
                ) : isSubmitting ? (
                  <span>Menyimpan Ulasan...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Kirim Ulasan Sekarang</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
