import React from 'react';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { StoreConfig } from '../types';

interface FloatingControlsProps {
  storeConfig: StoreConfig;
}

export const FloatingControls: React.FC<FloatingControlsProps> = ({ storeConfig }) => {
  const { totalItems, openCart, toastMessage } = useCart();

  const waUrl = `https://wa.me/${storeConfig.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    'Halo admin SERUPUT & KUNYAH! Saya mau tanya-tanya tentang menu makaroni dan es teh hari ini...'
  )}`;

  return (
    <>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-[#A12606] text-[#FCF6E0] px-5 py-3 rounded-2xl shadow-xl border border-[#FF8234] flex items-center gap-3 text-xs sm:text-sm font-bold">
          <span>{toastMessage}</span>
          <button
            onClick={openCart}
            type="button"
            className="px-2.5 py-1 bg-[#FF8234] text-[#3E1004] rounded-lg hover:bg-[#e86e22] text-xs font-extrabold cursor-pointer whitespace-nowrap"
          >
            Buka Keranjang
          </button>
        </div>
      )}

      {/* Floating Action Buttons */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-3 items-end">
        {totalItems > 0 && (
          <button
            onClick={openCart}
            type="button"
            className="md:hidden flex items-center gap-2 bg-[#C7320B] text-[#FCF6E0] py-3 px-4 rounded-full shadow-lg border-2 border-[#FCF6E0] hover:scale-105 active:scale-95 transition-transform duration-200 cursor-pointer"
            aria-label="Buka keranjang belanja"
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="text-xs font-black tabular-nums">{totalItems} Item</span>
          </button>
        )}

        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative flex items-center justify-center w-14 h-14 bg-[#FF8234] hover:bg-[#C7320B] text-[#3E1004] hover:text-[#FCF6E0] rounded-full shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 active:scale-95 border-2 border-[#FCF6E0]"
          aria-label="Hubungi WhatsApp SERUPUT & KUNYAH"
        >
          <MessageCircle className="w-6 h-6" />

          <span className="absolute right-16 bg-[#3E1004] text-[#FCF6E0] text-xs font-bold py-1.5 px-3 rounded-xl shadow-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none hidden sm:block">
            Chat WhatsApp
          </span>
        </a>
      </div>
    </>
  );
};
