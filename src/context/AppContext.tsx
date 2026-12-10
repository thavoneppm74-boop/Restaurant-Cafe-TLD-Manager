import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AuditLog,
  BeerDeposit,
  Bill,
  BillItem,
  Customer,
  DiningTable,
  Ingredient,
  KitchenItemStatus,
  MenuItem,
  OnlineOrder,
  OrderType,
  Promotion,
  RoleLevel,
  Shift,
  StaffMember,
  StockLog,
  StoreSettings,
  Zone,
} from '../types/pos';
import {
  DEFAULT_SETTINGS,
  SEED_BEER_DEPOSITS,
  SEED_BILLS,
  SEED_CUSTOMERS,
  SEED_INGREDIENTS,
  SEED_MENU,
  SEED_ONLINE_ORDERS,
  SEED_PROMOTIONS,
  SEED_STAFF,
  SEED_TABLES,
  SEED_ZONES,
} from '../data/seedData';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../services/firebase';
import { computeTier, createSafeId, formatTimeHM } from '../utils/formatters';
import { soundEngine } from '../utils/soundAlerts';

interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'emerald' | 'amber' | 'sky' | 'rose';
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  isLiveFirestore: boolean;
  activeStaff: StaffMember;
  setActiveStaff: (staff: StaffMember) => void;
  activeShift: Shift | null;
  openShift: (openingCash: number) => Promise<void>;
  closeShift: (closingCash: number) => Promise<void>;
  signInGoogle: () => Promise<void>;
  logoutGoogle: () => Promise<void>;
  seedFirestoreData: () => Promise<void>;
  seeding: boolean;

  settings: StoreSettings;
  updateSettings: (patch: Partial<StoreSettings>) => Promise<void>;

  zones: Zone[];
  tables: DiningTable[];
  menuItems: MenuItem[];
  bills: Bill[];
  onlineOrders: OnlineOrder[];
  customers: Customer[];
  ingredients: Ingredient[];
  stockLogs: StockLog[];
  beerDeposits: BeerDeposit[];
  promotions: Promotion[];
  staffMembers: StaffMember[];
  auditLogs: AuditLog[];

  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (title: string, detail?: string, tone?: ToastMessage['tone']) => void;

  // POS & Table Actions
  createBill: (params: {
    orderType: OrderType;
    table?: DiningTable;
    guestCount?: number;
    customer?: Customer;
    customerName?: string;
    customerPhone?: string;
    items?: BillItem[];
    note?: string;
    reservationTime?: string;
  }) => Promise<Bill>;
  addItemToBill: (billId: string, menuItem: MenuItem, qty?: number, note?: string) => Promise<void>;
  updateBillItemQty: (billId: string, lineId: string, delta: number) => Promise<void>;
  toggleBillHidden: (billId: string, hidden?: boolean) => Promise<void>;
  updateBillMetadata: (billId: string, patch: Partial<Bill>) => Promise<void>;
  sendBillToKitchen: (billId: string) => Promise<void>;
  updateKitchenItemStatus: (billId: string, lineId: string, nextStatus: KitchenItemStatus) => Promise<void>;
  checkoutBill: (
    billId: string,
    params: {
      paymentMethod: string;
      paidAmount: number;
      discountAmount?: number;
      markAsCredit?: boolean;
      holdOrder?: boolean;
    }
  ) => Promise<void>;
  voidBill: (billId: string, reason: string) => Promise<void>;
  moveBillTable: (billId: string, targetTable: DiningTable) => Promise<void>;
  settleCustomerCredit: (billId: string, amount: number, method: string) => Promise<void>;

  // Online QR Order Actions
  acceptOnlineOrder: (order: OnlineOrder) => Promise<void>;
  rejectOnlineOrder: (order: OnlineOrder) => Promise<void>;

  // Membership & Loyalty Scan Actions
  findOrCreateMember: (name: string, phone: string) => Promise<Customer>;
  recordMemberScan: (memberCodeOrId: string, spendAmount?: number) => Promise<Customer | null>;

  // Admin CRUD Actions
  saveMenuItem: (item: Partial<MenuItem> & { id?: string }) => Promise<void>;
  deleteMenuItem: (id: string) => Promise<void>;
  adjustIngredientStock: (ingredientId: string, delta: number, reason: string) => Promise<void>;
  saveIngredient: (ing: Partial<Ingredient> & { id?: string }) => Promise<void>;
  saveTable: (table: Partial<DiningTable> & { id?: string }) => Promise<void>;
  saveZone: (zone: Partial<Zone> & { id?: string }) => Promise<void>;
  saveBeerDeposit: (dep: Partial<BeerDeposit> & { id?: string }) => Promise<void>;
  redeemBeerDeposit: (depositId: string, qty: number) => Promise<void>;
  savePromotion: (promo: Partial<Promotion> & { id?: string }) => Promise<void>;
  saveStaffMember: (member: Partial<StaffMember> & { id?: string }) => Promise<void>;
  toggleStaffClockIn: (memberId: string) => Promise<void>;
  logAudit: (action: string, details: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function tsToMs(val: unknown): number {
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function stripUndefinedObj<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as Partial<T>;
}

function toCleanBillItems(items: BillItem[] = []) {
  return items.slice(0, 100).map((it) => ({
    lineId: it.lineId || createSafeId('ln'),
    menuItemId: it.menuItemId || '',
    name: (it.name || '').slice(0, 120),
    price: Math.max(0, Number(it.price) || 0),
    qty: Math.max(1, Number(it.qty) || 1),
    station: it.station || 'kitchen',
    kitchenStatus: it.kitchenStatus || 'confirmed',
    note: (it.note || '').slice(0, 200),
    addedAt: (it.addedAt || '').slice(0, 20),
  }));
}

function toCleanSettings(s: StoreSettings) {
  return {
    branchId: s.branchId || 'main',
    storeName: (s.storeName || 'Restaurant & Cafe TLD Manager').slice(0, 120),
    address: (s.address || '').slice(0, 200),
    phone: (s.phone || '').slice(0, 40),
    openHours: (s.openHours || '').slice(0, 80),
    autoHideBillMinutes: Math.max(0, Math.min(1440, s.autoHideBillMinutes ?? 15)),
    soundOnlineBooking: !!s.soundOnlineBooking,
    soundKitchenReady: !!s.soundKitchenReady,
    soundVolume: Math.max(0, Math.min(1, s.soundVolume ?? 0.8)),
    loyaltyScanBonus: Math.max(0, Math.min(10000, s.loyaltyScanBonus ?? 10)),
    loyaltyPointsPer10k: Math.max(0, Math.min(10000, s.loyaltyPointsPer10k ?? 5)),
    loyaltySilverPts: Math.max(0, Math.min(1000000, s.loyaltySilverPts ?? 100)),
    loyaltyGoldPts: Math.max(0, Math.min(1000000, s.loyaltyGoldPts ?? 300)),
    loyaltyPlatinumPts: Math.max(0, Math.min(1000000, s.loyaltyPlatinumPts ?? 700)),
    loyaltyDiamondPts: Math.max(0, Math.min(1000000, s.loyaltyDiamondPts ?? 1500)),
    vatRate: Math.max(0, Math.min(100, s.vatRate ?? 0)),
    serviceChargeRate: Math.max(0, Math.min(100, s.serviceChargeRate ?? 0)),
    cardFeePercent: Math.max(0, Math.min(50, s.cardFeePercent ?? 0)),
    currencyRateTHB: Math.max(0, Math.min(100000, s.currencyRateTHB ?? 650)),
    currencyRateUSD: Math.max(0, Math.min(1000000, s.currencyRateUSD ?? 21500)),
    autoPrintKitchen: !!s.autoPrintKitchen,
    allowPartialPayment: !!s.allowPartialPayment,
    receiptFooter: (s.receiptFooter || '').slice(0, 200),
    cfdMessage: (s.cfdMessage || '').slice(0, 200),
    banks: Array.isArray(s.banks) ? s.banks.slice(0, 10) : [],
    deliveryProviders: Array.isArray(s.deliveryProviders) ? s.deliveryProviders.slice(0, 10) : [],
    managerPin: (s.managerPin || '1234').slice(0, 16),
  };
}

function recalcBillTotals(bill: Bill, settings: StoreSettings, discountOverride?: number): Bill {
  const subtotal = bill.items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const discountAmount = discountOverride !== undefined ? discountOverride : bill.discountAmount || 0;
  const taxable = Math.max(0, subtotal - discountAmount);
  const vatAmount = Math.round((taxable * (settings.vatRate || 0)) / 100);
  const serviceChargeAmount = Math.round((taxable * (settings.serviceChargeRate || 0)) / 100);
  const totalAmount = taxable + vatAmount + serviceChargeAmount;
  return {
    ...bill,
    subtotal,
    discountAmount,
    vatAmount,
    serviceChargeAmount,
    totalAmount,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [zones, setZones] = useState<Zone[]>(SEED_ZONES);
  const [tables, setTables] = useState<DiningTable[]>(SEED_TABLES);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(SEED_MENU);
  const [bills, setBills] = useState<Bill[]>(SEED_BILLS);
  const [onlineOrders, setOnlineOrders] = useState<OnlineOrder[]>(SEED_ONLINE_ORDERS);
  const [customers, setCustomers] = useState<Customer[]>(SEED_CUSTOMERS);
  const [ingredients, setIngredients] = useState<Ingredient[]>(SEED_INGREDIENTS);
  const [stockLogs, setStockLogs] = useState<StockLog[]>([]);
  const [beerDeposits, setBeerDeposits] = useState<BeerDeposit[]>(SEED_BEER_DEPOSITS);
  const [promotions, setPromotions] = useState<Promotion[]>(SEED_PROMOTIONS);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>(SEED_STAFF);
  const [activeStaff, setActiveStaff] = useState<StaffMember>(SEED_STAFF[0]);
  const [activeShift, setActiveShift] = useState<Shift | null>({
    id: 'shift_demo_open',
    branchId: 'main',
    staffName: SEED_STAFF[0].name,
    openingCash: 1000000,
    status: 'open',
    openedAtMs: Date.now() - 1000 * 60 * 120,
  });
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([
    {
      id: 'aud_1',
      branchId: 'main',
      action: 'ເຂົ້າລະບົບ POS',
      actorName: SEED_STAFF[0].name,
      details: 'ເປີດກະຂາຍໜ້າຮ້ານ Restaurant & Cafe TLD Manager',
      createdAtMs: Date.now() - 1000 * 60 * 115,
    },
  ]);

  const seenOnlineIdsRef = useRef<Set<string>>(new Set(SEED_ONLINE_ORDERS.map((o) => o.id)));
  const readyLineKeysRef = useRef<Set<string>>(new Set());
  const isInitialOnlineSnapRef = useRef(true);
  const syncedBillsRef = useRef<Set<string>>(new Set());
  const syncedTablesRef = useRef<Set<string>>(new Set());
  const syncedCustomersRef = useRef<Set<string>>(new Set());
  const syncedIngredientsRef = useRef<Set<string>>(new Set());
  const syncedMenuRef = useRef<Set<string>>(new Set());
  const syncedDepositsRef = useRef<Set<string>>(new Set());
  const syncedStaffRef = useRef<Set<string>>(new Set());
  const syncedShiftsRef = useRef<Set<string>>(new Set());
  const syncedOnlineRef = useRef<Set<string>>(new Set());
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const isLiveFirestore = !!user && user.emailVerified;

  const pushToast = (title: string, detail?: string, tone: ToastMessage['tone'] = 'emerald') => {
    const id = createSafeId('toast');
    setToasts((prev) => [{ id, title, detail, tone }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Auto-hide inactive open bills based on settings.autoHideBillMinutes
  useEffect(() => {
    const mins = settings.autoHideBillMinutes;
    if (!mins || mins <= 0) return;
    const timer = setInterval(() => {
      const cutoff = Date.now() - mins * 60 * 1000;
      setBills((prev) =>
        prev.map((b) => {
          if (b.status === 'open' && !b.isHidden && (b.lastActiveMs || b.updatedAtMs) < cutoff) {
            return { ...b, isHidden: true };
          }
          return b;
        })
      );
    }, 20000);
    return () => clearInterval(timer);
  }, [settings.autoHideBillMinutes]);

  // Public catalog listeners (works even on customer mobile QR view without sign-in)
  useEffect(() => {
    const unsubs: (() => void)[] = [];
    const qMenu = query(collection(db, 'menu_items'), where('isPublic', '==', true), limit(150));
    unsubs.push(
      onSnapshot(
        qMenu,
        (snap) => {
          syncedMenuRef.current = new Set(snap.docs.map((d) => d.id));
          if (!snap.empty) {
            setMenuItems(snap.docs.map((d) => ({ ...(d.data() as MenuItem), id: d.id })));
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'menu_items')
      )
    );

    const qZones = query(collection(db, 'zones'), where('isPublic', '==', true), limit(40));
    unsubs.push(
      onSnapshot(
        qZones,
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => ({ ...(d.data() as Zone), id: d.id }));
            list.sort((a, b) => a.sortOrder - b.sortOrder);
            setZones(list);
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'zones')
      )
    );

    const qTables = query(collection(db, 'tables'), where('isPublic', '==', true), limit(100));
    unsubs.push(
      onSnapshot(
        qTables,
        (snap) => {
          syncedTablesRef.current = new Set(snap.docs.map((d) => d.id));
          if (!snap.empty) {
            setTables(snap.docs.map((d) => ({ ...(d.data() as DiningTable), id: d.id })));
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'tables')
      )
    );

    const qPromos = query(collection(db, 'promotions'), where('isPublic', '==', true), limit(50));
    unsubs.push(
      onSnapshot(
        qPromos,
        (snap) => {
          if (!snap.empty) {
            setPromotions(snap.docs.map((d) => ({ ...(d.data() as Promotion), id: d.id })));
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'promotions')
      )
    );

    return () => unsubs.forEach((u) => u());
  }, []);

  // Staff live Firestore listeners when authenticated
  useEffect(() => {
    if (!authReady || !isLiveFirestore) return;
    const unsubs: (() => void)[] = [];
    isInitialOnlineSnapRef.current = true;

    const qSettings = query(collection(db, 'settings'), where('branchId', '==', 'main'), limit(5));
    unsubs.push(
      onSnapshot(
        qSettings,
        (snap) => {
          if (!snap.empty) {
            const d = snap.docs[0].data() as StoreSettings;
            setSettings({ ...DEFAULT_SETTINGS, ...d });
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'settings')
      )
    );

    const qOnline = query(collection(db, 'online_orders'), where('branchId', '==', 'main'), limit(80));
    unsubs.push(
      onSnapshot(
        qOnline,
        (snap) => {
          syncedOnlineRef.current = new Set(snap.docs.map((d) => d.id));
          const list = snap.docs.map((d) => {
            const data = d.data() as OnlineOrder & { createdAt?: unknown };
            return {
              ...data,
              id: d.id,
              createdAtMs: tsToMs(data.createdAt),
            };
          });
          list.sort((a, b) => b.createdAtMs - a.createdAtMs);
          if (list.length > 0) {
            setOnlineOrders(list);
          }

          if (isInitialOnlineSnapRef.current) {
            list.forEach((o) => seenOnlineIdsRef.current.add(o.id));
            isInitialOnlineSnapRef.current = false;
          } else {
            const incomingNew = list.filter(
              (o) => o.status === 'pending' && !seenOnlineIdsRef.current.has(o.id)
            );
            if (incomingNew.length > 0) {
              incomingNew.forEach((o) => seenOnlineIdsRef.current.add(o.id));
              soundEngine.playOnlineBooking(
                settingsRef.current.soundOnlineBooking,
                settingsRef.current.soundVolume
              );
              pushToast(
                'ມີອໍເດີ້/ຈອງໂຕະອອນລາຍໃໝ່!',
                `${incomingNew[0].customerName} (${incomingNew[0].tableName || 'ອອນລາຍ'})`,
                'sky'
              );
            }
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'online_orders')
      )
    );

    const qBills = query(collection(db, 'bills'), where('branchId', '==', 'main'), limit(120));
    unsubs.push(
      onSnapshot(
        qBills,
        (snap) => {
          syncedBillsRef.current = new Set(snap.docs.map((d) => d.id));
          if (!snap.empty) {
            const list = snap.docs.map((d) => {
              const data = d.data() as Bill & { createdAt?: unknown; updatedAt?: unknown };
              return {
                ...data,
                id: d.id,
                createdAtMs: tsToMs(data.createdAt),
                updatedAtMs: tsToMs(data.updatedAt),
                lastActiveMs: tsToMs(data.updatedAt),
              };
            });
            list.sort((a, b) => b.createdAtMs - a.createdAtMs);
            setBills(list);
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'bills')
      )
    );

    const qCust = query(collection(db, 'customers'), where('branchId', '==', 'main'), limit(120));
    unsubs.push(
      onSnapshot(
        qCust,
        (snap) => {
          syncedCustomersRef.current = new Set(snap.docs.map((d) => d.id));
          if (!snap.empty) {
            setCustomers(
              snap.docs.map((d) => {
                const data = d.data() as Customer & { createdAt?: unknown };
                return { ...data, id: d.id, createdAtMs: tsToMs(data.createdAt) };
              })
            );
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'customers')
      )
    );

    const qIng = query(collection(db, 'ingredients'), where('branchId', '==', 'main'), limit(100));
    unsubs.push(
      onSnapshot(
        qIng,
        (snap) => {
          syncedIngredientsRef.current = new Set(snap.docs.map((d) => d.id));
          if (!snap.empty) {
            setIngredients(snap.docs.map((d) => ({ ...(d.data() as Ingredient), id: d.id })));
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'ingredients')
      )
    );

    const qDep = query(collection(db, 'beer_deposits'), where('branchId', '==', 'main'), limit(80));
    unsubs.push(
      onSnapshot(
        qDep,
        (snap) => {
          syncedDepositsRef.current = new Set(snap.docs.map((d) => d.id));
          if (!snap.empty) {
            setBeerDeposits(
              snap.docs.map((d) => {
                const data = d.data() as BeerDeposit & { createdAt?: unknown };
                return { ...data, id: d.id, createdAtMs: tsToMs(data.createdAt) };
              })
            );
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'beer_deposits')
      )
    );

    const qStaff = query(collection(db, 'staff_members'), where('branchId', '==', 'main'), limit(50));
    unsubs.push(
      onSnapshot(
        qStaff,
        (snap) => {
          syncedStaffRef.current = new Set(snap.docs.map((d) => d.id));
          if (!snap.empty) {
            setStaffMembers(snap.docs.map((d) => ({ ...(d.data() as StaffMember), id: d.id })));
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'staff_members')
      )
    );

    const qShifts = query(collection(db, 'shifts'), where('branchId', '==', 'main'), limit(20));
    unsubs.push(
      onSnapshot(
        qShifts,
        (snap) => {
          syncedShiftsRef.current = new Set(snap.docs.map((d) => d.id));
          if (!snap.empty) {
            const list = snap.docs.map((d) => {
              const data = d.data() as Shift & { openedAt?: unknown };
              return { ...data, id: d.id, openedAtMs: tsToMs(data.openedAt) };
            });
            const openOne = list.find((s) => s.status === 'open') || null;
            setActiveShift(openOne);
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'shifts')
      )
    );

    const qAudit = query(collection(db, 'audit_logs'), where('branchId', '==', 'main'), limit(60));
    unsubs.push(
      onSnapshot(
        qAudit,
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => {
              const data = d.data() as AuditLog & { createdAt?: unknown };
              return { ...data, id: d.id, createdAtMs: tsToMs(data.createdAt) };
            });
            list.sort((a, b) => b.createdAtMs - a.createdAtMs);
            setAuditLogs(list);
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'audit_logs')
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [authReady, isLiveFirestore]);

  const signInGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('ເຂົ້າສູ່ລະບົບ Google ສຳເລັດ', 'ເຊື່ອມຕໍ່ຖານຂໍ້ມູນ Real-time ແລ້ວ', 'emerald');
    } catch (err) {
      pushToast('ບໍ່ສາມາດເຂົ້າສູ່ລະບົບ Google', err instanceof Error ? err.message : 'ລອງໃໝ່ອີກຄັ້ງ', 'rose');
    }
  };

  const logoutGoogle = async () => {
    await signOut(auth);
    pushToast('ອອກຈາກລະບົບແລ້ວ', undefined, 'amber');
  };

  const seedFirestoreData = async () => {
    if (!isLiveFirestore) {
      pushToast('ກະລຸນາເຂົ້າສູ່ລະບົບ Google ກ່ອນ', 'ເພື່ອບັນທຶກຂໍ້ມູນລົງ Firebase Real-time', 'amber');
      return;
    }
    setSeeding(true);
    try {
      const existingCheck = await getDocs(query(collection(db, 'menu_items'), where('branchId', '==', 'main'), limit(1)));
      if (!existingCheck.empty) {
        pushToast('ມີຂໍ້ມູນໃນ Firebase ແລ້ວ', 'ຂໍ້ມູນ Real-time ກຳລັງເຮັດວຽກຢູ່', 'sky');
        setSeeding(false);
        return;
      }

      const batch = writeBatch(db);
      batch.set(doc(db, 'store_public', 'main'), {
        branchId: 'main',
        isPublic: true,
        storeName: settings.storeName,
        tagline: 'ອາຫານແຊບ ກາເຟຫອມ ບໍລິການທັນໃຈ',
        address: settings.address,
        phone: settings.phone,
        openHours: settings.openHours,
        onlineOrderingEnabled: true,
        loyaltyScanBonus: settings.loyaltyScanBonus,
        loyaltyPointsPer10k: settings.loyaltyPointsPer10k,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'settings', 'main'), { ...toCleanSettings(settings), updatedAt: serverTimestamp() });
      SEED_ZONES.forEach(({ id, ...z }) => batch.set(doc(db, 'zones', id), { ...z, updatedAt: serverTimestamp() }));
      SEED_TABLES.forEach(({ id, ...t }) => batch.set(doc(db, 'tables', id), { ...t, updatedAt: serverTimestamp() }));
      SEED_MENU.forEach(({ id, ...m }) => batch.set(doc(db, 'menu_items', id), { ...m, updatedAt: serverTimestamp() }));
      SEED_CUSTOMERS.forEach(({ id, createdAtMs, ...c }) => {
        void createdAtMs;
        batch.set(doc(db, 'customers', id), { ...c, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      });
      SEED_INGREDIENTS.forEach(({ id, ...i }) => batch.set(doc(db, 'ingredients', id), { ...i, updatedAt: serverTimestamp() }));
      SEED_PROMOTIONS.forEach(({ id, ...p }) => batch.set(doc(db, 'promotions', id), { ...p, updatedAt: serverTimestamp() }));
      SEED_STAFF.forEach(({ id, ...s }) => batch.set(doc(db, 'staff_members', id), { ...s, updatedAt: serverTimestamp() }));
      SEED_BEER_DEPOSITS.forEach(({ id, createdAtMs, ...d }) => {
        void createdAtMs;
        batch.set(doc(db, 'beer_deposits', id), { ...d, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      });
      SEED_BILLS.forEach((b) => {
        batch.set(doc(db, 'bills', b.id), {
          branchId: b.branchId,
          billNumber: b.billNumber,
          orderType: b.orderType,
          status: b.status,
          tableId: b.tableId || '',
          tableName: b.tableName || '',
          guestCount: b.guestCount ?? 1,
          checkInTime: b.checkInTime || '',
          reservationTime: b.reservationTime || '',
          customerId: b.customerId || '',
          customerName: b.customerName || '',
          customerPhone: b.customerPhone || '',
          note: b.note || '',
          items: b.items,
          subtotal: b.subtotal,
          discountAmount: b.discountAmount,
          vatAmount: b.vatAmount,
          serviceChargeAmount: b.serviceChargeAmount,
          totalAmount: b.totalAmount,
          paidAmount: b.paidAmount,
          debtAmount: b.debtAmount,
          paymentMethod: b.paymentMethod || '',
          isHidden: !!b.isHidden,
          staffName: b.staffName || activeStaff.name,
          shiftId: b.shiftId || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      SEED_ONLINE_ORDERS.forEach(({ id, createdAtMs, ...o }) => {
        void createdAtMs;
        batch.set(doc(db, 'online_orders', id), {
          ...o,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'online_order_tickets', id), {
          branchId: 'main',
          orderNumber: o.orderNumber,
          tableName: o.tableName || '',
          status: o.status,
          updatedAt: serverTimestamp(),
        });
      });
      if (activeShift) {
        batch.set(doc(db, 'shifts', activeShift.id), {
          branchId: 'main',
          staffName: activeShift.staffName,
          openingCash: activeShift.openingCash,
          status: activeShift.status,
          openedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      SEED_TABLES.forEach((t) => syncedTablesRef.current.add(t.id));
      SEED_MENU.forEach((m) => syncedMenuRef.current.add(m.id));
      SEED_CUSTOMERS.forEach((c) => syncedCustomersRef.current.add(c.id));
      SEED_INGREDIENTS.forEach((i) => syncedIngredientsRef.current.add(i.id));
      SEED_STAFF.forEach((s) => syncedStaffRef.current.add(s.id));
      SEED_BEER_DEPOSITS.forEach((d) => syncedDepositsRef.current.add(d.id));
      SEED_BILLS.forEach((b) => syncedBillsRef.current.add(b.id));
      SEED_ONLINE_ORDERS.forEach((o) => syncedOnlineRef.current.add(o.id));
      if (activeShift) syncedShiftsRef.current.add(activeShift.id);
      pushToast('ສ້າງຂໍ້ມູນເລີ່ມຕົ້ນລົງ Firebase ສຳເລັດ!', 'ພ້ອມໃຊ້ງານ Real-time ແລະ QR ອອນລາຍ', 'emerald');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed');
    } finally {
      setSeeding(false);
    }
  };

  const logAudit = async (action: string, details: string) => {
    const newLog: AuditLog = {
      id: createSafeId('aud'),
      branchId: 'main',
      action,
      actorName: activeStaff.name,
      details: details.slice(0, 290),
      createdAtMs: Date.now(),
    };
    setAuditLogs((prev) => [newLog, ...prev].slice(0, 60));
    if (isLiveFirestore) {
      try {
        await setDoc(doc(db, 'audit_logs', newLog.id), {
          branchId: newLog.branchId,
          action: newLog.action,
          actorName: newLog.actorName,
          details: newLog.details,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `audit_logs/${newLog.id}`);
      }
    }
  };

  const updateSettings = async (patch: Partial<StoreSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    if (isLiveFirestore) {
      try {
        const clean = toCleanSettings(next);
        await setDoc(doc(db, 'settings', 'main'), { ...clean, updatedAt: serverTimestamp() }, { merge: true });
        await setDoc(
          doc(db, 'store_public', 'main'),
          {
            branchId: 'main',
            isPublic: true,
            storeName: clean.storeName,
            address: clean.address,
            phone: clean.phone,
            openHours: clean.openHours,
            onlineOrderingEnabled: true,
            loyaltyScanBonus: clean.loyaltyScanBonus,
            loyaltyPointsPer10k: clean.loyaltyPointsPer10k,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'settings/main');
      }
    }
    pushToast('ບັນທຶກການຕັ້ງຄ່າສຳເລັດ', undefined, 'emerald');
  };

  const persistBill = async (bill: Bill, isNew = false) => {
    if (!isLiveFirestore) return;
    const payload = {
      branchId: bill.branchId || 'main',
      billNumber: (bill.billNumber || 'TLD').slice(0, 40),
      orderType: bill.orderType,
      status: bill.status,
      tableId: (bill.tableId || '').slice(0, 64),
      tableName: (bill.tableName || '').slice(0, 64),
      guestCount: Math.max(0, Math.min(100, bill.guestCount ?? 1)),
      checkInTime: (bill.checkInTime || '').slice(0, 40),
      reservationTime: (bill.reservationTime || '').slice(0, 64),
      customerId: (bill.customerId || '').slice(0, 64),
      customerName: (bill.customerName || '').slice(0, 100),
      customerPhone: (bill.customerPhone || '').slice(0, 32),
      note: (bill.note || '').slice(0, 300),
      items: toCleanBillItems(bill.items),
      subtotal: Math.max(0, bill.subtotal || 0),
      discountAmount: Math.max(0, bill.discountAmount || 0),
      vatAmount: Math.max(0, bill.vatAmount || 0),
      serviceChargeAmount: Math.max(0, bill.serviceChargeAmount || 0),
      totalAmount: Math.max(0, bill.totalAmount || 0),
      paidAmount: Math.max(0, bill.paidAmount || 0),
      debtAmount: Math.max(0, bill.debtAmount || 0),
      paymentMethod: (bill.paymentMethod || '').slice(0, 40),
      isHidden: !!bill.isHidden,
      staffName: (bill.staffName || activeStaff.name).slice(0, 80),
      shiftId: (bill.shiftId || activeShift?.id || '').slice(0, 64),
      updatedAt: serverTimestamp(),
    };
    const shouldCreate = isNew || !syncedBillsRef.current.has(bill.id);
    try {
      if (shouldCreate) {
        await setDoc(doc(db, 'bills', bill.id), { ...payload, createdAt: serverTimestamp() });
        syncedBillsRef.current.add(bill.id);
      } else {
        await updateDoc(doc(db, 'bills', bill.id), payload);
      }
    } catch (err) {
      handleFirestoreError(err, shouldCreate ? OperationType.CREATE : OperationType.UPDATE, `bills/${bill.id}`);
    }
  };

  const upsertCustomerFields = async (cust: Customer, patch: Partial<Customer>) => {
    if (!isLiveFirestore) return;
    const cleanPatch = stripUndefinedObj(patch);
    const merged: Customer = { ...cust, ...cleanPatch };
    const isExisting = syncedCustomersRef.current.has(cust.id);
    try {
      if (isExisting) {
        await updateDoc(doc(db, 'customers', cust.id), { ...cleanPatch, updatedAt: serverTimestamp() });
      } else {
        await setDoc(doc(db, 'customers', cust.id), {
          branchId: merged.branchId || 'main',
          name: merged.name.slice(0, 100),
          phone: merged.phone.slice(0, 32),
          memberCode: merged.memberCode.slice(0, 64),
          tier: merged.tier,
          points: Math.max(0, merged.points),
          scanCount: Math.max(0, merged.scanCount),
          visitCount: Math.max(0, merged.visitCount),
          totalSpent: Math.max(0, merged.totalSpent),
          creditBalance: Math.max(0, merged.creditBalance),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        syncedCustomersRef.current.add(cust.id);
      }
    } catch (err) {
      handleFirestoreError(err, isExisting ? OperationType.UPDATE : OperationType.CREATE, `customers/${cust.id}`);
    }
  };

  const updateTableStatus = async (tableId: string, patch: Partial<DiningTable>) => {
    const cleanPatch = stripUndefinedObj(patch);
    const existingTable = tables.find((t) => t.id === tableId);
    setTables((prev) => prev.map((t) => (t.id === tableId ? { ...t, ...cleanPatch } : t)));
    if (isLiveFirestore) {
      const isExisting = syncedTablesRef.current.has(tableId);
      try {
        if (!isExisting && existingTable) {
          const merged = { ...existingTable, ...cleanPatch };
          await setDoc(doc(db, 'tables', tableId), {
            branchId: merged.branchId || 'main',
            isPublic: merged.isPublic ?? true,
            name: merged.name.slice(0, 64),
            zoneId: (merged.zoneId || '').slice(0, 64),
            zoneName: merged.zoneName.slice(0, 80),
            seats: Math.max(1, Math.min(100, merged.seats)),
            tableType: merged.tableType || 'family',
            status: merged.status,
            activeBillId: (merged.activeBillId || '').slice(0, 128),
            guestCount: Math.max(0, Math.min(100, merged.guestCount ?? 0)),
            reservedNote: (merged.reservedNote || '').slice(0, 120),
            updatedAt: serverTimestamp(),
          });
          syncedTablesRef.current.add(tableId);
        } else {
          await updateDoc(doc(db, 'tables', tableId), { ...cleanPatch, updatedAt: serverTimestamp() });
        }
      } catch (err) {
        handleFirestoreError(err, isExisting ? OperationType.UPDATE : OperationType.CREATE, `tables/${tableId}`);
      }
    }
  };

  const createBill: AppContextValue['createBill'] = async (params) => {
    const id = createSafeId('bill');
    const billNum = `TLD-${String(bills.length + 101)}`;
    const nowMs = Date.now();
    const base: Bill = {
      id,
      branchId: 'main',
      billNumber: billNum,
      orderType: params.orderType,
      status: 'open',
      tableId: params.table?.id,
      tableName: params.table?.name,
      guestCount: params.guestCount || (params.table ? 2 : 1),
      checkInTime: formatTimeHM(nowMs),
      reservationTime: params.reservationTime,
      customerId: params.customer?.id,
      customerName: params.customer?.name || params.customerName,
      customerPhone: params.customer?.phone || params.customerPhone,
      note: params.note,
      items: params.items || [],
      subtotal: 0,
      discountAmount: 0,
      vatAmount: 0,
      serviceChargeAmount: 0,
      totalAmount: 0,
      paidAmount: 0,
      debtAmount: 0,
      isHidden: false,
      staffName: activeStaff.name,
      shiftId: activeShift?.id,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
      lastActiveMs: nowMs,
    };
    const finalBill = recalcBillTotals(base, settings);
    setBills((prev) => [finalBill, ...prev]);
    if (params.table) {
      await updateTableStatus(params.table.id, {
        status: params.orderType === 'online_booking' ? 'reserved' : 'occupied',
        activeBillId: finalBill.id,
        guestCount: finalBill.guestCount,
      });
    }
    await persistBill(finalBill, true);
    return finalBill;
  };

  const addItemToBill = async (billId: string, menuItem: MenuItem, qty = 1, note?: string) => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return;
    const existingIdx = target.items.findIndex(
      (i) => i.menuItemId === menuItem.id && i.kitchenStatus === 'confirmed' && !i.note && !note
    );
    const nextItems = [...target.items];
    if (existingIdx >= 0) {
      nextItems[existingIdx] = { ...nextItems[existingIdx], qty: nextItems[existingIdx].qty + qty };
    } else {
      nextItems.push({
        lineId: createSafeId('ln'),
        menuItemId: menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        qty,
        station: menuItem.station,
        kitchenStatus: 'confirmed',
        note: note || '',
        addedAt: formatTimeHM(),
      });
    }
    const updatedBill = recalcBillTotals(
      { ...target, items: nextItems, isHidden: false, updatedAtMs: Date.now(), lastActiveMs: Date.now() },
      settings
    );
    setBills((prev) => prev.map((b) => (b.id === billId ? updatedBill : b)));
    await persistBill(updatedBill);
  };

  const updateBillItemQty = async (billId: string, lineId: string, delta: number) => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return;
    const nextItems = target.items
      .map((it) => (it.lineId === lineId ? { ...it, qty: it.qty + delta } : it))
      .filter((it) => it.qty > 0);
    const updatedBill = recalcBillTotals(
      { ...target, items: nextItems, updatedAtMs: Date.now(), lastActiveMs: Date.now() },
      settings
    );
    setBills((prev) => prev.map((b) => (b.id === billId ? updatedBill : b)));
    await persistBill(updatedBill);
  };

  const toggleBillHidden = async (billId: string, hidden?: boolean) => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return;
    const nextHidden = hidden !== undefined ? hidden : !target.isHidden;
    const updatedBill: Bill = {
      ...target,
      isHidden: nextHidden,
      lastActiveMs: Date.now(),
      updatedAtMs: Date.now(),
    };
    setBills((prev) => prev.map((b) => (b.id === billId ? updatedBill : b)));
    await persistBill(updatedBill);
  };

  const updateBillMetadata = async (billId: string, patch: Partial<Bill>) => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return;
    const updatedBill = recalcBillTotals(
      { ...target, ...patch, updatedAtMs: Date.now(), lastActiveMs: Date.now() },
      settings,
      patch.discountAmount
    );
    setBills((prev) => prev.map((b) => (b.id === billId ? updatedBill : b)));
    await persistBill(updatedBill);
    if (updatedBill.tableId && patch.guestCount !== undefined) {
      await updateTableStatus(updatedBill.tableId, { guestCount: patch.guestCount });
    }
  };

  const sendBillToKitchen = async (billId: string) => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return;
    const nextItems = target.items.map((it) =>
      it.kitchenStatus === 'confirmed' ? { ...it, kitchenStatus: 'preparing' as KitchenItemStatus } : it
    );
    const updatedBill: Bill = {
      ...target,
      items: nextItems,
      updatedAtMs: Date.now(),
      lastActiveMs: Date.now(),
    };
    setBills((prev) => prev.map((b) => (b.id === billId ? updatedBill : b)));
    soundEngine.playKitchenSent(settings.soundKitchenReady, settings.soundVolume);
    pushToast('ສົ່ງລາຍການເຂົ້າຄົວສຳເລັດ', 'ກຳລັງກະກຽມອາຫານ ແລະ ເຄື່ອງດື່ມ', 'amber');
    await persistBill(updatedBill);
  };

  const updateKitchenItemStatus = async (billId: string, lineId: string, nextStatus: KitchenItemStatus) => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return;
    const nextItems = target.items.map((it) => (it.lineId === lineId ? { ...it, kitchenStatus: nextStatus } : it));
    const updatedBill: Bill = {
      ...target,
      items: nextItems,
      updatedAtMs: Date.now(),
      lastActiveMs: Date.now(),
    };
    setBills((prev) => prev.map((b) => (b.id === billId ? updatedBill : b)));
    if (nextStatus === 'ready' && !readyLineKeysRef.current.has(lineId)) {
      readyLineKeysRef.current.add(lineId);
      soundEngine.playKitchenReady(settings.soundKitchenReady, settings.soundVolume);
      pushToast('ຄົວແຈ້ງ: ພ້ອມເສີບແລ້ວ!', `ບິນ ${updatedBill.billNumber}`, 'emerald');
    }
    await persistBill(updatedBill);
  };

  const checkoutBill: AppContextValue['checkoutBill'] = async (billId, params) => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return;

    const discounted = recalcBillTotals(target, settings, params.discountAmount ?? target.discountAmount);
    const nextStatus = params.holdOrder
      ? 'held'
      : params.markAsCredit
      ? 'credit'
      : 'paid';

    const finalBill: Bill = {
      ...discounted,
      status: nextStatus,
      paymentMethod: params.paymentMethod,
      paidAmount: params.markAsCredit ? params.paidAmount : discounted.totalAmount,
      debtAmount: params.markAsCredit ? Math.max(0, discounted.totalAmount - params.paidAmount) : 0,
      updatedAtMs: Date.now(),
      lastActiveMs: Date.now(),
    };

    setBills((prev) => prev.map((b) => (b.id === billId ? finalBill : b)));

    // Free table if paid or credit settled from table
    if ((nextStatus === 'paid' || nextStatus === 'credit') && target.tableId) {
      await updateTableStatus(target.tableId, {
        status: 'free',
        activeBillId: '',
        guestCount: 0,
        reservedNote: '',
      });
    }

    // Deduct tracked menu stock & recipe ingredients on payment
    if (nextStatus === 'paid') {
      for (const line of finalBill.items) {
        const menu = menuItems.find((m) => m.id === line.menuItemId);
        if (menu?.trackStock) {
          const nextStock = menu.stockQty - line.qty;
          setMenuItems((prev) => prev.map((m) => (m.id === menu.id ? { ...m, stockQty: nextStock } : m)));
          if (isLiveFirestore) {
            const isExistingMenu = syncedMenuRef.current.has(menu.id);
            try {
              if (isExistingMenu) {
                await updateDoc(doc(db, 'menu_items', menu.id), { stockQty: nextStock, updatedAt: serverTimestamp() });
              } else {
                await setDoc(doc(db, 'menu_items', menu.id), {
                  branchId: menu.branchId || 'main',
                  isPublic: menu.isPublic ?? true,
                  name: menu.name.slice(0, 120),
                  category: menu.category.slice(0, 80),
                  price: menu.price,
                  cost: menu.cost ?? 0,
                  station: menu.station,
                  trackStock: !!menu.trackStock,
                  stockQty: nextStock,
                  minStock: menu.minStock ?? 0,
                  unit: (menu.unit || 'ຈານ').slice(0, 32),
                  isAvailable: menu.isAvailable ?? true,
                  description: (menu.description || '').slice(0, 300),
                  recipeIngredients: (menu.recipeIngredients || []).slice(0, 20),
                  updatedAt: serverTimestamp(),
                });
                syncedMenuRef.current.add(menu.id);
              }
            } catch (err) {
              handleFirestoreError(err, isExistingMenu ? OperationType.UPDATE : OperationType.CREATE, `menu_items/${menu.id}`);
            }
          }
        }
        if (menu?.recipeIngredients) {
          for (const rec of menu.recipeIngredients) {
            await adjustIngredientStock(rec.ingredientId, -(rec.qtyPerServing * line.qty), `ຂາຍ ${menu.name}`);
          }
        }
      }

      // Award loyalty points if linked to a customer
      if (finalBill.customerId) {
        const cust = customers.find((c) => c.id === finalBill.customerId);
        if (cust) {
          const earned = Math.floor(finalBill.totalAmount / 10000) * settings.loyaltyPointsPer10k;
          const nextPoints = cust.points + earned;
          const nextSpent = cust.totalSpent + finalBill.totalAmount;
          const nextVisits = cust.visitCount + 1;
          const nextTier = computeTier(nextPoints, settings);
          setCustomers((prev) =>
            prev.map((c) =>
              c.id === cust.id
                ? { ...c, points: nextPoints, totalSpent: nextSpent, visitCount: nextVisits, tier: nextTier }
                : c
            )
          );
          await upsertCustomerFields(cust, {
            points: nextPoints,
            totalSpent: nextSpent,
            visitCount: nextVisits,
            tier: nextTier,
          });
        }
      }
      soundEngine.playPaymentSuccess(settings.soundVolume);
      pushToast('ຊຳລະເງິນສຳເລັດ!', `${finalBill.billNumber} · ${params.paymentMethod}`, 'emerald');
    } else if (nextStatus === 'credit') {
      if (finalBill.customerId) {
        const cust = customers.find((c) => c.id === finalBill.customerId);
        if (cust) {
          const nextCredit = cust.creditBalance + finalBill.debtAmount;
          setCustomers((prev) => prev.map((c) => (c.id === cust.id ? { ...c, creditBalance: nextCredit } : c)));
          await upsertCustomerFields(cust, { creditBalance: nextCredit });
        }
      }
      pushToast('ບັນທຶກບິນຕິດໜີ້ແລ້ວ', finalBill.customerName || finalBill.billNumber, 'amber');
    } else {
      pushToast('ພັກອໍເດີ້ແລ້ວ', finalBill.billNumber, 'sky');
    }

    await persistBill(finalBill);
    await logAudit(`ບິນ ${nextStatus}`, `${finalBill.billNumber} (${finalBill.totalAmount.toLocaleString()} ₭)`);
  };

  const voidBill = async (billId: string, reason: string) => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return;
    const voided: Bill = { ...target, status: 'voided', note: `Void: ${reason}`, updatedAtMs: Date.now() };
    setBills((prev) => prev.map((b) => (b.id === billId ? voided : b)));
    if (target.tableId) {
      await updateTableStatus(target.tableId, { status: 'free', activeBillId: '', guestCount: 0, reservedNote: '' });
    }
    await persistBill(voided);
    await logAudit('ຍົກເລີກບິນ (Void)', `${target.billNumber}: ${reason}`);
    pushToast('ຍົກເລີກບິນແລ້ວ', target.billNumber, 'rose');
  };

  const moveBillTable = async (billId: string, targetTable: DiningTable) => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return;
    const oldTableId = target.tableId;
    const updated: Bill = { ...target, tableId: targetTable.id, tableName: targetTable.name, updatedAtMs: Date.now() };
    setBills((prev) => prev.map((b) => (b.id === billId ? updated : b)));
    if (oldTableId) {
      await updateTableStatus(oldTableId, { status: 'free', activeBillId: '', guestCount: 0 });
    }
    await updateTableStatus(targetTable.id, { status: 'occupied', activeBillId: billId, guestCount: updated.guestCount || 2 });
    await persistBill(updated);
    pushToast(`ຍ້າຍໄປໂຕະ ${targetTable.name} ສຳເລັດ`, undefined, 'sky');
  };

  const settleCustomerCredit = async (billId: string, amount: number, method: string) => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return;
    const newPaid = target.paidAmount + amount;
    const newDebt = Math.max(0, target.totalAmount - newPaid);
    const nextStatus = newDebt === 0 ? 'paid' : 'credit';
    const updated: Bill = {
      ...target,
      paidAmount: newPaid,
      debtAmount: newDebt,
      status: nextStatus,
      paymentMethod: method,
      updatedAtMs: Date.now(),
    };
    setBills((prev) => prev.map((b) => (b.id === billId ? updated : b)));
    if (target.customerId) {
      const cust = customers.find((c) => c.id === target.customerId);
      if (cust) {
        const nextCredit = Math.max(0, cust.creditBalance - amount);
        setCustomers((prev) => prev.map((c) => (c.id === cust.id ? { ...c, creditBalance: nextCredit } : c)));
        await upsertCustomerFields(cust, { creditBalance: nextCredit });
      }
    }
    await persistBill(updated);
    soundEngine.playPaymentSuccess(settings.soundVolume);
    pushToast('ຊຳລະໜີ້ຄ້າງສຳເລັດ', `${target.billNumber} · ${amount.toLocaleString()} ₭`, 'emerald');
  };

  const acceptOnlineOrder = async (order: OnlineOrder) => {
    const table = order.tableId ? tables.find((t) => t.id === order.tableId) : undefined;
    const member = order.memberCode
      ? customers.find((c) => c.memberCode === order.memberCode || c.phone === order.customerPhone)
      : customers.find((c) => c.phone === order.customerPhone);

    const mappedOrderType: OrderType =
      order.requestType === 'takeaway_qr'
        ? 'takeaway'
        : order.requestType === 'delivery_qr'
        ? 'delivery'
        : 'online_booking';

    await createBill({
      orderType: mappedOrderType,
      table,
      guestCount: order.guestCount || 2,
      customer: member,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      items: order.items,
      note: order.note,
      reservationTime: order.reservationTime,
    });

    if (table && order.requestType === 'table_booking') {
      await updateTableStatus(table.id, {
        status: 'reserved',
        reservedNote: `ຈອງອອນລາຍ ${order.reservationTime || ''}`.trim(),
        guestCount: order.guestCount || 2,
      });
    }

    setOnlineOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: 'accepted' } : o)));
    if (isLiveFirestore) {
      try {
        if (syncedOnlineRef.current.has(order.id)) {
          await updateDoc(doc(db, 'online_orders', order.id), { status: 'accepted', updatedAt: serverTimestamp() });
        }
        await setDoc(
          doc(db, 'online_order_tickets', order.id),
          {
            branchId: 'main',
            orderNumber: order.orderNumber.slice(0, 40),
            tableName: (order.tableName || '').slice(0, 64),
            status: 'accepted',
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `online_orders/${order.id}`);
      }
    }
    pushToast('ຮັບອໍເດີ້ອອນລາຍເຂົ້າ POS ແລ້ວ', order.orderNumber, 'emerald');
  };

  const rejectOnlineOrder = async (order: OnlineOrder) => {
    setOnlineOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: 'rejected' } : o)));
    if (isLiveFirestore) {
      try {
        if (syncedOnlineRef.current.has(order.id)) {
          await updateDoc(doc(db, 'online_orders', order.id), { status: 'rejected', updatedAt: serverTimestamp() });
        }
        await setDoc(
          doc(db, 'online_order_tickets', order.id),
          { branchId: 'main', orderNumber: order.orderNumber.slice(0, 40), status: 'rejected', updatedAt: serverTimestamp() },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `online_orders/${order.id}`);
      }
    }
    pushToast('ປະຕິເສດອໍເດີ້ອອນລາຍ', order.orderNumber, 'rose');
  };

  const findOrCreateMember = async (name: string, phone: string): Promise<Customer> => {
    const cleanPhone = phone.trim();
    const cleanName = name.trim() || 'ລູກຄ້າສະມາຊິດ';
    const existing = customers.find(
      (c) => (cleanPhone && c.phone.replace(/\s+/g, '') === cleanPhone.replace(/\s+/g, '')) ||
        c.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (existing) return existing;

    const newMember: Customer = {
      id: createSafeId('cust'),
      branchId: 'main',
      name: cleanName,
      phone: cleanPhone || '020 0000 0000',
      memberCode: `TLD-MEM-${Math.floor(1000 + Math.random() * 9000)}`,
      tier: computeTier(settings.loyaltyScanBonus, settings),
      points: settings.loyaltyScanBonus,
      scanCount: 1,
      visitCount: 1,
      totalSpent: 0,
      creditBalance: 0,
      createdAtMs: Date.now(),
    };
    setCustomers((prev) => [newMember, ...prev]);
    if (isLiveFirestore) {
      try {
        await setDoc(doc(db, 'customers', newMember.id), {
          branchId: 'main',
          name: newMember.name.slice(0, 100),
          phone: newMember.phone.slice(0, 32),
          memberCode: newMember.memberCode.slice(0, 64),
          tier: newMember.tier,
          points: newMember.points,
          scanCount: newMember.scanCount,
          visitCount: newMember.visitCount,
          totalSpent: newMember.totalSpent,
          creditBalance: newMember.creditBalance,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        syncedCustomersRef.current.add(newMember.id);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `customers/${newMember.id}`);
      }
    }
    pushToast('ຮັບສະມາຊິດໃໝ່ສຳເລັດ!', `${newMember.name} · +${settings.loyaltyScanBonus} ແຕ້ມ`, 'emerald');
    return newMember;
  };

  const recordMemberScan = async (memberCodeOrId: string, spendAmount = 0): Promise<Customer | null> => {
    const q = memberCodeOrId.trim().toLowerCase();
    const found = customers.find(
      (c) =>
        c.id.toLowerCase() === q ||
        c.memberCode.toLowerCase() === q ||
        c.phone.replace(/\s+/g, '') === q.replace(/\s+/g, '')
    );
    if (!found) {
      pushToast('ບໍ່ພົບລະຫັດສະມາຊິດ', memberCodeOrId, 'rose');
      return null;
    }
    const spendPts = Math.floor(spendAmount / 10000) * settings.loyaltyPointsPer10k;
    const bonusPts = settings.loyaltyScanBonus + spendPts;
    const nextPoints = found.points + bonusPts;
    const nextScan = found.scanCount + 1;
    const nextTier = computeTier(nextPoints, settings);
    const updated: Customer = {
      ...found,
      points: nextPoints,
      scanCount: nextScan,
      visitCount: found.visitCount + 1,
      totalSpent: found.totalSpent + spendAmount,
      tier: nextTier,
    };
    setCustomers((prev) => prev.map((c) => (c.id === found.id ? updated : c)));
    await upsertCustomerFields(found, {
      points: nextPoints,
      scanCount: nextScan,
      visitCount: updated.visitCount,
      totalSpent: updated.totalSpent,
      tier: nextTier,
    });
    soundEngine.playPaymentSuccess(settings.soundVolume);
    pushToast(`ສະແກນແກນສຳເລັດ: ${found.name}`, `+${bonusPts} ແຕ້ມ (${nextTier})`, 'emerald');
    return updated;
  };

  const saveMenuItem = async (item: Partial<MenuItem> & { id?: string }) => {
    const id = item.id || createSafeId('menu');
    const existing = menuItems.find((m) => m.id === id);
    const full: MenuItem = {
      id,
      branchId: 'main',
      isPublic: item.isPublic ?? true,
      name: item.name || existing?.name || 'ເມນູໃໝ່',
      category: item.category || existing?.category || 'ອາຫານຈານດຽວ & ຍຳ',
      price: item.price ?? existing?.price ?? 35000,
      cost: item.cost ?? existing?.cost ?? 15000,
      station: item.station || existing?.station || 'kitchen',
      trackStock: item.trackStock ?? existing?.trackStock ?? false,
      stockQty: item.stockQty ?? existing?.stockQty ?? 50,
      minStock: item.minStock ?? existing?.minStock ?? 10,
      unit: item.unit || existing?.unit || 'ຈານ',
      isAvailable: item.isAvailable ?? existing?.isAvailable ?? true,
      description: item.description ?? existing?.description ?? '',
      recipeIngredients: item.recipeIngredients ?? existing?.recipeIngredients ?? [],
    };
    setMenuItems((prev) => (existing ? prev.map((m) => (m.id === id ? full : m)) : [full, ...prev]));
    if (isLiveFirestore) {
      try {
        await setDoc(
          doc(db, 'menu_items', id),
          {
            branchId: 'main',
            isPublic: full.isPublic,
            name: full.name.slice(0, 120),
            category: full.category.slice(0, 80),
            price: full.price,
            cost: full.cost,
            station: full.station,
            trackStock: full.trackStock,
            stockQty: full.stockQty,
            minStock: full.minStock,
            unit: full.unit.slice(0, 32),
            isAvailable: full.isAvailable,
            description: (full.description || '').slice(0, 300),
            recipeIngredients: (full.recipeIngredients || []).slice(0, 20),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        syncedMenuRef.current.add(id);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `menu_items/${id}`);
      }
    }
  };

  const deleteMenuItem = async (id: string) => {
    setMenuItems((prev) => prev.filter((m) => m.id !== id));
    if (isLiveFirestore) {
      try {
        await deleteDoc(doc(db, 'menu_items', id));
        syncedMenuRef.current.delete(id);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `menu_items/${id}`);
      }
    }
  };

  const adjustIngredientStock = async (ingredientId: string, delta: number, reason: string) => {
    const ing = ingredients.find((i) => i.id === ingredientId);
    if (!ing) return;
    const nextQty = Math.max(0, ing.stockQty + delta);
    setIngredients((prev) => prev.map((i) => (i.id === ingredientId ? { ...i, stockQty: nextQty } : i)));
    const logItem: StockLog = {
      id: createSafeId('stk'),
      branchId: 'main',
      targetName: ing.name,
      changeQty: delta,
      reason,
      staffName: activeStaff.name,
      createdAtMs: Date.now(),
    };
    setStockLogs((prev) => [logItem, ...prev].slice(0, 80));
    if (isLiveFirestore) {
      const isExistingIng = syncedIngredientsRef.current.has(ingredientId);
      try {
        if (isExistingIng) {
          await updateDoc(doc(db, 'ingredients', ingredientId), { stockQty: nextQty, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, 'ingredients', ingredientId), {
            branchId: ing.branchId || 'main',
            name: ing.name.slice(0, 120),
            unit: ing.unit.slice(0, 32),
            stockQty: nextQty,
            minThreshold: ing.minThreshold,
            costPerUnit: ing.costPerUnit ?? 0,
            supplierName: (ing.supplierName || '').slice(0, 100),
            updatedAt: serverTimestamp(),
          });
          syncedIngredientsRef.current.add(ingredientId);
        }
        await setDoc(doc(db, 'stock_logs', logItem.id), {
          branchId: 'main',
          targetName: logItem.targetName.slice(0, 120),
          changeQty: logItem.changeQty,
          reason: logItem.reason.slice(0, 120),
          staffName: (logItem.staffName || '').slice(0, 80),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, isExistingIng ? OperationType.UPDATE : OperationType.CREATE, `ingredients/${ingredientId}`);
      }
    }
  };

  const saveIngredient = async (ing: Partial<Ingredient> & { id?: string }) => {
    const id = ing.id || createSafeId('ing');
    const existing = ingredients.find((i) => i.id === id);
    const full: Ingredient = {
      id,
      branchId: 'main',
      name: ing.name || existing?.name || 'ວັດຖຸດິບໃໝ່',
      unit: ing.unit || existing?.unit || 'g',
      stockQty: ing.stockQty ?? existing?.stockQty ?? 0,
      minThreshold: ing.minThreshold ?? existing?.minThreshold ?? 500,
      costPerUnit: ing.costPerUnit ?? existing?.costPerUnit ?? 0,
      supplierName: ing.supplierName ?? existing?.supplierName ?? '',
    };
    setIngredients((prev) => (existing ? prev.map((i) => (i.id === id ? full : i)) : [full, ...prev]));
    if (isLiveFirestore) {
      try {
        await setDoc(
          doc(db, 'ingredients', id),
          {
            branchId: 'main',
            name: full.name.slice(0, 120),
            unit: full.unit.slice(0, 32),
            stockQty: full.stockQty,
            minThreshold: full.minThreshold,
            costPerUnit: full.costPerUnit,
            supplierName: (full.supplierName || '').slice(0, 100),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        syncedIngredientsRef.current.add(id);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `ingredients/${id}`);
      }
    }
  };

  const saveTable = async (table: Partial<DiningTable> & { id?: string }) => {
    const id = table.id || createSafeId('tbl');
    const existing = tables.find((t) => t.id === id);
    const full: DiningTable = {
      id,
      branchId: 'main',
      isPublic: true,
      name: table.name || existing?.name || 'T-NEW',
      zoneId: table.zoneId || existing?.zoneId || zones[0]?.id || 'zone_indoor',
      zoneName: table.zoneName || existing?.zoneName || zones[0]?.name || 'ຫ້ອງແອ (Indoor)',
      seats: table.seats ?? existing?.seats ?? 4,
      tableType: table.tableType || existing?.tableType || 'family',
      status: table.status || existing?.status || 'free',
    };
    setTables((prev) => (existing ? prev.map((t) => (t.id === id ? full : t)) : [...prev, full]));
    if (isLiveFirestore) {
      try {
        await setDoc(
          doc(db, 'tables', id),
          {
            branchId: 'main',
            isPublic: true,
            name: full.name.slice(0, 64),
            zoneId: full.zoneId.slice(0, 64),
            zoneName: full.zoneName.slice(0, 80),
            seats: Math.max(1, Math.min(100, full.seats)),
            tableType: full.tableType,
            status: full.status,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        syncedTablesRef.current.add(id);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `tables/${id}`);
      }
    }
  };

  const saveZone = async (zone: Partial<Zone> & { id?: string }) => {
    const id = zone.id || createSafeId('zone');
    const existing = zones.find((z) => z.id === id);
    const full: Zone = {
      id,
      branchId: 'main',
      isPublic: true,
      name: zone.name || existing?.name || 'ໂຊນໃໝ່',
      sortOrder: zone.sortOrder ?? existing?.sortOrder ?? zones.length + 1,
    };
    setZones((prev) => (existing ? prev.map((z) => (z.id === id ? full : z)) : [...prev, full]));
    if (isLiveFirestore) {
      try {
        await setDoc(
          doc(db, 'zones', id),
          {
            branchId: 'main',
            isPublic: true,
            name: full.name.slice(0, 80),
            sortOrder: Math.max(0, Math.min(1000, full.sortOrder)),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `zones/${id}`);
      }
    }
  };

  const saveBeerDeposit = async (dep: Partial<BeerDeposit> & { id?: string }) => {
    const id = dep.id || createSafeId('dep');
    const existing = beerDeposits.find((d) => d.id === id);
    const full: BeerDeposit = {
      id,
      branchId: 'main',
      depositCode: dep.depositCode || existing?.depositCode || `BEER-${Math.floor(100 + Math.random() * 900)}`,
      customerName: dep.customerName || existing?.customerName || 'ລູກຄ້າ',
      customerPhone: dep.customerPhone || existing?.customerPhone || '',
      itemName: dep.itemName || existing?.itemName || 'ເບຍລາວຂວດໃຫຍ່',
      qtyRemaining: dep.qtyRemaining ?? existing?.qtyRemaining ?? 6,
      qtyTotal: dep.qtyTotal ?? existing?.qtyTotal ?? 6,
      expiryDate: dep.expiryDate || existing?.expiryDate || '2027-02-01',
      status: dep.status || existing?.status || 'active',
      createdAtMs: existing?.createdAtMs || Date.now(),
    };
    setBeerDeposits((prev) => (existing ? prev.map((d) => (d.id === id ? full : d)) : [full, ...prev]));
    if (isLiveFirestore) {
      const isExistingDep = syncedDepositsRef.current.has(id);
      try {
        if (isExistingDep) {
          await updateDoc(doc(db, 'beer_deposits', id), {
            qtyRemaining: full.qtyRemaining,
            status: full.status,
            expiryDate: full.expiryDate.slice(0, 40),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'beer_deposits', id), {
            branchId: 'main',
            depositCode: full.depositCode.slice(0, 40),
            customerName: full.customerName.slice(0, 100),
            customerPhone: (full.customerPhone || '').slice(0, 32),
            itemName: full.itemName.slice(0, 120),
            qtyRemaining: full.qtyRemaining,
            qtyTotal: full.qtyTotal,
            expiryDate: full.expiryDate.slice(0, 40),
            status: full.status,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          syncedDepositsRef.current.add(id);
        }
      } catch (err) {
        handleFirestoreError(err, isExistingDep ? OperationType.UPDATE : OperationType.CREATE, `beer_deposits/${id}`);
      }
    }
  };

  const redeemBeerDeposit = async (depositId: string, qty: number) => {
    const dep = beerDeposits.find((d) => d.id === depositId);
    if (!dep) return;
    const nextRem = Math.max(0, dep.qtyRemaining - qty);
    const nextStatus = nextRem === 0 ? 'redeemed' : 'active';
    setBeerDeposits((prev) => prev.map((d) => (d.id === depositId ? { ...d, qtyRemaining: nextRem, status: nextStatus } : d)));
    if (isLiveFirestore) {
      const isExistingDep = syncedDepositsRef.current.has(depositId);
      try {
        if (isExistingDep) {
          await updateDoc(doc(db, 'beer_deposits', depositId), { qtyRemaining: nextRem, status: nextStatus, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, 'beer_deposits', depositId), {
            branchId: dep.branchId || 'main',
            depositCode: dep.depositCode.slice(0, 40),
            customerName: dep.customerName.slice(0, 100),
            customerPhone: (dep.customerPhone || '').slice(0, 32),
            itemName: dep.itemName.slice(0, 120),
            qtyRemaining: nextRem,
            qtyTotal: dep.qtyTotal,
            expiryDate: dep.expiryDate.slice(0, 40),
            status: nextStatus,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          syncedDepositsRef.current.add(depositId);
        }
      } catch (err) {
        handleFirestoreError(err, isExistingDep ? OperationType.UPDATE : OperationType.CREATE, `beer_deposits/${depositId}`);
      }
    }
    pushToast('ເບີກເຄື່ອງດື່ມທີ່ຝາກໄວ້ແລ້ວ', `${dep.customerName} (-${qty})`, 'emerald');
  };

  const savePromotion = async (promo: Partial<Promotion> & { id?: string }) => {
    const id = promo.id || createSafeId('promo');
    const existing = promotions.find((p) => p.id === id);
    const full: Promotion = {
      id,
      branchId: 'main',
      isPublic: true,
      name: promo.name || existing?.name || 'ໂປຣໂມຊັນໃໝ່',
      code: promo.code || existing?.code || 'TLD5',
      discountType: promo.discountType || existing?.discountType || 'percent',
      value: promo.value ?? existing?.value ?? 10,
      minSpend: promo.minSpend ?? existing?.minSpend ?? 0,
      active: promo.active ?? existing?.active ?? true,
    };
    setPromotions((prev) => (existing ? prev.map((p) => (p.id === id ? full : p)) : [full, ...prev]));
    if (isLiveFirestore) {
      try {
        await setDoc(
          doc(db, 'promotions', id),
          {
            branchId: 'main',
            isPublic: true,
            name: full.name.slice(0, 120),
            code: full.code.slice(0, 40),
            discountType: full.discountType,
            value: full.value,
            minSpend: full.minSpend,
            active: full.active,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `promotions/${id}`);
      }
    }
  };

  const saveStaffMember = async (member: Partial<StaffMember> & { id?: string }) => {
    const id = member.id || createSafeId('stf');
    const existing = staffMembers.find((s) => s.id === id);
    const full: StaffMember = {
      id,
      branchId: 'main',
      name: member.name || existing?.name || 'ພະນັກງານໃໝ່',
      roleLevel: (member.roleLevel || existing?.roleLevel || 'cashier_l6') as RoleLevel,
      pinCode: member.pinCode || existing?.pinCode || '0000',
      phone: member.phone || existing?.phone || '020 ',
      isActive: member.isActive ?? existing?.isActive ?? true,
      isClockedIn: member.isClockedIn ?? existing?.isClockedIn ?? false,
    };
    setStaffMembers((prev) => (existing ? prev.map((s) => (s.id === id ? full : s)) : [...prev, full]));
    if (isLiveFirestore) {
      try {
        await setDoc(
          doc(db, 'staff_members', id),
          {
            branchId: 'main',
            name: full.name.slice(0, 100),
            roleLevel: full.roleLevel,
            pinCode: full.pinCode.slice(0, 16),
            phone: full.phone.slice(0, 32),
            isActive: full.isActive,
            isClockedIn: full.isClockedIn,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        syncedStaffRef.current.add(id);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `staff_members/${id}`);
      }
    }
  };

  const toggleStaffClockIn = async (memberId: string) => {
    const target = staffMembers.find((s) => s.id === memberId);
    if (!target) return;
    const next = !target.isClockedIn;
    setStaffMembers((prev) => prev.map((s) => (s.id === memberId ? { ...s, isClockedIn: next } : s)));
    if (isLiveFirestore) {
      const isExistingStaff = syncedStaffRef.current.has(memberId);
      try {
        if (isExistingStaff) {
          await updateDoc(doc(db, 'staff_members', memberId), { isClockedIn: next, updatedAt: serverTimestamp() });
        } else {
          await setDoc(doc(db, 'staff_members', memberId), {
            branchId: target.branchId || 'main',
            name: target.name.slice(0, 100),
            roleLevel: target.roleLevel,
            pinCode: target.pinCode.slice(0, 16),
            phone: target.phone.slice(0, 32),
            isActive: target.isActive,
            isClockedIn: next,
            updatedAt: serverTimestamp(),
          });
          syncedStaffRef.current.add(memberId);
        }
      } catch (err) {
        handleFirestoreError(err, isExistingStaff ? OperationType.UPDATE : OperationType.CREATE, `staff_members/${memberId}`);
      }
    }
    pushToast(next ? 'ເຂົ້າວຽກແລ້ວ (Clock In)' : 'ອອກວຽກແລ້ວ (Clock Out)', target.name, 'sky');
  };

  const openShift = async (openingCash: number) => {
    const newShift: Shift = {
      id: createSafeId('shift'),
      branchId: 'main',
      staffName: activeStaff.name,
      openingCash,
      status: 'open',
      openedAtMs: Date.now(),
    };
    setActiveShift(newShift);
    if (isLiveFirestore) {
      try {
        await setDoc(doc(db, 'shifts', newShift.id), {
          branchId: 'main',
          staffName: newShift.staffName.slice(0, 100),
          openingCash,
          status: 'open',
          openedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        syncedShiftsRef.current.add(newShift.id);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `shifts/${newShift.id}`);
      }
    }
    pushToast('ເປີດກະຂາຍສຳເລັດ', `ເງິນທອນຕົ້ນກະ ${openingCash.toLocaleString()} ₭`, 'emerald');
  };

  const closeShift = async (closingCash: number) => {
    if (!activeShift) return;
    const closingTarget = activeShift;
    const closedId = closingTarget.id;
    setActiveShift(null);
    if (isLiveFirestore) {
      const isExistingShift = syncedShiftsRef.current.has(closedId);
      try {
        if (isExistingShift) {
          await updateDoc(doc(db, 'shifts', closedId), {
            closingCash,
            status: 'closed',
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'shifts', closedId), {
            branchId: 'main',
            staffName: closingTarget.staffName.slice(0, 100),
            openingCash: closingTarget.openingCash,
            closingCash,
            status: 'closed',
            openedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, isExistingShift ? OperationType.UPDATE : OperationType.CREATE, `shifts/${closedId}`);
      }
    }
    pushToast('ປິດກະຂາຍສຳເລັດ', `ຍອດເງິນສົດປິດກະ ${closingCash.toLocaleString()} ₭`, 'amber');
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        isLiveFirestore,
        activeStaff,
        setActiveStaff,
        activeShift,
        openShift,
        closeShift,
        signInGoogle,
        logoutGoogle,
        seedFirestoreData,
        seeding,
        settings,
        updateSettings,
        zones,
        tables,
        menuItems,
        bills,
        onlineOrders,
        customers,
        ingredients,
        stockLogs,
        beerDeposits,
        promotions,
        staffMembers,
        auditLogs,
        toasts,
        dismissToast,
        pushToast,
        createBill,
        addItemToBill,
        updateBillItemQty,
        toggleBillHidden,
        updateBillMetadata,
        sendBillToKitchen,
        updateKitchenItemStatus,
        checkoutBill,
        voidBill,
        moveBillTable,
        settleCustomerCredit,
        acceptOnlineOrder,
        rejectOnlineOrder,
        findOrCreateMember,
        recordMemberScan,
        saveMenuItem,
        deleteMenuItem,
        adjustIngredientStock,
        saveIngredient,
        saveTable,
        saveZone,
        saveBeerDeposit,
        redeemBeerDeposit,
        savePromotion,
        saveStaffMember,
        toggleStaffClockIn,
        logAudit,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
