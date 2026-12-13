import React, { useState } from 'react';
import { Lock, Mail, User, ArrowLeft, AlertCircle, ShieldCheck, Database } from 'lucide-react';
import { useAdminAuth } from './AdminAuthContext';
import { UserRole } from '../../types';
import { Logo } from '../Logo';

interface AdminLoginViewProps {
  onBackToStore: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onBackToStore }) => {
  const { isSupabaseMode, loginWithSupabase, loginLocalSandbox } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localName, setLocalName] = useState('Admin Utama');
  const [localRole, setLocalRole] = useState<UserRole>('admin');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSupabaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await loginWithSupabase(email, password);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLocalLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!localName.trim()) {
      setErrorMsg('Nama petugas wajib diisi.');
      return;
    }
    loginLocalSandbox(localName, localRole);
  };

  return (
    <div className="min-h-screen bg-[#FCF6E0] text-[#3E1004] flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-4xl w-full bg-[#FFFDF5] border border-[#EAD29C] rounded-3xl overflow-hidden shadow-xl grid grid-cols-1 lg:grid-cols-12">
        {/* Left Signature Terracotta Brand Panel (Matches Storefront Hero) */}
        <div
          className="lg:col-span-5 p-7 sm:p-9 flex flex-col justify-between text-[#FCF6E0]"
          style={{
            background:
              'radial-gradient(circle at 82% 24%, #FF8234 0%, #C7320B 52%, #A12606 100%)',
          }}
        >
          <div className="space-y-6">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-2 text-xs font-bold text-[#F5E7B8] hover:text-[#FCF6E0] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Website Toko</span>
            </button>

            <div className="pt-2 space-y-4">
              <Logo size="md" variant="horizontal" tone="light" hideSubtext />
              <div className="space-y-2">
                <p className="text-xs font-semibold italic text-[#F5E7B8]">
                  Sistem Operasional &amp; Kasir
                </p>
                <h1
                  className="font-heading text-2xl sm:text-3xl font-black text-[#FCF6E0] leading-tight"
                  style={{ textWrap: 'balance' }}
                >
                  Portal Admin &amp; Kasir POS
                </h1>
                <p className="text-xs sm:text-sm text-[#FCF6E0]/90 leading-relaxed">
                  Kelola katalog menu, foto produk, stok inventori harian, transaksi POS, ulasan pelanggan, serta laporan omzet secara real-time.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-8 mt-8 border-t border-[#FCF6E0]/20 text-xs text-[#F5E7B8] space-y-1">
            <p className="font-bold text-[#FCF6E0]">SERUPUT &amp; KUNYAH</p>
            <p>Akses terlindungi peran admin &amp; kasir</p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center space-y-6">
          <div className="space-y-1">
            <h2 className="font-heading text-xl sm:text-2xl font-black text-[#3E1004]">
              Masuk ke Ruang Kerja
            </h2>
            <p className="text-xs text-[#6E2C1B]">
              {isSupabaseMode
                ? 'Gunakan email dan kata sandi akun staf yang terdaftar.'
                : 'Pilih profil sesi lokal untuk mencoba fitur Admin atau Kasir POS.'}
            </p>
          </div>

          {!isSupabaseMode && (
            <div className="p-3.5 rounded-2xl bg-[#FCF6E0] border border-[#EAD29C] text-xs text-[#6E2C1B] space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[#C7320B]">
                <Database className="w-4 h-4 shrink-0" />
                <span>Mode Penyimpanan Lokal (Supabase Belum Dihubungkan)</span>
              </div>
              <p className="leading-relaxed">
                Isi <code className="font-mono text-[11px] bg-[#FFFDF5] px-1 py-0.5 rounded border border-[#EAD29C]">VITE_SUPABASE_URL</code> dan{' '}
                <code className="font-mono text-[11px] bg-[#FFFDF5] px-1 py-0.5 rounded border border-[#EAD29C]">VITE_SUPABASE_ANON_KEY</code> di environment untuk mengaktifkan Supabase Auth &amp; PostgreSQL secara live.
              </p>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/30 text-xs font-semibold text-[#DC2626] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isSupabaseMode ? (
            <form onSubmit={handleSupabaseLogin} className="space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-bold text-[#3E1004] mb-1.5">
                  Email Petugas
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6E2C1B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@seruputkunyah.id"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FCF6E0] border border-[#EAD29C] rounded-xl text-[#3E1004] focus:outline-none focus:border-[#FF8234]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-bold text-[#3E1004] mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6E2C1B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FCF6E0] border border-[#EAD29C] rounded-xl text-[#3E1004] focus:outline-none focus:border-[#FF8234]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 bg-[#C7320B] hover:bg-[#A12606] disabled:opacity-60 text-[#FCF6E0] text-sm font-extrabold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isSubmitting ? 'Memeriksa Sesi...' : 'Masuk ke Dashboard'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleLocalLogin} className="space-y-4">
              <div>
                <label htmlFor="sandbox-name" className="block text-xs font-bold text-[#3E1004] mb-1.5">
                  Nama Petugas (Profil Sesi)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#6E2C1B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="sandbox-name"
                    type="text"
                    required
                    value={localName}
                    onChange={(e) => setLocalName(e.target.value)}
                    placeholder="Contoh: Jihan (Owner)"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FCF6E0] border border-[#EAD29C] rounded-xl text-[#3E1004] focus:outline-none focus:border-[#FF8234]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold text-[#3E1004] mb-1.5">
                  Pilih Role Operasional (<code className="font-mono text-[11px]">profiles.role</code>)
                </span>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#F5E7B8]/70 rounded-xl border border-[#EAD29C]">
                  <button
                    type="button"
                    onClick={() => {
                      setLocalRole('admin');
                      if (localName === 'Kasir Booth') setLocalName('Admin Utama');
                    }}
                    className={`py-2 px-3 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      localRole === 'admin'
                        ? 'bg-[#C7320B] text-[#FCF6E0] shadow-xs'
                        : 'text-[#6E2C1B] hover:text-[#C7320B]'
                    }`}
                  >
                    Admin (Akses Penuh)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLocalRole('cashier');
                      if (localName === 'Admin Utama') setLocalName('Kasir Booth');
                    }}
                    className={`py-2 px-3 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      localRole === 'cashier'
                        ? 'bg-[#C7320B] text-[#FCF6E0] shadow-xs'
                        : 'text-[#6E2C1B] hover:text-[#C7320B]'
                    }`}
                  >
                    Kasir (Operasi POS)
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-4 bg-[#C7320B] hover:bg-[#A12606] text-[#FCF6E0] text-sm font-extrabold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Buka Panel {localRole === 'admin' ? 'Admin' : 'Kasir POS'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
