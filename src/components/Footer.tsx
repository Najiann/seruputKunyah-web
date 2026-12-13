import React from 'react';
import { Logo } from './Logo';
import { MessageCircle, Instagram, Heart, ArrowUp } from 'lucide-react';
import { StoreConfig } from '../types';
import { BUNDLES_ENABLED } from '../data/products';

interface FooterProps {
  storeConfig: StoreConfig;
  onTriggerSecretDev?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ storeConfig, onTriggerSecretDev }) => {
  const [clickCount, setClickCount] = React.useState(0);
  const clickTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const handleCopyrightClick = () => {
    if (!onTriggerSecretDev) return;
    setClickCount(prev => {
      const next = prev + 1;
      if (next >= 5) {
        onTriggerSecretDev();
        return 0;
      }
      return next;
    });

    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
    }
    clickTimeoutRef.current = setTimeout(() => {
      setClickCount(0);
    }, 2500);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navLinks = [
    { label: 'Beranda', href: '#hero' },
    { label: 'Menu Makanan & Minuman', href: '#menu' },
    ...(BUNDLES_ENABLED ? [{ label: 'Paket Kombo', href: '#paket' }] : []),
    { label: 'Tentang Usaha', href: '#tentang' },
    { label: 'Cara Pemesanan', href: '#cara-pesan' },
    { label: 'Ulasan & Suara Pelanggan', href: '#ulasan' },
    { label: 'Kontak Admin', href: '#kontak' },
  ];

  return (
    <footer
      className="text-[#FCF6E0] pt-14 pb-10 border-t border-[#FF8234]/30"
      style={{
        background: 'linear-gradient(155deg, #A12606 0%, #8F2205 65%, #A12606 100%)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 pb-12 border-b border-[#FCF6E0]/20">
          {/* Brand Info & Tagline */}
          <div className="md:col-span-5 space-y-4">
            <Logo size="md" variant="horizontal" tone="light" />

            <p className="text-xs sm:text-sm text-[#F5E7B8] max-w-sm leading-relaxed">
              Usaha kuliner mahasiswa yang menyajikan camilan makaroni gurih renyah dan minuman es teh segar berkualitas dengan harga bersahabat.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <a
                href={`https://wa.me/${storeConfig.whatsappNumber.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-[#FCF6E0] text-[#C7320B] hover:bg-[#FF8234] hover:text-[#3E1004] flex items-center justify-center transition-colors shadow-xs"
                aria-label="WhatsApp SERUPUT & KUNYAH"
              >
                <MessageCircle className="w-4 h-4" />
              </a>

              <a
                href={storeConfig.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-[#FCF6E0] text-[#C7320B] hover:bg-[#FF8234] hover:text-[#3E1004] flex items-center justify-center transition-colors shadow-xs"
                aria-label="Instagram SERUPUT & KUNYAH"
              >
                <Instagram className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Navigation Links */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="font-heading font-black text-sm tracking-wide text-[#FCF6E0]">
              Navigasi Halaman
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              {navLinks.map(link => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-[#F5E7B8] hover:text-[#FCF6E0] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Notes & Student Entrepreneurship project */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-heading font-black text-sm tracking-wide text-[#FCF6E0]">
              Kewirausahaan Mahasiswa
            </h4>
            <p className="text-xs text-[#F5E7B8] leading-relaxed">
              Proyek rintisan kuliner digital kampus. Pengolahan home-based dengan standar kebersihan terjaga.
            </p>
            <div className="pt-2">
              <button
                onClick={scrollToTop}
                type="button"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FF8234] hover:bg-[#e86e22] text-[#3E1004] text-xs font-extrabold rounded-xl transition-colors cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span>Kembali ke Atas</span>
              </button>
            </div>
          </div>
        </div>

        {/* Copyright (preserves secret 5-tap trigger) */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-[#F5E7B8] gap-3 mt-2">
          <p
            onClick={handleCopyrightClick}
            className="cursor-default select-none transition-colors"
            title=""
          >
            &copy; {new Date().getFullYear()} <strong className="text-[#FCF6E0]">SERUPUT &amp; KUNYAH</strong>. All rights reserved.
          </p>

          <p className="flex items-center gap-1 select-none">
            <span>Dibuat dengan</span>
            <Heart className="w-3.5 h-3.5 text-[#FF8234] fill-[#FF8234]" />
            <span>untuk Tugas Matkul Kewirausahaan</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
