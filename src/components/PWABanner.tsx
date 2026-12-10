import React, { useState } from 'react';
import { Download, MonitorSmartphone, RefreshCw, Sparkles, WifiOff, X } from 'lucide-react';
import { usePWA } from '../hooks/usePWA';

export const PWAControls: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isOnline,
    needRefresh,
    checkingUpdate,
    install,
    checkForUpdates,
    applyUpdate,
  } = usePWA();
  const [showGuide, setShowGuide] = useState(false);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {!isOnline && (
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-100 to-orange-100 border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-800 whitespace-nowrap shrink-0">
          <WifiOff className="w-3.5 h-3.5" />
          ອອບລາຍ (Offline)
        </span>
      )}

      {needRefresh ? (
        <button
          onClick={applyUpdate}
          className="inline-flex items-center gap-1.5 rounded-xl btn-gradient-amber px-3 py-1.5 text-xs font-bold shadow-sm whitespace-nowrap shrink-0 animate-pulse"
        >
          <Sparkles className="w-3.5 h-3.5" />
          ມີເວີຊັນໃໝ່ · ກົດອັບເດດທັນທີ
        </button>
      ) : (
        <button
          onClick={checkForUpdates}
          title="ກວດສອບ ແລະ ອັບເດດລະບົບ"
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-slate-100 to-teal-50 border border-teal-200/70 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:brightness-95 transition whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
          {compact ? 'ອັບເດດ' : checkingUpdate ? 'ກຳລັງກວດສອບ...' : 'ກວດສອບອັບເດດ'}
        </button>
      )}

      {!isInstalled && (
        <button
          onClick={() => {
            if (isInstallable) {
              install();
            } else {
              setShowGuide(true);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-xl btn-gradient-sky px-3 py-1.5 text-xs font-semibold shadow-sm whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          {compact ? 'ຕິດຕັ້ງແອັບ' : 'ຕິດຕັ້ງລົງຄອມ/ມືຖື'}
        </button>
      )}

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-gradient-to-br from-white via-teal-50/40 to-amber-50/40 border border-teal-200 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl btn-gradient-primary flex items-center justify-center">
                  <MonitorSmartphone className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">ຕິດຕັ້ງ Restaurant & Cafe TLD Manager</h3>
                  <p className="text-xs text-slate-600">ເປັນແອັບ Desktop, Taskbar ແລະ ມືຖື</p>
                </div>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-slate-700">
              {isIOS ? (
                <div className="rounded-xl bg-white/80 border border-teal-100 p-3.5 space-y-1.5">
                  <p className="font-semibold text-teal-800">ສຳລັບ iPhone / iPad (Safari):</p>
                  <p>1. ກົດປຸ່ມ <strong>Share (ແຊຣ໌)</strong> ຢູ່ແຖບດ້ານລຸ່ມ Safari.</p>
                  <p>2. ເລື່ອນລົງແລ້ວກົດ <strong>Add to Home Screen</strong>.</p>
                </div>
              ) : (
                <div className="rounded-xl bg-white/80 border border-teal-100 p-3.5 space-y-1.5">
                  <p className="font-semibold text-teal-800">ສຳລັບ Windows / Mac (Chrome ຫຼື Edge):</p>
                  <p>1. ກົດໄອຄອນ <strong>Install App</strong> ຢູ່ມຸມຂວາຂອງແຖບ URL ດ້ານເທິງ.</p>
                  <p>2. ຫຼື ກົດເມນູ (⋮) → <strong>Cast, save, and share</strong> → <strong>Install page as app</strong>.</p>
                  <p className="text-xs text-slate-500 pt-1">ຫຼັງຈາກຕິດຕັ້ງ ທ່ານສາມາດປັກໝຸດໄວ້ໜ້າຈໍ Desktop ຫຼື Taskbar ແລະ ກົດອັບເດດໄດ້ທັນທີໃນແອັບ.</p>
                </div>
              )}
            </div>

            <button
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full h-10 rounded-xl btn-gradient-primary font-semibold text-sm"
            >
              ເຂົ້າໃຈແລ້ວ
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
