import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  Gift,
  Lock,
  Printer,
  QrCode,
  ScanLine,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Bill, Customer, RoleLevel } from '../types/pos';
import { formatDateTime, formatLAK, ROLE_LABELS } from '../utils/formatters';
import { ReceiptModal } from './ReceiptModal';

export const MembersView: React.FC = () => {
  const { customers, settings, updateSettings, findOrCreateMember, recordMemberScan } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [scanInput, setScanInput] = useState('');
  const [scanSpend, setScanSpend] = useState('0');
  const [qrCustomer, setQrCustomer] = useState<Customer | null>(null);

  // Loyalty scan config local inputs
  const [scanBonus, setScanBonus] = useState(String(settings.loyaltyScanBonus));
  const [ptsPer10k, setPtsPer10k] = useState(String(settings.loyaltyPointsPer10k));

  return (
    <div className="space-y-4">
      {/* Loyalty Scan Config + Scan Check-in */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="natural-card rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <ScanLine className="w-4 h-4 text-teal-600" />
            ສະແກນແກນສະມາຊິດເມື່ອມາຊື້ (Check-in & Loyalty Scan)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="ລະຫັດ TLD-MEM-... ຫຼື ເບີໂທ"
              className="sm:col-span-2 h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white font-mono-num"
            />
            <input
              type="number"
              value={scanSpend}
              onChange={(e) => setScanSpend(e.target.value)}
              placeholder="ຍອດຊື້ (₭)"
              className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white font-mono-num"
            />
          </div>
          <button
            onClick={async () => {
              if (!scanInput.trim()) return;
              await recordMemberScan(scanInput, Number(scanSpend) || 0);
              setScanInput('');
            }}
            className="w-full h-10 rounded-xl btn-gradient-primary text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <QrCode className="w-4 h-4" />
            ຢືນຢັນສະແກນແກນ (+{settings.loyaltyScanBonus} ແຕ້ມ / ຄັ້ງ)
          </button>
        </div>

        <div className="natural-card rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-600" />
            ຕັ້ງຄ່າສ້າງແກນສະມາຊິດ (ກົດການສະສົມແຕ້ມແຕ່ລະຄັ້ງ)
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-semibold text-slate-600">ແຕ້ມໂບນັດຕໍ່ 1 ຄັ້ງສະແກນ</label>
              <input
                type="number"
                value={scanBonus}
                onChange={(e) => setScanBonus(e.target.value)}
                className="mt-1 w-full h-9 px-3 rounded-xl border border-teal-200 text-xs font-mono-num bg-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">ແຕ້ມຕໍ່ຍອດຊື້ທຸກ 10,000 ₭</label>
              <input
                type="number"
                value={ptsPer10k}
                onChange={(e) => setPtsPer10k(e.target.value)}
                className="mt-1 w-full h-9 px-3 rounded-xl border border-teal-200 text-xs font-mono-num bg-white"
              />
            </div>
          </div>
          <button
            onClick={() =>
              updateSettings({
                loyaltyScanBonus: Number(scanBonus) || 0,
                loyaltyPointsPer10k: Number(ptsPer10k) || 0,
              })
            }
            className="w-full h-9 rounded-xl btn-gradient-amber text-xs font-bold"
          >
            ບັນທຶກກົດການສ້າງແກນສະມາຊິດ
          </button>
        </div>
      </div>

      {/* Register Member */}
      <div className="natural-card rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="ຊື່ສະມາຊິດໃໝ່..."
          className="flex-1 h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
        />
        <input
          type="text"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="ເບີໂທ 020..."
          className="sm:w-48 h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white font-mono-num"
        />
        <button
          onClick={async () => {
            if (!name.trim()) return;
            await findOrCreateMember(name, phone);
            setName('');
            setPhone('');
          }}
          className="h-9 px-4 rounded-xl btn-gradient-sky text-xs font-bold flex items-center justify-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" />
          ສະໝັກສະມາຊິດໃໝ່
        </button>
      </div>

      {/* Member Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {customers.map((c) => (
          <div key={c.id} className="natural-card rounded-2xl p-4 shadow-sm space-y-2.5">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">{c.name}</h4>
                <p className="text-xs font-mono-num text-slate-500">{c.phone} · {c.memberCode}</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-amber-100 to-yellow-100 border border-amber-200 text-amber-900 text-[11px] font-bold">
                {c.tier}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center rounded-xl bg-gradient-to-r from-teal-50/70 to-emerald-50/70 p-2">
              <div>
                <p className="text-[10px] text-slate-500">ແຕ້ມສະສົມ</p>
                <p className="text-sm font-mono-num font-extrabold text-teal-800">{c.points}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">ສະແກນແລ້ວ</p>
                <p className="text-sm font-mono-num font-extrabold text-slate-900">{c.scanCount} ຄັ້ງ</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">ຍອດໃຊ້ຈ່າຍ</p>
                <p className="text-xs font-mono-num font-bold text-slate-800">{formatLAK(c.totalSpent)}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => recordMemberScan(c.memberCode, 0)}
                className="flex-1 h-8 rounded-lg btn-gradient-primary text-[11px] font-bold"
              >
                + ສະແກນແກນ (+{settings.loyaltyScanBonus})
              </button>
              <button
                onClick={() => setQrCustomer(c)}
                className="h-8 px-3 rounded-lg bg-white border border-teal-200 text-teal-800 text-[11px] font-semibold flex items-center gap-1"
              >
                <QrCode className="w-3.5 h-3.5" />
                ບັດ QR
              </button>
            </div>
          </div>
        ))}
      </div>

      {qrCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs rounded-2xl bg-gradient-to-br from-white via-teal-50/40 to-amber-50/40 border border-teal-200 p-5 shadow-2xl text-center space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-teal-900">ບັດສະມາຊິດ {settings.storeName}</span>
              <button onClick={() => setQrCustomer(null)}><X className="w-4 h-4 text-slate-500" /></button>
            </div>
            <div className="inline-flex p-3 rounded-xl bg-white border border-teal-100">
              <QRCodeSVG value={qrCustomer.memberCode} size={160} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-900">{qrCustomer.name}</p>
              <p className="text-xs font-mono-num text-teal-700 font-bold">{qrCustomer.memberCode}</p>
              <p className="text-xs text-slate-500">{qrCustomer.tier} · {qrCustomer.points} ແຕ້ມ</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const TransactionsCreditView: React.FC<{ initialMode?: 'transactions' | 'credit' }> = ({
  initialMode = 'transactions',
}) => {
  const { bills, settings, voidBill, settleCustomerCredit, pushToast } = useApp();
  const [mode, setMode] = useState(initialMode);
  const [receiptBill, setReceiptBill] = useState<Bill | null>(null);
  const [voidTarget, setVoidTarget] = useState<Bill | null>(null);
  const [pinInput, setPinInput] = useState('');

  const visibleBills = mode === 'credit' ? bills.filter((b) => b.status === 'credit') : bills;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setMode('transactions')}
          className={`h-9 px-4 rounded-xl text-xs font-semibold ${
            mode === 'transactions' ? 'btn-gradient-primary shadow-sm' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          ປະຫວັດທຸລະກຳທັງໝົດ ({bills.length})
        </button>
        <button
          onClick={() => setMode('credit')}
          className={`h-9 px-4 rounded-xl text-xs font-semibold ${
            mode === 'credit' ? 'btn-gradient-rose shadow-sm' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          ບິນຕິດໜີ້ຄ້າງຊຳລະ ({bills.filter((b) => b.status === 'credit').length})
        </button>
      </div>

      <div className="natural-card rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-gradient-to-r from-teal-50 to-emerald-50 text-teal-900 font-bold">
              <tr>
                <th className="py-3 px-4">ເລກບິນ</th>
                <th className="py-3 px-4">ໂຕະ / ລູກຄ້າ</th>
                <th className="py-3 px-4">ສະຖານະ</th>
                <th className="py-3 px-4">ຊ່ອງທາງ</th>
                <th className="py-3 px-4 text-right">ຍອດເງິນ</th>
                <th className="py-3 px-4 text-right">ຈັດການ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleBills.map((b) => (
                <tr key={b.id} className="hover:bg-teal-50/25">
                  <td className="py-2.5 px-4 font-mono-num font-bold text-slate-900">
                    {b.billNumber}
                    <div className="text-[10px] text-slate-400 font-normal">{formatDateTime(b.createdAtMs)}</div>
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="font-semibold text-slate-800">{b.tableName ? `ໂຕະ ${b.tableName}` : b.orderType}</span>
                    {b.customerName && <div className="text-[11px] text-slate-500">{b.customerName} ({b.customerPhone})</div>}
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        b.status === 'paid'
                          ? 'bg-emerald-100 text-emerald-900'
                          : b.status === 'credit'
                          ? 'bg-rose-100 text-rose-900'
                          : b.status === 'voided'
                          ? 'bg-slate-200 text-slate-600'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {b.status === 'paid'
                        ? 'ຊຳລະແລ້ວ'
                        : b.status === 'credit'
                        ? 'ຕິດໜີ້'
                        : b.status === 'voided'
                        ? 'ຍົກເລີກ'
                        : 'ເປີດຢູ່'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">{b.paymentMethod || '-'}</td>
                  <td className="py-2.5 px-4 text-right font-mono-num font-bold text-teal-800">
                    {formatLAK(b.status === 'credit' ? b.debtAmount : b.totalAmount)}
                  </td>
                  <td className="py-2.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      onClick={() => setReceiptBill(b)}
                      className="h-7 px-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 inline-flex items-center gap-1"
                    >
                      <Printer className="w-3 h-3" />
                      ພິມຄືນ
                    </button>
                    {b.status === 'credit' && (
                      <button
                        onClick={() => settleCustomerCredit(b.id, b.debtAmount, 'ເງິນສົດ')}
                        className="h-7 px-2.5 rounded-lg btn-gradient-primary text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <CreditCard className="w-3 h-3" />
                        ຮັບຊຳລະໜີ້
                      </button>
                    )}
                    {b.status !== 'voided' && (
                      <button
                        onClick={() => setVoidTarget(b)}
                        className="h-7 px-2 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-semibold"
                      >
                        Void
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {voidTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-2xl space-y-3">
            <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-rose-600" />
              ໃສ່ລະຫັດ PIN ຜູ້ຈັດການເພື່ອຍົກເລີກບິນ {voidTarget.billNumber}
            </h4>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="PIN (ຄ່າເລີ່ມຕົ້ນ 1234)"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 font-mono-num text-center"
            />
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  if (pinInput !== settings.managerPin) {
                    pushToast('ລະຫັດ PIN ບໍ່ຖືກຕ້ອງ', undefined, 'rose');
                    return;
                  }
                  await voidBill(voidTarget.id, 'ຍົກເລີກໂດຍຜູ້ຈັດການ');
                  setVoidTarget(null);
                  setPinInput('');
                }}
                className="flex-1 h-9 rounded-xl btn-gradient-rose text-xs font-bold"
              >
                ຢືນຢັນ Void
              </button>
              <button
                onClick={() => {
                  setVoidTarget(null);
                  setPinInput('');
                }}
                className="px-4 h-9 rounded-xl bg-slate-100 text-xs font-semibold"
              >
                ຍົກເລີກ
              </button>
            </div>
          </div>
        </div>
      )}

      <ReceiptModal bill={receiptBill} onClose={() => setReceiptBill(null)} />
    </div>
  );
};

export const StaffShiftsPromosView: React.FC<{ initialTab?: 'staff' | 'shifts' | 'attendance' | 'promotions' }> = ({
  initialTab = 'staff',
}) => {
  const {
    staffMembers,
    activeStaff,
    setActiveStaff,
    activeShift,
    openShift,
    closeShift,
    promotions,
    saveStaffMember,
    toggleStaffClockIn,
    savePromotion,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState(initialTab);
  const [openingCash, setOpeningCash] = useState('1000000');
  const [closingCash, setClosingCash] = useState('1000000');
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<RoleLevel>('cashier_l6');
  const [promoName, setPromoName] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoVal, setPromoVal] = useState('10');

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        {[
          { id: 'staff', label: 'ພະນັກງານ & ລະດັບສິດ' },
          { id: 'shifts', label: 'ກະວຽກ & ລິ້ນຊັກເງິນ' },
          { id: 'attendance', label: 'ເວລາເຮັດວຽກ (Clock In/Out)' },
          { id: 'promotions', label: 'ໂປຣໂມຊັນ & ຄູປອງ' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`h-9 px-3.5 rounded-xl text-xs font-semibold ${
              tab === t.id ? 'btn-gradient-primary shadow-sm' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'staff' && (
        <div className="space-y-4">
          <div className="natural-card rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="ຊື່ພະນັກງານ..."
              className="flex-1 h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
            />
            <select
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as RoleLevel)}
              className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
            >
              {Object.entries(ROLE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label} ({v.level})
                </option>
              ))}
            </select>
            <button
              onClick={async () => {
                if (!staffName.trim()) return;
                await saveStaffMember({ name: staffName.trim(), roleLevel: staffRole });
                setStaffName('');
                pushToast('ເພີ່ມພະນັກງານສຳເລັດ', undefined, 'emerald');
              }}
              className="h-9 px-4 rounded-xl btn-gradient-primary text-xs font-bold"
            >
              + ເພີ່ມພະນັກງານ
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {staffMembers.map((st) => {
              const roleInfo = ROLE_LABELS[st.roleLevel];
              const isCurrent = activeStaff.id === st.id;
              return (
                <div key={st.id} className="natural-card rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-teal-600" />
                      <span className="text-sm font-bold text-slate-900">{st.name}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {roleInfo.label} · <span className="font-mono-num">{roleInfo.level}</span>
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setActiveStaff(st);
                      pushToast(`ປ່ຽນຜູ້ໃຊ້ເປັນ ${st.name}`, roleInfo.label, 'sky');
                    }}
                    className={`h-8 px-3 rounded-lg text-xs font-bold ${
                      isCurrent ? 'btn-gradient-primary' : 'bg-white border border-teal-200 text-teal-800'
                    }`}
                  >
                    {isCurrent ? 'ກຳລັງໃຊ້ງານ' : 'ສະຫຼັບຜູ້ໃຊ້'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'shifts' && (
        <div className="natural-card rounded-2xl p-5 shadow-sm max-w-lg space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-teal-600" />
            ສະຖານະກະວຽກປັດຈຸບັນ
          </h3>
          {activeShift ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 p-3.5 text-xs space-y-1">
                <p className="font-bold text-emerald-900">ກະວຽກກຳລັງເປີດຢູ່ · ພະນັກງານ: {activeShift.staffName}</p>
                <p className="font-mono-num text-slate-700">ເງິນທອນຕົ້ນກະ: {formatLAK(activeShift.openingCash)}</p>
                <p className="font-mono-num text-slate-500">ເປີດເວລາ: {formatDateTime(activeShift.openedAtMs)}</p>
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={closingCash}
                  onChange={(e) => setClosingCash(e.target.value)}
                  placeholder="ຍອດເງິນສົດໃນລິ້ນຊັກ"
                  className="flex-1 h-10 px-3 rounded-xl border border-teal-200 font-mono-num text-sm bg-white"
                />
                <button
                  onClick={() => closeShift(Number(closingCash) || 0)}
                  className="h-10 px-4 rounded-xl btn-gradient-rose text-xs font-bold"
                >
                  ປິດກະຂາຍ (Close Shift)
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="number"
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
                placeholder="ເງິນທອນຕົ້ນກະ (₭)"
                className="flex-1 h-10 px-3 rounded-xl border border-teal-200 font-mono-num text-sm bg-white"
              />
              <button
                onClick={() => openShift(Number(openingCash) || 0)}
                className="h-10 px-4 rounded-xl btn-gradient-primary text-xs font-bold"
              >
                ເປີດກະຂາຍ (Open Shift)
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'attendance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {staffMembers.map((st) => (
            <div key={st.id} className="natural-card rounded-2xl p-4 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock className={`w-5 h-5 ${st.isClockedIn ? 'text-emerald-600' : 'text-slate-400'}`} />
                <div>
                  <p className="text-sm font-bold text-slate-900">{st.name}</p>
                  <p className="text-xs text-slate-500">
                    {st.isClockedIn ? 'ກຳລັງເຂົ້າວຽກ (Clocked In)' : 'ອອກວຽກແລ້ວ'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => toggleStaffClockIn(st.id)}
                className={`h-9 px-3.5 rounded-xl text-xs font-bold ${
                  st.isClockedIn ? 'btn-gradient-amber' : 'btn-gradient-primary'
                }`}
              >
                {st.isClockedIn ? 'Clock Out' : 'Clock In'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'promotions' && (
        <div className="space-y-4">
          <div className="natural-card rounded-2xl p-4 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={promoName}
              onChange={(e) => setPromoName(e.target.value)}
              placeholder="ຊື່ໂປຣໂມຊັນ..."
              className="sm:col-span-2 h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
            />
            <input
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="ລະຫັດໂຄ້ດ (ເຊັ່ນ TLD20)"
              className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white font-mono-num"
            />
            <div className="flex gap-2">
              <input
                type="number"
                value={promoVal}
                onChange={(e) => setPromoVal(e.target.value)}
                placeholder="%"
                className="w-20 h-9 px-2.5 rounded-xl border border-teal-200 text-xs bg-white font-mono-num"
              />
              <button
                onClick={async () => {
                  if (!promoName.trim()) return;
                  await savePromotion({
                    name: promoName.trim(),
                    code: promoCode.trim().toUpperCase() || 'TLD10',
                    discountType: Number(promoVal) > 100 ? 'fixed' : 'percent',
                    value: Number(promoVal) || 10,
                  });
                  setPromoName('');
                  setPromoCode('');
                  pushToast('ສ້າງໂປຣໂມຊັນສຳເລັດ', undefined, 'emerald');
                }}
                className="flex-1 h-9 px-3 rounded-xl btn-gradient-primary text-xs font-bold"
              >
                + ສ້າງ
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {promotions.map((p) => (
              <div key={p.id} className="natural-card rounded-2xl p-4 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Gift className="w-5 h-5 text-amber-600" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{p.name}</p>
                    <p className="text-xs font-mono-num text-teal-700">
                      ໂຄ້ດ: {p.code} · ຫຼຸດ {p.discountType === 'percent' ? `${p.value}%` : formatLAK(p.value)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => savePromotion({ id: p.id, active: !p.active })}
                  className={`h-8 px-3 rounded-lg text-xs font-bold ${
                    p.active ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {p.active ? (
                    <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> ເປີດໃຊ້</span>
                  ) : (
                    'ປິດຊົ່ວຄາວ'
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
