import { MemberTier, RoleLevel, StoreSettings } from '../types/pos';

export function formatLAK(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('en-US')} ₭`;
}

export function formatTimeHM(ms?: number): string {
  const d = ms ? new Date(ms) : new Date();
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(ms?: number): string {
  const d = ms ? new Date(ms) : new Date();
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function computeTier(points: number, settings: StoreSettings): MemberTier {
  if (points >= settings.loyaltyDiamondPts) return 'Diamond';
  if (points >= settings.loyaltyPlatinumPts) return 'Platinum';
  if (points >= settings.loyaltyGoldPts) return 'Gold';
  if (points >= settings.loyaltySilverPts) return 'Silver';
  return 'Bronze';
}

export const ROLE_LABELS: Record<RoleLevel, { label: string; level: string }> = {
  owner_l2: { label: 'ຜູ້ຄຸ້ມຄອງຮ້ານອາຫານ', level: 'Level 2' },
  branch_l4: { label: 'ຜູ້ຄຸ້ມຄອງສາຂາ', level: 'Level 4' },
  manager_l5: { label: 'ຜູ້ຈັດການ', level: 'Level 5' },
  cashier_l6: { label: 'ແຄສເຊຍ', level: 'Level 6' },
  waiter_l6: { label: 'ພະນັກງານເສີບ', level: 'Level 6' },
  chef_l6: { label: 'ພໍ່ຄົວ / ບາເທນເດີ', level: 'Level 6' },
};

export function createSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function downloadCSV(filename: string, rows: string[][]): void {
  const csv = rows
    .map((r) =>
      r
        .map((cell) => {
          const val = String(cell ?? '').replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(',')
    )
    .join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
