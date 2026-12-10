import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRightLeft,
  ChefHat,
  Copy,
  CreditCard,
  Plus,
  Printer,
  QrCode,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DiningTable } from '../types/pos';
import { formatLAK } from '../utils/formatters';

interface Props {
  onOpenBillInPOS: (billId: string) => void;
  adminMode?: boolean;
}

export const TablesView: React.FC<Props> = ({ onOpenBillInPOS, adminMode = false }) => {
  const {
    zones,
    tables,
    bills,
    onlineOrders,
    settings,
    createBill,
    sendBillToKitchen,
    moveBillTable,
    saveTable,
    saveZone,
    pushToast,
  } = useApp();

  const [selectedZone, setSelectedZone] = useState('all');
  const [selectedTable, setSelectedTable] = useState<DiningTable | null>(null);
  const [qrModalTarget, setQrModalTarget] = useState<{ title: string; url: string; subtitle: string } | null>(null);
  const [moveTargetId, setMoveTargetId] = useState('');

  // Admin add table/zone state
  const [newTableName, setNewTableName] = useState('');
  const [newTableSeats, setNewTableSeats] = useState('4');
  const [newZoneName, setNewZoneName] = useState('');

  const pendingOnlineCount = onlineOrders.filter((o) => o.status === 'pending').length;

  const filteredTables = useMemo(() => {
    if (selectedZone === 'all') return tables;
    return tables.filter((t) => t.zoneId === selectedZone);
  }, [tables, selectedZone]);

  const baseAppUrl = typeof window !== 'undefined' ? `${window.location.origin}/` : '';
  const storeOnlineUrl = `${baseAppUrl}?mode=online`;

  const statusStyles = {
    free: {
      card: 'bg-gradient-to-br from-emerald-50/90 via-teal-50/70 to-white border-emerald-200 hover:border-emerald-400',
      label: 'ໂຕະຫວ່າງ',
      text: 'text-emerald-800',
    },
    occupied: {
      card: 'bg-gradient-to-br from-amber-50/95 via-orange-50/80 to-white border-amber-300 hover:border-amber-500',
      label: 'ມີແຂກ',
      text: 'text-amber-900',
    },
    reserved: {
      card: 'bg-gradient-to-br from-sky-50/95 via-indigo-50/80 to-white border-sky-300 hover:border-indigo-400',
      label: 'ຖືກຈອງແລ້ວ (ອອນລາຍ)',
      text: 'text-indigo-900',
    },
  };

  const activeBillForSelected = selectedTable
    ? bills.find((b) => b.id === selectedTable.activeBillId || (b.tableId === selectedTable.id && b.status === 'open'))
    : null;

  return (
    <div className="space-y-4">
      {/* Header & Store QR Banner */}
      <div className="natural-card rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-900">
              ໂຕະຫວ່າງ ({tables.filter((t) => t.status === 'free').length})
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-100 to-orange-100 text-amber-900">
              ມີແຂກ ({tables.filter((t) => t.status === 'occupied').length})
            </span>
            <span className="relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gradient-to-r from-sky-100 to-indigo-100 text-indigo-900">
              ຈອງອອນລາຍ ({tables.filter((t) => t.status === 'reserved').length})
              {pendingOnlineCount > 0 && (
                <span className="ml-1 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                  +{pendingOnlineCount}
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() =>
              setQrModalTarget({
                title: `QR ຮ້ານ ${settings.storeName}`,
                url: storeOnlineUrl,
                subtitle: 'ລູກຄ້າສະແກນ QR ນີ້ເພື່ອສັ່ງເມນູ ແລະ ຈອງໂຕະອອນລາຍຜ່ານມືຖື',
              })
            }
            className="h-9 px-3.5 rounded-xl btn-gradient-sky text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <QrCode className="w-4 h-4" />
            QR ໜ້າຮ້ານ (ສັ່ງອອນລາຍ/ຈອງໂຕະ)
          </button>
        </div>
      </div>

      {/* Admin Add Zone / Add Table Controls */}
      {adminMode && (
        <div className="natural-card rounded-2xl p-4 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-800">ເພີ່ມໂຊນໃໝ່</h4>
            <div className="flex gap-2">
              <input
                type="text"
                value={newZoneName}
                onChange={(e) => setNewZoneName(e.target.value)}
                placeholder="ຊື່ໂຊນ ເຊັ່ນ: ຊັ້ນ 2 Rooftop"
                className="flex-1 h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
              />
              <button
                onClick={async () => {
                  if (!newZoneName.trim()) return;
                  await saveZone({ name: newZoneName.trim() });
                  setNewZoneName('');
                  pushToast('ເພີ່ມໂຊນສຳເລັດ', undefined, 'emerald');
                }}
                className="h-9 px-3 rounded-xl btn-gradient-primary text-xs font-semibold"
              >
                + ເພີ່ມໂຊນ
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-800">ເພີ່ມໂຕະໃໝ່</h4>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTableName}
                onChange={(e) => setNewTableName(e.target.value)}
                placeholder="ເບີໂຕະ ເຊັ່ນ: T09"
                className="flex-1 h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
              />
              <input
                type="number"
                value={newTableSeats}
                onChange={(e) => setNewTableSeats(e.target.value)}
                placeholder="ບ່ອນນັ່ງ"
                className="w-20 h-9 px-2.5 rounded-xl border border-teal-200 text-xs bg-white font-mono-num"
              />
              <button
                onClick={async () => {
                  if (!newTableName.trim()) return;
                  const z = zones.find((zn) => zn.id === selectedZone) || zones[0];
                  await saveTable({
                    name: newTableName.trim(),
                    seats: Number(newTableSeats) || 4,
                    zoneId: z?.id || 'zone_indoor',
                    zoneName: z?.name || 'ຫ້ອງແອ (Indoor)',
                  });
                  setNewTableName('');
                  pushToast('ເພີ່ມໂຕະສຳເລັດ', undefined, 'emerald');
                }}
                className="h-9 px-3 rounded-xl btn-gradient-primary text-xs font-semibold"
              >
                + ເພີ່ມໂຕະ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Zone Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          onClick={() => setSelectedZone('all')}
          className={`h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
            selectedZone === 'all' ? 'btn-gradient-primary shadow-sm' : 'bg-white/85 border border-slate-200 text-slate-700'
          }`}
        >
          ທຸກໂຊນ ({tables.length})
        </button>
        {zones.map((z) => (
          <button
            key={z.id}
            onClick={() => setSelectedZone(z.id)}
            className={`h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
              selectedZone === z.id ? 'btn-gradient-primary shadow-sm' : 'bg-white/85 border border-slate-200 text-slate-700'
            }`}
          >
            {z.name}
          </button>
        ))}
      </div>

      {/* Tables Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {filteredTables.map((table) => {
          const st = statusStyles[table.status];
          const tableBill = bills.find(
            (b) => b.id === table.activeBillId || (b.tableId === table.id && b.status === 'open')
          );
          return (
            <div
              key={table.id}
              onClick={() => setSelectedTable(table)}
              className={`relative rounded-2xl p-4 border shadow-sm transition cursor-pointer flex flex-col justify-between min-h-[145px] ${st.card}`}
            >
              {table.status === 'reserved' && (
                <span className="absolute -top-2 -right-1.5 px-2 py-0.5 rounded-full bg-gradient-to-r from-indigo-500 to-sky-500 text-white text-[10px] font-bold shadow ring-2 ring-white">
                  ຈອງອອນລາຍ
                </span>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-extrabold text-slate-900">{table.name}</span>
                  <span className="text-[11px] font-mono-num text-slate-600 inline-flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {table.guestCount || table.seats}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate">{table.zoneName}</p>
                <p className={`mt-1.5 text-xs font-bold ${st.text}`}>{st.label}</p>
                {table.reservedNote && (
                  <p className="text-[11px] text-indigo-700 mt-0.5 truncate">{table.reservedNote}</p>
                )}
              </div>

              <div className="mt-3 pt-2 border-t border-black/5 flex items-center justify-between">
                <span className="text-xs font-mono-num font-bold text-slate-800">
                  {tableBill ? formatLAK(tableBill.totalAmount) : `${table.seats} ບ່ອນນັ່ງ`}
                </span>
                <button
                  type="button"
                  title="QR ໂຕະນີ້"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQrModalTarget({
                      title: `QR ໂຕະ ${table.name}`,
                      url: `${baseAppUrl}?mode=online&table=${encodeURIComponent(table.id)}`,
                      subtitle: `${table.zoneName} · ສະແກນເພື່ອສັ່ງອາຫານເຂົ້າໂຕະ ${table.name}`,
                    });
                  }}
                  className="p-1.5 rounded-lg bg-white/80 border border-slate-200 text-slate-600 hover:text-teal-700"
                >
                  <QrCode className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Table Detail Action Modal */}
      {selectedTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-gradient-to-br from-white via-teal-50/30 to-amber-50/30 border border-teal-200 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  ໂຕະ {selectedTable.name} · {selectedTable.zoneName}
                </h3>
                <p className="text-xs text-slate-600">
                  ສະຖານະ: {statusStyles[selectedTable.status].label} · {selectedTable.seats} ບ່ອນນັ່ງ
                </p>
              </div>
              <button onClick={() => setSelectedTable(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeBillForSelected ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-white/90 border border-teal-100 p-3 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>ບິນ: {activeBillForSelected.billNumber}</span>
                    <span className="font-mono-num text-teal-700">{formatLAK(activeBillForSelected.totalAmount)}</span>
                  </div>
                  <p className="text-slate-600">
                    ເວລາເຂົ້າ: {activeBillForSelected.checkInTime} · ຜູ້ນັ່ງຮ່ວມ: {activeBillForSelected.guestCount || 1} ທ່ານ
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      onOpenBillInPOS(activeBillForSelected.id);
                      setSelectedTable(null);
                    }}
                    className="h-10 rounded-xl btn-gradient-primary text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Utensils className="w-4 h-4" />
                    ເພີ່ມເມນູ / ຊຳລະເງິນ
                  </button>
                  <button
                    onClick={async () => {
                      await sendBillToKitchen(activeBillForSelected.id);
                      setSelectedTable(null);
                    }}
                    className="h-10 rounded-xl btn-gradient-amber text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <ChefHat className="w-4 h-4" />
                    ສົ່ງຫ້ອງຄົວ
                  </button>
                </div>

                {/* Move Table */}
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <select
                    value={moveTargetId}
                    onChange={(e) => setMoveTargetId(e.target.value)}
                    className="flex-1 h-9 px-2.5 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="">-- ເລືອກໂຕະຫວ່າງເພື່ອຍ້າຍ --</option>
                    {tables
                      .filter((t) => t.status === 'free')
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.zoneName})
                        </option>
                      ))}
                  </select>
                  <button
                    disabled={!moveTargetId}
                    onClick={async () => {
                      const target = tables.find((t) => t.id === moveTargetId);
                      if (!target) return;
                      await moveBillTable(activeBillForSelected.id, target);
                      setMoveTargetId('');
                      setSelectedTable(null);
                    }}
                    className="h-9 px-3 rounded-xl btn-gradient-sky text-xs font-semibold flex items-center gap-1 disabled:opacity-50"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    ຍ້າຍໂຕະ
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  onClick={async () => {
                    const created = await createBill({ orderType: 'dine_in', table: selectedTable, guestCount: 2 });
                    onOpenBillInPOS(created.id);
                    setSelectedTable(null);
                  }}
                  className="w-full h-11 rounded-xl btn-gradient-primary text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  ເປີດໂຕະ & ເພີ່ມອາຫານ
                </button>
                <button
                  onClick={() => {
                    setQrModalTarget({
                      title: `QR ໂຕະ ${selectedTable.name}`,
                      url: `${baseAppUrl}?mode=online&table=${encodeURIComponent(selectedTable.id)}`,
                      subtitle: `${selectedTable.zoneName} · ສະແກນສັ່ງເຂົ້າໂຕະ`,
                    });
                    setSelectedTable(null);
                  }}
                  className="w-full h-10 rounded-xl bg-white border border-teal-200 text-teal-800 text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <QrCode className="w-4 h-4" />
                  ສະແດງ QR ໂຕະນີ້
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Store / Table QR Code Modal */}
      {qrModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-gradient-to-br from-white via-teal-50/40 to-amber-50/40 border border-teal-200 p-6 shadow-2xl text-center space-y-4">
            <div className="flex justify-between items-start">
              <div className="text-left">
                <h3 className="text-base font-extrabold text-slate-900">{qrModalTarget.title}</h3>
                <p className="text-xs text-slate-600 mt-0.5">{qrModalTarget.subtitle}</p>
              </div>
              <button onClick={() => setQrModalTarget(null)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="inline-flex p-4 rounded-2xl bg-white border border-teal-100 shadow-inner">
              <QRCodeSVG value={qrModalTarget.url} size={200} level="M" />
            </div>

            <div className="text-[11px] font-mono-num text-slate-500 bg-white/80 rounded-lg p-2 break-all border border-slate-200">
              {qrModalTarget.url}
            </div>

            <div className="grid grid-cols-2 gap-2 no-print">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(qrModalTarget.url);
                  pushToast('ສຳເນົາລິ້ງ QR ແລ້ວ', undefined, 'sky');
                }}
                className="h-10 rounded-xl bg-white border border-teal-200 text-teal-800 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                ສຳເນົາລິ້ງ
              </button>
              <button
                onClick={() => window.print()}
                className="h-10 rounded-xl btn-gradient-primary text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                ພິມສະຕິກເກີ້ QR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
