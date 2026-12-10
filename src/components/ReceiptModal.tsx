import React from 'react';
import { Printer, X } from 'lucide-react';
import { Bill } from '../types/pos';
import { useApp } from '../context/AppContext';
import { formatDateTime, formatLAK } from '../utils/formatters';

interface Props {
  bill: Bill | null;
  isSample?: boolean;
  onClose: () => void;
}

export const ReceiptModal: React.FC<Props> = ({ bill, isSample = false, onClose }) => {
  const { settings } = useApp();
  if (!bill) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl border border-teal-100 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-teal-50 to-emerald-50 border-b border-teal-100 no-print">
          <span className="text-sm font-bold text-teal-900">
            {isSample ? 'ພິມບິນຕົວຢ່າງ (80mm)' : 'ໃບບິນຮັບເງິນ (80mm)'}
          </span>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/80 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 font-mono text-xs text-slate-800 space-y-3 max-h-[75vh] overflow-y-auto">
          <div className="text-center space-y-1 border-b border-dashed border-slate-300 pb-3">
            <p className="font-sans text-sm font-extrabold text-slate-900">{settings.storeName}</p>
            <p className="font-sans text-[11px] text-slate-600">{settings.address}</p>
            <p className="text-[11px] text-slate-600">Tel: {settings.phone}</p>
            {isSample && (
              <p className="font-sans text-xs font-bold text-amber-700 pt-1">*** ບິນກວດສອບລາຍການ (Sample) ***</p>
            )}
          </div>

          <div className="space-y-1 text-[11px] border-b border-dashed border-slate-300 pb-2.5">
            <div className="flex justify-between">
              <span>ເລກບິນ:</span>
              <span className="font-bold">{bill.billNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>ໂຕະ / ປະເພດ:</span>
              <span>{bill.tableName ? `ໂຕະ ${bill.tableName}` : bill.orderType}</span>
            </div>
            <div className="flex justify-between">
              <span>ເວລາເຂົ້າ / ຜູ້ນັ່ງຮ່ວມ:</span>
              <span>{bill.checkInTime || '-'} · {bill.guestCount || 1} ທ່ານ</span>
            </div>
            {bill.customerName && (
              <div className="flex justify-between">
                <span>ລູກຄ້າ:</span>
                <span>{bill.customerName} ({bill.customerPhone || '-'})</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>ວັນທີ/ເວລາ:</span>
              <span>{formatDateTime(bill.updatedAtMs)}</span>
            </div>
            <div className="flex justify-between">
              <span>ພະນັກງານ:</span>
              <span>{bill.staffName || '-'}</span>
            </div>
          </div>

          <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-2.5">
            {bill.items.map((it) => (
              <div key={it.lineId} className="flex justify-between gap-2">
                <div className="flex-1 font-sans">
                  <span>{it.name}</span>
                  <span className="text-slate-500 ml-1">x{it.qty}</span>
                </div>
                <span className="tabular-nums shrink-0">{formatLAK(it.price * it.qty)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span>ລວມຍ່ອຍ:</span>
              <span>{formatLAK(bill.subtotal)}</span>
            </div>
            {bill.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>ສ່ວນຫຼຸດ:</span>
                <span>-{formatLAK(bill.discountAmount)}</span>
              </div>
            )}
            {bill.vatAmount > 0 && (
              <div className="flex justify-between">
                <span>VAT ({settings.vatRate}%):</span>
                <span>{formatLAK(bill.vatAmount)}</span>
              </div>
            )}
            {bill.serviceChargeAmount > 0 && (
              <div className="flex justify-between">
                <span>Service ({settings.serviceChargeRate}%):</span>
                <span>{formatLAK(bill.serviceChargeAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-1.5 border-t border-slate-200">
              <span>ຍອດສຸດທິ:</span>
              <span>{formatLAK(bill.totalAmount)}</span>
            </div>
            {bill.paymentMethod && (
              <div className="flex justify-between pt-1 text-slate-600">
                <span>ຊຳລະຜ່ານ:</span>
                <span>{bill.paymentMethod}</span>
              </div>
            )}
          </div>

          <p className="text-center font-sans text-[11px] text-slate-500 pt-2 border-t border-dashed border-slate-300">
            {settings.receiptFooter}
          </p>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2 no-print">
          <button
            onClick={() => window.print()}
            className="flex-1 h-10 rounded-xl btn-gradient-primary text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            ພິມໃບບິນ
          </button>
          <button
            onClick={onClose}
            className="px-4 h-10 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            ປິດ
          </button>
        </div>
      </div>
    </div>
  );
};
