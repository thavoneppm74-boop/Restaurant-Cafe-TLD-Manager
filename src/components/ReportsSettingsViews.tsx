import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  BarChart3,
  Bell,
  Clock,
  Copy,
  Download,
  Monitor,
  Printer,
  QrCode,
  Save,
  Settings as SettingsIcon,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { downloadCSV, formatDateTime, formatLAK } from '../utils/formatters';
import { soundEngine } from '../utils/soundAlerts';
import { PWAControls } from './PWABanner';

const REPORT_TYPES = [
  '1. ສະຫຼຸບຍອດຂາຍລວມ',
  '2. ກຳໄລ ແລະ ຂາດທຶນ (P&L)',
  '3. ຊ່ອງທາງຈັດສົ່ງ (Delivery)',
  '4. ພາບລວມການເງິນ',
  '5. ປະສິດທິພາບເມນູ',
  '6. ການນຳໃຊ້ສະຕ໋ອກ',
  '7. ວິເຄາະລູກຄ້າ & ສະມາຊິດ',
  '8. ໂປຣໂມຊັນ',
  '9. ຄູປອງ & ສະແກນແຕ້ມ',
  '10. ໃບບິນພາສີ (eTax)',
  '11. ເວລາເຮັດວຽກພະນັກງານ',
  '12. ສະຫຼຸບສາຂາ',
];

