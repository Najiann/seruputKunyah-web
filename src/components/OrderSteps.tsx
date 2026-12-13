import React from 'react';
import { ShoppingBag, CheckCircle, Send, CheckSquare } from 'lucide-react';

export const OrderSteps: React.FC = () => {
  const steps = [
    {
      step: '01',
      title: 'Pilih Menu',
      description:
        'Pilih camilan makaroni favoritmu (basah/kering) dan minuman es teh pelepas dahaga.',
      icon: <CheckSquare className="w-5 h-5 text-[#FCF6E0]" />,
    },
    {
      step: '02',
      title: 'Masuk Keranjang',
      description:
        'Tentukan jumlah porsi dan varian rasa atau tingkat manis sesuai seleramu.',
      icon: <ShoppingBag className="w-5 h-5 text-[#FCF6E0]" />,
    },
    {
      step: '03',
      title: 'Cek Total Sementara',
      description:
        'Buka keranjang untuk meninjau rincian pesanan dan mengisi catatan tambahan jika ada.',
      icon: <CheckCircle className="w-5 h-5 text-[#FCF6E0]" />,
    },
    {
      step: '04',
      title: 'Kirim via WhatsApp',
      description:
        'Klik checkout untuk meneruskan ringkasan pesanan ke WhatsApp admin guna konfirmasi.',
      icon: <Send className="w-5 h-5 text-[#FCF6E0]" />,
    },
  ];

  return (
    <section
      id="cara-pesan"
      className="py-16 sm:py-24 bg-[#FCF6E0] border-t border-[#EAD29C]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <p className="text-sm font-semibold italic text-[#C7320B]">
            Alur Praktis Tanpa Ribet
          </p>
          <h2 className="font-heading text-3xl sm:text-4xl font-black text-[#3E1004] tracking-tight">
            Pesan Favoritmu dengan Mudah
          </h2>
          <p className="text-sm text-[#6E2C1B]">
            Proses pemesanan cepat dan langsung terhubung dengan tim SERUPUT &amp; KUNYAH.
          </p>
        </div>

        {/* 4 Steps Editorial Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map(item => (
            <div
              key={item.step}
              className="bg-[#FFFDF5] rounded-2xl border border-[#EAD29C] overflow-hidden flex flex-col justify-between hover:border-[#FF8234] transition-colors"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-5">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      background: 'linear-gradient(135deg, #C7320B 0%, #FF8234 100%)',
                    }}
                  >
                    {item.icon}
                  </div>
                  <span className="font-heading text-3xl font-black text-[#C7320B]/25 tabular-nums">
                    {item.step}
                  </span>
                </div>

                <h3 className="font-heading font-black text-lg text-[#3E1004] mb-2">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#6E2C1B] leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="px-6 py-3 bg-[#F5E7B8]/45 border-t border-[#EAD29C]/70 text-xs font-bold text-[#C7320B]">
                Langkah {item.step}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-10 max-w-2xl mx-auto text-center text-xs text-[#6E2C1B] leading-relaxed">
          <strong className="text-[#3E1004]">Catatan:</strong> Ketersediaan stok bahan harian, kesepakatan titik antar (COD area kampus), serta metode pembayaran (QRIS/Tunai) akan dikonfirmasi oleh admin melalui chat WhatsApp.
        </p>
      </div>
    </section>
  );
};
