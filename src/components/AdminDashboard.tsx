import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  formatLicenseDate,
  type LicenseKeyRow,
  type UserCloudLicenseRow,
} from '../lib/license';

interface AdminDashboardProps {
  onOpenApp: () => void;
}

export function AdminDashboard({ onOpenApp }: AdminDashboardProps) {
  const [keys, setKeys] = useState<LicenseKeyRow[]>([]);
  const [buyers, setBuyers] = useState<UserCloudLicenseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Generator state
  const [genPlan, setGenPlan] = useState<'lifetime' | 'yearly'>('lifetime');
  const [genCount, setGenCount] = useState(5);
  const [genMaxDevices, setGenMaxDevices] = useState(1);
  const [genNotes, setGenNotes] = useState('');
  const [generating, setGenerating] = useState(false);

  // Filter & search
  const [filterPlan, setFilterPlan] = useState<'all' | 'lifetime' | 'yearly'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError(null);
    try {
      const [{ data: keysData, error: keysErr }, { data: buyersData, error: buyersErr }] =
        await Promise.all([
          supabase.from('license_keys').select('*').order('created_at', { ascending: false }),
          supabase.from('user_licenses').select('*').order('updated_at', { ascending: false }),
        ]);

      if (keysErr) throw keysErr;
      if (buyersErr) throw buyersErr;

      setKeys((keysData as LicenseKeyRow[]) || []);
      setBuyers((buyersData as UserCloudLicenseRow[]) || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data admin.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setGenerating(true);
    setError(null);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_generate_license_keys', {
        p_plan: genPlan,
        p_count: genCount,
        p_max_devices: genPlan === 'yearly' ? 1 : genMaxDevices,
        p_notes: genNotes.trim(),
      });
      if (rpcErr) throw rpcErr;
      setGenNotes('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat kode lisensi.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const handleResetDevices = async (keyId: string) => {
    if (!supabase) return;
    const { error: rpcErr } = await supabase.rpc('admin_reset_lifetime_devices', {
      p_key_id: keyId,
    });
    if (rpcErr) {
      setError(rpcErr.message);
      return;
    }
    await loadData();
  };

  const handleDeleteKey = async (keyId: string) => {
    if (!supabase) return;
    const { error: delErr } = await supabase.from('license_keys').delete().eq('id', keyId);
    if (delErr) {
      setError(delErr.message);
      return;
    }
    setKeys((prev) => prev.filter((k) => k.id !== keyId));
  };

  const filteredKeys = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return keys.filter((k) => {
      if (filterPlan !== 'all' && k.plan !== filterPlan) return false;
      if (!q) return true;
      return (
        k.code.toLowerCase().includes(q) ||
        (k.notes || '').toLowerCase().includes(q) ||
        (k.used_email || '').toLowerCase().includes(q)
      );
    });
  }, [keys, filterPlan, searchQuery]);

  const stats = useMemo(() => {
    const total = keys.length;
    const used = keys.filter((k) => k.is_used).length;
    const activeCloud = buyers.filter((b) => Date.parse(b.expires_at) > Date.now()).length;
    return { total, used, available: total - used, activeCloud };
  }, [keys, buyers]);

  return (
    <div className="min-h-dvh bg-[#F6F2FF] dark:bg-[#0D0B1A] text-slate-900 dark:text-slate-100 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Top Bar */}
        <header className="rounded-3xl bg-white dark:bg-slate-900 border border-violet-100 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl sunrise-gradient text-white flex items-center justify-center shadow-md">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold leading-none">Admin Lisensi TeknoLife</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Kelola kode aktivasi LIFE-YR & LIFE-LT serta pembeli Cloud
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadData()}
              className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onOpenApp}
              className="px-3.5 py-2 rounded-xl sky-action-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Buka Aplikasi
            </button>
          </div>
        </header>

        {error && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-200">
            {error}
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Kode', value: stats.total, color: 'text-violet-600 dark:text-violet-400' },
            { label: 'Kode Terpakai', value: stats.used, color: 'text-emerald-600 dark:text-emerald-400' },
            { label: 'Kode Tersedia', value: stats.available, color: 'text-sky-600 dark:text-sky-400' },
            { label: 'Cloud Aktif', value: stats.activeCloud, color: 'text-amber-600 dark:text-amber-400' },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 shadow-xs"
            >
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{kpi.label}</p>
              <p className={`text-2xl font-extrabold mt-1 ${kpi.color}`}>{kpi.value}</p>
            </div>
          ))}
        </section>

        {/* Bulk Generator */}
        <form
          onSubmit={handleGenerate}
          className="rounded-3xl bg-white dark:bg-slate-900 border border-violet-100 dark:border-slate-800 p-5 shadow-xs space-y-3"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-violet-600" />
            <h2 className="text-sm font-extrabold">Buat Kode Lisensi Massal</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Paket</label>
              <select
                value={genPlan}
                onChange={(e) => setGenPlan(e.target.value as 'lifetime' | 'yearly')}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="lifetime">Lifetime (LIFE-LT)</option>
                <option value="yearly">1 Tahun Cloud (LIFE-YR)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Jumlah Kode</label>
              <input
                type="number"
                min={1}
                max={100}
                value={genCount}
                onChange={(e) => setGenCount(Number(e.target.value) || 1)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Maks Perangkat</label>
              <input
                type="number"
                min={1}
                max={10}
                disabled={genPlan === 'yearly'}
                value={genPlan === 'yearly' ? 1 : genMaxDevices}
                onChange={(e) => setGenMaxDevices(Number(e.target.value) || 1)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Catatan (Opsional)</label>
              <input
                type="text"
                value={genNotes}
                onChange={(e) => setGenNotes(e.target.value)}
                placeholder="Batch Promo / Lynk.id"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={generating}
            className="px-4 py-2.5 rounded-xl sunrise-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {generating ? 'Membuat...' : `Generate ${genCount} Kode`}
          </button>
        </form>

        {/* Keys Table */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold">Daftar Kode Lisensi ({filteredKeys.length})</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode / email / catatan..."
                  className="pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <select
                value={filterPlan}
                onChange={(e) => setFilterPlan(e.target.value as 'all' | 'lifetime' | 'yearly')}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="all">Semua Paket</option>
                <option value="lifetime">Lifetime</option>
                <option value="yearly">1 Tahun</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-bold">Kode</th>
                  <th className="py-2 pr-3 font-bold">Paket</th>
                  <th className="py-2 pr-3 font-bold">Status</th>
                  <th className="py-2 pr-3 font-bold">Catatan / Email</th>
                  <th className="py-2 text-right font-bold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredKeys.map((k) => {
                  const devicesCount = Array.isArray(k.activated_devices)
                    ? k.activated_devices.length
                    : 0;
                  return (
                    <tr key={k.id}>
                      <td className="py-2.5 pr-3 font-mono font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                        {k.code}
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            k.plan === 'lifetime'
                              ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                              : 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                          }`}
                        >
                          {k.plan === 'lifetime'
                            ? `Lifetime (${devicesCount}/${k.max_devices})`
                            : '1 Tahun'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            k.is_used
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {k.is_used ? 'Terpakai' : 'Tersedia'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500 dark:text-slate-400">
                        {k.used_email || k.notes || '-'}
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleCopy(k.id, k.code)}
                            title="Salin kode"
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 cursor-pointer"
                          >
                            {copiedId === k.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {k.plan === 'lifetime' && devicesCount > 0 && (
                            <button
                              type="button"
                              onClick={() => void handleResetDevices(k.id)}
                              title="Reset perangkat Lifetime"
                              className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 hover:bg-amber-100 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteKey(k.id)}
                            title="Hapus kode"
                            className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredKeys.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">
                      Belum ada kode lisensi yang sesuai.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Cloud Buyers List */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-violet-600" />
            <h2 className="text-sm font-extrabold">Pembeli Lisensi Cloud 1 Tahun ({buyers.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-bold">Email</th>
                  <th className="py-2 pr-3 font-bold">Kode</th>
                  <th className="py-2 font-bold">Berlaku Hingga</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {buyers.map((b) => (
                  <tr key={b.user_id}>
                    <td className="py-2 pr-3 font-semibold">{b.email || b.user_id}</td>
                    <td className="py-2 pr-3 font-mono">{b.license_code || '-'}</td>
                    <td className="py-2">{formatLicenseDate(b.expires_at)}</td>
                  </tr>
                ))}
                {buyers.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-5 text-center text-slate-400">
                      Belum ada pengguna Cloud 1 Tahun aktif.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
