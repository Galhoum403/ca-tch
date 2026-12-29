import React, { useState } from 'react';
import { apiFetch, formatNumber } from '../lib/config';
import AvatarWithFrame from './AvatarWithFrame';

export default function SettingsModal({
  isOpen, onClose, currentUser, catalog, musicOn, onToggleMusic, soundOn, onToggleSound,
  lang, onToggleLang, ping, connectionStatus, onOpenRules,
  onOpenAuth, onOpenShopSpecial, onLogout, onUserUpdated, onNotify
}) {
  const [newName, setNewName] = useState('');
  const [renameMsg, setRenameMsg] = useState('');
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');
  const [regenPwd, setRegenPwd] = useState('');
  const [newCodes, setNewCodes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [codesCopied, setCodesCopied] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [confirmRename, setConfirmRename] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);

  if (!isOpen) return null;

  const lv = currentUser?.level_info;

  async function handleRename() {
    setRenameMsg('');
    const trimmed = newName.trim();
    if (trimmed.length < 3) return setRenameMsg('الاسم لازم يكون 3 أحرف على الأقل.');
    setBusy(true);
    try {
      const { ok, data } = await apiFetch('/api/account/rename', { method: 'POST', body: { newName: trimmed } });
      if (!ok || !data.success) return setRenameMsg(data.error || 'فشل تغيير الاسم');
      onUserUpdated(data.user);
      setNewName('');
      setRenameMsg('تم تغيير الاسم وحفظه في حسابك ✓');
    } finally { setBusy(false); }
  }

  async function handleChangePwd() {
    setPwdMsg('');
    if (newPwd.length < 6) return setPwdMsg('كلمة المرور الجديدة 6 أحرف على الأقل.');
    setBusy(true);
    try {
      const { ok, data } = await apiFetch('/api/change-password', { method: 'POST', body: { oldPassword: oldPwd, newPassword: newPwd } });
      if (!ok || !data.success) return setPwdMsg(data.error || 'فشل تغيير كلمة المرور');
      setOldPwd(''); setNewPwd('');
      setPwdMsg('تم تغيير كلمة المرور وإلغاء أي جلسات أخرى ✓');
    } finally { setBusy(false); }
  }

  async function handleRegenCodes() {
    if (!regenPwd) return;
    setBusy(true);
    try {
      const { ok, data } = await apiFetch('/api/auth/recovery-codes/regenerate', { method: 'POST', body: { password: regenPwd } });
      if (!ok || !data.success) return onNotify(data.error || 'كلمة المرور غير صحيحة');
      setRegenPwd('');
      setNewCodes(data.recoveryCodes);
    } finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-[480] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3" onClick={onClose}>
      <div className="glass-card border-2 border-amber-400/70 rounded-3xl p-4 w-full max-w-sm max-h-[90vh] flex flex-col gap-3 text-right animate-pop-in" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
          <h3 className="text-base font-black text-amber-300">الإعدادات والحساب</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 text-white font-bold">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 pl-0.5">
          {/* Sound & Language & Rules & Update */}
          <div className="flex items-center justify-between bg-black/45 p-2.5 rounded-xl border border-white/10 text-xs font-bold">
            <span>🎵 الموسيقى</span>
            <button onClick={onToggleMusic} className={`px-3 py-1 rounded-lg font-black ${musicOn ? 'btn-emerald' : 'bg-rose-700 text-white'}`}>
              {musicOn ? 'شغالة' : 'مقفولة'}
            </button>
          </div>
          <div className="flex items-center justify-between bg-black/45 p-2.5 rounded-xl border border-white/10 text-xs font-bold">
            <span>🔊 الصوت والمؤثرات</span>
            <button onClick={onToggleSound} className={`px-3 py-1 rounded-lg font-black ${soundOn ? 'btn-emerald' : 'bg-rose-700 text-white'}`}>
              {soundOn ? 'شغال' : 'مقفول'}
            </button>
          </div>
          <div className="flex items-center justify-between bg-black/45 p-2.5 rounded-xl border border-white/10 text-xs font-bold">
            <span>الاتصال بالسيرفر</span>
            <span className={`font-mono ${connectionStatus === 'connected' ? 'text-emerald-300' : 'text-amber-300'}`}>
              {connectionStatus === 'connected' ? `متصل • ${ping ?? '--'}ms` : 'جاري الاتصال...'}
            </span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { onClose(); onOpenRules(); }} className="flex-1 btn-emerald py-2 rounded-xl text-xs font-black">القواعد الرسمية</button>
            <button onClick={() => { const room = new URLSearchParams(window.location.search).get('room'); window.location.href = `${window.location.pathname}?refresh=${Date.now()}${room ? `&room=${room}` : ''}`; }} className="flex-1 btn-gold py-2 rounded-xl text-xs font-black">فحص التحديثات</button>
          </div>

          {/* Account Card */}
          {currentUser ? (
            <div className="space-y-2.5 bg-purple-950/45 border border-purple-400/35 rounded-2xl p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <AvatarWithFrame src={currentUser.avatar} name={currentUser.username} frameId={currentUser.active_frame} frames={catalog.frames} size={42} showCrest={false} />
                  <div>
                    <p className="text-sm font-black text-amber-300">{currentUser.username}</p>
                    <p className="text-[10px] text-amber-100/75 font-mono">ID #{currentUser.id} • {currentUser.vip_rank}</p>
                  </div>
                </div>
                <span className="text-[10px] font-black bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">محفوظ ✓</span>
              </div>

              {lv && (
                <div className="bg-black/45 p-2.5 rounded-xl border border-white/10 space-y-1">
                  <div className="flex justify-between text-[11px] font-black">
                    <span className="text-amber-300">ليفل {lv.level} • {lv.title}</span>
                    <span className="text-cyan-300">{formatNumber(currentUser.exp)} EXP</span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-l from-amber-400 to-emerald-400 rounded-full" style={{ width: `${lv.pct}%` }} />
                  </div>
                  <p className="text-[10px] font-bold text-emerald-300">باقي {formatNumber(lv.expRemaining)} EXP للّيفل {lv.level + 1}</p>
                  <p className="text-[9px] text-white/70">مصادر EXP: فوز +100/160/260 • لِمّة +20 • كداب +15 • مهمة +30 • ستريك +10</p>
                </div>
              )}

              {/* Server-backed Rename */}
              <div className="bg-black/40 p-2.5 rounded-xl border border-white/10 space-y-1.5">
                <div className="flex justify-between text-[11px] font-black">
                  <span className="text-cyan-300">تغيير الاسم (على السيرفر)</span>
                  <span className="text-white/80">تملك: {currentUser.name_change_cards || 0} كارت</span>
                </div>
                {(currentUser.name_change_cards || 0) > 0 ? (
                  <>
                    <input
                      value={newName}
                      onChange={e => setNewName(e.target.value)}
                      placeholder="الاسم الجديد (3-20 حرف)"
                      className="w-full bg-black/60 border border-white/20 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                    {confirmRename ? (
                      <div className="flex gap-2">
                        <button disabled={busy} onClick={() => { setConfirmRename(false); handleRename(); }} className="flex-1 btn-blue py-1.5 rounded-lg text-xs font-black">أيوه، استهلك كارت وغيّر الاسم</button>
                        <button onClick={() => setConfirmRename(false)} className="px-3 bg-white/15 border border-white/25 py-1.5 rounded-lg text-xs font-black text-white">إلغاء</button>
                      </div>
                    ) : (
                      <button disabled={busy || newName.trim().length < 3} onClick={() => setConfirmRename(true)} className="w-full btn-blue py-1.5 rounded-lg text-xs font-black">تغيير الاسم الآن (بيستهلك كارت واحد)</button>
                    )}
                  </>
                ) : (
                  <button onClick={() => { onClose(); onOpenShopSpecial(); }} className="w-full btn-gold py-1.5 rounded-lg text-xs font-black">
                    شراء كارت تغيير الاسم (1200 جوهرة)
                  </button>
                )}
                {renameMsg && <p className="text-[11px] font-bold text-amber-200">{renameMsg}</p>}
              </div>

              {/* Password Change */}
              <div className="bg-black/40 p-2.5 rounded-xl border border-white/10 space-y-1.5">
                <p className="text-[11px] font-black text-amber-300">تغيير كلمة المرور</p>
                <input type="password" value={oldPwd} onChange={e => setOldPwd(e.target.value)} placeholder="كلمة المرور الحالية" className="w-full bg-black/60 border border-white/20 rounded-lg px-2.5 py-1.5 text-xs text-white" />
                <input type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} placeholder="كلمة المرور الجديدة (6+ أحرف)" className="w-full bg-black/60 border border-white/20 rounded-lg px-2.5 py-1.5 text-xs text-white" />
                <button disabled={busy} onClick={handleChangePwd} className="w-full btn-gold py-1.5 rounded-lg text-xs font-black">حفظ كلمة المرور</button>
                {pwdMsg && <p className="text-[11px] font-bold text-amber-200">{pwdMsg}</p>}
              </div>

              {/* Recovery Codes Regeneration */}
              <div className="bg-black/40 p-2.5 rounded-xl border border-white/10 space-y-1.5">
                <div className="flex justify-between text-[11px] font-black">
                  <span className="text-emerald-300">أكواد استرجاع الحساب</span>
                  <span className="text-white/80">المتبقي: {currentUser.recovery_codes_remaining || 0}</span>
                </div>
                <input type="password" value={regenPwd} onChange={e => setRegenPwd(e.target.value)} placeholder="اكتب كلمة مرورك لتوليد أكواد جديدة" className="w-full bg-black/60 border border-white/20 rounded-lg px-2.5 py-1.5 text-xs text-white" />
                <p className="text-[10px] font-bold text-rose-300">تحذير: توليد أكواد جديدة بيلغي كل الأكواد القديمة فوراً.</p>
                {confirmRegen ? (
                  <div className="flex gap-2">
                    <button disabled={busy} onClick={() => { setConfirmRegen(false); handleRegenCodes(); }} className="flex-1 py-1.5 rounded-lg text-xs font-black bg-rose-700 text-white border border-rose-400/50">أيوه، ألغي القديمة وولّد جديدة</button>
                    <button onClick={() => setConfirmRegen(false)} className="px-3 bg-white/15 border border-white/25 py-1.5 rounded-lg text-xs font-black text-white">إلغاء</button>
                  </div>
                ) : (
                  <button disabled={busy || !regenPwd} onClick={() => setConfirmRegen(true)} className="w-full py-1.5 rounded-lg text-xs font-black bg-emerald-700/70 text-white border border-emerald-400/40">
                    توليد 8 أكواد جديدة
                  </button>
                )}
                {newCodes && (
                  <>
                    <div className="grid grid-cols-2 gap-1 bg-black/60 p-2 rounded-lg font-mono text-[10px] text-amber-300 text-center" dir="ltr">
                      {newCodes.map(c => <span key={c} className="bg-white/10 rounded py-0.5">{c}</span>)}
                    </div>
                    <button onClick={async () => { try { await navigator.clipboard.writeText(newCodes.join('\n')); } catch { const ta=document.createElement('textarea'); ta.value=newCodes.join('\n'); document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } setCodesCopied(true); setTimeout(() => setCodesCopied(false), 2000); }} className="w-full py-1.5 rounded-lg text-xs font-black bg-white/15 text-white border border-white/20">
                      {codesCopied ? 'اتنسخ ✓' : 'نسخ الأكواد الجديدة'}
                    </button>
                  </>
                )}
              </div>

              {confirmLogout ? (
                <div className="flex gap-2">
                  <button onClick={() => { setConfirmLogout(false); onLogout(); }} className="flex-1 btn-ruby py-2 rounded-xl text-xs font-black">تأكيد تسجيل الخروج؟</button>
                  <button onClick={() => setConfirmLogout(false)} className="flex-1 bg-white/15 border border-white/25 py-2 rounded-xl text-xs font-black text-white">إلغاء</button>
                </div>
              ) : (
                <button onClick={() => setConfirmLogout(true)} className="w-full btn-ruby py-2 rounded-xl text-xs font-black">تسجيل الخروج</button>
              )}
            </div>
          ) : (
            <div className="bg-amber-950/50 border border-amber-400/40 rounded-2xl p-3 space-y-2 text-center">
              <p className="text-xs font-black text-amber-300">أنت في وضع الضيف (للتجربة فقط)</p>
              <p className="text-[11px] text-white/80">سجّل حسابك المجاني لحفظ عملاتك وجواهرك وليفلك ومشترياتك على السيرفر للأبد.</p>
              <button onClick={() => { onClose(); onOpenAuth(); }} className="w-full btn-gold py-2 rounded-xl text-xs font-black">تسجيل الدخول / حساب جديد</button>
            </div>
          )}
        </div>

        <button onClick={onClose} className="w-full py-2 rounded-xl text-xs font-black bg-white/10 text-white border border-white/20">إغلاق</button>
      </div>
    </div>
  );
}
