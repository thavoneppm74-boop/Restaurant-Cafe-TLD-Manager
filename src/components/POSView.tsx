import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  Minus,
  PauseCircle,
  Phone,
  Plus,
  Printer,
  QrCode,
  Search,
  Sparkles,
  Tag,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Utensils,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Bill, DiningTable, OrderType, PosFilterTab } from '../types/pos';
import { formatLAK } from '../utils/formatters';
import { ReceiptModal } from './ReceiptModal';

export const POSView: React.FC<{ initialBillId?: string | null }> = ({ initialBillId }) => {
  const {
    bills,
    tables,
    menuItems,
    customers,
    promotions,
    onlineOrders,
    settings,
    createBill,
    addItemToBill,
    updateBillItemQty,
    toggleBillHidden,
    updateBillMetadata,
    sendBillToKitchen,
    checkoutBill,
    findOrCreateMember,
    recordMemberScan,
    pushToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<PosFilterTab>('dine_in');
  const [selectedBillId, setSelectedBillId] = useState<string | null>(initialBillId || bills[0]?.id || null);
  const [showHiddenBills, setShowHiddenBills] = useState(false);
  const [searchMenu, setSearchMenu] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ທັງໝົດ');

  // Inline customer/member state
  const [custNameInput, setCustNameInput] = useState('');
  const [custPhoneInput, setCustPhoneInput] = useState('');
  const [scanCodeInput, setScanCodeInput] = useState('');
  const [showScanInput, setShowScanInput] = useState(false);

  // Checkout & Promo modals
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('ເງິນສົດ');
  const [receivedCash, setReceivedCash] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [receiptModalBill, setReceiptModalBill] = useState<{ bill: Bill; sample: boolean } | null>(null);

  const pendingOnlineCount = onlineOrders.filter((o) => o.status === 'pending').length;

  const tabCounts = useMemo(() => {
    const active = bills.filter((b) => b.status === 'open' || b.status === 'held' || b.status === 'credit');
    return {
      dine_in: active.filter((b) => b.orderType === 'dine_in' && b.status !== 'credit').length,
      takeaway: active.filter((b) => b.orderType === 'takeaway' && b.status !== 'credit').length,
      delivery: active.filter((b) => b.orderType === 'delivery' && b.status !== 'credit').length,
      online_booking:
        active.filter((b) => b.orderType === 'online_booking' && b.status !== 'credit').length +
        pendingOnlineCount,
      credit: active.filter((b) => b.status === 'credit').length,
      all: active.length + pendingOnlineCount,
    };
  }, [bills, pendingOnlineCount]);

  const filteredBills = useMemo(() => {
    const active = bills.filter((b) => b.status === 'open' || b.status === 'held' || b.status === 'credit');
    const byTab = active.filter((b) => {
      if (activeTab === 'all') return true;
      if (activeTab === 'credit') return b.status === 'credit';
      return b.orderType === activeTab && b.status !== 'credit';
    });
    return showHiddenBills ? byTab : byTab.filter((b) => !b.isHidden);
  }, [bills, activeTab, showHiddenBills]);

  const hiddenCountInTab = useMemo(() => {
    const active = bills.filter((b) => b.status === 'open' || b.status === 'held' || b.status === 'credit');
    return active.filter((b) => {
      const matchTab =
        activeTab === 'all'
          ? true
          : activeTab === 'credit'
          ? b.status === 'credit'
          : b.orderType === activeTab && b.status !== 'credit';
      return matchTab && b.isHidden;
    }).length;
  }, [bills, activeTab]);

  const freeTables = useMemo(() => tables.filter((t) => t.status === 'free'), [tables]);

  const activeBill = useMemo(
    () => bills.find((b) => b.id === selectedBillId) || filteredBills[0] || null,
    [bills, selectedBillId, filteredBills]
  );

  const categories = useMemo(
    () => ['ທັງໝົດ', ...Array.from(new Set(menuItems.map((m) => m.category)))],
    [menuItems]
  );

  const filteredMenu = useMemo(() => {
    const q = searchMenu.trim().toLowerCase();
    return menuItems.filter((m) => {
      const matchCat = selectedCategory === 'ທັງໝົດ' || m.category === selectedCategory;
      const matchSearch = !q || m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [menuItems, selectedCategory, searchMenu]);

  // Inline Customer search matching
  const matchedMember = useMemo(() => {
    const n = custNameInput.trim().toLowerCase();
    const p = custPhoneInput.trim().replace(/\s+/g, '');
    if (!n && !p) return null;
    return (
      customers.find(
        (c) =>
          (n.length >= 2 && (c.name.toLowerCase().includes(n) || c.memberCode.toLowerCase().includes(n))) ||
          (p.length >= 4 && c.phone.replace(/\s+/g, '').includes(p))
      ) || null
    );
  }, [customers, custNameInput, custPhoneInput]);

  const handleTabClick = (tab: PosFilterTab) => {
    setActiveTab(tab);
    const matching = bills.filter((b) => {
      if (b.status === 'paid' || b.status === 'voided') return false;
      if (tab === 'all') return true;
      if (tab === 'credit') return b.status === 'credit';
      return b.orderType === tab && b.status !== 'credit';
    });
    if (matching.length > 0) {
      setSelectedBillId(matching[0].id);
    }
  };

  const handleOpenFreeTableBill = async (table: DiningTable) => {
    const created = await createBill({ orderType: 'dine_in', table, guestCount: 2 });
    setSelectedBillId(created.id);
    pushToast(`ເປີດບິນໂຕະ ${table.name} ສຳເລັດ`, 'ກະລຸນາເລືອກເມນູເພື່ອສັ່ງອາຫານ', 'emerald');
  };

  const handleCreateQuickOrder = async (type: OrderType) => {
    const created = await createBill({ orderType: type, guestCount: 1 });
    setSelectedBillId(created.id);
    setActiveTab(type);
  };

  const handleBindOrRegisterMember = async () => {
    if (!activeBill) return;
    if (matchedMember) {
      await updateBillMetadata(activeBill.id, {
        customerId: matchedMember.id,
        customerName: matchedMember.name,
        customerPhone: matchedMember.phone,
      });
      setCustNameInput('');
      setCustPhoneInput('');
      pushToast(`ເຊື່ອມສະມາຊິດ ${matchedMember.name}`, `ລະດັບ ${matchedMember.tier} · ${matchedMember.points} ແຕ້ມ`, 'emerald');
      return;
    }
    if (!custNameInput.trim()) {
      pushToast('ກະລຸນາພິມຊື່ລູກຄ້າກ່ອນ', undefined, 'amber');
      return;
    }
    const created = await findOrCreateMember(custNameInput, custPhoneInput);
    await updateBillMetadata(activeBill.id, {
      customerId: created.id,
      customerName: created.name,
      customerPhone: created.phone,
    });
    setCustNameInput('');
    setCustPhoneInput('');
  };

  const handleScanMember = async () => {
    if (!scanCodeInput.trim()) return;
    const member = await recordMemberScan(scanCodeInput, activeBill?.totalAmount || 0);
    if (member && activeBill) {
      await updateBillMetadata(activeBill.id, {
        customerId: member.id,
        customerName: member.name,
        customerPhone: member.phone,
      });
    }
    setScanCodeInput('');
    setShowScanInput(false);
  };

  const handleApplyPromo = async () => {
    if (!activeBill || !promoCode.trim()) return;
    const found = promotions.find((p) => p.active && p.code.toLowerCase() === promoCode.trim().toLowerCase());
    if (!found) {
      pushToast('ລະຫັດໂປຣໂມຊັນບໍ່ຖືກຕ້ອງ', undefined, 'rose');
      return;
    }
    if (activeBill.subtotal < found.minSpend) {
      pushToast('ຍອດຊື້ຍັງບໍ່ເຖິງເງື່ອນໄຂ', `ຂັ້ນຕ່ຳ ${formatLAK(found.minSpend)}`, 'amber');
      return;
    }
    const disc =
      found.discountType === 'percent'
        ? Math.round((activeBill.subtotal * found.value) / 100)
        : found.value;
    await updateBillMetadata(activeBill.id, { discountAmount: disc });
    pushToast(`ນຳໃຊ້ໂປຣໂມຊັນ ${found.name}`, `ຫຼຸດ ${formatLAK(disc)}`, 'emerald');
  };

  const orderModeTabs: { id: PosFilterTab; label: string; count: number; gradient: string }[] = [
    { id: 'dine_in', label: 'ກິນໃນຮ້ານ', count: tabCounts.dine_in, gradient: 'from-teal-500 to-emerald-500' },
    { id: 'takeaway', label: 'ຊື້ກັບບ້ານ', count: tabCounts.takeaway, gradient: 'from-amber-500 to-orange-500' },
    { id: 'delivery', label: 'ຈັດສົ່ງ', count: tabCounts.delivery, gradient: 'from-cyan-500 to-sky-500' },
    { id: 'online_booking', label: 'ອອນລາຍ/ຈອງ', count: tabCounts.online_booking, gradient: 'from-indigo-500 to-violet-500' },
    { id: 'credit', label: 'ຕິດໜີ້', count: tabCounts.credit, gradient: 'from-rose-500 to-pink-500' },
    { id: 'all', label: 'ທັງໝົດ', count: tabCounts.all, gradient: 'from-slate-600 to-teal-700' },
  ];

  const paidNum = Number(receivedCash || activeBill?.totalAmount || 0);
  const changeAmount = activeBill ? Math.max(0, paidNum - activeBill.totalAmount) : 0;

  return (
    <div className="space-y-4">
      {/* Row 1: Order Mode Horizontal Tabs with Top-Corner Numeric Badges */}
      <div className="natural-card rounded-2xl p-3 shadow-sm">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {orderModeTabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id)}
                className={`relative h-11 px-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center transition-all whitespace-nowrap shrink-0 ${
                  isSelected
                    ? `bg-gradient-to-r ${tab.gradient} text-white shadow-md`
                    : 'bg-gradient-to-r from-white/90 to-teal-50/60 border border-teal-200/70 text-slate-700 hover:border-teal-400'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span className="absolute -top-2 -right-1.5 min-w-[22px] h-[22px] px-1.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white text-[11px] font-mono-num font-bold flex items-center justify-center shadow ring-2 ring-white">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Row 2: Cascading Bills Strip for Selected Tab + Hide/Unhide + Free Table Quick Picker */}
        <div className="mt-3 pt-3 border-t border-teal-100/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-600">
                ບິນໃນໝວດ ({filteredBills.length}):
              </span>
              {hiddenCountInTab > 0 && (
                <button
                  onClick={() => setShowHiddenBills((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-800"
                >
                  {showHiddenBills ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  {showHiddenBills ? 'ປິດບິນທີ່ຊ້ອນ' : `ສະແດງບິນທີ່ຊ້ອນ (${hiddenCountInTab})`}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {activeTab !== 'dine_in' && activeTab !== 'credit' && (
                <button
                  onClick={() => handleCreateQuickOrder(activeTab === 'all' ? 'takeaway' : activeTab)}
                  className="h-8 px-3 rounded-lg btn-gradient-primary text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  ສ້າງບິນໃໝ່ ({orderModeTabs.find((t) => t.id === activeTab)?.label})
                </button>
              )}
            </div>
          </div>

          {/* Cascading Bill Cards */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {filteredBills.length === 0 ? (
              <span className="text-xs text-slate-500 py-1.5">ບໍ່ມີບິນທີ່ສະແດງຢູ່ໃນໝວດນີ້</span>
            ) : (
              filteredBills.map((b) => {
                const isSel = activeBill?.id === b.id;
                const readyItems = b.items.filter((i) => i.kitchenStatus === 'ready').length;
                return (
                  <div
                    key={b.id}
                    className={`relative flex items-center gap-2 rounded-xl px-3 py-2 border transition cursor-pointer shrink-0 ${
                      isSel
                        ? 'bg-gradient-to-r from-teal-50 to-emerald-50 border-teal-400 shadow-sm'
                        : 'bg-white/85 border-slate-200 hover:border-teal-300'
                    } ${b.isHidden ? 'opacity-65' : ''}`}
                    onClick={() => {
                      setSelectedBillId(b.id);
                      if (b.isHidden) toggleBillHidden(b.id, false);
                    }}
                  >
                    {readyItems > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                        {readyItems}
                      </span>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                        <span>{b.tableName ? `ໂຕະ ${b.tableName}` : b.billNumber}</span>
                        <span className="text-[10px] font-mono-num text-slate-500">· {b.checkInTime}</span>
                      </div>
                      <div className="text-[11px] font-mono-num font-semibold text-teal-700">
                        {formatLAK(b.totalAmount)} ({b.items.length} ລາຍການ)
                      </div>
                    </div>
                    <button
                      type="button"
                      title={b.isHidden ? 'ສະແດງບິນ' : 'ຊ້ອນບິນ'}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBillHidden(b.id);
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                    >
                      {b.isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Dine-in ONLY Free Tables Selector */}
          {activeTab === 'dine_in' && (
            <div className="rounded-xl bg-gradient-to-r from-emerald-50/70 via-teal-50/60 to-amber-50/40 border border-emerald-200/70 p-2.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-emerald-600" />
                  ເລືອກໂຕະຫວ່າງເພື່ອເປີດບິນ ({freeTables.length} ໂຕະຫວ່າງ)
                </span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {freeTables.length === 0 ? (
                  <span className="text-xs text-slate-500">ຂະນະນີ້ບໍ່ມີໂຕະຫວ່າງ</span>
                ) : (
                  freeTables.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => handleOpenFreeTableBill(t)}
                      className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500/15 to-teal-500/15 border border-emerald-300 text-xs font-semibold text-emerald-900 hover:from-emerald-500 hover:to-teal-500 hover:text-white transition whitespace-nowrap shrink-0"
                    >
                      + {t.name} ({t.seats} ບ່ອນ)
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Split Grid: Menu Left + Active Bill Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Menu Catalog (7 cols) */}
        <div className="xl:col-span-7 natural-card rounded-2xl p-4 shadow-sm flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchMenu}
                onChange={(e) => setSearchMenu(e.target.value)}
                placeholder="ຄົ້ນຫາເມນູອາຫານ, ກາເຟ, ເຄື່ອງດື່ມ..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/90 border border-teal-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  selectedCategory === cat
                    ? 'btn-gradient-primary shadow-sm'
                    : 'bg-white/80 border border-slate-200 text-slate-700 hover:border-teal-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[540px] overflow-y-auto pr-1">
            {filteredMenu.map((item) => {
              const outOfStock = !item.isAvailable || (item.trackStock && item.stockQty <= 0);
              return (
                <button
                  key={item.id}
                  disabled={outOfStock || !activeBill}
                  onClick={() => activeBill && addItemToBill(activeBill.id, item, 1)}
                  className={`text-left rounded-xl p-3 border transition flex flex-col justify-between min-h-[104px] ${
                    outOfStock
                      ? 'bg-slate-100/80 border-slate-200 opacity-50 cursor-not-allowed'
                      : 'bg-gradient-to-br from-white via-teal-50/30 to-amber-50/30 border-teal-200/70 hover:border-teal-400 hover:shadow-md active:scale-[0.98]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-semibold text-teal-700 uppercase">
                        {item.station === 'cafe' ? 'ຄາເຟ່' : item.station === 'bar' ? 'ບາ' : 'ຄົວ'}
                      </span>
                      {item.trackStock && (
                        <span className="text-[10px] font-mono-num text-amber-700">
                          ຄົງເຫຼືອ {item.stockQty}
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1 text-xs sm:text-sm font-bold text-slate-900 line-clamp-2">
                      {item.name}
                    </h4>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs sm:text-sm font-mono-num font-extrabold text-teal-700">
                      {formatLAK(item.price)}
                    </span>
                    <span className="w-6 h-6 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-500 text-white flex items-center justify-center text-xs font-bold">
                      +
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Bill Panel (5 cols) */}
        <div className="xl:col-span-5 natural-card rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3">
          {!activeBill ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-600">ກະລຸນາເລືອກບິນ ຫຼື ເປີດໂຕະຫວ່າງເພື່ອເລີ່ມຂາຍ</p>
              <button
                onClick={() => handleCreateQuickOrder('takeaway')}
                className="h-10 px-4 rounded-xl btn-gradient-primary text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                ເປີດບິນຊື້ກັບບ້ານທັນທີ
              </button>
            </div>
          ) : (
            <>
              {/* Bill Header with Table #, Check-in Time, Guest Count */}
              <div className="space-y-3">
                <div className="rounded-xl bg-gradient-to-r from-teal-600/10 via-emerald-500/10 to-amber-500/10 border border-teal-200 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900">
                          {activeBill.tableName ? `ເບີໂຕະ ${activeBill.tableName}` : activeBill.billNumber}
                        </span>
                        <span className="text-xs font-mono-num text-teal-800 font-semibold">
                          #{activeBill.billNumber}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-slate-700">
                        <span className="inline-flex items-center gap-1 font-mono-num">
                          <Clock className="w-3.5 h-3.5 text-teal-600" />
                          ເວລາເຂົ້າ: {activeBill.checkInTime || '-'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-amber-600" />
                          ຜູ້ນັ່ງຮ່ວມ:
                          <button
                            onClick={() =>
                              updateBillMetadata(activeBill.id, {
                                guestCount: Math.max(1, (activeBill.guestCount || 1) - 1),
                              })
                            }
                            className="w-5 h-5 rounded bg-white border border-slate-200 flex items-center justify-center"
                          >
                            -
                          </button>
                          <span className="font-mono-num font-bold px-1">{activeBill.guestCount || 1}</span>
                          <button
                            onClick={() =>
                              updateBillMetadata(activeBill.id, {
                                guestCount: (activeBill.guestCount || 1) + 1,
                              })
                            }
                            className="w-5 h-5 rounded bg-white border border-slate-200 flex items-center justify-center"
                          >
                            +
                          </button>
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => toggleBillHidden(activeBill.id, true)}
                      title="ຊ້ອນບິນນີ້"
                      className="p-2 rounded-lg bg-white/80 border border-slate-200 text-slate-600 hover:bg-white"
                    >
                      <EyeOff className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Inline Customer / Member Lookup & Registration */}
                <div className="rounded-xl bg-white/85 border border-teal-100 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-600">ຂໍ້ມູນລູກຄ້າ & ສະມາຊິດ</span>
                    <button
                      onClick={() => setShowScanInput((v) => !v)}
                      className="text-[11px] font-semibold text-teal-700 hover:underline flex items-center gap-1"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      ສະແກນແກນສະມາຊິດ
                    </button>
                  </div>

                  {showScanInput && (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={scanCodeInput}
                        onChange={(e) => setScanCodeInput(e.target.value)}
                        placeholder="ລະຫັດສະມາຊິດ TLD-MEM-... ຫຼື ເບີໂທ"
                        className="flex-1 h-8 px-2.5 rounded-lg border border-teal-300 text-xs"
                      />
                      <button
                        onClick={handleScanMember}
                        className="h-8 px-3 rounded-lg btn-gradient-primary text-xs font-semibold"
                      >
                        ຢືນຢັນສະແກນ
                      </button>
                    </div>
                  )}

                  {activeBill.customerName && (
                    <div className="flex items-center justify-between rounded-lg bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 px-2.5 py-1.5 text-xs">
                      <div className="flex items-center gap-2 font-semibold text-emerald-900">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{activeBill.customerName}</span>
                      </div>
                      <span className="font-mono-num text-teal-800 inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {activeBill.customerPhone || '-'}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
                    <input
                      type="text"
                      value={custNameInput}
                      onChange={(e) => setCustNameInput(e.target.value)}
                      placeholder="ພິມຊື່ລູກຄ້າ..."
                      className="sm:col-span-5 h-8 px-2.5 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={custPhoneInput}
                      onChange={(e) => setCustPhoneInput(e.target.value)}
                      placeholder="ເບີໂທ 020..."
                      className="sm:col-span-4 h-8 px-2.5 rounded-lg border border-slate-200 text-xs bg-white font-mono-num"
                    />
                    <button
                      onClick={handleBindOrRegisterMember}
                      className="sm:col-span-3 h-8 px-2 rounded-lg btn-gradient-sky text-[11px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {matchedMember ? 'ເລືອກສະມາຊິດ' : 'ຮັບສະມາຊິດ'}
                    </button>
                  </div>

                  {matchedMember && (
                    <div className="text-[11px] text-teal-800 flex items-center justify-between bg-teal-50/70 px-2 py-1 rounded">
                      <span>ພົບສະມາຊິດ: <strong>{matchedMember.name}</strong> ({matchedMember.tier})</span>
                      <span className="font-mono-num">{matchedMember.phone} · {matchedMember.points} ແຕ້ມ</span>
                    </div>
                  )}
                </div>

                {/* Order Items */}
                <div className="max-h-[250px] overflow-y-auto divide-y divide-slate-100 pr-1">
                  {activeBill.items.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">ຍັງບໍ່ມີລາຍການອາຫານໃນບິນນີ້</p>
                  ) : (
                    activeBill.items.map((it) => (
                      <div key={it.lineId} className="py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 truncate">{it.name}</p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <span className="font-mono-num">{formatLAK(it.price)}</span>
                            <span
                              className={`font-semibold ${
                                it.kitchenStatus === 'ready'
                                  ? 'text-emerald-600'
                                  : it.kitchenStatus === 'preparing'
                                  ? 'text-amber-600'
                                  : 'text-slate-500'
                              }`}
                            >
                              ·{' '}
                              {it.kitchenStatus === 'ready'
                                ? 'ພ້ອມເສີບ'
                                : it.kitchenStatus === 'preparing'
                                ? 'ກຳລັງປຸງ'
                                : it.kitchenStatus === 'served'
                                ? 'ເສີບແລ້ວ'
                                : 'ລໍຖ້າສົ່ງຄົວ'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => updateBillItemQty(activeBill.id, it.lineId, -1)}
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center"
                          >
                            {it.qty === 1 ? <Trash2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                          </button>
                          <span className="w-6 text-center text-xs font-mono-num font-bold">{it.qty}</span>
                          <button
                            onClick={() => updateBillItemQty(activeBill.id, it.lineId, 1)}
                            className="w-7 h-7 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 flex items-center justify-center"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Totals & Actions */}
              <div className="pt-3 border-t border-teal-100 space-y-2.5">
                <div className="flex gap-1.5">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      placeholder="ລະຫັດໂປຣໂມຊັນ (ເຊັ່ນ TLD10)"
                      className="w-full h-8 pl-8 pr-2 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                  </div>
                  <button
                    onClick={handleApplyPromo}
                    className="h-8 px-3 rounded-lg bg-gradient-to-r from-amber-100 to-orange-100 border border-amber-200 text-amber-900 text-xs font-semibold"
                  >
                    ນຳໃຊ້
                  </button>
                </div>

                <div className="space-y-1 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>ລວມຍ່ອຍ:</span>
                    <span className="font-mono-num">{formatLAK(activeBill.subtotal)}</span>
                  </div>
                  {activeBill.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>ສ່ວນຫຼຸດ:</span>
                      <span className="font-mono-num">-{formatLAK(activeBill.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>VAT ({settings.vatRate}%):</span>
                    <span className="font-mono-num">{formatLAK(activeBill.vatAmount)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1 border-t border-slate-100">
                    <span>ຍອດລວມສຸດທິ:</span>
                    <span className="font-mono-num text-teal-700">{formatLAK(activeBill.totalAmount)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => sendBillToKitchen(activeBill.id)}
                    disabled={activeBill.items.length === 0}
                    className="h-10 rounded-xl btn-gradient-amber text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <ChefHat className="w-4 h-4" />
                    ສົ່ງເຂົ້າຄົວ
                  </button>
                  <button
                    onClick={() => setReceiptModalBill({ bill: activeBill, sample: true })}
                    className="h-10 rounded-xl bg-gradient-to-r from-slate-100 to-teal-50 border border-teal-200 text-teal-900 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-4 h-4" />
                    ພິມບິນຕົວຢ່າງ
                  </button>
                  <button
                    onClick={() => checkoutBill(activeBill.id, { paymentMethod: 'ພັກອໍເດີ້', paidAmount: 0, holdOrder: true })}
                    className="h-10 rounded-xl bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-200 text-sky-900 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <PauseCircle className="w-4 h-4" />
                    ພັກອໍເດີ້
                  </button>
                  <button
                    onClick={() => {
                      setReceivedCash(String(activeBill.totalAmount));
                      setShowCheckoutModal(true);
                    }}
                    disabled={activeBill.items.length === 0}
                    className="h-10 rounded-xl btn-gradient-primary text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-sm"
                  >
                    <CreditCard className="w-4 h-4" />
                    ຊຳລະເງິນ
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Checkout Modal */}
      {showCheckoutModal && activeBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-gradient-to-br from-white via-teal-50/30 to-amber-50/30 border border-teal-200 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-teal-600" />
                ຊຳລະເງິນ · {activeBill.billNumber}
              </h3>
              <span className="text-lg font-mono-num font-extrabold text-teal-700">
                {formatLAK(activeBill.totalAmount)}
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700">ຊ່ອງທາງການຊຳລະ</label>
              <div className="grid grid-cols-2 gap-2">
                {['ເງິນສົດ', ...settings.banks.slice(0, 3)].map((m) => (
                  <button
                    key={m}
                    onClick={() => setPaymentMethod(m)}
                    className={`h-10 rounded-xl text-xs font-semibold border transition ${
                      paymentMethod === m
                        ? 'btn-gradient-primary border-transparent shadow-sm'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">ຈຳນວນເງິນທີ່ຮັບ (₭)</label>
              <input
                type="number"
                value={receivedCash}
                onChange={(e) => setReceivedCash(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-teal-200 font-mono-num font-bold text-base bg-white"
              />
              <div className="flex justify-between text-xs pt-1">
                <span className="text-slate-600">ເງິນທອນ:</span>
                <span className="font-mono-num font-bold text-emerald-700">{formatLAK(changeAmount)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={async () => {
                  await checkoutBill(activeBill.id, {
                    paymentMethod: 'ຕິດໜີ້',
                    paidAmount: 0,
                    markAsCredit: true,
                  });
                  setShowCheckoutModal(false);
                }}
                className="h-11 rounded-xl btn-gradient-rose text-xs font-bold"
              >
                ບັນທຶກເປັນ "ຕິດໜີ້"
              </button>
              <button
                onClick={async () => {
                  await checkoutBill(activeBill.id, {
                    paymentMethod,
                    paidAmount: activeBill.totalAmount,
                  });
                  setShowCheckoutModal(false);
                  setReceiptModalBill({ bill: { ...activeBill, paymentMethod }, sample: false });
                }}
                className="h-11 rounded-xl btn-gradient-primary text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                ຢືນຢັນຊຳລະ & ພິມບິນ
              </button>
            </div>
            <button
              onClick={() => setShowCheckoutModal(false)}
              className="w-full h-9 rounded-xl bg-slate-100 text-xs font-semibold text-slate-600"
            >
              ຍົກເລີກ
            </button>
          </div>
        </div>
      )}

      <ReceiptModal
        bill={receiptModalBill?.bill || null}
        isSample={receiptModalBill?.sample}
        onClose={() => setReceiptModalBill(null)}
      />
    </div>
  );
};
