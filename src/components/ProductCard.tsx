import React, { useState } from 'react';
import { Plus, Check, Star } from 'lucide-react';
import { Product } from '../types';
import { formatRupiah } from '../utils/currency';
import { useCart } from '../context/CartContext';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const [selectedVariant, setSelectedVariant] = useState<string>(
    product.spicyOptions ? product.spicyOptions[1] || product.spicyOptions[0] : ''
  );
  const [isAdded, setIsAdded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [product.image]);

  const handleAdd = () => {
    addToCart(product, 1, selectedVariant);
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
    }, 1200);
  };

  return (
    <article className="group bg-[#FFFDF5] rounded-2xl border border-[#EAD29C] overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 hover:border-[#FF8234] transition-all duration-200 flex flex-col h-full">
      {/* Product Image Frame (Clean image-first presentation with max 1 quiet badge) */}
      <div className="relative aspect-4/3 overflow-hidden bg-[#F5E7B8]/50 flex items-center justify-center">
        {product.image && !imgFailed ? (
          <img
            src={product.image}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
            width={400}
            height={300}
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#F5E7B8] to-[#EAD29C] flex flex-col items-center justify-center p-4 text-center">
            <span className="font-heading font-black text-3xl text-[#C7320B]">
              {product.name.slice(0, 1)}
            </span>
            <span className="text-xs font-bold text-[#6E2C1B] mt-1">{product.name}</span>
          </div>
        )}

        {product.badge && (
          <span className="absolute top-3 right-3 bg-[#C7320B] text-[#FCF6E0] text-[11px] font-bold px-2.5 py-1 rounded-md shadow-xs">
            {product.badge}
          </span>
        )}
      </div>

      {/* Content Area */}
      <div className="p-5 flex flex-col flex-1 justify-between">
        <div className="space-y-2.5">
          {/* Unboxed Metadata Row (Zero-pill discipline) */}
          <div className="flex items-center justify-between text-xs text-[#6E2C1B] font-semibold">
            <span>{product.categoryLabel}</span>
            <span className="inline-flex items-center gap-1 text-[#D97706] font-bold">
              <Star className="w-3.5 h-3.5 fill-[#D97706]" />
              <span className="text-[#3E1004] tabular-nums">5.0</span>
            </span>
          </div>

          {/* Product Title & Price */}
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-heading text-lg sm:text-xl font-black text-[#3E1004] group-hover:text-[#C7320B] transition-colors leading-snug">
              {product.name}
            </h3>
            <span className="font-heading font-black text-lg text-[#C7320B] whitespace-nowrap tabular-nums">
              {formatRupiah(product.price)}
            </span>
          </div>

          {/* Description */}
          <p className="text-sm text-[#6E2C1B] line-clamp-2 leading-relaxed font-normal">
            {product.description}
          </p>

          {/* Option/Variant Selector if applicable */}
          {product.spicyOptions && product.spicyOptions.length > 0 && (
            <div className="pt-1">
              <label
                htmlFor={`variant-${product.id}`}
                className="block text-[11px] font-bold text-[#6E2C1B] mb-1"
              >
                {product.category === 'food' ? 'Pilihan Tingkat Rasa' : 'Tingkat Manis'}
              </label>
              <select
                id={`variant-${product.id}`}
                value={selectedVariant}
                onChange={e => setSelectedVariant(e.target.value)}
                className="w-full text-xs font-semibold py-2 px-3 bg-[#FCF6E0] border border-[#EAD29C] rounded-lg text-[#3E1004] focus:outline-none focus:border-[#FF8234] cursor-pointer"
              >
                {product.spicyOptions.map(opt => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="pt-5 mt-auto">
          <button
            onClick={handleAdd}
            type="button"
            className={`w-full py-2.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer active:scale-95 ${
              isAdded
                ? 'bg-[#FF8234] text-[#3E1004]'
                : 'bg-[#C7320B] hover:bg-[#A12606] text-[#FCF6E0]'
            }`}
          >
            {isAdded ? (
              <>
                <Check className="w-4 h-4" />
                <span>Berhasil Ditambahkan</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Tambah ke Keranjang</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
