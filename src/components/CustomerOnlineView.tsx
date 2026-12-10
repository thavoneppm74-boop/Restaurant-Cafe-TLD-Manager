import React, { useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Coffee,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Users,
  Utensils,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../services/firebase';
import { BillItem } from '../types/pos';
import { createSafeId, formatLAK, formatTimeHM } from '../utils/formatters';

interface Props {
  initialTableId?: string | null;
  onExitToPOS?: () => void;
}

export const CustomerOnlineView: React.FC<Props> = ({ initialTableId, onExitToPOS }) => {
  const { menuItems, tables, settings, pushToast } = useApp();
  const [requestType, setRequestType] = useState<'dine_in_qr' | 'table_booking' | 'takeaway_qr'>(
    initialTableId ? 'dine_in_qr' : 'table_booking'
  );
  const [selectedTableId, setSelectedTableId] = useState(initialTableId || '');
  const [guestCount, setGuestCount] = useState(2);
  const [reservationTime, setReservationTime] = useState('18:30 ມື້ນີ້');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [memberCode, setMemberCode] = useState('');
  const [note, setNote] = useState('');
  const [cart, setCart] = useState<BillItem[]>([]);
  const [selectedCat, setSelectedCat] = useState('ທັງໝົດ');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<{ id: string; orderNumber: string; status: string } | null>(null);

  const freeTables = useMemo(() => tables.filter((t) => t.status === 'free'), [tables]);
  const categories = useMemo(() => ['ທັງໝົດ', ...Array.from(new Set(menuItems.map((m) => m.category)))], [menuItems]);
  const filteredMenu = useMemo(
    () => menuItems.filter((m) => m.isAvailable && (selectedCat === 'ທັງໝົດ' || m.category === selectedCat)),
    [menuItems, selectedCat]
  );

  const totalAmount = cart.reduce((s, it) => s + it.price * it.qty, 0);

  // Live listen to customer's non-PII ticket status
  useEffect(() => {
    if (!submittedTicket?.id) return;
    const unsub = onSnapshot(
      doc(db, 'online_order_tickets', submittedTicket.id),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { status?: string };
          if (data.status) {
            setSubmittedTicket((prev) => (prev ? { ...prev, status: data.status! } : null));
          }
        }
      },
      (err) => {
        console.warn('Online ticket listener warning:', err);
      }
    );
    return unsub;
  }, [submittedTicket?.id]);

  const addToCart = (itemId: string) => {
    const m = menuItems.find((x) => x.id === itemId);
    if (!m) return;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.menuItemId === itemId);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          lineId: createSafeId('cl'),
          menuItemId: m.id,
          name: m.name,
          price: m.price,
          qty: 1,
          station: m.station,
          kitchenStatus: 'confirmed',
          addedAt: formatTimeHM(),
        },
      ];
    });
  };

  const updateCartQty = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.menuItemId === menuItemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || customerPhone.trim().length < 4) {
      pushToast('ກະລຸນາປ້ອນຊື່ ແລະ ເບີໂທຕິດຕໍ່', undefined, 'amber');
      return;
    }
    setSubmitting(true);
    const id = createSafeId('onl');
    const orderNumber = `QR-${Math.floor(200 + Math.random() * 799)}`;
    const chosenTable = tables.find((t) => t.id === selectedTableId);

    try {
      await setDoc(doc(db, 'online_orders', id), {
        branchId: 'main',
        orderNumber,
        requestType,
        tableId: chosenTable?.id || '',
        tableName: (chosenTable?.name || '').slice(0, 64),
        guestCount: Math.max(1, Math.min(100, guestCount)),
        customerName: customerName.trim().slice(0, 100),
        customerPhone: customerPhone.trim().slice(0, 32),
        memberCode: memberCode.trim().slice(0, 64),
        reservationTime: requestType === 'table_booking' ? reservationTime.trim().slice(0, 64) : '',
        note: note.trim().slice(0, 300),
        items: cart.slice(0, 50).map((it) => ({
          ...it,
          note: (it.note || '').slice(0, 200),
        })),
        totalAmount,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'online_order_tickets', id), {
        branchId: 'main',
        orderNumber,
        tableName: chosenTable?.name || '',
        status: 'pending',
        updatedAt: serverTimestamp(),
      });

      setSubmittedTicket({ id, orderNumber, status: 'pending' });
      setCart([]);
      pushToast('ສົ່ງລາຍການສັ່ງ/ຈອງໂຕະສຳເລັດ!', `ເລກທີ ${orderNumber}`, 'emerald');
    } catch (err) {
      pushToast('ບໍ່ສາມາດສົ່ງຂໍ້ມູນໄດ້', err instanceof Error ? err.message : undefined, 'rose');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pb-28 bg-gradient-to-b from-teal-50/80 via-white to-amber-50/70">
      {/* Compact Sticky Mobile Top Bar */}
      <header className="sticky top-0 z-30 h-14 px-4 bg-white/85 backdrop-blur-md border-b border-teal-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onExitToPOS && (
            <button
              onClick={onExitToPOS}
              className="p-2 rounded-xl bg-teal-50 text-teal-800 shrink-0"
              title="ກັບໄປໜ້າ POS"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold text-slate-900 truncate">{settings.storeName}</h1>
            <p className="text-[11px] text-teal-700 font-semibold truncate">ສັ່ງເມນູ & ຈອງໂຕະອອນລາຍ</p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-100 to-teal-100 text-[11px] font-bold text-teal-900 shrink-0">
          ເປີດ {settings.openHours}
        </span>
      </header>

      <div className="max-w-5xl mx-auto px-4 pt-4 space-y-5">
        {submittedTicket ? (
          <div className="rounded-3xl bg-gradient-to-br from-white via-emerald-50/50 to-teal-50/50 border border-emerald-200 p-6 shadow-lg text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl btn-gradient-primary mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">ສົ່ງຄຳສັ່ງສຳເລັດແລ້ວ!</h2>
            <p className="text-sm font-mono-num font-bold text-teal-700">ເລກທີອໍເດີ້: {submittedTicket.orderNumber}</p>
            <p className="text-xs text-slate-600">
              ສະຖານະປັດຈຸບັນ:{' '}
              <strong className="text-emerald-700">
                {submittedTicket.status === 'accepted'
                  ? 'ຮ້ານຮັບອໍເດີ້ແລ້ວ'
                  : submittedTicket.status === 'ready'
                  ? 'ພ້ອມເສີບແລ້ວ!'
                  : submittedTicket.status === 'rejected'
                  ? 'ຖືກປະຕິເສດ'
                  : 'ກຳລັງລໍຖ້າຮ້ານຢືນຢັນ...'}
              </strong>
            </p>
            <button
              onClick={() => setSubmittedTicket(null)}
              className="mt-2 h-11 px-6 rounded-xl btn-gradient-primary text-xs font-bold"
            >
              ສັ່ງເມນູ ຫຼື ຈອງເພີ່ມເຕີມ
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Menu Browsing */}
            <div className="lg:col-span-7 space-y-4">
              {/* Service Mode Selector */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'table_booking', label: 'ຈອງໂຕະລ່ວງໜ້າ', icon: CalendarClock },
                  { id: 'dine_in_qr', label: 'ສັ່ງນັ່ງໃນຮ້ານ', icon: Utensils },
                  { id: 'takeaway_qr', label: 'ສັ່ງກັບບ້ານ', icon: ShoppingBag },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = requestType === m.id;
                  return (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setRequestType(m.id as typeof requestType)}
                      className={`h-12 px-2 rounded-2xl text-xs font-bold flex flex-col items-center justify-center gap-1 border transition ${
                        active
                          ? 'btn-gradient-primary border-transparent shadow-md'
                          : 'bg-white/90 border-teal-200 text-slate-700'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Categories */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {categories.map((cat) => (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => setSelectedCat(cat)}
                    className={`h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                      selectedCat === cat ? 'btn-gradient-amber shadow-sm' : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Menu Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredMenu.map((item) => {
                  const inCart = cart.find((c) => c.menuItemId === item.id);
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-gradient-to-br from-white via-teal-50/25 to-amber-50/25 border border-teal-100 p-3.5 shadow-sm flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-teal-700 inline-flex items-center gap-1">
                          <Coffee className="w-3 h-3" /> {item.category}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 truncate">{item.name}</h4>
                        <p className="text-xs font-mono-num font-extrabold text-teal-700 mt-1">
                          {formatLAK(item.price)}
                        </p>
                      </div>

                      {inCart ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, -1)}
                            className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-6 text-center text-sm font-mono-num font-bold">{inCart.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, 1)}
                            className="w-9 h-9 rounded-xl btn-gradient-primary flex items-center justify-center"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(item.id)}
                          className="h-10 px-3.5 rounded-xl btn-gradient-primary text-xs font-bold shrink-0"
                        >
                          + ເລືອກ
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Table Reservation & Customer Details */}
            <div className="lg:col-span-5">
              <div className="natural-card rounded-3xl p-4 shadow-md space-y-3.5 sticky top-18">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  ລາຍລະອຽດການສັ່ງ & ຈອງໂຕະ
                </h3>

                {(requestType === 'table_booking' || requestType === 'dine_in_qr') && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700">ເລືອກໂຕະທີ່ຫວ່າງ ({freeTables.length} ໂຕະ)</label>
                    <select
                      value={selectedTableId}
                      onChange={(e) => setSelectedTableId(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-teal-200 text-xs bg-white"
                    >
                      <option value="">-- ໃຫ້ຮ້ານຈັດໂຕະຫວ່າງໃຫ້ --</option>
                      {freeTables.map((t) => (
                        <option key={t.id} value={t.id}>
                          ໂຕະ {t.name} ({t.zoneName} · {t.seats} ບ່ອນ)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> ຈຳນວນທ່ານ
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={guestCount}
                      onChange={(e) => setGuestCount(Number(e.target.value) || 1)}
                      className="mt-1 w-full h-10 px-3 rounded-xl border border-teal-200 text-xs font-mono-num bg-white"
                    />
                  </div>
                  {requestType === 'table_booking' && (
                    <div>
                      <label className="text-xs font-bold text-slate-700">ເວລາມາຮອດ</label>
                      <input
                        type="text"
                        value={reservationTime}
                        onChange={(e) => setReservationTime(e.target.value)}
                        className="mt-1 w-full h-10 px-3 rounded-xl border border-teal-200 text-xs bg-white"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="ຊື່ຂອງທ່ານ *"
                    className="w-full h-11 px-3 rounded-xl border border-teal-200 text-xs bg-white"
                  />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="ເບີໂທຕິດຕໍ່ 020... *"
                    className="w-full h-11 px-3 rounded-xl border border-teal-200 text-xs bg-white font-mono-num"
                  />
                  <input
                    type="text"
                    value={memberCode}
                    onChange={(e) => setMemberCode(e.target.value)}
                    placeholder="ລະຫັດສະມາຊິດ (ຖ້າມີ ເຊັ່ນ TLD-MEM-1001)"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white font-mono-num"
                  />
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="ໝາຍເຫດເພີ່ມເຕີມ (ເຊັ່ນ: ບໍ່ໃສ່ຜັກ, ຫວານໜ້ອຍ)"
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white"
                  />
                </div>

                {cart.length > 0 && (
                  <div className="rounded-xl bg-teal-50/60 border border-teal-100 p-3 space-y-1 text-xs">
                    <div className="font-bold text-teal-900">ລາຍການທີ່ເລືອກ ({cart.length})</div>
                    {cart.map((c) => (
                      <div key={c.menuItemId} className="flex justify-between">
                        <span>{c.name} x{c.qty}</span>
                        <span className="font-mono-num">{formatLAK(c.price * c.qty)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between font-extrabold text-sm pt-1 border-t border-teal-200 text-teal-900">
                      <span>ລວມທັງໝົດ:</span>
                      <span className="font-mono-num">{formatLAK(totalAmount)}</span>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-2xl btn-gradient-primary text-sm font-extrabold shadow-lg disabled:opacity-60"
                >
                  {submitting ? 'ກຳລັງສົ່ງຂໍ້ມູນ...' : 'ຢືນຢັນສັ່ງອໍເດີ້ / ຈອງໂຕະ'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
