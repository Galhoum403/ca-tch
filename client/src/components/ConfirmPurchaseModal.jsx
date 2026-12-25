import React from 'react';
import { formatNumber } from '../lib/config';

export default function ConfirmPurchaseModal({ item, gems, loading, onConfirm, onCancel }) {
  if (!item) return null;
  const after = gems - item.cost;
  const canAfford = after >= 0;

  return (
    <div className="fixed inset-0 z-[500] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onCancel}>
      <div className="glass-card border-2 border-amber-400/70 rounded-3xl p-5 w-full max-w-sm space-y-4 text-right animate-pop-in" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <h3 className="text-base font-black text-amber-300">تأكيد عملية الشراء</h3>
          <button onClick={onCancel} className="w-7 h-7 rounded-full bg-white/10 text-white font-bold">✕</button>
        </div>

        <div className="space-y-1.5 bg-black/40 p-3 rounded-2xl border border-white/10">
          <p className="text-sm font-black text-white">{item.title}</p>
          {item.desc && <p className="text-xs text-amber-100/80 leading-relaxed">{item.desc}</p>}
        </div>

        <div className="space-y-2 text-xs font-bold bg-black/35 p-3 rounded-2xl border border-white/10">
          <div className="flex justify-between">
            <span className="text-white/75">رصيدك الحالي:</span>
            <span className="text-cyan-300">{formatNumber(gems)} جوهرة</span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/75">سعر العنصر:</span>
            <span className="text-amber-300">- {formatNumber(item.cost)} جوهرة</span>
          </div>
          <div className="flex justify-between border-t border-white/10 pt-2">
            <span className="text-white">المتبقي بعد الشراء:</span>
            <span className={canAfford ? 'text-emerald-300' : 'text-rose-400'}>
              {formatNumber(after)} جوهرة
            </span>
          </div>
        </div>

        {!canAfford && (
          <p className="text-xs font-bold text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-xl p-2 text-center">
            جواهرك غير كافية لإتمام الشراء! اجمع جواهر من المهام أو العجلة أو الستريك.
          </p>
        )}

        <div className="flex gap-2">
          <button
            disabled={!canAfford || loading}
            onClick={onConfirm}
            className={`flex-1 py-2.5 rounded-xl text-xs font-black transition ${canAfford && !loading ? 'btn-gold active:scale-95' : 'bg-white/10 text-white/40 cursor-not-allowed'}`}
          >
            {loading ? 'جاري التنفيذ...' : 'تأكيد الشراء'}
          </button>
          <button onClick={onCancel} className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white/10 text-white border border-white/20">
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}
