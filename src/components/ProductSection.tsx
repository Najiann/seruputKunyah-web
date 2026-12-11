import React, { useState, useMemo, useEffect } from 'react';
import { Utensils, Coffee, LayoutGrid, Search, X } from 'lucide-react';
import { useProducts } from '../context/ProductContext';
import { ProductCategory } from '../types';
import { ProductCard } from './ProductCard';

interface ProductSectionProps {
  externalCategory?: ProductCategory;
  externalSearchQuery?: string;
  filterNonce?: number;
}

export const ProductSection: React.FC<ProductSectionProps> = ({
  externalCategory = 'all',
  externalSearchQuery = '',
  filterNonce = 0,
}) => {
  const { products } = useProducts();
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>(externalCategory);
  const [searchQuery, setSearchQuery] = useState<string>(externalSearchQuery);

  useEffect(() => {
    if (filterNonce > 0) {
      setSelectedCategory(externalCategory);
      setSearchQuery(externalSearchQuery);
    }
  }, [externalCategory, externalSearchQuery, filterNonce]);

  const activeProducts = useMemo(
    () => products.filter(p => p.isActive !== false),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeProducts.filter(p => {
      const catMatch = selectedCategory === 'all' || p.category === selectedCategory;
      const textMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [activeProducts, selectedCategory, searchQuery]);

  const categories: Array<{ id: ProductCategory; label: string; icon: React.ReactNode }> = [
    { id: 'all', label: 'Semua Menu', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'food', label: 'Makanan', icon: <Utensils className="w-4 h-4" /> },
    { id: 'drink', label: 'Minuman', icon: <Coffee className="w-4 h-4" /> },
  ];

  const gridColsClass =
    filteredProducts.length > 4
      ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2';

  return (
    <section id="menu" className="py-16 sm:py-24 bg-[#FCF6E0] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered Editorial Heading (matches reference Discover Menu) */}
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <p className="text-sm font-semibold italic text-[#C7320B]">
            Katalog Kuliner Pilihan
          </p>
          <h2 className="font-heading text-3xl sm:text-4xl font-black text-[#3E1004] tracking-tight">
            Temukan Menu Favoritmu
          </h2>
          <p className="text-sm sm:text-base text-[#6E2C1B] leading-relaxed">
            Teman terbaik untuk menemani waktu santai, belajar, dan berkumpul. Diracik hangat dengan bumbu gurih dan kesegaran es teh alami.
          </p>
        </div>

        {/* Reference-Inspired 2-Column Discovery Layout: Vertical Category Rail + Product Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Vertical Category Rail */}
          <aside className="lg:col-span-3 space-y-5">
            <div className="bg-[#FFFDF5] rounded-2xl border border-[#EAD29C] overflow-hidden">
              {categories.map((cat, idx) => {
                const count =
                  cat.id === 'all'
                    ? activeProducts.length
                    : activeProducts.filter(p => p.category === cat.id).length;
                const isActive = selectedCategory === cat.id;

                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    type="button"
                    aria-pressed={isActive}
                    className={`w-full flex items-center justify-between px-4 py-3.5 text-left transition-colors cursor-pointer ${
                      idx < categories.length - 1 ? 'border-b border-[#EAD29C]/70' : ''
                    } ${
                      isActive
                        ? 'bg-[#F5E7B8]/70 text-[#C7320B] font-extrabold'
                        : 'text-[#6E2C1B] hover:bg-[#FCF6E0] hover:text-[#C7320B] font-semibold'
                    }`}
                  >
                    <span className="flex items-center gap-3 text-sm whitespace-nowrap">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'bg-[#C7320B] text-[#FCF6E0]'
                            : 'bg-[#F5E7B8]/60 text-[#C7320B]'
                        }`}
                      >
                        {cat.icon}
                      </span>
                      <span>{cat.label}</span>
                    </span>
                    <span className="text-xs font-bold text-[#6E2C1B] tabular-nums">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Inline Menu Search inside Sidebar */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#6E2C1B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Cari menu..."
                aria-label="Cari menu di katalog"
                className="w-full pl-9 pr-9 py-2.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-xl text-xs sm:text-sm text-[#3E1004] placeholder:text-[#6E2C1B]/60 focus:outline-none focus:border-[#FF8234]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E2C1B] hover:text-[#C7320B] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Clean Editorial Tip */}
            <div className="p-4 rounded-2xl bg-[#F5E7B8]/55 border border-[#EAD29C] space-y-1">
              <p className="text-xs font-extrabold text-[#C7320B]">
                Tips Santai
              </p>
              <p className="text-xs text-[#6E2C1B] leading-relaxed">
                Pesan makaroni kering &amp; basah bareng es teh lemon untuk perpaduan gurih pedas dan asam manis yang paling segar.
              </p>
            </div>
          </aside>

          {/* Right Product Showcase Grid */}
          <div className="lg:col-span-9">
            {filteredProducts.length > 0 ? (
              <div className={`grid ${gridColsClass} gap-6`}>
                {filteredProducts.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl p-10 text-center space-y-3">
                <p className="font-heading font-black text-lg text-[#3E1004]">
                  Menu tidak ditemukan
                </p>
                <p className="text-sm text-[#6E2C1B]">
                  Tidak ada menu yang cocok dengan kata kunci &ldquo;{searchQuery}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="px-5 py-2.5 bg-[#C7320B] hover:bg-[#A12606] text-[#FCF6E0] text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Tampilkan Semua Menu
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
