import React, { useState } from 'react';
import { Search, Star, Plus, Check, LayoutGrid } from 'lucide-react';
import { useProducts } from '../context/ProductContext';
import { useCart } from '../context/CartContext';
import { Product, ProductCategory } from '../types';
import { formatRupiah } from '../utils/currency';
import heroShowcaseImg from '../assets/images/hero_delivery_showcase_v2_1797186321052.jpg';

interface HeroSectionProps {
  onOrderNow: () => void;
  onSearchFilter?: (category: ProductCategory, query: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onOrderNow, onSearchFilter }) => {
  const { products } = useProducts();
  const { addToCart } = useCart();

  const [selectedCat, setSelectedCat] = useState<ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [addedHeroId, setAddedHeroId] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const featuredMiniProducts = products.filter(p => p.isActive !== false).slice(0, 3);

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearchFilter) {
      onSearchFilter(selectedCat, searchQuery.trim());
    }
    const menuEl = document.getElementById('menu');
    if (menuEl) {
      menuEl.scrollIntoView({ behavior: 'smooth' });
    } else {
      onOrderNow();
    }
  };

  const handleQuickAddMini = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    const defaultVariant = product.spicyOptions
      ? product.spicyOptions[1] || product.spicyOptions[0]
      : '';
    addToCart(product, 1, defaultVariant);
    setAddedHeroId(product.id);
    setTimeout(() => setAddedHeroId(prev => (prev === product.id ? null : prev)), 1100);
  };

  const handleMiniCardClick = (product: Product) => {
    if (onSearchFilter) {
      onSearchFilter(product.category, '');
    }
    const menuEl = document.getElementById('menu');
    if (menuEl) {
      menuEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="hero"
      className="relative pt-28 pb-16 sm:pt-32 sm:pb-20 overflow-hidden text-[#FCF6E0]"
      style={{
        background:
          'radial-gradient(circle at 76% 42%, #FF8234 0%, #C7320B 48%, #A12606 100%)',
      }}
    >
      {/* Subtle decorative peeking snack accent on ultra-wide screens (matches editorial left-edge food crop) */}
      <div
        className="hidden 2xl:block absolute -left-24 top-1/2 -translate-y-1/2 w-52 h-52 rounded-full overflow-hidden border-4 border-[#F5E7B8]/30 shadow-2xl pointer-events-none opacity-95"
        aria-hidden="true"
      >
        <img
          src="/images/makaroni-basah.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Column: Editorial Headline, Search Filter Bar & Mini Showcase Strip */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <p className="text-sm sm:text-base font-semibold italic text-[#F5E7B8] tracking-wide">
              Camilan Mahasiswa · Seruput Segar, Kunyah Lezat
            </p>

            <h1
              className="font-heading font-black text-[#FCF6E0] tracking-tight leading-[1.08] max-w-xl mx-auto lg:mx-0"
              style={{
                fontSize: 'clamp(2.35rem, 4.3vw, 3.85rem)',
                textWrap: 'balance',
              }}
            >
              Teman Ngemil,{' '}
              <span className="text-[#F5E7B8]">Teman Seruput!</span>
            </h1>

            <p className="text-sm sm:text-base text-[#FCF6E0]/90 max-w-xl mx-auto lg:mx-0 leading-relaxed font-normal">
              Temukan camilan makaroni favorit dan minuman segar yang pas menemani harimu.
              Renyah gurihnya makaroni dipadukan manis segarnya es teh, siap nemenin waktu santai, nugas, dan nongkrong bareng.
            </p>

            {/* Quick Category & Menu Search Bar */}
            <form
              onSubmit={handleHeroSearchSubmit}
              className="max-w-xl mx-auto lg:mx-0 bg-[#FFFDF5] rounded-xl p-1.5 shadow-lg border border-[#EAD29C] flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5"
            >
              <div className="relative flex items-center sm:w-44 shrink-0 border-b sm:border-b-0 sm:border-r border-[#EAD29C] px-2.5 py-2 sm:py-1.5">
                <LayoutGrid className="w-4 h-4 text-[#C7320B] shrink-0 mr-2" />
                <select
                  aria-label="Filter kategori menu"
                  value={selectedCat}
                  onChange={e => setSelectedCat(e.target.value as ProductCategory)}
                  className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#3E1004] focus:outline-none cursor-pointer"
                >
                  <option value="all">Semua Menu</option>
                  <option value="food">Makanan</option>
                  <option value="drink">Minuman</option>
                </select>
              </div>

              <div className="relative flex-1 flex items-center px-2.5 py-1.5">
                <Search className="w-4 h-4 text-[#6E2C1B] shrink-0 mr-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Cari makaroni atau es teh..."
                  aria-label="Cari menu"
                  className="w-full bg-transparent text-xs sm:text-sm text-[#3E1004] placeholder:text-[#6E2C1B]/65 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 bg-[#FF8234] hover:bg-[#e86e22] text-[#3E1004] font-extrabold text-xs sm:text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
              >
                Cek Menu
              </button>
            </form>

            {/* Clean Highlight Line */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1.5 text-xs sm:text-sm text-[#F5E7B8] font-semibold">
              <span className="font-heading font-black text-[#FCF6E0] text-sm sm:text-base">
                Racikan Fresh Setiap Hari
              </span>
              <span aria-hidden="true" className="text-[#FF8234]">
                ·
              </span>
              <span>Bumbu Gurih Pilihan</span>
              <span aria-hidden="true" className="text-[#FF8234]">
                ·
              </span>
              <span>Mulai Rp4.000</span>
            </div>

            {/* Featured Mini Menu Cards Row (Overlapping circular dish avatar + price, matching reference) */}
            {featuredMiniProducts.length > 0 && (
              <div className="pt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto lg:mx-0">
                {featuredMiniProducts.map(item => {
                  const isAdded = addedHeroId === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleMiniCardClick(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleMiniCardClick(item);
                        }
                      }}
                      className="group relative bg-[#FFFDF5] text-[#3E1004] rounded-2xl p-3.5 pt-8 mt-5 sm:mt-4 shadow-md border border-[#EAD29C] hover:border-[#FF8234] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer text-left"
                    >
                      {/* Circular floating product thumb */}
                      <div className="absolute -top-6 left-3.5 w-14 h-14 rounded-full overflow-hidden border-[3px] border-[#FCF6E0] shadow-md bg-[#F5E7B8]">
                        <img
                          src={item.image}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>

                      {/* Quick Add Mini Button */}
                      <button
                        type="button"
                        onClick={e => handleQuickAddMini(e, item)}
                        aria-label={`Tambah ${item.name} ke keranjang`}
                        className={`absolute top-2.5 right-2.5 w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                          isAdded
                            ? 'bg-[#16A34A] text-white'
                            : 'bg-[#F5E7B8] hover:bg-[#C7320B] text-[#C7320B] hover:text-[#FCF6E0]'
                        }`}
                      >
                        {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </button>

                      {/* 5 Stars */}
                      <div className="flex items-center gap-0.5 mb-1 mt-1" aria-label="Rating 5 dari 5">
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star
                            key={star}
                            className="w-3 h-3 text-[#D97706] fill-[#D97706]"
                          />
                        ))}
                      </div>

                      <p className="font-heading font-black text-xs sm:text-sm text-[#3E1004] truncate">
                        {item.name}
                      </p>
                      <p className="font-heading font-black text-sm text-[#C7320B] mt-0.5 tabular-nums">
                        {formatRupiah(item.price)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Seamless Editorial Culinary Delivery Showcase */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            <div className="relative w-full max-w-lg mx-auto">
              <img
                src={heroImgFailed ? '/images/hero.jpg' : heroShowcaseImg}
                onError={() => setHeroImgFailed(true)}
                alt="Skuter pengantaran camilan makaroni gurih dan es teh segar SERUPUT & KUNYAH"
                referrerPolicy="no-referrer"
                loading="eager"
                className="w-full h-auto rounded-3xl object-cover shadow-2xl border-2 border-[#FCF6E0]/25"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
