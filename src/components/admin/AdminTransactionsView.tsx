import React, { useMemo, useState } from 'react';
import {
  Search,
  Eye,
  X,
  AlertCircle,
  RotateCcw,
  Pencil,
  Plus,
  Trash2,
  Check,
  Copy,
  Database,
} from 'lucide-react';
import {
  AdminProduct,
  AdminTransactionItemInput,
  PaymentMethod,
  PaymentStatus,
  TransactionRecord,
  TransactionStatus,
} from '../../types';
import { useAdminAuth } from './AdminAuthContext';
import {
  cancelOrRefundTransaction,
  createManualTransaction,
  deleteAdminTransaction,
  isTransactionEditMigrationMissing,
  updateAdminTransaction,
} from '../../services/adminBackendService';
import { formatRupiah } from '../../utils/currency';

interface AdminTransactionsViewProps {
  transactions: TransactionRecord[];
  products: AdminProduct[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

const STATUS_LABELS: Record<TransactionStatus, { label: string; color: string }> = {
  completed: { label: 'Selesai', color: 'text-[#16A34A]' },
  cancelled: { label: 'Dibatalkan', color: 'text-[#DC2626]' },
  refunded: { label: 'Refund', color: 'text-[#D97706]' },
};

function toLocalDateTimeInput(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const AdminTransactionsView: React.FC<AdminTransactionsViewProps> = ({
  transactions,
  products,
  loading,
  onRefresh,
}) => {
  const { profile, isSupabaseMode } = useAdminAuth();
  const isAdmin = profile?.role === 'admin';
  const migrationMissing = isSupabaseMode && isTransactionEditMigrationMissing();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TransactionStatus>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);

  const [voidActionStatus, setVoidActionStatus] = useState<'cancelled' | 'refunded'>('cancelled');
  const [voidReason, setVoidReason] = useState('');
  const [isProcessingVoid, setIsProcessingVoid] = useState(false);
  const [voidError, setVoidError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Edit / Create Manual Transaction Modal State
  const [editorMode, setEditorMode] = useState<'edit' | 'create' | null>(null);
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [formMethod, setFormMethod] = useState<PaymentMethod>('qris');
  const [formPaymentStatus, setFormPaymentStatus] = useState<PaymentStatus>('paid');
  const [formStatus, setFormStatus] = useState<TransactionStatus>('completed');
  const [formCreatedAt, setFormCreatedAt] = useState<string>('');
  const [formDiscount, setFormDiscount] = useState<string>('0');
  const [formTip, setFormTip] = useState<string>('0');
  const [formNotes, setFormNotes] = useState<string>('');
  const [formItems, setFormItems] = useState<AdminTransactionItemInput[]>([]);
  const [formAdjustInventory, setFormAdjustInventory] = useState<boolean>(true);
  const [isSavingEditor, setIsSavingEditor] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  const [showSqlHint, setShowSqlHint] = useState(false);
  const [copiedSqlHint, setCopiedSqlHint] = useState(false);

  // Delete Transaction Confirmation Modal State
  const [deletingTx, setDeletingTx] = useState<TransactionRecord | null>(null);
  const [restoreInventoryOnDelete, setRestoreInventoryOnDelete] = useState<boolean>(true);
  const [isDeletingTx, setIsDeletingTx] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filteredTx = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
      if (methodFilter !== 'all' && tx.payment_method !== methodFilter) return false;
      if (
        q &&
        !tx.transaction_number.toLowerCase().includes(q) &&
        !(tx.created_by_name || '').toLowerCase().includes(q) &&
        !(tx.notes || '').toLowerCase().includes(q) &&
        !tx.items.some((it) => it.product_name_snapshot.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [transactions, statusFilter, methodFilter, searchQuery]);

  // Quick screenshot-ready totals for currently filtered completed transactions
  const quickSummary = useMemo(() => {
    const completed = filteredTx.filter((t) => t.status === 'completed');
    const sumByMethod = (m: PaymentMethod) =>
      completed.filter((t) => t.payment_method === m).reduce((s, t) => s + t.grand_total, 0);
    return {
      count: completed.length,
      cash: sumByMethod('cash'),
      qris: sumByMethod('qris'),
      transfer: sumByMethod('transfer'),
      tips: completed.reduce((s, t) => s + (t.tip_total || 0), 0),
      total: completed.reduce((s, t) => s + t.grand_total, 0),
    };
  }, [filteredTx]);

  const editorSubtotal = useMemo(
    () => formItems.reduce((sum, it) => sum + it.unit_price * it.quantity, 0),
    [formItems]
  );
  const editorDiscount = useMemo(() => {
    const num = Number.parseInt(formDiscount.replace(/[^0-9]/g, ''), 10);
    return Number.isFinite(num) && num > 0 ? Math.min(num, editorSubtotal) : 0;
  }, [formDiscount, editorSubtotal]);
  const editorTip = useMemo(() => {
    const num = Number.parseInt(formTip.replace(/[^0-9]/g, ''), 10);
    return Number.isFinite(num) && num > 0 ? num : 0;
  }, [formTip]);
  const editorGrandTotal = Math.max(0, editorSubtotal - editorDiscount + editorTip);

  const openDetailModal = (tx: TransactionRecord) => {
    setSelectedTx(tx);
    setVoidActionStatus('cancelled');
    setVoidReason('');
    setVoidError(null);
  };

  const openEditModal = (tx: TransactionRecord) => {
    setSelectedTx(null);
    setEditorMode('edit');
    setEditingTx(tx);
    setFormMethod(tx.payment_method);
    setFormPaymentStatus(tx.payment_status);
    setFormStatus(tx.status);
    setFormCreatedAt(toLocalDateTimeInput(tx.created_at));
    setFormDiscount(String(tx.discount_total || 0));
    setFormTip(String(tx.tip_total || 0));
    setFormNotes(tx.notes || '');
    setFormItems(
      tx.items.map((it) => ({
        product_id: it.product_id,
        product_name: it.product_name_snapshot,
        unit_price: it.unit_price_snapshot,
        quantity: it.quantity,
      }))
    );
    setFormAdjustInventory(true);
    setEditorError(null);
  };

  const openCreateModal = () => {
    const defaultProduct = products.find((p) => p.is_active) || products[0];
    setEditorMode('create');
    setEditingTx(null);
    setFormMethod('qris');
    setFormPaymentStatus('paid');
    setFormStatus('completed');
    setFormCreatedAt(toLocalDateTimeInput(new Date().toISOString()));
    setFormDiscount('0');
    setFormTip('0');
    setFormNotes('');
    setFormItems(
      defaultProduct
        ? [
            {
              product_id: defaultProduct.id,
              product_name: defaultProduct.name,
              unit_price: defaultProduct.price,
              quantity: 1,
            },
          ]
        : []
    );
    setFormAdjustInventory(true);
    setEditorError(null);
  };

  const addEditorItem = () => {
    const prod = products.find((p) => p.is_active) || products[0];
    if (!prod) return;
    setFormItems((prev) => [
      ...prev,
      {
        product_id: prod.id,
        product_name: prod.name,
        unit_price: prod.price,
        quantity: 1,
      },
    ]);
  };

  const updateEditorItemProduct = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    setFormItems((prev) =>
      prev.map((it, i) =>
        i === index
          ? {
              ...it,
              product_id: prod.id,
              product_name: prod.name,
              unit_price: prod.price,
            }
          : it
      )
    );
  };

  const updateEditorItemField = (index: number, field: 'quantity' | 'unit_price', val: string) => {
    const num = Number.parseInt(val.replace(/[^0-9]/g, ''), 10);
    setFormItems((prev) =>
      prev.map((it, i) =>
        i === index
          ? {
              ...it,
              [field]: Number.isFinite(num) ? num : 0,
            }
          : it
      )
    );
  };

  const removeEditorItem = (index: number) => {
    setFormItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setEditorError(null);
    setIsSavingEditor(true);

    try {
      const isoTime = formCreatedAt ? new Date(formCreatedAt).toISOString() : new Date().toISOString();
      if (editorMode === 'edit' && editingTx) {
        await updateAdminTransaction(
          {
            transaction_id: editingTx.id,
            payment_method: formMethod,
            payment_status: formPaymentStatus,
            status: formStatus,
            discount_total: editorDiscount,
            tip_total: editorTip,
            notes: formNotes,
            created_at: isoTime,
            items: formItems,
            adjust_inventory: formAdjustInventory,
          },
          profile
        );
        setBannerSuccess(`Transaksi ${editingTx.transaction_number} berhasil diperbarui di database.`);
      } else if (editorMode === 'create') {
        const created = await createManualTransaction(
          {
            items: formItems,
            payment_method: formMethod,
            payment_status: formPaymentStatus,
            discount_total: editorDiscount,
            tip_total: editorTip,
            notes: formNotes,
            created_at: isoTime,
            adjust_inventory: formAdjustInventory,
          },
          profile
        );
        setBannerSuccess(`Transaksi susulan ${created.transaction_number} berhasil dicatat ke database.`);
      }
      setEditorMode(null);
      setEditingTx(null);
      await onRefresh();
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setIsSavingEditor(false);
    }
  };

  const handleVoidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !selectedTx) return;
    setVoidError(null);
    setIsProcessingVoid(true);
    try {
      await cancelOrRefundTransaction(
        {
          transaction_id: selectedTx.id,
          new_status: voidActionStatus,
          reason: voidReason,
        },
        profile
      );
      setBannerSuccess(
        `Transaksi ${selectedTx.transaction_number} diubah ke ${voidActionStatus === 'refunded' ? 'Refund' : 'Dibatalkan'} dan stok telah dikembalikan.`
      );
      setSelectedTx(null);
      await onRefresh();
    } catch (err) {
      setVoidError(err instanceof Error ? err.message : 'Gagal memperbarui status transaksi.');
    } finally {
      setIsProcessingVoid(false);
    }
  };

  const openDeleteModal = (tx: TransactionRecord) => {
    setSelectedTx(null);
    setEditorMode(null);
    setEditingTx(null);
    setDeletingTx(tx);
    setRestoreInventoryOnDelete(tx.status === 'completed');
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!profile || !deletingTx) return;
    setDeleteError(null);
    setIsDeletingTx(true);
    try {
      await deleteAdminTransaction(
        {
          transaction_id: deletingTx.id,
          restore_inventory: restoreInventoryOnDelete,
        },
        profile
      );
      setBannerSuccess(
        `Transaksi ${deletingTx.transaction_number} berhasil dihapus permanen dari database.`
      );
      setDeletingTx(null);
      await onRefresh();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus transaksi.');
    } finally {
      setIsDeletingTx(false);
    }
  };

