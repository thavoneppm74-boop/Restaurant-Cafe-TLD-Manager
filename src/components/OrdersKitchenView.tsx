import React, { useMemo, useState } from 'react';
import { BellRing, Check, CheckCircle2, ChefHat, Clock, Flame, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { KitchenItemStatus, StationType } from '../types/pos';
import { formatLAK, formatTimeHM } from '../utils/formatters';

export const OrdersKitchenView: React.FC = () => {
  const {
    bills,
    onlineOrders,
    acceptOnlineOrder,
    rejectOnlineOrder,
    updateKitchenItemStatus,
  } = useApp();

  const [stationFilter, setStationFilter] = useState<'all' | StationType>('all');

  const pendingOnline = useMemo(
    () => onlineOrders.filter((o) => o.status === 'pending'),
    [onlineOrders]
  );

  const activeKitchenBills = useMemo(() => {
    return bills.filter(
      (b) =>
        (b.status === 'open' || b.status === 'held') &&
        b.items.some((i) => i.kitchenStatus !== 'served' && i.kitchenStatus !== 'cancelled')
    );
  }, [bills]);

  const statusMeta: Record<KitchenItemStatus, { label: string; style: string; next?: KitchenItemStatus; nextLabel?: string }> = {
    confirmed: {
      label: 'ຢືນຢັນແລ້ວ',
      style: 'bg-gradient-to-r from-sky-100 to-cyan-100 text-sky-900',
      next: 'preparing',
      nextLabel: 'ເລີ່ມປຸງ',
    },
    preparing: {
      label: 'ກຳລັງກະກຽມ',
      style: 'bg-gradient-to-r from-amber-100 to-orange-100 text-amber-900',
      next: 'ready',
      nextLabel: 'ສຳເລັດ · ພ້ອມເສີບ',
    },
    ready: {
      label: 'ພ້ອມເສີບ',
      style: 'bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-900',
      next: 'served',
      nextLabel: 'ເສີບແລ້ວ',
    },
    served: {
      label: 'ເສີບແລ້ວ',
      style: 'bg-slate-100 text-slate-600',
    },
    cancelled: {
      label: 'ຍົກເລີກ',
      style: 'bg-rose-100 text-rose-700',
    },
  };

  return (
    <div className="space-y-5">
      {/* Incoming Online Reservations & QR Orders Queue */}
      <div className="natural-card rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <span className="relative inline-flex items-center justify-center w-8 h-8 rounded-xl btn-gradient-sky">
              <BellRing className="w-4 h-4" />
              {pendingOnline.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                  {pendingOnline.length}
                </span>
              )}
            </span>
            ອໍເດີ້ ແລະ ການຈອງໂຕະຈາກອອນລາຍ / QR ມືຖື
          </h3>
        </div>

        {pendingOnline.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">ບໍ່ມີລາຍການອອນລາຍທີ່ລໍຖ້າຢືນຢັນໃນຂະນະນີ້</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingOnline.map((ord) => (
              <div
                key={ord.id}
                className="rounded-xl bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/70 border border-sky-200 p-3.5 shadow-sm flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-indigo-900">
                      {ord.orderNumber} · {ord.requestType === 'table_booking' ? 'ຈອງໂຕະອອນລາຍ' : 'ສັ່ງຜ່ານ QR'}
                    </span>
                    <span className="text-[11px] font-mono-num text-slate-500">{formatTimeHM(ord.createdAtMs)}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {ord.customerName} ({ord.customerPhone})
                  </p>
                  <p className="text-xs text-indigo-800 font-semibold">
                    {ord.tableName ? `ໂຕະ ${ord.tableName}` : 'ສັ່ງກັບບ້ານ/ຈັດສົ່ງ'} · {ord.guestCount || 1} ທ່ານ
                    {ord.reservationTime ? ` · ເວລາ: ${ord.reservationTime}` : ''}
                  </p>
                  {ord.note && <p className="text-xs text-slate-600 italic">"{ord.note}"</p>}
                  {ord.items.length > 0 && (
                    <div className="pt-1 border-t border-sky-100 space-y-0.5 text-xs text-slate-700">
                      {ord.items.map((it) => (
                        <div key={it.lineId} className="flex justify-between">
                          <span>{it.name} x{it.qty}</span>
                          <span className="font-mono-num">{formatLAK(it.price * it.qty)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => acceptOnlineOrder(ord)}
                    className="flex-1 h-9 rounded-xl btn-gradient-primary text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    ຮັບອໍເດີ້ເຂົ້າລະບົບ
                  </button>
                  <button
                    onClick={() => rejectOnlineOrder(ord)}
                    className="px-3 h-9 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Kitchen Display System (KDS) */}
      <div className="natural-card rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-amber-600" />
            ໜ້າຈໍຄົວ (KDS) — ກົດ "ສຳເລັດ · ພ້ອມເສີບ" ເພື່ອສົ່ງສຽງແຈ້ງເຕືອນ
          </h3>

          <div className="flex items-center gap-1.5">
            {(['all', 'kitchen', 'cafe', 'bar'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStationFilter(st)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                  stationFilter === st
                    ? 'btn-gradient-primary shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                {st === 'all' ? 'ທຸກຈຸດ' : st === 'kitchen' ? 'ຄົວອາຫານ' : st === 'cafe' ? 'ຄາເຟ່' : 'ບາເຄື່ອງດື່ມ'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {activeKitchenBills.map((b) => {
            const items = b.items.filter(
              (i) =>
                i.kitchenStatus !== 'served' &&
                i.kitchenStatus !== 'cancelled' &&
                (stationFilter === 'all' || i.station === stationFilter)
            );
            if (items.length === 0) return null;

            return (
              <div
                key={b.id}
                className="rounded-2xl bg-gradient-to-br from-white via-amber-50/30 to-teal-50/30 border border-teal-200 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between border-b border-teal-100 pb-2">
                  <div>
                    <span className="text-sm font-extrabold text-slate-900">
                      {b.tableName ? `ໂຕະ ${b.tableName}` : b.billNumber}
                    </span>
                    <span className="ml-2 text-xs text-slate-500 font-mono-num">
                      #{b.billNumber} · {b.staffName}
                    </span>
                  </div>
                  <span className="text-xs font-mono-num text-amber-700 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {b.checkInTime}
                  </span>
                </div>

                <div className="space-y-2">
                  {items.map((it) => {
                    const meta = statusMeta[it.kitchenStatus];
                    return (
                      <div
                        key={it.lineId}
                        className="rounded-xl bg-white/90 border border-slate-100 p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900">
                            {it.name} <span className="text-teal-700 font-mono-num">x{it.qty}</span>
                          </p>
                          <span className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${meta.style}`}>
                            {meta.label}
                          </span>
                        </div>

                        {meta.next && (
                          <button
                            onClick={() => updateKitchenItemStatus(b.id, it.lineId, meta.next!)}
                            className={`h-8 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 ${
                              meta.next === 'ready'
                                ? 'btn-gradient-primary shadow-sm'
                                : meta.next === 'preparing'
                                ? 'btn-gradient-amber'
                                : 'btn-gradient-sky'
                            }`}
                          >
                            {meta.next === 'ready' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Flame className="w-3.5 h-3.5" />}
                            {meta.nextLabel}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
