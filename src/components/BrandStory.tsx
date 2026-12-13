import React from 'react';
import { GraduationCap, UtensilsCrossed } from 'lucide-react';
import { Logo } from './Logo';

export const BrandStory: React.FC = () => {
  return (
    <section
      id="tentang"
      className="py-16 sm:py-24 bg-[#FFFDF5] relative overflow-hidden border-t border-[#EAD29C]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Signature Terracotta Brand Showcase Panel */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div
              className="relative p-8 sm:p-10 rounded-3xl text-center max-w-sm w-full shadow-lg text-[#FCF6E0]"
              style={{
                background:
                  'radial-gradient(circle at 80% 20%, #FF8234 0%, #C7320B 55%, #A12606 100%)',
              }}
            >
              <div className="mb-5 inline-flex flex-col items-center">
                <Logo size="xl" variant="mark-only" />
                <span className="font-heading font-black tracking-tight text-[#FCF6E0] text-2xl sm:text-3xl leading-tight mt-4">
                  SERUPUT &amp; KUNYAH
                </span>
                <span className="text-xs font-semibold italic text-[#F5E7B8] mt-1">
                  Seruput Segar, Kunyah Lezat
                </span>
              </div>
              <div className="pt-4 border-t border-[#FCF6E0]/25 space-y-1">
                <p className="text-xs font-extrabold text-[#FCF6E0] tracking-wide">
                  Inisiatif Kuliner Mahasiswa
                </p>
                <p className="text-xs text-[#F5E7B8]">
                  Kewirausahaan Digital · Home-Based · Kampus
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Story Narrative */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <p className="text-sm font-semibold italic text-[#C7320B]">
                Cerita di Balik Rasa
              </p>
              <h2
                className="font-heading text-3xl sm:text-4xl font-black text-[#3E1004] tracking-tight leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Camilan Favorit,{' '}
                <span className="text-[#C7320B]">Teman Setiap Momen</span>
              </h2>
            </div>

            <p className="text-base text-[#6E2C1B] leading-relaxed">
              <strong className="text-[#3E1004]">SERUPUT &amp; KUNYAH</strong> lahir dari ide sederhana di sela-sela obrolan kuliah:
              menghadirkan teman ngemil yang renyah gurih sekaligus pelepas dahaga yang manis segar tanpa harus menguras kantong mahasiswa.
            </p>

            <p className="text-base text-[#6E2C1B] leading-relaxed">
              Dikembangkan oleh mahasiswa melalui program Kewirausahaan Digital, kami memproduksi makaroni basah dan makaroni kering secara <em>home-based</em> dengan racikan bumbu rempah yang higienis dan nikmat. Ditambah seduhan es teh manis dan lemon tea dingin, setiap suapan dan seruputan pas untuk menemani kamu saat nugas tugas akhir, istirahat kelas, maupun kumpul santai di kosan.
            </p>

            {/* Pillar highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-[#EAD29C]">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-[#C7320B] text-[#FCF6E0] shrink-0 mt-0.5">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-heading font-black text-sm text-[#3E1004]">
                    Karya Usaha Mahasiswa
                  </h4>
                  <p className="text-xs text-[#6E2C1B] mt-1 leading-relaxed">
                    Dikelola langsung oleh mahasiswa dengan semangat wirausaha mandiri dan kreatif.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-[#FF8234] text-[#3E1004] shrink-0 mt-0.5">
                  <UtensilsCrossed className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-heading font-black text-sm text-[#3E1004]">
                    Home-Made &amp; Higienis
                  </h4>
                  <p className="text-xs text-[#6E2C1B] mt-1 leading-relaxed">
                    Produksi skala rumahan yang mengutamakan kebersihan bahan dan cita rasa otentik.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