  const copyMigrationReminder = () => {
    const text = 'Jalankan isi file supabase/migrations/003_transaction_edits_and_tips.sql di Supabase Dashboard -> SQL Editor -> New Query -> Run.';
    void navigator.clipboard.writeText(text);
    setCopiedSqlHint(true);
    setTimeout(() => setCopiedSqlHint(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div
        className="rounded-3xl p-5 sm:p-6 text-[#FCF6E0] shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        style={{
          background: 'linear-gradient(115deg, #A12606 0%, #C7320B 58%, #FF8234 100%)',
        }}
      >
        <div>
          <p className="text-xs font-semibold italic text-[#F5E7B8]">
            Arsip Struk, Koreksi QRIS &amp; Bonus Kembalian
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-black text-[#FCF6E0] tracking-tight">
            Riwayat Transaksi
          </h1>
          <p className="text-xs text-[#FCF6E0]/90 mt-0.5">
            Edit transaksi yang salah input, catat transaksi susulan, atau tambahkan bonus kembalian agar total pas.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-[#FF8234] hover:bg-[#e86e22] text-[#3E1004] text-xs font-extrabold rounded-xl inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Input Transaksi Susulan</span>
          </button>
        )}
      </div>

      {migrationMissing && isAdmin && (
        <div className="p-4 rounded-2xl bg-[#FFFDF5] border-2 border-[#FF8234] space-y-2 text-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Database className="w-4 h-4 text-[#C7320B] shrink-0 mt-0.5" />
              <div>
                <p className="font-black text-[#3E1004]">
                  Perbarui Skema Supabase (Migrasi 003) untuk Fitur Edit &amp; Bonus Kembalian
                </p>
                <p className="text-[#6E2C1B] mt-0.5">
                  Database Supabase kamu masih memakai skema lama. Jalankan script{' '}
                  <code className="font-mono bg-[#F5E7B8] px-1 rounded">
                    supabase/migrations/003_transaction_edits_and_tips.sql
                  </code>{' '}
                  di Supabase SQL Editor agar edit transaksi &amp; kolom bonus tersimpan ke database.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowSqlHint((v) => !v)}
                className="px-3 py-1.5 bg-[#C7320B] text-[#FCF6E0] font-bold rounded-xl cursor-pointer whitespace-nowrap"
              >
                {showSqlHint ? 'Tutup Panduan' : 'Cara Update SQL'}
              </button>
            </div>
          </div>
          {showSqlHint && (
            <div className="p-3 rounded-xl bg-[#FCF6E0] border border-[#EAD29C] space-y-2">
              <ol className="list-decimal list-inside space-y-1 text-[#3E1004]">
                <li>Buka project kamu di <strong>Supabase Dashboard</strong> → menu <strong>SQL Editor</strong> → <strong>New Query</strong>.</li>
                <li>Buka file <code className="font-mono font-bold">supabase/migrations/003_transaction_edits_and_tips.sql</code> di GitHub/project ini, salin seluruh isinya, lalu klik <strong>Run</strong>.</li>
                <li>Setelah berhasil, muat ulang halaman ini — semua edit transaksi &amp; bonus kembalian langsung aktif.</li>
              </ol>
              <button
                type="button"
                onClick={copyMigrationReminder}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFDF5] border border-[#EAD29C] rounded-lg font-bold text-[#C7320B] cursor-pointer"
              >
                {copiedSqlHint ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSqlHint ? 'Tersalin!' : 'Salin Nama File SQL'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {bannerSuccess && (
        <div className="p-3.5 rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/30 text-xs font-semibold text-[#16A34A] flex items-center justify-between gap-2">
          <span>{bannerSuccess}</span>
          <button type="button" onClick={() => setBannerSuccess(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick Screenshot-Ready Reconciliation Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl p-3.5">
          <p className="text-[11px] font-semibold text-[#6E2C1B]">Total Tunai (Selesai)</p>
          <p className="font-mono tabular-nums text-base font-black text-[#3E1004] mt-0.5">
            {formatRupiah(quickSummary.cash)}
          </p>
        </div>
        <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl p-3.5">
          <p className="text-[11px] font-semibold text-[#6E2C1B]">Total QRIS (Selesai)</p>
          <p className="font-mono tabular-nums text-base font-black text-[#C7320B] mt-0.5">
            {formatRupiah(quickSummary.qris)}
          </p>
        </div>
        <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl p-3.5">
          <p className="text-[11px] font-semibold text-[#6E2C1B]">Total Transfer</p>
          <p className="font-mono tabular-nums text-base font-black text-[#3E1004] mt-0.5">
            {formatRupiah(quickSummary.transfer)}
          </p>
        </div>
        <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl p-3.5">
          <p className="text-[11px] font-semibold text-[#6E2C1B]">Bonus Kembalian</p>
          <p className="font-mono tabular-nums text-base font-black text-[#16A34A] mt-0.5">
            +{formatRupiah(quickSummary.tips)}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 bg-[#FFFDF5] border border-[#C7320B]/40 rounded-2xl p-3.5">
          <p className="text-[11px] font-bold text-[#C7320B]">Grand Total ({quickSummary.count} Trx)</p>
          <p className="font-mono tabular-nums text-base font-black text-[#C7320B] mt-0.5">
            {formatRupiah(quickSummary.total)}
          </p>
        </div>
      </div>

      <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl p-4 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6E2C1B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari no. transaksi, nama menu, kasir, atau catatan..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#FCF6E0] border border-[#EAD29C] rounded-xl text-[#3E1004] focus:outline-none focus:border-[#FF8234]"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | TransactionStatus)}
            className="px-3 py-2 text-xs font-bold bg-[#FCF6E0] border border-[#EAD29C] rounded-xl text-[#3E1004]"
          >
            <option value="all">Semua Status</option>
            <option value="completed">Selesai (completed)</option>
            <option value="cancelled">Dibatalkan (cancelled)</option>
            <option value="refunded">Refund (refunded)</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as 'all' | PaymentMethod)}
            className="px-3 py-2 text-xs font-bold bg-[#FCF6E0] border border-[#EAD29C] rounded-xl text-[#3E1004]"
          >
            <option value="all">Semua Metode</option>
            <option value="cash">Tunai (cash)</option>
            <option value="qris">QRIS</option>
            <option value="transfer">Transfer</option>
          </select>
        </div>
      </div>

      <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-[#6E2C1B]">Memuat transaksi...</div>
        ) : filteredTx.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#6E2C1B] space-y-1">
            <p className="font-bold text-[#3E1004]">Belum ada transaksi yang cocok</p>
            <p>Simpan transaksi melalui Kasir POS atau klik Input Transaksi Susulan.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5E7B8]/55 border-b border-[#EAD29C] text-[#3E1004] font-bold">
                <tr>
                  <th className="py-3 px-4">No. Transaksi</th>
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Kasir</th>
                  <th className="py-3 px-4">Item / Pesanan</th>
                  <th className="py-3 px-4">Pembayaran</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Bonus</th>
                  <th className="py-3 px-4 text-right">Grand Total</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAD29C]/60">
                {filteredTx.map((tx) => {
                  const statusMeta = STATUS_LABELS[tx.status];
                  return (
                    <tr key={tx.id} className="hover:bg-[#FCF6E0]/60 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums font-bold text-[#C7320B] whitespace-nowrap">
                        <div>{tx.transaction_number}</div>
                        {tx.notes && (
                          <div className="font-sans text-[11px] font-normal text-[#6E2C1B] truncate max-w-[180px]">
                            {tx.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#6E2C1B] whitespace-nowrap">
                        {new Date(tx.created_at).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-4 text-[#3E1004] whitespace-nowrap">
                        {tx.created_by_name || 'Kasir'}
                      </td>
                      <td className="py-3 px-4 text-[#3E1004] min-w-[170px] max-w-[250px]">
                        {tx.items.length === 0 ? (
                          <span className="text-[#6E2C1B]">—</span>
                        ) : (
                          <div className="space-y-0.5">
                            {tx.items.map((it) => (
                              <div
                                key={it.id}
                                className="flex items-baseline justify-between gap-2 text-xs"
                              >
                                <span className="font-semibold text-[#3E1004] truncate">
                                  {it.product_name_snapshot}
                                </span>
                                <span className="font-mono tabular-nums font-bold text-[#6E2C1B] shrink-0">
                                  ×{it.quantity}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 uppercase font-semibold text-[#3E1004] whitespace-nowrap">
                        {tx.payment_method} ·{' '}
                        <span className="text-[#6E2C1B]">
                          {tx.payment_status === 'paid'
                            ? 'Lunas'
                            : tx.payment_status === 'refunded'
                            ? 'Refund'
                            : 'Pending'}
                        </span>
                      </td>
                      <td className={`py-3 px-4 font-bold whitespace-nowrap ${statusMeta.color}`}>
                        {statusMeta.label}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#16A34A] whitespace-nowrap">
                        {tx.tip_total > 0 ? `+${formatRupiah(tx.tip_total)}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-black text-[#C7320B] whitespace-nowrap">
                        {formatRupiah(tx.grand_total)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetailModal(tx)}
                            className="px-2.5 py-1.5 bg-[#FCF6E0] border border-[#EAD29C] hover:border-[#FF8234] text-[#3E1004] font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(tx)}
                                className="px-2.5 py-1.5 bg-[#C7320B] hover:bg-[#A12606] text-[#FCF6E0] font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openDeleteModal(tx)}
                                title="Hapus Transaksi"
                                aria-label={`Hapus transaksi ${tx.transaction_number}`}
                                className="px-2.5 py-1.5 bg-[#DC2626]/10 hover:bg-[#DC2626] text-[#DC2626] hover:text-white border border-[#DC2626]/30 font-bold rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Detail Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
          <div
            onClick={() => setSelectedTx(null)}
            className="fixed inset-0 bg-[#3E1004]/55 backdrop-blur-xs"
          />
          <div className="min-h-full flex items-center justify-center p-4">
            <div className="relative bg-[#FCF6E0] border border-[#EAD29C] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
              <div
                className="px-6 py-4 flex items-start justify-between text-[#FCF6E0]"
                style={{
                  background: 'linear-gradient(115deg, #A12606 0%, #C7320B 60%, #FF8234 100%)',
                }}
              >
                <div>
                  <h2 className="font-heading text-lg font-black text-[#FCF6E0]">
                    Detail Transaksi
                  </h2>
                  <p className="font-mono tabular-nums text-xs font-bold text-[#F5E7B8]">
                    {selectedTx.transaction_number}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(selectedTx)}
                        className="px-3 py-1.5 bg-[#FCF6E0] text-[#C7320B] text-xs font-black rounded-xl inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(selectedTx)}
                        className="px-3 py-1.5 bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-black rounded-xl inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedTx(null)}
                    className="p-1.5 text-[#FCF6E0] hover:bg-[#FCF6E0]/15 rounded-xl cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-2.5 text-xs bg-[#FFFDF5] border border-[#EAD29C] rounded-xl p-3.5">
                  <div>
                    <span className="text-[#6E2C1B] block">Waktu Transaksi</span>
                    <strong className="font-mono tabular-nums text-[#3E1004]">
                      {new Date(selectedTx.created_at).toLocaleString('id-ID')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#6E2C1B] block">Petugas Kasir</span>
                    <strong className="text-[#3E1004]">
                      {selectedTx.created_by_name || 'Kasir'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#6E2C1B] block">Metode &amp; Bayar</span>
                    <strong className="uppercase text-[#3E1004]">
                      {selectedTx.payment_method} · {selectedTx.payment_status}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#6E2C1B] block">Status Transaksi</span>
                    <strong className={STATUS_LABELS[selectedTx.status].color}>
                      {STATUS_LABELS[selectedTx.status].label}
                    </strong>
                  </div>
                  {selectedTx.notes && (
                    <div className="col-span-2 pt-1 border-t border-[#EAD29C]/70">
                      <span className="text-[#6E2C1B] block">Catatan</span>
                      <span className="text-[#3E1004] font-medium">{selectedTx.notes}</span>
                    </div>
                  )}
                </div>

                <div className="border border-[#EAD29C] rounded-xl overflow-hidden bg-[#FFFDF5]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F5E7B8]/55 border-b border-[#EAD29C] text-[#3E1004] font-bold">
                      <tr>
                        <th className="py-2 px-3">Produk (Snapshot)</th>
                        <th className="py-2 px-3 text-right">Harga</th>
                        <th className="py-2 px-3 text-right">Qty</th>
                        <th className="py-2 px-3 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAD29C]/60">
                      {selectedTx.items.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2 px-3 font-bold text-[#3E1004]">
                            {item.product_name_snapshot}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-[#6E2C1B]">
                            {formatRupiah(item.unit_price_snapshot)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-[#3E1004]">
                            {item.quantity}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-[#3E1004]">
                            {formatRupiah(item.line_total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-1 text-xs pt-1">
                  <div className="flex justify-between text-[#6E2C1B]">
                    <span>Subtotal Menu</span>
                    <span className="font-mono tabular-nums font-bold">
                      {formatRupiah(selectedTx.subtotal)}
                    </span>
                  </div>
                  {selectedTx.discount_total > 0 && (
                    <div className="flex justify-between text-[#DC2626]">
                      <span>Diskon</span>
                      <span className="font-mono tabular-nums font-bold">
                        -{formatRupiah(selectedTx.discount_total)}
                      </span>
                    </div>
                  )}
                  {selectedTx.tip_total > 0 && (
                    <div className="flex justify-between text-[#16A34A]">
                      <span>Bonus / Kembalian Lebih</span>
                      <span className="font-mono tabular-nums font-bold">
                        +{formatRupiah(selectedTx.tip_total)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-black text-[#C7320B] pt-1.5 border-t border-[#EAD29C]">
                    <span>Total Uang Masuk</span>
                    <span className="font-mono tabular-nums">
                      {formatRupiah(selectedTx.grand_total)}
                    </span>
                  </div>
                </div>

                {isAdmin && selectedTx.status === 'completed' && (
                  <form
                    onSubmit={(e) => void handleVoidSubmit(e)}
                    className="pt-3 border-t border-[#EAD29C] space-y-2.5"
                  >
                    <p className="text-xs font-black text-[#C7320B] flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Batalkan / Refund Transaksi (Khusus Admin)</span>
                    </p>
                    <p className="text-[11px] text-[#6E2C1B]">
                      Aksi ini mengembalikan stok seluruh item ke inventori dan mencatat mutasi{' '}
                      <code className="font-mono">return</code>.
                    </p>

                    {voidError && (
                      <div className="p-2.5 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/30 text-xs font-semibold text-[#DC2626] flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{voidError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={voidActionStatus}
                        onChange={(e) =>
                          setVoidActionStatus(e.target.value as 'cancelled' | 'refunded')
                        }
                        className="px-2.5 py-2 text-xs font-bold bg-[#FFFDF5] border border-[#EAD29C] rounded-xl text-[#3E1004]"
                      >
                        <option value="cancelled">Batalkan</option>
                        <option value="refunded">Refund</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={voidReason}
                        onChange={(e) => setVoidReason(e.target.value)}
                        placeholder="Alasan wajib (mis: salah input)"
                        className="sm:col-span-2 px-3 py-2 text-xs bg-[#FFFDF5] border border-[#EAD29C] rounded-xl text-[#3E1004]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isProcessingVoid}
                      className="w-full py-2.5 bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-white text-xs font-bold rounded-xl cursor-pointer"
                    >
                      {isProcessingVoid
                        ? 'Memproses...'
                        : voidActionStatus === 'refunded'
                        ? 'Konfirmasi Refund & Kembalikan Stok'
                        : 'Konfirmasi Pembatalan & Kembalikan Stok'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit / Manual Create Transaction Modal */}
      {editorMode && (
        <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
          <div
            onClick={() => setEditorMode(null)}
            className="fixed inset-0 bg-[#3E1004]/60 backdrop-blur-xs"
          />
          <div className="min-h-full flex items-center justify-center p-4">
            <form
              onSubmit={(e) => void handleSaveEditor(e)}
              className="relative bg-[#FCF6E0] border border-[#EAD29C] rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
            >
              <div
                className="px-6 py-4 sm:py-5 flex items-start justify-between gap-4 text-[#FCF6E0] shrink-0"
                style={{
                  background: 'linear-gradient(115deg, #A12606 0%, #C7320B 60%, #FF8234 100%)',
                }}
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5E7B8]">
                    {editorMode === 'edit' ? 'Koreksi Data Transaksi' : 'Pencatatan Susulan'}
                  </p>
                  <h2 className="font-heading text-lg sm:text-xl font-black text-[#FCF6E0] mt-0.5">
                    {editorMode === 'edit'
                      ? `Edit Transaksi ${editingTx?.transaction_number || ''}`
                      : 'Input Transaksi Susulan'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEditorMode(null)}
                  className="p-1.5 text-[#FCF6E0] hover:bg-[#FCF6E0]/15 rounded-xl cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4">
                {editorError && (
                  <div className="p-3 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/30 text-xs font-semibold text-[#DC2626] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{editorError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#3E1004] mb-1">
                      Metode Pembayaran
                    </label>
                    <select
                      value={formMethod}
                      onChange={(e) => setFormMethod(e.target.value as PaymentMethod)}
                      className="w-full px-3 py-2 text-xs font-bold bg-[#FFFDF5] border border-[#EAD29C] rounded-xl text-[#3E1004]"
                    >
                      <option value="cash">Tunai (Cash)</option>
                      <option value="qris">QRIS</option>
                      <option value="transfer">Transfer Bank</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#3E1004] mb-1">
                      Waktu Transaksi
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formCreatedAt}
                      onChange={(e) => setFormCreatedAt(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-[#FFFDF5] border border-[#EAD29C] rounded-xl text-[#3E1004]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#3E1004] mb-1">
                      Status Pembayaran
                    </label>
                    <select
                      value={formPaymentStatus}
                      onChange={(e) => setFormPaymentStatus(e.target.value as PaymentStatus)}
                      className="w-full px-3 py-2 text-xs font-bold bg-[#FFFDF5] border border-[#EAD29C] rounded-xl text-[#3E1004]"
                    >
                      <option value="paid">Lunas (paid)</option>
                      <option value="pending">Pending</option>
                      <option value="refunded">Refund</option>
                    </select>
                  </div>

                  {editorMode === 'edit' && (
                    <div>
                      <label className="block text-xs font-bold text-[#3E1004] mb-1">
                        Status Transaksi
                      </label>
                      <select
                        value={formStatus}
                        onChange={(e) => setFormStatus(e.target.value as TransactionStatus)}
                        className="w-full px-3 py-2 text-xs font-bold bg-[#FFFDF5] border border-[#EAD29C] rounded-xl text-[#3E1004]"
                      >
                        <option value="completed">Selesai (completed)</option>
                        <option value="cancelled">Dibatalkan (cancelled)</option>
                        <option value="refunded">Refund (refunded)</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Items Editor */}
                <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[#3E1004]">
                      Daftar Item Produk
                    </span>
                    <button
                      type="button"
                      onClick={addEditorItem}
                      className="px-2.5 py-1.5 bg-[#C7320B] hover:bg-[#A12606] text-[#FCF6E0] text-[11px] font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Tambah Item</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {formItems.map((it, idx) => (
                      <div
                        key={`${it.product_id}-${idx}`}
                        className="grid grid-cols-12 gap-2 items-center bg-[#FCF6E0] p-2.5 rounded-xl border border-[#EAD29C]"
                      >
                        <div className="col-span-12 sm:col-span-5">
                          <select
                            value={it.product_id}
                            onChange={(e) => updateEditorItemProduct(idx, e.target.value)}
                            className="w-full px-2 py-1.5 text-xs font-bold bg-[#FFFDF5] border border-[#EAD29C] rounded-lg text-[#3E1004]"
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="col-span-5 sm:col-span-3">
                          <input
                            type="text"
                            value={it.unit_price}
                            onChange={(e) => updateEditorItemField(idx, 'unit_price', e.target.value)}
                            aria-label="Harga satuan"
                            className="w-full px-2 py-1.5 text-right font-mono tabular-nums text-xs font-bold bg-[#FFFDF5] border border-[#EAD29C] rounded-lg text-[#3E1004]"
                          />
                        </div>

                        <div className="col-span-5 sm:col-span-3 flex items-center gap-1">
                          <span className="text-xs text-[#6E2C1B]">×</span>
                          <input
                            type="number"
                            min={1}
                            value={it.quantity}
                            onChange={(e) => updateEditorItemField(idx, 'quantity', e.target.value)}
                            aria-label="Jumlah"
                            className="w-full px-2 py-1.5 text-right font-mono tabular-nums text-xs font-bold bg-[#FFFDF5] border border-[#EAD29C] rounded-lg text-[#3E1004]"
                          />
                        </div>

                        <div className="col-span-2 sm:col-span-1 text-right">
                          <button
                            type="button"
                            disabled={formItems.length <= 1}
                            onClick={() => removeEditorItem(idx)}
                            className="p-1.5 text-[#DC2626] disabled:opacity-30 cursor-pointer"
                            aria-label="Hapus item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Discount, Tip & Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#3E1004] mb-1">
                      Diskon (Rp)
                    </label>
                    <input
                      type="text"
                      value={formDiscount}
                      onChange={(e) => setFormDiscount(e.target.value.replace(/[^0-9]/g, '') || '0')}
                      className="w-full px-3 py-2 text-right font-mono tabular-nums text-xs font-bold bg-[#FFFDF5] border border-[#EAD29C] rounded-xl text-[#3E1004]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#3E1004] mb-1">
                      Bonus / Kembalian Tidak Diambil (Rp)
                    </label>
                    <input
                      type="text"
                      value={formTip}
                      onChange={(e) => setFormTip(e.target.value.replace(/[^0-9]/g, '') || '0')}
                      className="w-full px-3 py-2 text-right font-mono tabular-nums text-xs font-black bg-[#FFFDF5] border border-[#EAD29C] rounded-xl text-[#16A34A]"
                    />
                    <div className="flex items-center gap-1 mt-1.5">
                      {[500, 1000, 2000].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setFormTip(String(editorTip + amt))}
                          className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FFFDF5] border border-[#EAD29C] rounded text-[#3E1004] cursor-pointer"
                        >
                          +{amt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3E1004] mb-1">
                    Catatan / Keterangan Koreksi
                  </label>
                  <input
                    type="text"
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="Contoh: Koreksi QRIS / Kembalian 1rb tidak diambil"
                    className="w-full px-3 py-2 text-xs bg-[#FFFDF5] border border-[#EAD29C] rounded-xl text-[#3E1004]"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#3E1004] bg-[#FFFDF5] border border-[#EAD29C] rounded-xl p-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formAdjustInventory}
                    onChange={(e) => setFormAdjustInventory(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#C7320B]"
                  />
                  <span>
                    <strong>Sesuaikan stok inventori otomatis</strong>{' '}
                    <span className="text-[#6E2C1B]">
                      (Hilangkan centang jika stok fisik sudah kamu hitung/sesuaikan manual sebelumnya)
                    </span>
                  </span>
                </label>

                <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl p-4 space-y-1 text-xs">
                  <div className="flex justify-between text-[#6E2C1B]">
                    <span>Subtotal Menu</span>
                    <span className="font-mono tabular-nums font-bold">{formatRupiah(editorSubtotal)}</span>
                  </div>
                  {editorDiscount > 0 && (
                    <div className="flex justify-between text-[#DC2626]">
                      <span>Diskon</span>
                      <span className="font-mono tabular-nums font-bold">-{formatRupiah(editorDiscount)}</span>
                    </div>
                  )}
                  {editorTip > 0 && (
                    <div className="flex justify-between text-[#16A34A]">
                      <span>Bonus / Kembalian Lebih</span>
                      <span className="font-mono tabular-nums font-bold">+{formatRupiah(editorTip)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-black text-[#C7320B] pt-1.5 border-t border-[#EAD29C]">
                    <span>Total Uang Masuk</span>
                    <span className="font-mono tabular-nums">{formatRupiah(editorGrandTotal)}</span>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-[#EAD29C] bg-[#FFFDF5] flex items-center justify-between gap-2 shrink-0">
                <div>
                  {editorMode === 'edit' && editingTx && (
                    <button
                      type="button"
                      onClick={() => openDeleteModal(editingTx)}
                      className="px-3.5 py-2 bg-[#DC2626]/10 hover:bg-[#DC2626] text-[#DC2626] hover:text-white border border-[#DC2626]/30 text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Transaksi</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditorMode(null)}
                    className="px-4 py-2 text-xs font-bold text-[#6E2C1B] hover:bg-[#F5E7B8]/70 rounded-xl cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingEditor || formItems.length === 0}
                    className="px-5 py-2.5 bg-[#C7320B] hover:bg-[#A12606] disabled:opacity-50 text-[#FCF6E0] text-xs font-black rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{isSavingEditor ? 'Menyimpan...' : 'Simpan ke Database'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Transaction Confirmation Modal */}
      {deletingTx && (
        <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
          <div
            onClick={() => !isDeletingTx && setDeletingTx(null)}
            className="fixed inset-0 bg-[#3E1004]/60 backdrop-blur-xs"
          />
          <div className="min-h-full flex items-center justify-center p-4">
            <div className="relative bg-[#FCF6E0] border border-[#EAD29C] rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
              <div className="px-6 py-4 bg-[#DC2626] text-white flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/85">
                    Konfirmasi Hapus Permanen
                  </p>
                  <h2 className="font-heading text-lg font-black text-white mt-0.5">
                    Hapus Transaksi?
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={isDeletingTx}
                  onClick={() => setDeletingTx(null)}
                  className="p-1.5 text-white hover:bg-white/15 rounded-xl cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs">
                {deleteError && (
                  <div className="p-3 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/30 font-semibold text-[#DC2626] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{deleteError}</span>
                  </div>
                )}

                <div className="bg-[#FFFDF5] border border-[#EAD29C] rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono tabular-nums font-black text-[#C7320B]">
                      {deletingTx.transaction_number}
                    </span>
                    <span className="uppercase font-bold text-[#3E1004]">
                      {deletingTx.payment_method} · {STATUS_LABELS[deletingTx.status].label}
                    </span>
                  </div>
                  <p className="font-mono tabular-nums text-[#6E2C1B]">
                    {new Date(deletingTx.created_at).toLocaleString('id-ID')}
                  </p>
                  {deletingTx.items.length > 0 && (
                    <div className="pt-2 border-t border-[#EAD29C]/70 space-y-1">
                      {deletingTx.items.map((it) => (
                        <div key={it.id} className="flex justify-between text-[#3E1004]">
                          <span className="font-semibold">{it.product_name_snapshot}</span>
                          <span className="font-mono tabular-nums font-bold">
                            ×{it.quantity} ({formatRupiah(it.line_total)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="pt-2 border-t border-[#EAD29C] flex justify-between font-black text-sm text-[#C7320B]">
                    <span>Grand Total</span>
                    <span className="font-mono tabular-nums">
                      {formatRupiah(deletingTx.grand_total)}
                    </span>
                  </div>
                </div>

                {deletingTx.status === 'completed' && (
                  <label className="flex items-start gap-2.5 text-xs text-[#3E1004] bg-[#FFFDF5] border border-[#EAD29C] rounded-xl p-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={restoreInventoryOnDelete}
                      onChange={(e) => setRestoreInventoryOnDelete(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#C7320B]"
                    />
                    <span>
                      <strong>Kembalikan stok produk ke inventori otomatis</strong>{' '}
                      <span className="text-[#6E2C1B]">
                        (Hilangkan centang jika kamu menghapus data dobel/salah catat yang stok fisiknya sudah disesuaikan)
                      </span>
                    </span>
                  </label>
                )}

                <p className="text-[#6E2C1B] leading-relaxed">
                  Data transaksi yang dihapus tidak dapat dikembalikan lagi dan akan langsung hilang dari rekap omzet maupun laporan penjualan.
                </p>
              </div>

              <div className="px-6 py-4 border-t border-[#EAD29C] bg-[#FFFDF5] flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isDeletingTx}
                  onClick={() => setDeletingTx(null)}
                  className="px-4 py-2 text-xs font-bold text-[#6E2C1B] hover:bg-[#F5E7B8]/70 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isDeletingTx}
                  onClick={() => void handleConfirmDelete()}
                  className="px-5 py-2.5 bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-white text-xs font-black rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isDeletingTx ? 'Menghapus...' : 'Ya, Hapus Permanen'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
