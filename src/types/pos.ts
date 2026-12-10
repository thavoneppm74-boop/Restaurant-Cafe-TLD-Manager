export type RoleLevel =
  | 'owner_l2'
  | 'branch_l4'
  | 'manager_l5'
  | 'cashier_l6'
  | 'waiter_l6'
  | 'chef_l6';

export type OrderType = 'dine_in' | 'takeaway' | 'delivery' | 'online_booking';
export type PosFilterTab = OrderType | 'credit' | 'all';
export type BillStatus = 'open' | 'held' | 'credit' | 'paid' | 'voided';
export type KitchenItemStatus = 'confirmed' | 'preparing' | 'ready' | 'served' | 'cancelled';
export type TableStatus = 'free' | 'occupied' | 'reserved';
export type TableType = 'couple' | 'family' | 'vip' | 'cafe' | 'delivery';
export type MemberTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond';
export type StationType = 'kitchen' | 'bar' | 'cafe';

export interface RecipeIngredientLink {
  ingredientId: string;
  ingredientName: string;
  qtyPerServing: number;
  unit: string;
}

export interface MenuItem {
  id: string;
  branchId: string;
  isPublic: boolean;
  name: string;
  category: string;
  price: number;
  cost: number;
  station: StationType;
  trackStock: boolean;
  stockQty: number;
  minStock: number;
  unit: string;
  isAvailable: boolean;
  description?: string;
  recipeIngredients?: RecipeIngredientLink[];
  updatedAt?: string;
}

export interface Zone {
  id: string;
  branchId: string;
  isPublic: boolean;
  name: string;
  sortOrder: number;
}

export interface DiningTable {
  id: string;
  branchId: string;
  isPublic: boolean;
  name: string;
  zoneId: string;
  zoneName: string;
  seats: number;
  tableType: TableType;
  status: TableStatus;
  activeBillId?: string;
  guestCount?: number;
  reservedNote?: string;
}

export interface BillItem {
  lineId: string;
  menuItemId: string;
  name: string;
  price: number;
  qty: number;
  station: StationType;
  kitchenStatus: KitchenItemStatus;
  note?: string;
  addedAt: string;
}

export interface Bill {
  id: string;
  branchId: string;
  billNumber: string;
  orderType: OrderType;
  status: BillStatus;
  tableId?: string;
  tableName?: string;
  guestCount?: number;
  checkInTime?: string;
  reservationTime?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  note?: string;
  items: BillItem[];
  subtotal: number;
  discountAmount: number;
  vatAmount: number;
  serviceChargeAmount: number;
  totalAmount: number;
  paidAmount: number;
  debtAmount: number;
  paymentMethod?: string;
  isHidden?: boolean;
  lastActiveMs?: number;
  staffName?: string;
  shiftId?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface OnlineOrder {
  id: string;
  branchId: string;
  orderNumber: string;
  requestType: 'dine_in_qr' | 'takeaway_qr' | 'delivery_qr' | 'table_booking';
  tableId?: string;
  tableName?: string;
  guestCount?: number;
  customerName: string;
  customerPhone: string;
  memberCode?: string;
  reservationTime?: string;
  note?: string;
  items: BillItem[];
  totalAmount: number;
  status: 'pending' | 'accepted' | 'rejected' | 'completed';
  createdAtMs: number;
}

export interface Customer {
  id: string;
  branchId: string;
  name: string;
  phone: string;
  memberCode: string;
  tier: MemberTier;
  points: number;
  scanCount: number;
  visitCount: number;
  totalSpent: number;
  creditBalance: number;
  createdAtMs: number;
}

export interface Ingredient {
  id: string;
  branchId: string;
  name: string;
  unit: string;
  stockQty: number;
  minThreshold: number;
  costPerUnit: number;
  supplierName?: string;
}

export interface StockLog {
  id: string;
  branchId: string;
  targetName: string;
  changeQty: number;
  reason: string;
  staffName?: string;
  createdAtMs: number;
}

export interface BeerDeposit {
  id: string;
  branchId: string;
  depositCode: string;
  customerName: string;
  customerPhone?: string;
  itemName: string;
  qtyRemaining: number;
  qtyTotal: number;
  expiryDate: string;
  status: 'active' | 'redeemed' | 'expired';
  createdAtMs: number;
}

export interface Promotion {
  id: string;
  branchId: string;
  isPublic: boolean;
  name: string;
  code: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minSpend: number;
  active: boolean;
}

export interface StaffMember {
  id: string;
  branchId: string;
  name: string;
  roleLevel: RoleLevel;
  pinCode: string;
  phone: string;
  isActive: boolean;
  isClockedIn: boolean;
}

export interface Shift {
  id: string;
  branchId: string;
  staffName: string;
  openingCash: number;
  closingCash?: number;
  status: 'open' | 'closed';
  openedAtMs: number;
}

export interface AuditLog {
  id: string;
  branchId: string;
  action: string;
  actorName: string;
  details: string;
  createdAtMs: number;
}

export interface StoreSettings {
  branchId: string;
  storeName: string;
  address: string;
  phone: string;
  openHours: string;
  autoHideBillMinutes: number;
  soundOnlineBooking: boolean;
  soundKitchenReady: boolean;
  soundVolume: number;
  loyaltyScanBonus: number;
  loyaltyPointsPer10k: number;
  loyaltySilverPts: number;
  loyaltyGoldPts: number;
  loyaltyPlatinumPts: number;
  loyaltyDiamondPts: number;
  vatRate: number;
  serviceChargeRate: number;
  cardFeePercent: number;
  currencyRateTHB: number;
  currencyRateUSD: number;
  autoPrintKitchen: boolean;
  allowPartialPayment: boolean;
  receiptFooter: string;
  cfdMessage: string;
  banks: string[];
  deliveryProviders: string[];
  managerPin: string;
}

export type AppRoute =
  | 'summary'
  | 'pos'
  | 'tables'
  | 'orders_kitchen'
  | 'transactions'
  | 'table_admin'
  | 'menu'
  | 'stock'
  | 'beer_deposits'
  | 'ingredients'
  | 'recipes'
  | 'staff'
  | 'promotions'
  | 'members'
  | 'credit'
  | 'shifts'
  | 'attendance'
  | 'market'
  | 'reports'
  | 'settings';
