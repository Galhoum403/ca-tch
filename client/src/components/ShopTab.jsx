import React, { useState } from 'react';
import AvatarWithFrame from './AvatarWithFrame';
import CardBackPreview from './CardBackPreview';
import { formatNumber } from '../lib/config';

const TABS = [
  { id: 'stickers', label: 'الملصقات' },
  { id: 'frames', label: 'الإطارات' },
  { id: 'backs', label: 'ضهر الكروت' },
  { id: 'special', label: 'بطاقات خاصة' },
  { id: 'topup', label: 'الشحن' }
];

export default function ShopTab({ catalog, currentUser, onRequireAuth, onRequestBuy, onEquip }) {
  const [subtab, setSubtab] = useState('stickers');

  const ownedFrames = currentUser?.unlocked_frames || ['none'];
  const ownedBacks = currentUser?.unlocked_backs || ['classic'];
  const ownedPacks = currentUser?.unlocked_packs || ['free'];
  const activeFrame = currentUser?.active_frame || 'none';
  const activeBack = currentUser?.active_card_back || 'classic';
  const avatarSrc = currentUser?.avatar || '/avatars/saeedi.png';
  const userLevel = currentUser?.level || 1;
  const charLocked = Boolean(currentUser?.character_locked);

  function buyOrAuth(item) {
    if (!currentUser) return onRequireAuth('سجّل حساباً مجانياً للشراء وحفظ ممتلكاتك للأبد!');
    onRequestBuy(item);
  }

  function equipOrAuth(type, itemId) {
    if (!currentUser) return onRequireAuth('سجّل حساباً مجانياً لتجهيز المظهر!');
    onEquip(type, itemId);
  }

  return (
    <div className="flex-1 flex flex-col glass-card rounded-3xl p-3 overflow-hidden min-h-0">
      <div className="flex items-center justify-between pb-2 border-b border-amber-500/20">
        <h3 className="text-sm font-black text-amber-300">متجر كاتش الرسمي</h3>
        {currentUser ? (
          <span className="text-[11px] font-black text-cyan-300 bg-black/50 px-2.5 py-0.5 rounded-full border border-cyan-500/30 whitespace-nowrap">
            {formatNumber(currentUser.gems)} جوهرة
          </span>
        ) : (
          <span className="text-[10px] font-bold text-amber-200 bg-amber-500/15 px-2 py-0.5 rounded-full whitespace-nowrap">وضع المعاينة</span>
        )}
      </div>

      {/* Single-line horizontally scrollable tabs — ZERO cramped 2-line wrapping on mobile! */}
      <div className="flex gap-1.5 my-2.5 overflow-x-auto no-scrollbar pb-0.5 shrink-0">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setSubtab(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black whitespace-nowrap shrink-0 transition ${
              subtab === tab.id
                ? 'bg-amber-400 text-[#1c1002] shadow'
                : 'bg-black/50 text-white/80 border border-white/10 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 pl-0.5 min-h-0">
        {subtab === 'stickers' && (
          <div className="space-y-3">
            {catalog.stickerPacks.map(pack => {
              const isOwned = ownedPacks.includes(pack.id) || pack.free;
              const items = catalog.stickers.filter(s => s.packId === pack.id);
              return (
                <div key={pack.id} className="bg-black/45 rounded-2xl border border-amber-500/20 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-black text-amber-300">{pack.name}</p>
                      <p className="text-[10px] text-white/70">{pack.desc}</p>
                    </div>
                    {isOwned ? (
                      <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 whitespace-nowrap">
                        مملوكة ✓
                      </span>
                    ) : (
                      <button
                        onClick={() => buyOrAuth({ type: 'sticker_pack', itemId: pack.id, title: pack.name, desc: pack.desc, cost: pack.cost })}
                        className="btn-gold px-3 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap"
                      >
                        شراء {pack.cost} جوهرة
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {items.map(s => (
                      <div key={s.id} className="bg-black/50 rounded-xl p-1.5 text-center border border-white/10">
                        <img src={s.image} alt={s.actor} className="w-full aspect-square object-contain" />
                        <p className="text-[10px] font-bold text-white/90 leading-tight line-clamp-1 mt-1">{s.actor}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {subtab === 'frames' && (
          <div className="grid grid-cols-2 gap-2.5">
            {catalog.frames.filter(f => f.id !== 'none').map(f => {
              const isOwned = ownedFrames.includes(f.id) || f.free;
              const isActive = activeFrame === f.id;
              const tierLabel = f.tier === 'legendary' ? 'أسطوري' : f.tier === 'epic' ? 'ملحمي' : f.tier === 'rare' ? 'نادر' : 'عادي';
              return (
                <div key={f.id} className={`rounded-2xl p-3 border text-center flex flex-col items-center gap-2 transition ${isActive ? 'bg-amber-500/15 border-amber-400' : 'bg-black/50 border-white/10'}`}>
                  <AvatarWithFrame src={avatarSrc} name={f.name} frameId={f.id} frames={catalog.frames} size={58} />
                  <div>
                    <p className="text-xs font-black text-white leading-tight">{f.name}</p>
                    <p className="text-[10px] font-bold text-amber-200/80">{tierLabel}</p>
                  </div>
                  {isActive ? (
                    <span className="w-full py-1.5 rounded-xl text-[11px] font-black bg-emerald-500/25 text-emerald-300 border border-emerald-400/50">
                      مُفعّل حالياً ✓
                    </span>
                  ) : isOwned ? (
                    <button onClick={() => equipOrAuth('frame', f.id)} className="w-full py-1.5 rounded-xl text-[11px] font-black bg-white/15 hover:bg-white/25 text-white border border-white/20">
                      تجهيز
                    </button>
                  ) : (
                    <button
                      onClick={() => buyOrAuth({ type: 'frame', itemId: f.id, title: f.name, desc: `إطار دائم يظهر حول صورتك في الرئيسية واللوبي والطاولة والبروفايل (${tierLabel}).`, cost: f.cost })}
                      className="btn-gold w-full py-1.5 rounded-xl text-[11px] font-black"
                    >
                      شراء {f.cost} جوهرة
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {subtab === 'backs' && (
          <div className="space-y-2.5">
            {catalog.cardBacks.map(cb => {
              const isOwned = ownedBacks.includes(cb.id) || cb.free;
              const isActive = activeBack === cb.id;
              return (
                <div key={cb.id} className={`flex items-center justify-between gap-3 p-3 rounded-2xl border ${isActive ? 'bg-amber-500/15 border-amber-400' : 'bg-black/50 border-white/10'}`}>
                  <div className="flex items-center gap-3">
                    <CardBackPreview skinId={cb.id} cardBacks={catalog.cardBacks} className="w-11 h-16" />
                    <div className="text-right">
                      <p className="text-xs font-black text-white">{cb.name}</p>
                      <p className="text-[10px] text-amber-200/80">{cb.free ? 'مجاني كلاسيكي' : `${cb.cost} جوهرة • يظهر فعلياً على الطاولة`}</p>
                    </div>
                  </div>
                  {isActive ? (
                    <span className="px-3 py-1.5 rounded-xl text-[11px] font-black bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 whitespace-nowrap">مُفعّل ✓</span>
                  ) : isOwned ? (
                    <button onClick={() => equipOrAuth('card_back', cb.id)} className="px-3.5 py-1.5 rounded-xl text-[11px] font-black bg-white/15 text-white border border-white/20 whitespace-nowrap">تجهيز</button>
                  ) : (
                    <button
                      onClick={() => buyOrAuth({ type: 'card_back', itemId: cb.id, title: cb.name, desc: 'سكن ضهر الكروت دائم ومحفوظ بحسابك ويظهر فعلياً على الطاولة.', cost: cb.cost })}
                      className="btn-gold px-3.5 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap"
                    >
                      شراء {cb.cost} جوهرة
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {subtab === 'special' && (
          <div className="space-y-3">
            {/* Name Change Card — Unified 500 gems */}
            <div className="rounded-2xl p-4 bg-gradient-to-l from-cyan-950/90 to-black/70 border-2 border-cyan-400/50 space-y-2 text-right">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-black text-cyan-200">{catalog.consumables.name_change_card.name}</h4>
                <span className="text-[11px] font-black bg-cyan-500/20 text-cyan-200 px-2 py-0.5 rounded-full whitespace-nowrap">
                  تملك: {currentUser?.name_change_cards || 0}
                </span>
              </div>
              <p className="text-xs text-white/80 leading-relaxed">{catalog.consumables.name_change_card.desc}</p>
              <button
                onClick={() => buyOrAuth({
                  type: 'name_change_card',
                  itemId: 'name_change_card',
                  title: catalog.consumables.name_change_card.name,
                  desc: 'يضاف رصيد +1 كارت لحسابك وتستخدمه من الإعدادات لتغيير اسمك نهائياً على السيرفر.',
                  cost: catalog.consumables.name_change_card.cost
                })}
                className="btn-blue w-full py-2 rounded-xl text-xs font-black"
              >
                شراء بـ {catalog.consumables.name_change_card.cost} جوهرة
              </button>
            </div>

            {/* Reborn Card — Unified 500 gems + strict Lv21+ & locked check */}
            <div className="rounded-2xl p-4 bg-gradient-to-l from-purple-950/90 to-black/70 border-2 border-purple-400/60 space-y-2 text-right">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-black text-purple-200">{catalog.consumables.reborn_card.name}</h4>
                <span className="text-[11px] font-black bg-purple-500/20 text-purple-200 px-2 py-0.5 rounded-full whitespace-nowrap">
                  ليفل {userLevel} / 21
                </span>
              </div>
              <p className="text-xs text-white/80 leading-relaxed">{catalog.consumables.reborn_card.desc}</p>
              {currentUser && !charLocked ? (
                <p className="text-[11px] font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 rounded-xl p-2">
                  شخصيتك مفتوحة حالياً! تقدر تختار شخصيتك من تبويب «التخصيص» مجاناً قبل ما تتقفل.
                </p>
              ) : userLevel < catalog.consumables.reborn_card.minLevel ? (
                <p className="text-[11px] font-bold text-amber-200 bg-amber-950/60 border border-amber-500/30 rounded-xl p-2">
                  مقفول حتى تصل إلى ليفل {catalog.consumables.reborn_card.minLevel} — لن يتم خصم أي جواهر قبل الوصول للّيفل المطلوب.
                </p>
              ) : null}
              <button
                disabled={Boolean(currentUser && (!charLocked || userLevel < catalog.consumables.reborn_card.minLevel))}
                onClick={() => buyOrAuth({
                  type: 'reborn_card',
                  itemId: 'reborn_card',
                  title: catalog.consumables.reborn_card.name,
                  desc: `سيتم خصم ${catalog.consumables.reborn_card.levelPenalty} ليفل (ستصل إلى ليفل ${Math.max(1, userLevel - 20)}) وفتح اختيار شخصيتك الأساسية مجدداً.`,
                  cost: catalog.consumables.reborn_card.cost
                })}
                className={`w-full py-2 rounded-xl text-xs font-black transition ${
                  currentUser && charLocked && userLevel >= catalog.consumables.reborn_card.minLevel
                    ? 'btn-purple'
                    : 'bg-white/10 text-white/50 border border-white/15 cursor-not-allowed'
                }`}
              >
                {userLevel < catalog.consumables.reborn_card.minLevel
                  ? `🔒 مقفول حتى ليفل ${catalog.consumables.reborn_card.minLevel} (${catalog.consumables.reborn_card.cost} جوهرة)`
                  : `شراء وتفعيل بـ ${catalog.consumables.reborn_card.cost} جوهرة`}
              </button>
            </div>
          </div>
        )}

        {subtab === 'topup' && (
          <div className="space-y-2.5">
            <div className="bg-amber-500/15 border border-amber-400/40 rounded-2xl p-3 text-center">
              <p className="text-xs font-black text-amber-300">الشحن الحقيقي قريباً عبر Google Play</p>
              <p className="text-[11px] text-amber-100/80 mt-0.5">
                لن يتم تفعيل أي شراء بالمال الحقيقي إلا بعد ربط التحقق الرسمي من إيصالات Google Play على السيرفر.
              </p>
            </div>
            {catalog.topupPacks.map(p => (
              <div key={p.id} className="flex items-center justify-between p-3 rounded-2xl bg-black/45 border border-white/10">
                <div className="text-right">
                  <p className="text-xs font-black text-amber-200">{p.title}</p>
                  <p className="text-sm font-black text-white">{p.amount}</p>
                </div>
                <span className="px-3 py-1.5 rounded-xl text-xs font-black bg-white/10 border border-white/15 text-amber-200 whitespace-nowrap">
                  {p.priceEgp} • قريباً
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
