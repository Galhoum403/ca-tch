import React, { useState } from 'react';
import AvatarWithFrame from './AvatarWithFrame';
import CardBackPreview from './CardBackPreview';

export default function CustomTab({ catalog, currentUser, onRequireAuth, onRequestBuy, onEquip, onOpenShopSpecial, onOpenShop }) {
  const [subtab, setSubtab] = useState('avatars');
  const [confirmLockAvatar, setConfirmLockAvatar] = useState(null);

  const ownedAvatars = currentUser?.unlocked_avatars || ['saeedi', 'kid'];
  const ownedFrames = currentUser?.unlocked_frames || ['none'];
  const ownedBacks = currentUser?.unlocked_backs || ['classic'];
  const activeAvatarId = currentUser?.avatar_id || 'saeedi';
  const activeFrame = currentUser?.active_frame || 'none';
  const activeBack = currentUser?.active_card_back || 'classic';
  const charLocked = Boolean(currentUser?.character_locked);

  function handleAvatarClick(av) {
    if (!currentUser) return onRequireAuth('سجّل حساباً مجانياً لحفظ شخصيتك وإطاراتك!');
    const isOwned = ownedAvatars.includes(av.id) || av.free;
    if (!isOwned) {
      return onRequestBuy({
        type: 'avatar',
        itemId: av.id,
        title: `فتح شخصية ${av.name}`,
        desc: `${av.desc} — يتم حفظ الملكية بحسابك دائماً.${charLocked ? ' (ملاحظة: لتفعيلها كشخصية أساسية ستحتاج كارت ريبورن.)' : ''}`,
        cost: av.cost
      });
    }
    if (activeAvatarId === av.id) return;
    if (charLocked) {
      return onOpenShopSpecial();
    }
    // First character pick locks it: always confirm before equipping.
    setConfirmLockAvatar(av);
  }

  return (
    <div className="flex-1 flex flex-col glass-card rounded-3xl p-3 overflow-hidden min-h-0">
      <div className="flex items-center justify-between pb-2 border-b border-amber-500/20">
        <h3 className="text-sm font-black text-amber-300">خزانة التخصيص والمظهر</h3>
        {currentUser && charLocked && (
          <button onClick={onOpenShopSpecial} className="text-[10px] font-black bg-purple-600/40 text-purple-200 border border-purple-400/50 px-2.5 py-0.5 rounded-full whitespace-nowrap">
            الشخصية مقفولة • ريبورن
          </button>
        )}
      </div>

      <div className="flex gap-1.5 my-2.5 shrink-0">
        {[
          { id: 'avatars', label: 'الشخصيات' },
          { id: 'frames', label: 'إطاراتي' },
          { id: 'backs', label: 'ضهر الكروت' }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setSubtab(t.id)}
            className={`flex-1 py-1.5 rounded-xl text-xs font-black whitespace-nowrap transition ${
              subtab === t.id ? 'bg-amber-400 text-[#1c1002]' : 'bg-black/50 text-white/80 border border-white/10'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {confirmLockAvatar && (
        <div className="fixed inset-0 z-[580] bg-black/70 flex items-center justify-center p-4">
          <div className="glass-card border-2 border-amber-400 rounded-3xl p-4 max-w-xs w-full text-center space-y-3">
            <p className="text-sm font-black text-amber-300">تأكيد قفل الشخصية</p>
            <p className="text-xs font-bold text-white/85">هتختار «{confirmLockAvatar.name}» كشخصيتك الأساسية وهتتقفل عليها. التبديل بعد كده بيحتاج كارت ريبورن (500 جوهرة). متأكد؟</p>
            <div className="flex gap-2">
              <button onClick={() => { const av = confirmLockAvatar; setConfirmLockAvatar(null); onEquip('avatar', av.id); }} className="flex-1 btn-gold py-2 rounded-xl text-xs font-black">أيوه، اقفلها</button>
              <button onClick={() => setConfirmLockAvatar(null)} className="flex-1 bg-white/15 border border-white/25 py-2 rounded-xl text-xs font-black text-white">إلغاء</button>
            </div>
          </div>
        </div>
      )}
      <div className="flex-1 overflow-y-auto space-y-2.5 min-h-0">
        {subtab === 'avatars' && (
          <div className="space-y-2">
            {currentUser && charLocked && (
              <div className="text-[11px] font-bold text-purple-100 bg-purple-950/60 border border-purple-400/40 rounded-xl p-2 text-center">
                شخصيتك الأساسية مقفولة حالياً. لتبديلها لشخصية أخرى تحتاج كارت الريبورن (500 جوهرة).
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {catalog.avatars.map(av => {
                const isOwned = ownedAvatars.includes(av.id) || av.free;
                const isSelected = activeAvatarId === av.id;
                return (
                  <button
                    key={av.id}
                    onClick={() => handleAvatarClick(av)}
                    className={`rounded-2xl p-2.5 border text-center flex flex-col items-center gap-1.5 transition ${
                      isSelected ? 'bg-amber-500/20 border-amber-400' : 'bg-black/50 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <AvatarWithFrame
                      src={av.image}
                      name={av.name}
                      frameId={isSelected ? activeFrame : 'none'}
                      frames={catalog.frames}
                      size={56}
                      showCrest={isSelected}
                    />
                    <p className="text-xs font-black text-white leading-tight">{av.name}</p>
                    <p className="text-[10px] text-amber-100/75 leading-snug">{av.desc}</p>
                    <span className={`w-full py-1 rounded-lg text-[10px] font-black mt-0.5 ${
                      isSelected
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                        : !isOwned
                          ? 'bg-amber-400 text-[#1c1002]'
                          : charLocked
                            ? 'bg-purple-900/60 text-purple-200 border border-purple-400/40'
                            : 'bg-white/15 text-white border border-white/20'
                    }`}>
                      {isSelected ? 'مُفعّلة ✓' : !isOwned ? `فتح بـ ${av.cost} جوهرة` : charLocked ? 'يتطلب ريبورن' : 'اختيار وقفل'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {subtab === 'frames' && (
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-amber-100/80 text-center">دي إطاراتك المملوكة بس — باقي الإطارات في المتجر.</p>
            {onOpenShop && <button onClick={() => onOpenShop('frames')} className="w-full btn-gold py-1.5 rounded-xl text-[11px] font-black">شوف إطارات المتجر</button>}
          <div className="grid grid-cols-2 gap-2">
            {catalog.frames.filter(f => ownedFrames.includes(f.id) || f.free).map(f => {
              const isSelected = activeFrame === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => { if (!currentUser) return onRequireAuth(); onEquip('frame', f.id); }}
                  className={`rounded-2xl p-3 border flex flex-col items-center gap-2 transition ${
                    isSelected ? 'bg-amber-500/20 border-amber-400' : 'bg-black/50 border-white/10'
                  }`}
                >
                  <AvatarWithFrame src={currentUser?.avatar || '/avatars/saeedi.png'} name={f.name} frameId={f.id} frames={catalog.frames} size={56} />
                  <p className="text-xs font-black text-white">{f.name}</p>
                  <span className={`w-full py-1 rounded-lg text-[10px] font-black ${
                    isSelected ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40' : 'bg-white/15 text-white'
                  }`}>
                    {isSelected ? 'مُفعّل ✓' : 'تجهيز'}
                  </span>
                </button>
              );
            })}
          </div>
          </div>
        )}

        {subtab === 'backs' && (
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-amber-100/80 text-center">دي ضهورك المملوكة بس — باقي الضهور في المتجر.</p>
            {onOpenShop && <button onClick={() => onOpenShop('backs')} className="w-full btn-gold py-1.5 rounded-xl text-[11px] font-black">شوف ضهور المتجر</button>}
            {catalog.cardBacks.filter(cb => ownedBacks.includes(cb.id) || cb.free).map(cb => {
              const isSelected = activeBack === cb.id;
              return (
                <button
                  key={cb.id}
                  onClick={() => { if (!currentUser) return onRequireAuth(); onEquip('card_back', cb.id); }}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl border transition ${
                    isSelected ? 'bg-amber-500/20 border-amber-400' : 'bg-black/50 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CardBackPreview skinId={cb.id} cardBacks={catalog.cardBacks} className="w-11 h-16" />
                    <span className="text-xs font-black text-white">{cb.name}</span>
                  </div>
                  <span className={`px-3 py-1 rounded-xl text-[10px] font-black ${
                    isSelected ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40' : 'bg-white/15 text-white'
                  }`}>
                    {isSelected ? 'مُفعّل ✓' : 'تجهيز'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
