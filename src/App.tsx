import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Beer,
  BookOpen,
  Boxes,
  ChefHat,
  Clock,
  Coffee,
  CreditCard,
  Gift,
  Grid,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Package,
  QrCode,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  UserCog,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './context/AppContext';
import { PWAControls } from './components/PWABanner';
import { SummaryDashboard } from './components/SummaryDashboard';
import { POSView } from './components/POSView';
import { TablesView } from './components/TablesView';
import { OrdersKitchenView } from './components/OrdersKitchenView';
import { BeerDepositsView, MenuView, StockIngredientsView } from './components/InventoryCatalogViews';
import { MembersView, StaffShiftsPromosView, TransactionsCreditView } from './components/MembersOperationsViews';
import { ReportsView, SettingsView } from './components/ReportsSettingsViews';
import { CustomerOnlineView } from './components/CustomerOnlineView';
import { AppRoute } from './types/pos';
import { ROLE_LABELS } from './utils/formatters';

const MainShell: React.FC = () => {
  const {
    user,
    isLiveFirestore,
    activeStaff,
    activeShift,
    signInGoogle,
    logoutGoogle,
    seedFirestoreData,
    seeding,
    settings,
    updateSettings,
    bills,
    tables,
    onlineOrders,
    ingredients,
    toasts,
    dismissToast,
  } = useApp();

  const initialSearch = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isOnlineParam = initialSearch?.get('mode') === 'online';
  const tableParam = initialSearch?.get('table');

  const [customerMode, setCustomerMode] = useState(isOnlineParam);
  const [route, setRoute] = useState<AppRoute>('pos');
  const [posBillId, setPosBillId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const badges = useMemo(() => {
    const pendingOnline = onlineOrders.filter((o) => o.status === 'pending').length;
    const readyKitchen = bills.reduce(
      (sum, b) => sum + b.items.filter((i) => i.kitchenStatus === 'ready').length,
      0
    );
    const preparingKitchen = bills.reduce(
      (sum, b) => sum + b.items.filter((i) => i.kitchenStatus === 'confirmed' || i.kitchenStatus === 'preparing').length,
      0
    );
    const openBills = bills.filter((b) => b.status === 'open' || b.status === 'held').length;
    const creditBills = bills.filter((b) => b.status === 'credit').length;
    const lowStock = ingredients.filter((i) => i.stockQty <= i.minThreshold).length;
    const reservedTables = tables.filter((t) => t.status === 'reserved').length;

    return {
      pos: openBills + pendingOnline,
      tables: reservedTables + pendingOnline,
      orders_kitchen: pendingOnline + readyKitchen + preparingKitchen,
      credit: creditBills,
      stock: lowStock,
    };
  }, [bills, tables, onlineOrders, ingredients]);

  if (customerMode) {
    return (
      <CustomerOnlineView
        initialTableId={tableParam}
        onExitToPOS={isOnlineParam ? undefined : () => setCustomerMode(false)}
      />
    );
  }

  const navGroups: {
    heading: string;
    items: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[];
  }[] = [
    {
      heading: 'ໜ້າຫຼັກ & ຂາຍໜ້າຮ້ານ',
      items: [
        { id: 'pos', label: 'ຄ່າເຟ/ໜ້າຮ້ານ (POS)', icon: Coffee, badge: badges.pos },
        { id: 'summary', label: 'ສະຫຼຸບຍອດ', icon: LayoutDashboard },
        { id: 'tables', label: 'ໜ້າໂຕະ', icon: Grid, badge: badges.tables },
        { id: 'orders_kitchen', label: 'ອໍເດີ້ & ໜ້າຈໍຄົວ', icon: ChefHat, badge: badges.orders_kitchen },
        { id: 'transactions', label: 'ການເຮັດທຸລະກຳ', icon: Receipt },
      ],
    },
    {
      heading: 'ເມນູ & ສາງສິນຄ້າ',
      items: [
        { id: 'menu', label: 'ເມນູອາຫານ/ຄາເຟ່', icon: UtensilsCrossed },
        { id: 'stock', label: 'ສະຕ໋ອກສິນຄ້າ', icon: Package, badge: badges.stock },
        { id: 'beer_deposits', label: 'ຝາກເບຍ/ສິນຄ້າ', icon: Beer },
        { id: 'ingredients', label: 'ວັດຖຸດິບ', icon: Boxes },
        { id: 'recipes', label: 'ສູດອາຫານ', icon: BookOpen },
        { id: 'market', label: 'ຕະຫຼາດ (Market)', icon: ShoppingBag },
      ],
    },
    {
      heading: 'ສະມາຊິດ & ບໍລິຫານ',
      items: [
        { id: 'members', label: 'ລູກຄ້າ & ສະມາຊິດ', icon: Award },
        { id: 'credit', label: 'ໜີ້ຄ້າງຊຳລະ', icon: CreditCard, badge: badges.credit },
        { id: 'promotions', label: 'ໂປຣໂມຊັນ/ຄູປອງ', icon: Gift },
        { id: 'table_admin', label: 'ຈັດການໂຕະ & QR', icon: QrCode },
        { id: 'staff', label: 'ພະນັກງານ & ສິດ', icon: UserCog },
        { id: 'shifts', label: 'ກະວຽກ', icon: ShieldCheck },
        { id: 'attendance', label: 'ເວລາເຮັດວຽກ', icon: Clock },
        { id: 'reports', label: 'ລາຍງານ (12 ໝວດ)', icon: BarChart3 },
        { id: 'settings', label: 'ຕັ້ງຄ່າລະບົບ', icon: Settings },
      ],
    },
  ];

  const currentNavLabel =
    navGroups.flatMap((g) => g.items).find((i) => i.id === route)?.label || settings.storeName;

  const isMuted = settings.soundVolume === 0 || (!settings.soundOnlineBooking && !settings.soundKitchenReady);

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-teal-50/70 via-white to-amber-50/60">
      {/* Sidebar Desktop + Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-gradient-to-b from-white/95 via-teal-50/60 to-amber-50/40 backdrop-blur-md border-r border-teal-200/70 flex flex-col transition-transform duration-200 no-print ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 border-b border-teal-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/icon.svg" alt="TLD Logo" className="w-10 h-10 rounded-xl shadow-sm shrink-0" />
            <div className="min-w-0">
              <h1 className="text-xs font-extrabold text-slate-900 leading-tight truncate">
                Restaurant & Cafe
              </h1>
              <p className="text-[11px] font-extrabold bg-gradient-to-r from-teal-700 to-amber-600 bg-clip-text text-transparent truncate">
                TLD Manager
              </p>
            </div>
          </div>
          <button onClick={() => setMobileNavOpen(false)} className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-4">
          {navGroups.map((grp) => (
            <div key={grp.heading} className="space-y-1">
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {grp.heading}
              </p>
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setRoute(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`relative w-full h-9 px-3 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                      active
                        ? 'btn-gradient-primary shadow-sm'
                        : 'text-slate-700 hover:bg-gradient-to-r hover:from-teal-50 hover:to-emerald-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-mono-num font-bold flex items-center justify-center ${
                          active
                            ? 'bg-white text-teal-800'
                            : 'bg-gradient-to-r from-rose-500 to-amber-500 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-teal-100 space-y-2">
          <button
            onClick={() => setCustomerMode(true)}
            className="w-full h-9 px-3 rounded-xl btn-gradient-sky text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Smartphone className="w-4 h-4" />
            ເປີດໜ້າຈໍສັ່ງອອນລາຍ QR
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-teal-100 px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap no-print">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-teal-50 text-teal-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">{currentNavLabel}</h2>
              <p className="text-[11px] text-slate-500">
                {activeStaff.name} · {ROLE_LABELS[activeStaff.roleLevel].label} ·{' '}
                <span className={activeShift ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
                  {activeShift ? 'ກະວຽກເປີດຢູ່' : 'ຍັງບໍ່ໄດ້ເປີດກະ'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() =>
                updateSettings({
                  soundVolume: isMuted ? 0.8 : 0,
                  soundOnlineBooking: isMuted ? true : settings.soundOnlineBooking,
                  soundKitchenReady: isMuted ? true : settings.soundKitchenReady,
                })
              }
              title={isMuted ? 'ເປີດສຽງແຈ້ງເຕືອນ' : 'ປິດສຽງແຈ້ງເຕືອນ'}
              className={`h-8 px-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${
                isMuted
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-gradient-to-r from-emerald-50 to-teal-50 border-teal-200 text-teal-800'
              }`}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {isMuted ? 'ປິດສຽງ' : 'ສຽງເປີດ'}
            </button>

            <PWAControls compact />

            {user ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={seedFirestoreData}
                  disabled={seeding}
                  className="h-8 px-2.5 rounded-xl bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 text-teal-800 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {seeding ? 'Sync...' : 'Sync ຂໍ້ມູນເລີ່ມຕົ້ນ'}
                </button>
                <button
                  onClick={logoutGoogle}
                  className="h-8 px-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  ອອກ
                </button>
              </div>
            ) : (
              <button
                onClick={signInGoogle}
                className="h-8 px-3 rounded-xl btn-gradient-primary text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                ເຂົ້າລະບົບ Google (Real-time)
              </button>
            )}
          </div>
        </header>

        {/* Real-time Google Sync Callout when in preview */}
        {!isLiveFirestore && (
          <div className="mx-4 mt-3 rounded-2xl bg-gradient-to-r from-teal-50 via-sky-50 to-amber-50 border border-teal-200 px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap no-print">
            <p className="text-xs text-slate-700">
              <strong className="text-teal-900">ໂໝດທົດລອງໜ້າຮ້ານ:</strong> ທ່ານສາມາດທົດສອບທຸກຟັງຊັນໄດ້ທັນທີ ຫຼື ກົດເຂົ້າລະບົບ Google ເພື່ອບັນທຶກ ແລະ ຊິ້ງຂໍ້ມູນ Real-time ຂ້າມອຸປະກອນຜ່ານ Firebase.
            </p>
            <button
              onClick={signInGoogle}
              className="h-8 px-3 rounded-xl btn-gradient-primary text-xs font-bold whitespace-nowrap"
            >
              ເຊື່ອມຕໍ່ Firebase Real-time
            </button>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 p-4 max-w-[1600px] w-full mx-auto">
          {route === 'summary' && <SummaryDashboard />}
          {route === 'pos' && <POSView initialBillId={posBillId} />}
          {route === 'tables' && (
            <TablesView
              onOpenBillInPOS={(billId) => {
                setPosBillId(billId);
                setRoute('pos');
              }}
            />
          )}
          {route === 'table_admin' && (
            <TablesView
              adminMode
              onOpenBillInPOS={(billId) => {
                setPosBillId(billId);
                setRoute('pos');
              }}
            />
          )}
          {route === 'orders_kitchen' && <OrdersKitchenView />}
          {route === 'transactions' && <TransactionsCreditView initialMode="transactions" />}
          {route === 'credit' && <TransactionsCreditView initialMode="credit" />}
          {route === 'menu' && <MenuView />}
          {route === 'stock' && <StockIngredientsView initialTab="stock" />}
          {route === 'ingredients' && <StockIngredientsView initialTab="ingredients" />}
          {route === 'recipes' && <StockIngredientsView initialTab="recipes" />}
          {route === 'market' && <StockIngredientsView initialTab="market" />}
          {route === 'beer_deposits' && <BeerDepositsView />}
          {route === 'members' && <MembersView />}
          {route === 'staff' && <StaffShiftsPromosView initialTab="staff" />}
          {route === 'shifts' && <StaffShiftsPromosView initialTab="shifts" />}
          {route === 'attendance' && <StaffShiftsPromosView initialTab="attendance" />}
          {route === 'promotions' && <StaffShiftsPromosView initialTab="promotions" />}
          {route === 'reports' && <ReportsView />}
          {route === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Live Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-xs w-full pointer-events-none no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-2xl p-3.5 shadow-xl border backdrop-blur-md flex items-start justify-between gap-2 ${
              t.tone === 'sky'
                ? 'bg-gradient-to-r from-sky-50/95 to-indigo-50/95 border-sky-300 text-sky-950'
                : t.tone === 'amber'
                ? 'bg-gradient-to-r from-amber-50/95 to-orange-50/95 border-amber-300 text-amber-950'
                : t.tone === 'rose'
                ? 'bg-gradient-to-r from-rose-50/95 to-pink-50/95 border-rose-300 text-rose-950'
                : 'bg-gradient-to-r from-emerald-50/95 to-teal-50/95 border-emerald-300 text-emerald-950'
            }`}
          >
            <div className="text-xs">
              <p className="font-extrabold">{t.title}</p>
              {t.detail && <p className="mt-0.5 opacity-85">{t.detail}</p>}
            </div>
            <button onClick={() => dismissToast(t.id)} className="p-1 rounded-lg hover:bg-black/5">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