export const ReportsView: React.FC = () => {
  const { bills, menuItems, customers, ingredients, staffMembers, settings } = useApp();
  const [selectedReport, setSelectedReport] = useState(0);

  const paidBills = useMemo(() => bills.filter((b) => b.status === 'paid'), [bills]);
  const totalSales = paidBills.reduce((s, b) => s + b.totalAmount, 0);
  const totalVat = paidBills.reduce((s, b) => s + b.vatAmount, 0);
  const estimatedCost = paidBills.reduce(
    (s, b) =>
      s +
      b.items.reduce((isum, it) => {
        const menu = menuItems.find((m) => m.id === it.menuItemId);
        return isum + (menu?.cost || it.price * 0.45) * it.qty;
      }, 0),
    0
  );

  const exportCurrentCSV = () => {
    const rows = [
      ['Report', REPORT_TYPES[selectedReport]],
      ['Store', settings.storeName],
      ['Total Sales (LAK)', String(totalSales)],
      ['Paid Bills', String(paidBills.length)],
      ['Total Customers', String(customers.length)],
    ];
    downloadCSV(`TLD_Report_${selectedReport + 1}.csv`, rows);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-teal-600" />
          ລາຍງານລະບົບ 12 ໝວດໝູ່
        </h2>
        <div className="flex gap-2 no-print">
          <button
            onClick={exportCurrentCSV}
            className="h-9 px-3.5 rounded-xl bg-white border border-teal-200 text-teal-800 text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            ດາວໂຫຼດ CSV
          </button>
          <button
            onClick={() => window.print()}
            className="h-9 px-3.5 rounded-xl btn-gradient-primary text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            ພິມລາຍງານ
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        {REPORT_TYPES.map((rep, idx) => (
          <button
            key={rep}
            onClick={() => setSelectedReport(idx)}
            className={`p-2.5 rounded-xl text-left text-xs font-semibold transition ${
              selectedReport === idx
                ? 'btn-gradient-primary shadow-sm'
                : 'bg-white/85 border border-slate-200 text-slate-700 hover:border-teal-300'
            }`}
          >
            {rep}
          </button>
        ))}
      </div>

      <div className="natural-card rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="text-base font-extrabold text-slate-900">{REPORT_TYPES[selectedReport]}</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-gradient-to-br from-teal-50 to-emerald-50 border border-teal-100 p-3.5">
            <p className="text-xs text-slate-600">ລາຍຮັບລວມ</p>
            <p className="text-xl font-mono-num font-extrabold text-teal-800 mt-1">{formatLAK(totalSales)}</p>
          </div>
          <div className="rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100 p-3.5">
            <p className="text-xs text-slate-600">ຕົ້ນທຶນໂດຍປະມານ</p>
            <p className="text-xl font-mono-num font-extrabold text-amber-900 mt-1">{formatLAK(estimatedCost)}</p>
          </div>
          <div className="rounded-xl bg-gradient-to-br from-sky-50 to-indigo-50 border border-sky-100 p-3.5">
            <p className="text-xs text-slate-600">ກຳໄລສຸດທິ (ລວມ VAT {formatLAK(totalVat)})</p>
            <p className="text-xl font-mono-num font-extrabold text-indigo-900 mt-1">
              {formatLAK(Math.max(0, totalSales - estimatedCost))}
            </p>
          </div>
        </div>

        <div className="text-xs text-slate-600 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-teal-100">
          <div>ບິນຊຳລະແລ້ວ: <strong className="font-mono-num">{paidBills.length}</strong></div>
          <div>ສະມາຊິດທັງໝົດ: <strong className="font-mono-num">{customers.length}</strong></div>
          <div>ວັດຖຸດິບໃນສາງ: <strong className="font-mono-num">{ingredients.length}</strong></div>
          <div>ພະນັກງານອອນລາຍ: <strong className="font-mono-num">{staffMembers.filter((s) => s.isClockedIn).length}</strong></div>
        </div>
      </div>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const { settings, updateSettings, auditLogs, seedFirestoreData, seeding, isLiveFirestore, pushToast } = useApp();
  const [draft, setDraft] = useState(settings);
  const [showCFD, setShowCFD] = useState(false);

  const onlineUrl = typeof window !== 'undefined' ? `${window.location.origin}/?mode=online` : '';

  const handleSave = async () => {
    await updateSettings(draft);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-teal-600" />
            ຕັ້ງຄ່າລະບົບຄົບວົງຈອນ — {settings.storeName}
          </h2>
          <p className="text-xs text-slate-600">ຕັ້ງຄ່າສຽງເຕືອນ, ເວລາຊ້ອນບິນອັດຕະໂນມັດ, ລະບົບແກນສະມາຊິດ, ພາສີ, QR ແລະ PWA</p>
        </div>
        <div className="flex items-center gap-2">
          {isLiveFirestore && (
            <button
              onClick={seedFirestoreData}
              disabled={seeding}
              className="h-9 px-3.5 rounded-xl btn-gradient-sky text-xs font-bold"
            >
              {seeding ? 'ກຳລັງສ້າງຂໍ້ມູນ...' : 'ສ້າງຂໍ້ມູນເລີ່ມຕົ້ນລົງ Firebase'}
            </button>
          )}
          <button
            onClick={handleSave}
            className="h-9 px-4 rounded-xl btn-gradient-primary text-xs font-bold flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            ບັນທຶກການຕັ້ງຄ່າທັງໝົດ
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. Sound Notifications & Auto-Hide Bill Timer */}
        <div className="natural-card rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Bell className="w-4 h-4 text-teal-600" />
            ສຽງແຈ້ງເຕືອນ Real-time & ເວລາຊ້ອນບິນອັດຕະໂນມັດ
          </h3>

          <div className="space-y-2.5 text-xs">
            <label className="flex items-center justify-between rounded-xl bg-white/85 border border-teal-100 p-3 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900">ສຽງເຕືອນເມື່ອມີການຈອງ/ສັ່ງອອນລາຍເຂົ້າ</p>
                <p className="text-slate-500">ເປີດ-ປິດສຽງເຕືອນທັນທີເມື່ອລູກຄ້າສັ່ງຜ່ານມືຖື</p>
              </div>
              <input
                type="checkbox"
                checked={draft.soundOnlineBooking}
                onChange={(e) => setDraft({ ...draft, soundOnlineBooking: e.target.checked })}
                className="w-4 h-4 accent-teal-600"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl bg-white/85 border border-teal-100 p-3 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900">ສຽງເຕືອນເວລາສົ່ງຄົວ & ຄົວກົດ "ສຳເລັດ ພ້ອມເສີບ"</p>
                <p className="text-slate-500">ເປີດ-ປິດສຽງກະດິ່ງແຈ້ງພະນັກງານເສີບ</p>
              </div>
              <input
                type="checkbox"
                checked={draft.soundKitchenReady}
                onChange={(e) => setDraft({ ...draft, soundKitchenReady: e.target.checked })}
                className="w-4 h-4 accent-teal-600"
              />
            </label>

            <div className="rounded-xl bg-white/85 border border-teal-100 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  {draft.soundVolume === 0 ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-teal-600" />}
                  ລະດັບຄວາມດັງຂອງສຽງ: {Math.round(draft.soundVolume * 100)}%
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => soundEngine.playOnlineBooking(true, draft.soundVolume)}
                    className="px-2 py-1 rounded-lg bg-sky-50 text-sky-800 font-semibold"
                  >
                    ທົດສອບສຽງຈອງ
                  </button>
                  <button
                    type="button"
                    onClick={() => soundEngine.playKitchenReady(true, draft.soundVolume)}
                    className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-semibold"
                  >
                    ທົດສອບສຽງພ້ອມເສີບ
                  </button>
                </div>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={draft.soundVolume}
                onChange={(e) => setDraft({ ...draft, soundVolume: Number(e.target.value) })}
                className="w-full accent-teal-600"
              />
            </div>

            <div className="rounded-xl bg-gradient-to-r from-amber-50/70 to-white border border-amber-200 p-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-600" />
                  ເວລາຊ້ອນບິນອັດຕະໂນມັດ (ນາທີ)
                </p>
                <p className="text-slate-500">ບິນທີ່ບໍ່ມີການເຄື່ອນໄຫວເກີນເວລານີ້ຈະຖືກຊ້ອນ (0 = ປິດ)</p>
              </div>
              <input
                type="number"
                value={draft.autoHideBillMinutes}
                onChange={(e) => setDraft({ ...draft, autoHideBillMinutes: Number(e.target.value) || 0 })}
                className="w-20 h-9 px-2.5 rounded-xl border border-amber-300 font-mono-num font-bold text-center bg-white"
              />
            </div>
          </div>
        </div>

        {/* 2. Store Info, Tax, Currency, Security PIN */}
        <div className="natural-card rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-teal-600" />
            ຂໍ້ມູນຮ້ານ, ພາສີ (VAT), ອັດຕາແລກປ່ຽນ & PIN
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-600">ຊື່ຮ້ານ</label>
              <input
                type="text"
                value={draft.storeName}
                onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-xl border border-teal-200 bg-white font-bold"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">ເບີໂທຮ້ານ</label>
              <input
                type="text"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-xl border border-teal-200 bg-white font-mono-num"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">ເວລາເປີດ-ປິດ</label>
              <input
                type="text"
                value={draft.openHours}
                onChange={(e) => setDraft({ ...draft, openHours: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-xl border border-teal-200 bg-white font-mono-num"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">VAT (%)</label>
              <input
                type="number"
                value={draft.vatRate}
                onChange={(e) => setDraft({ ...draft, vatRate: Number(e.target.value) || 0 })}
                className="mt-1 w-full h-9 px-3 rounded-xl border border-teal-200 bg-white font-mono-num"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">Manager PIN (ສຳລັບ Void ບິນ)</label>
              <input
                type="text"
                value={draft.managerPin}
                onChange={(e) => setDraft({ ...draft, managerPin: e.target.value })}
                className="mt-1 w-full h-9 px-3 rounded-xl border border-teal-200 bg-white font-mono-num"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">ອັດຕາແລກປ່ຽນ THB (₭)</label>
              <input
                type="number"
                value={draft.currencyRateTHB}
                onChange={(e) => setDraft({ ...draft, currencyRateTHB: Number(e.target.value) || 0 })}
                className="mt-1 w-full h-9 px-3 rounded-xl border border-teal-200 bg-white font-mono-num"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">ອັດຕາແລກປ່ຽນ USD (₭)</label>
              <input
                type="number"
                value={draft.currencyRateUSD}
                onChange={(e) => setDraft({ ...draft, currencyRateUSD: Number(e.target.value) || 0 })}
                className="mt-1 w-full h-9 px-3 rounded-xl border border-teal-200 bg-white font-mono-num"
              />
            </div>
          </div>
        </div>

        {/* 3. Store QR Ordering Link & PWA Desktop/Update Center */}
        <div className="natural-card rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <QrCode className="w-4 h-4 text-sky-600" />
            QR ໜ້າແວບສັ່ງອອນລາຍຜ່ານມືຖື & ຕິດຕັ້ງແອັບລົງຄອມ/ອັບເດດ
          </h3>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="p-2.5 rounded-xl bg-white border border-teal-100 shrink-0">
              <QRCodeSVG value={onlineUrl} size={110} />
            </div>
            <div className="space-y-2 flex-1 min-w-0">
              <p className="text-xs text-slate-600">
                ໃຫ້ລູກຄ້າສະແກນ QR ນີ້ເພື່ອເຂົ້າໜ້າສັ່ງອາຫານ ແລະ ຈອງໂຕະໄດ້ທັນທີຜ່ານໂທລະສັບ:
              </p>
              <div className="flex gap-1.5">
                <input
                  readOnly
                  value={onlineUrl}
                  className="flex-1 h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono-num"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(onlineUrl);
                    pushToast('ສຳເນົາລິ້ງໜ້າແວບສັ່ງອອນລາຍແລ້ວ', undefined, 'sky');
                  }}
                  className="h-8 px-2.5 rounded-lg bg-white border border-teal-200 text-xs font-semibold flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="pt-1">
                <PWAControls />
              </div>
            </div>
          </div>
        </div>

        {/* 4. CFD Preview & Audit Logs */}
        <div className="natural-card rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Monitor className="w-4 h-4 text-teal-600" />
              ຈໍສະແດງຜົນລູກຄ້າ (CFD) & ບັນທຶກການໃຊ້ງານ
            </h3>
            <button
              onClick={() => setShowCFD((v) => !v)}
              className="h-8 px-3 rounded-lg btn-gradient-sky text-xs font-semibold"
            >
              {showCFD ? 'ປິດຈໍ CFD' : 'ເບິ່ງຈໍ CFD'}
            </button>
          </div>
          {showCFD && (
            <div className="rounded-xl bg-gradient-to-r from-teal-700 via-emerald-700 to-amber-600 text-white p-4 text-center space-y-1">
              <p className="text-sm font-extrabold">{draft.storeName}</p>
              <p className="text-xs opacity-90">{draft.cfdMessage}</p>
            </div>
          )}
          <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 text-[11px]">
            {auditLogs.slice(0, 8).map((a) => (
              <div key={a.id} className="py-1.5 flex justify-between gap-2">
                <span>
                  <strong className="text-slate-800">{a.action}</strong> · {a.details}
                </span>
                <span className="text-slate-400 font-mono-num shrink-0">{formatDateTime(a.createdAtMs)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
