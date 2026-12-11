import React, { useState, useEffect } from 'react';
import { ShoppingBag, Menu, X } from 'lucide-react';
import { Logo } from './Logo';
import { useCart } from '../context/CartContext';
import { BUNDLES_ENABLED } from '../data/products';

interface NavbarProps {
  onOpenConfig?: () => void;
  onOpenVueGuide?: () => void;
}

export const Navbar: React.FC<NavbarProps> = () => {
  const { totalItems, openCart } = useCart();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Beranda', href: '#hero' },
    { label: 'Menu', href: '#menu' },
    ...(BUNDLES_ENABLED ? [{ label: 'Paket Kombo', href: '#paket' }] : []),
    { label: 'Tentang', href: '#tentang' },
    { label: 'Ulasan', href: '#ulasan' },
    { label: 'Kontak', href: '#kontak' },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-200 ${
        isScrolled
          ? 'bg-[#A12606]/95 backdrop-blur-md shadow-md border-b border-[#FF8234]/25 py-3'
          : 'bg-transparent py-4 sm:py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a href="#hero" className="flex items-center focus:outline-none shrink-0 whitespace-nowrap">
          <Logo size="md" variant="horizontal" tone="light" hideSubtext />
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-bold text-[#FCF6E0]/90">
          {navLinks.map(link => (
            <a
              key={link.label}
              href={link.href}
              className="relative hover:text-[#F5E7B8] transition-colors py-1 group whitespace-nowrap shrink-0"
            >
              {link.label}
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#FF8234] transition-all duration-200 group-hover:w-full" />
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary Action (Shopping Bag / Keranjang) + Mobile Drawer Button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={openCart}
            type="button"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-[#3E1004] bg-[#FCF6E0] hover:bg-[#F5E7B8] rounded-xl transition-all duration-200 active:scale-95 border border-[#EAD29C] shadow-xs cursor-pointer whitespace-nowrap shrink-0"
            aria-label={`Keranjang belanja, ${totalItems} item`}
          >
            <ShoppingBag className="w-4 h-4 text-[#C7320B]" />
            <span className="font-extrabold text-xs sm:text-sm text-[#C7320B]">
              Keranjang
            </span>
            {totalItems > 0 && (
              <span className="bg-[#C7320B] text-[#FCF6E0] text-[11px] font-black min-w-[20px] h-5 px-1.5 rounded-md flex items-center justify-center tabular-nums">
                {totalItems}
              </span>
            )}
          </button>

          <button
            onClick={() => setMobileMenuOpen(prev => !prev)}
            type="button"
            className="lg:hidden p-2 text-[#FCF6E0] hover:bg-[#FCF6E0]/15 rounded-xl transition-colors cursor-pointer"
            aria-label="Menu navigasi"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#A12606] border-b border-[#FF8234]/30 px-5 py-4 space-y-3 shadow-xl">
          <div className="flex flex-col space-y-1 pt-1 pb-2">
            {navLinks.map(link => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 text-sm font-bold text-[#FCF6E0] hover:bg-[#C7320B] rounded-xl transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="pt-2 border-t border-[#FCF6E0]/20">
            <a
              href="#menu"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-center py-2.5 text-sm font-extrabold text-[#3E1004] bg-[#FCF6E0] hover:bg-[#F5E7B8] rounded-xl transition-colors"
            >
              Lihat Menu Pilihan
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
