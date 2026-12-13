import React, { useState, useMemo } from 'react';
import { Star, MessageSquarePlus, CheckCircle2, Lightbulb } from 'lucide-react';
import { CustomerReview, StoreConfig } from '../types';
import { ReviewModal } from './ReviewModal';

interface ReviewSectionProps {
  reviews: CustomerReview[];
  onReviewAdded: (newReviews: CustomerReview[]) => void;
  storeConfig: StoreConfig;
}

export const ReviewSection: React.FC<ReviewSectionProps> = ({
  reviews,
  onReviewAdded,
  storeConfig,
}) => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [filter, setFilter] = useState<'all' | '5star' | 'food' | 'drink'>('all');

  const filteredReviews = useMemo(() => {
    if (filter === '5star') {
      return reviews.filter(r => r.rating === 5);
    }
    if (filter === 'food') {
      return reviews.filter(r => r.menuBought.toLowerCase().includes('makaroni'));
    }
    if (filter === 'drink') {
      return reviews.filter(r => r.menuBought.toLowerCase().includes('teh'));
    }
    return reviews;
  }, [reviews, filter]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return '0.0';
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const fiveStarPercentage = useMemo(() => {
    if (reviews.length === 0) return 0;
    const count5 = reviews.filter(r => r.rating === 5).length;
    return Math.round((count5 / reviews.length) * 100);
  }, [reviews]);

  return (
    <section
      id="ulasan"
      className="py-16 sm:py-24 bg-[#FFFDF5] relative border-t border-[#EAD29C]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <p className="text-sm font-semibold italic text-[#C7320B]">
            Suara &amp; Pengalaman Pembeli
          </p>
          <h2 className="font-heading text-3xl sm:text-4xl font-black text-[#3E1004] tracking-tight">
            Apa Kata Mereka Tentang Kami?
          </h2>
          <p className="text-sm text-[#6E2C1B] leading-relaxed">
            Pengalaman nyata, ulasan rasa, serta kritik &amp; saran dari teman-teman kampus yang sudah menikmati camilan makaroni dan es teh kami.
          </p>
        </div>

        {/* Signature Terracotta Rating Overview Banner (Echoes Hero aesthetic) */}
        <div
          className="rounded-3xl p-6 sm:p-8 mb-8 shadow-md text-[#FCF6E0]"
          style={{
            background:
              'radial-gradient(circle at 82% 35%, #FF8234 0%, #C7320B 52%, #A12606 100%)',
          }}
        >
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
              <div className="w-22 h-22 rounded-2xl bg-[#FFFDF5] text-[#C7320B] flex flex-col items-center justify-center shrink-0 shadow-sm">
                <span className="font-heading text-3xl font-black leading-none tabular-nums">
                  {averageRating}
                </span>
                <span className="text-[11px] font-bold text-[#6E2C1B] mt-1 tabular-nums">
                  / 5.0
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-1 justify-center sm:justify-start">
                  {[1, 2, 3, 4, 5].map(i => (
                    <Star key={i} className="w-5 h-5 text-[#F5E7B8] fill-[#F5E7B8]" />
                  ))}
                </div>
                <p className="text-base font-extrabold text-[#FCF6E0]">
                  Berdasarkan {reviews.length} ulasan pelanggan nyata
                </p>
                <p className="text-xs text-[#F5E7B8]">
                  {fiveStarPercentage}% pembeli memberikan penilaian bintang 5 penuh
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsModalOpen(true)}
              type="button"
              className="px-6 py-3.5 bg-[#FF8234] hover:bg-[#e86e22] text-[#3E1004] font-extrabold text-sm rounded-xl transition-colors active:scale-95 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>Tulis Ulasan &amp; Kritik Saran</span>
            </button>
          </div>
        </div>

        {/* Interactive Filter Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'all'
                ? 'bg-[#C7320B] text-[#FCF6E0]'
                : 'bg-[#FCF6E0] border border-[#EAD29C] text-[#3E1004] hover:bg-[#F5E7B8]'
            }`}
          >
            Semua Ulasan ({reviews.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('5star')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              filter === '5star'
                ? 'bg-[#C7320B] text-[#FCF6E0]'
                : 'bg-[#FCF6E0] border border-[#EAD29C] text-[#3E1004] hover:bg-[#F5E7B8]'
            }`}
          >
            <Star className="w-3.5 h-3.5 fill-current" />
            <span>Bintang 5 ({reviews.filter(r => r.rating === 5).length})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('food')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'food'
                ? 'bg-[#C7320B] text-[#FCF6E0]'
                : 'bg-[#FCF6E0] border border-[#EAD29C] text-[#3E1004] hover:bg-[#F5E7B8]'
            }`}
          >
            Makaroni ({reviews.filter(r => r.menuBought.toLowerCase().includes('makaroni')).length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('drink')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'drink'
                ? 'bg-[#C7320B] text-[#FCF6E0]'
                : 'bg-[#FCF6E0] border border-[#EAD29C] text-[#3E1004] hover:bg-[#F5E7B8]'
            }`}
          >
            Es Teh ({reviews.filter(r => r.menuBought.toLowerCase().includes('teh')).length})
          </button>
        </div>

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredReviews.map(item => (
            <div
              key={item.id}
              className="bg-[#FCF6E0] rounded-2xl border border-[#EAD29C] p-6 hover:border-[#FF8234] transition-colors flex flex-col justify-between"
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#C7320B] text-[#FCF6E0] font-heading font-black text-sm flex items-center justify-center shrink-0">
                      {item.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-heading font-black text-sm text-[#3E1004] leading-tight">
                        {item.name}
                      </h4>
                      <p className="text-xs text-[#6E2C1B] font-medium mt-0.5">
                        {item.roleOrAffiliation || 'Pelanggan'} · {item.menuBought}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    {[1, 2, 3, 4, 5].map(star => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= item.rating
                            ? 'text-[#D97706] fill-[#D97706]'
                            : 'text-[#EAD29C] fill-[#F5E7B8]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-sm text-[#3E1004] leading-relaxed">
                  &ldquo;{item.comment}&rdquo;
                </p>

                {item.suggestion && (
                  <div className="pt-3 border-t border-[#EAD29C]/70 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#C7320B]">
                      <Lightbulb className="w-3.5 h-3.5 text-[#FF8234] shrink-0" />
                      <span>Kritik &amp; Saran Pelanggan:</span>
                    </div>
                    <p className="text-xs text-[#6E2C1B] italic leading-relaxed">
                      {item.suggestion}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#EAD29C]/60 flex items-center justify-between text-xs text-[#6E2C1B]">
                <span>{item.date}</span>
                <span className="flex items-center gap-1 font-semibold text-[#C7320B]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Ulasan Terverifikasi</span>
                </span>
              </div>
            </div>
          ))}
        </div>

        {filteredReviews.length === 0 && (
          <div className="text-center py-12 px-4 bg-[#FCF6E0] rounded-2xl border border-[#EAD29C] space-y-2">
            <p className="font-heading font-black text-[#3E1004]">
              Belum ada ulasan untuk kategori ini
            </p>
            <p className="text-xs text-[#6E2C1B]">
              Jadilah yang pertama menulis ulasan untuk kategori ini!
            </p>
          </div>
        )}
      </div>

      <ReviewModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onReviewAdded={newReviews => onReviewAdded(newReviews)}
        storeConfig={storeConfig}
      />
    </section>
  );
};
