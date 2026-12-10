import React, { useMemo } from 'react';
import { Banknote, CreditCard, Printer, Receipt, TrendingUp, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatLAK } from '../utils/formatters';

export const SummaryDashboard: React.FC = () => {
  const { bills, tables, onlineOrders, menuItems } = useApp();

  const stats = useMemo(() => {
    const paid = bills.filter((b) => b.status === 'paid');
    const open = bills.filter((b) => b.status === 'open' || b.status === 'held');
    const voided = bills.filter((b) => b.status === 'voided');
    const credit = bills.filter((b) => b.status === 'credit');

    const totalRevenue = paid.reduce((s, b) => s + b.totalAmount, 0);
    const cashTotal = paid.filter((b) => b.paymentMethod === 'ເງິນສົດ').reduce((s, b) => s + b.totalAmount, 0);
    const bankTotal = totalRevenue - cashTotal;
    const openTotal = open.reduce((s, b) => s + b.totalAmount, 0);
    const creditTotal = credit.reduce((s, b) => s + b.debtAmount, 0);

    // Top menu items
    const counts = new Map<string, { name: string; qty: number; rev: number }>();
    [...paid, ...open].forEach((b) => {
      b.items.forEach((it) => {
        const prev = counts.get(it.menuItemId) || { name: it.name, qty: 0, rev: 0 };
        counts.set(it.menuItemId, {
          name: it.name,
          qty: prev.qty + it.qty,
          rev: prev.rev + it.price * it.qty,
        });
      });
    });

    const topItems = Array.from(counts.values())
      .sort((a, b) => b.rev - a.rev)
      .slice(0, 6);

    return {
      totalRevenue,
      cashTotal,
      bankTotal,
      openTotal,
      creditTotal,
      paidCount: paid.length,
      openCount: open.length,
      voidCount: voided.length,
      occupiedTables: tables.filter((t) => t.status !== 'free').length,
      pendingOnline: onlineOrders.filter((o) => o.status === 'pending').length,
      topItems,
    };
  }, [bills, tables, onlineOrders]);

  const hourlyBars = [
    { h: '08:00', val: 280000 },
    { h: '10:00', val: 520000 },
    { h: '12:00', val: 1180000 },
    { h: '14:00', val: 640000 },
    { h: '16:00', val: 490000 },
    { h: '18:00', val: 1450000 },
    { h: '20:00', val: 980000 },
  ];
  const maxBar = Math.max(...hourlyBars.map((b) => b.val), 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">ສະຫຼຸບຍອດຂາຍປະຈຳວັນ</h2>
          <p className="text-xs text-slate-600">ພາບລວມການຂາຍ, ຊ່ອງທາງຮັບເງິນ, ໂຕະທີ່ເປີດ ແລະ ເມນູຂາຍດີ</p>
        </div>
        <button
          onClick={() => window.print()}
          className="h-9 px-3.5 rounded-xl btn-gradient-primary text-xs font-semibold flex items-center gap-1.5 no-print"
        >
          <Printer className="w-4 h-4" />
          ພິມໃບສະຫຼຸບຍອດ (80mm)
        </button>
      </div>

      {/* Natural Gradient KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-gradient-to-br from-teal-500/15 via-emerald-400/10 to-white border border-teal-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-teal-800">ຍອດຂາຍຊຳລະແລ້ວ</span>
            <TrendingUp className="w-4 h-4 text-teal-600" />
          </div>
          <p className="mt-2 text-2xl font-mono-num font-extrabold text-slate-900">{formatLAK(stats.totalRevenue)}</p>
          <p className="mt-1 text-xs text-slate-600 font-mono-num">{stats.paidCount} ບິນທີ່ສຳເລັດ</p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-amber-500/15 via-orange-400/10 to-white border border-amber-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-900">ບິນກຳລັງເປີດຢູ່</span>
            <Receipt className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-mono-num font-extrabold text-slate-900">{formatLAK(stats.openTotal)}</p>
          <p className="mt-1 text-xs text-slate-600 font-mono-num">
            {stats.openCount} ບິນ · {stats.occupiedTables}/{tables.length} ໂຕະ
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-sky-500/15 via-cyan-400/10 to-white border border-sky-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-sky-900">ເງິນສົດ / ໂອນທະນາຄານ</span>
            <Banknote className="w-4 h-4 text-sky-600" />
          </div>
          <p className="mt-2 text-sm font-mono-num font-bold text-slate-900">
            ສົດ: {formatLAK(stats.cashTotal)}
          </p>
          <p className="mt-1 text-sm font-mono-num font-bold text-sky-800">
            ໂອນ: {formatLAK(stats.bankTotal)}
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-rose-500/15 via-pink-400/10 to-white border border-rose-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-900">ຍອດຕິດໜີ້ & ຍົກເລີກ</span>
            <CreditCard className="w-4 h-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-mono-num font-extrabold text-rose-800">{formatLAK(stats.creditTotal)}</p>
          <p className="mt-1 text-xs text-slate-600 font-mono-num">
            ບິນຍົກເລີກ: {stats.voidCount} · ອອນລາຍລໍຖ້າ: {stats.pendingOnline}
          </p>
        </div>
      </div>

      {/* Charts & Top Selling Menu */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 natural-card rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900">ກຣາຟຍອດຂາຍລາຍຊົ່ວໂມງ</h3>
          <div className="h-52 flex items-end justify-between gap-2 pt-4">
            {hourlyBars.map((b) => {
              const pct = Math.round((b.val / maxBar) * 100);
              return (
                <div key={b.h} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-mono-num text-slate-500">
                    {(b.val / 1000).toFixed(0)}k
                  </span>
                  <div
                    className="w-full max-w-[38px] rounded-t-xl bg-gradient-to-t from-teal-600 via-emerald-500 to-teal-300 transition-all"
                    style={{ height: `${Math.max(12, pct)}%` }}
                  />
                  <span className="text-[11px] font-mono-num text-slate-600">{b.h}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 natural-card rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <UtensilsCrossed className="w-4 h-4 text-teal-600" />
            ເມນູຍອດນິຍົມ ({menuItems.length} ເມນູທັງໝົດ)
          </h3>
          <div className="divide-y divide-teal-100/70">
            {stats.topItems.map((it, idx) => (
              <div key={it.name} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-gradient-to-r from-teal-500/20 to-emerald-500/20 text-teal-900 font-mono-num font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-slate-800 truncate">{it.name}</span>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono-num font-bold text-teal-700">{formatLAK(it.rev)}</p>
                  <p className="text-[10px] text-slate-500 font-mono-num">{it.qty} ລາຍການ</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
