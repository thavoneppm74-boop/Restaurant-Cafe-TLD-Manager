import React, { useState } from 'react';
import {
  AlertTriangle,
  Beer,
  BookOpen,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MenuItem, StationType } from '../types/pos';
import { formatDateTime, formatLAK } from '../utils/formatters';

export const MenuView: React.FC = () => {
  const { menuItems, saveMenuItem, deleteMenuItem, pushToast } = useApp();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('ກາເຟ & ເຄື່ອງດື່ມ');
  const [price, setPrice] = useState('35000');
  const [cost, setCost] = useState('15000');
  const [station, setStation] = useState<StationType>('cafe');
  const [trackStock, setTrackStock] = useState(false);
  const [stockQty, setStockQty] = useState('50');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await saveMenuItem({
      name: name.trim(),
      category: category.trim(),
      price: Number(price) || 0,
      cost: Number(cost) || 0,
      station,
      trackStock,
      stockQty: Number(stockQty) || 50,
      isAvailable: true,
    });
    setName('');
    pushToast('ເພີ່ມເມນູສຳເລັດ', undefined, 'emerald');
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleAdd} className="natural-card rounded-2xl p-4 shadow-sm space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <UtensilsCrossed className="w-4 h-4 text-teal-600" />
          ເພີ່ມ / ຈັດການເມນູອາຫານ ແລະ ເຄື່ອງດື່ມ
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ຊື່ເມນູ..."
            className="lg:col-span-2 h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="ໝວດໝູ່"
            className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
          />
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="ລາຄາຂາຍ (₭)"
            className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white font-mono-num"
          />
          <select
            value={station}
            onChange={(e) => setStation(e.target.value as StationType)}
            className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
          >
            <option value="cafe">ຄາເຟ່ (Cafe)</option>
            <option value="kitchen">ຄົວອາຫານ (Kitchen)</option>
            <option value="bar">ບາ (Bar)</option>
          </select>
          <button type="submit" className="h-9 px-4 rounded-xl btn-gradient-primary text-xs font-bold flex items-center justify-center gap-1">
            <Plus className="w-4 h-4" />
            ເພີ່ມເມນູ
          </button>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={trackStock} onChange={(e) => setTrackStock(e.target.checked)} />
            ຕັດສະຕ໋ອກເມນູອັດຕະໂນມັດເມື່ອຂາຍ
          </label>
          {trackStock && (
            <input
              type="number"
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
              placeholder="ຈຳນວນເລີ່ມຕົ້ນ"
              className="w-28 h-7 px-2 rounded-lg border border-slate-200 text-xs font-mono-num bg-white"
            />
          )}
        </div>
      </form>

      <div className="natural-card rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-gradient-to-r from-teal-50 to-emerald-50 text-teal-900 font-bold">
              <tr>
                <th className="py-3 px-4">ຊື່ເມນູ</th>
                <th className="py-3 px-4">ໝວດໝູ່</th>
                <th className="py-3 px-4">ຈຸດປຸງ</th>
                <th className="py-3 px-4 text-right">ລາຄາຂາຍ</th>
                <th className="py-3 px-4 text-center">ສະຖານະ</th>
                <th className="py-3 px-4 text-right">ຈັດການ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {menuItems.map((m: MenuItem) => (
                <tr key={m.id} className="hover:bg-teal-50/30">
                  <td className="py-2.5 px-4 font-bold text-slate-900">{m.name}</td>
                  <td className="py-2.5 px-4 text-slate-600">{m.category}</td>
                  <td className="py-2.5 px-4">{m.station === 'cafe' ? 'ຄາເຟ່' : m.station === 'bar' ? 'ບາ' : 'ຄົວ'}</td>
                  <td className="py-2.5 px-4 text-right font-mono-num font-bold text-teal-700">{formatLAK(m.price)}</td>
                  <td className="py-2.5 px-4 text-center">
                    <button
                      onClick={() => saveMenuItem({ id: m.id, isAvailable: !m.isAvailable })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        m.isAvailable
                          ? 'bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-900'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {m.isAvailable ? 'ພ້ອມຂາຍ' : 'ໝົດຊົ່ວຄາວ'}
                    </button>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      onClick={() => deleteMenuItem(m.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const StockIngredientsView: React.FC<{ initialTab?: 'stock' | 'ingredients' | 'recipes' | 'market' }> = ({
  initialTab = 'stock',
}) => {
  const { ingredients, stockLogs, menuItems, adjustIngredientStock, saveIngredient, pushToast } = useApp();
  const [subTab, setSubTab] = useState(initialTab);
  const [ingName, setIngName] = useState('');
  const [ingUnit, setIngUnit] = useState('g');
  const [ingQty, setIngQty] = useState('1000');
  const [ingMin, setIngMin] = useState('500');

  const lowStock = ingredients.filter((i) => i.stockQty <= i.minThreshold);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        {[
          { id: 'stock', label: 'ສະຕ໋ອກ & ປະຫວັດ' },
          { id: 'ingredients', label: 'ວັດຖຸດິບ' },
          { id: 'recipes', label: 'ສູດອາຫານ (Recipes)' },
          { id: 'market', label: 'ຕະຫຼາດ & ສັ່ງຊື້ (Market)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`h-9 px-3.5 rounded-xl text-xs font-semibold ${
              subTab === t.id ? 'btn-gradient-primary shadow-sm' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {lowStock.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-50 to-rose-50 border border-amber-200 p-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            ແຈ້ງເຕືອນສະຕ໋ອກໃກ້ໝົດ ({lowStock.length} ລາຍການ): {lowStock.map((l) => l.name).join(', ')}
          </div>
          <button
            onClick={() => setSubTab('market')}
            className="h-8 px-3 rounded-lg btn-gradient-amber text-xs font-semibold shrink-0"
          >
            ສັ່ງຊື້ເຕີມສະຕ໋ອກ
          </button>
        </div>
      )}

      {(subTab === 'stock' || subTab === 'ingredients') && (
        <div className="space-y-4">
          <div className="natural-card rounded-2xl p-4 shadow-sm space-y-2.5">
            <h4 className="text-xs font-bold text-slate-800">ເພີ່ມວັດຖຸດິບໃໝ່</h4>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input
                type="text"
                value={ingName}
                onChange={(e) => setIngName(e.target.value)}
                placeholder="ຊື່ວັດຖຸດິບ..."
                className="sm:col-span-2 h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
              />
              <input
                type="text"
                value={ingUnit}
                onChange={(e) => setIngUnit(e.target.value)}
                placeholder="ໜ່ວຍ (g, ml, ຂວດ)"
                className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
              />
              <input
                type="number"
                value={ingQty}
                onChange={(e) => setIngQty(e.target.value)}
                placeholder="ຈຳນວນ"
                className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white font-mono-num"
              />
              <button
                onClick={async () => {
                  if (!ingName.trim()) return;
                  await saveIngredient({
                    name: ingName.trim(),
                    unit: ingUnit,
                    stockQty: Number(ingQty) || 0,
                    minThreshold: Number(ingMin) || 500,
                  });
                  setIngName('');
                  pushToast('ເພີ່ມວັດຖຸດິບແລ້ວ', undefined, 'emerald');
                }}
                className="h-9 px-3 rounded-xl btn-gradient-primary text-xs font-bold"
              >
                + ເພີ່ມວັດຖຸດິບ
              </button>
            </div>
          </div>

          <div className="natural-card rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gradient-to-r from-teal-50 to-emerald-50 text-teal-900 font-bold">
                  <tr>
                    <th className="py-3 px-4">ວັດຖຸດິບ</th>
                    <th className="py-3 px-4 text-right">ຄົງເຫຼືອ</th>
                    <th className="py-3 px-4 text-right">ຂັ້ນຕ່ຳ</th>
                    <th className="py-3 px-4">ຜູ້ສະໜອງ</th>
                    <th className="py-3 px-4 text-right">ປັບຍອດ (+ / -)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ingredients.map((ing) => {
                    const isLow = ing.stockQty <= ing.minThreshold;
                    return (
                      <tr key={ing.id}>
                        <td className="py-2.5 px-4 font-bold text-slate-900">{ing.name}</td>
                        <td className={`py-2.5 px-4 text-right font-mono-num font-bold ${isLow ? 'text-rose-600' : 'text-teal-700'}`}>
                          {ing.stockQty.toLocaleString()} {ing.unit}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-num text-slate-500">
                          {ing.minThreshold.toLocaleString()} {ing.unit}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{ing.supplierName || '-'}</td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => adjustIngredientStock(ing.id, -100, 'ຕັດສະຕ໋ອກດ້ວຍມື')}
                              className="h-7 px-2 rounded-lg bg-rose-50 text-rose-700 font-mono-num font-bold"
                            >
                              -100
                            </button>
                            <button
                              onClick={() => adjustIngredientStock(ing.id, 500, 'ນຳເຂົ້າສະຕ໋ອກ')}
                              className="h-7 px-2 rounded-lg bg-emerald-50 text-emerald-700 font-mono-num font-bold"
                            >
                              +500
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {stockLogs.length > 0 && (
            <div className="natural-card rounded-2xl p-4 shadow-sm space-y-2">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-teal-600" />
                ປະຫວັດການເຄື່ອນໄຫວສະຕ໋ອກຫຼ້າສຸດ
              </h4>
              <div className="divide-y divide-slate-100 text-xs">
                {stockLogs.slice(0, 8).map((l) => (
                  <div key={l.id} className="py-1.5 flex justify-between">
                    <span>{l.targetName} · <span className="text-slate-500">{l.reason}</span></span>
                    <span className={`font-mono-num font-bold ${l.changeQty >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {l.changeQty >= 0 ? `+${l.changeQty}` : l.changeQty} · {formatDateTime(l.createdAtMs)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'recipes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {menuItems.map((m) => (
            <div key={m.id} className="natural-card rounded-2xl p-4 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-teal-600" />
                  {m.name}
                </span>
                <span className="text-xs font-mono-num font-bold text-teal-700">{formatLAK(m.price)}</span>
              </div>
              {m.recipeIngredients && m.recipeIngredients.length > 0 ? (
                <div className="space-y-1 text-xs text-slate-600">
                  {m.recipeIngredients.map((r, i) => (
                    <div key={i} className="flex justify-between bg-white/80 rounded-lg px-2.5 py-1">
                      <span>{r.ingredientName}</span>
                      <span className="font-mono-num font-semibold">{r.qtyPerServing} {r.unit}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">ຍັງບໍ່ໄດ້ຜູກສູດວັດຖຸດິບ (ຕັດສະຕ໋ອກຕາມຈຳນວນເມນູ)</p>
              )}
            </div>
          ))}
        </div>
      )}

      {subTab === 'market' && (
        <div className="natural-card rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-amber-600" />
            ຕະຫຼາດສັ່ງຊື້ວັດຖຸດິບອັດຕະໂນມັດ (Auto PO)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ingredients.map((ing) => (
              <div key={ing.id} className="rounded-xl bg-white/90 border border-teal-100 p-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-900">{ing.name}</p>
                  <p className="text-[11px] text-slate-500">
                    ຜູ້ສະໜອງ: {ing.supplierName || 'General Market'} · ຄົງເຫຼືອ {ing.stockQty} {ing.unit}
                  </p>
                </div>
                <button
                  onClick={() => {
                    adjustIngredientStock(ing.id, 1000, 'ສັ່ງຊື້ເຂົ້າຈາກຕະຫຼາດ (Auto PO)');
                    pushToast('ສັ່ງຊື້ & ຮັບເຂົ້າສະຕ໋ອກແລ້ວ', `${ing.name} +1000 ${ing.unit}`, 'emerald');
                  }}
                  className="h-8 px-3 rounded-lg btn-gradient-sky text-xs font-semibold shrink-0"
                >
                  + ສັ່ງຊື້ 1,000 {ing.unit}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const BeerDepositsView: React.FC = () => {
  const { beerDeposits, saveBeerDeposit, redeemBeerDeposit, pushToast } = useApp();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [itemName, setItemName] = useState('ເບຍລາວຂວດໃຫຍ່ (Beerlao)');
  const [qty, setQty] = useState('6');

  return (
    <div className="space-y-4">
      <div className="natural-card rounded-2xl p-4 shadow-sm space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Beer className="w-4 h-4 text-amber-600" />
          ລະບົບຝາກເບຍ / ຝາກສິນຄ້າລູກຄ້າ
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="ຊື່ລູກຄ້າ..."
            className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
          />
          <input
            type="text"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="ເບີໂທ..."
            className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white font-mono-num"
          />
          <input
            type="text"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="ລາຍການເຄື່ອງດື່ມ..."
            className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white"
          />
          <input
            type="number"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="ຈຳນວນ"
            className="h-9 px-3 rounded-xl border border-teal-200 text-xs bg-white font-mono-num"
          />
          <button
            onClick={async () => {
              if (!customerName.trim()) return;
              await saveBeerDeposit({
                customerName: customerName.trim(),
                customerPhone: customerPhone.trim(),
                itemName,
                qtyRemaining: Number(qty) || 1,
                qtyTotal: Number(qty) || 1,
              });
              setCustomerName('');
              setCustomerPhone('');
              pushToast('ບັນທຶກການຝາກເຄື່ອງດື່ມສຳເລັດ', undefined, 'emerald');
            }}
            className="h-9 px-3 rounded-xl btn-gradient-primary text-xs font-bold"
          >
            + ອອກໃບຝາກ
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {beerDeposits.map((dep) => (
          <div key={dep.id} className="natural-card rounded-2xl p-4 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-num font-bold text-amber-800">{dep.depositCode}</span>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                  dep.status === 'active' ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {dep.status === 'active' ? 'ກຳລັງຝາກ' : 'ເບີກຄົບແລ້ວ'}
              </span>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{dep.customerName}</p>
              <p className="text-xs text-slate-500 font-mono-num">{dep.customerPhone || '-'}</p>
            </div>
            <div className="rounded-xl bg-amber-50/70 border border-amber-100 p-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">{dep.itemName}</span>
              <span className="font-mono-num font-extrabold text-amber-900">
                ເຫຼືອ {dep.qtyRemaining} / {dep.qtyTotal}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>ໝົດອາຍຸ: {dep.expiryDate}</span>
              {dep.qtyRemaining > 0 && (
                <button
                  onClick={() => redeemBeerDeposit(dep.id, 1)}
                  className="h-7 px-2.5 rounded-lg btn-gradient-amber text-xs font-bold inline-flex items-center gap-1"
                >
                  <Minus className="w-3 h-3" />
                  ເບີກ 1 ຂວດ
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
