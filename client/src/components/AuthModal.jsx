import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/config';

export default function AuthModal({ isOpen, onClose, onAuthenticated, onGuestPlay, noticeText = '' }) {
  const [tab, setTab] = useState('login'); // 'login' | 'register' | 'recover'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedCodes, setSavedCodes] = useState(null);
  const [pendingAuth, setPendingAuth] = useState(null);
  const [codesCopied, setCodesCopied] = useState(false);

  useEffect(() => {
    setError('');
    if (!isOpen) {
      setLoading(false);
    }
  }, [isOpen, noticeText]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (tab === 'login' || tab === 'register') {
        const endpoint = tab === 'register' ? '/api/register' : '/api/login';
        const { ok, data } = await apiFetch(endpoint, { method: 'POST', token: '', body: { username: username.trim(), password } });
        if (!ok || !data.success) {
          setError(data.error || 'تعذر تنفيذ الطلب');
          return;
        }
        if (tab === 'register' && Array.isArray(data.recoveryCodes) && data.recoveryCodes.length) {
          setSavedCodes(data.recoveryCodes);
          setPendingAuth(data);
          return;
        }
        onAuthenticated(data);
      } else {
        const { ok, data } = await apiFetch('/api/auth/recover', {
          method: 'POST',
          token: '',
          body: { username: username.trim(), recoveryCode: recoveryCode.trim(), newPassword: password }
        });
        if (!ok || !data.success) {
          setError(data.error || 'تعذر استرجاع الحساب');
          return;
        }
        onAuthenticated(data);
      }
    } catch {
      setError('تعذر الاتصال بالسيرفر، تأكد من الإنترنت.');
    } finally {
      setLoading(false);
    }
  }

  if (savedCodes && pendingAuth) {
    return (
      <div className="fixed inset-0 z-[500] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="glass-card border-2 border-emerald-400 rounded-3xl p-5 w-full max-w-sm space-y-3 text-right animate-pop-in">
          <h3 className="text-lg font-black text-emerald-300 text-center">احفظ أكواد استرجاع حسابك!</h3>
          <p className="text-xs text-amber-100 leading-relaxed text-center">
            لو نسيت كلمة المرور مستقبلاً، كل كود من دول يسترجعلك حسابك مرة واحدة. احتفظ بيهم في مكان آمن!
          </p>
          <div className="grid grid-cols-2 gap-2 bg-black/60 p-3 rounded-2xl border border-emerald-500/30 font-mono text-xs text-center" dir="ltr">
            {savedCodes.map(code => (
              <div key={code} className="py-1.5 rounded-lg bg-white/10 text-amber-300 font-black tracking-wider">{code}</div>
            ))}
          </div>
          <button
            onClick={async () => { try { await navigator.clipboard.writeText(savedCodes.join('\n')); } catch { const ta=document.createElement('textarea'); ta.value=savedCodes.join('\n'); document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } setCodesCopied(true); setTimeout(() => setCodesCopied(false), 2000); }}
            className="w-full py-2 rounded-xl text-xs font-black bg-white/15 hover:bg-white/25 border border-white/20 text-white"
          >
            {codesCopied ? 'اتنسخ ✓' : 'نسخ جميع الأكواد'}
          </button>
          <button
            onClick={() => { const auth = pendingAuth; setSavedCodes(null); setPendingAuth(null); onAuthenticated(auth); }}
            className="w-full btn-gold py-2.5 rounded-xl text-sm font-black"
          >
            تم الحفظ — ادخل اللعبة
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[500] bg-black/88 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-card border-2 border-amber-400/70 rounded-3xl p-5 w-full max-w-sm space-y-3.5 text-right animate-pop-in">
        <div className="relative flex items-center justify-center min-h-[40px]">
          <img src="/catch_logo.png" alt="CATCH" className="h-11 object-contain" />
          {onClose && (
            <button onClick={onClose} className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/10 text-white font-bold">
              ✕
            </button>
          )}
        </div>

        {noticeText && (
          <div className="text-xs font-bold text-amber-200 bg-amber-500/15 border border-amber-400/40 rounded-xl p-2.5 text-center">
            {noticeText}
          </div>
        )}

        <div className="flex gap-1 bg-black/50 p-1 rounded-2xl border border-white/10">
          {[
            { id: 'login', label: 'دخول' },
            { id: 'register', label: 'حساب جديد' },
            { id: 'recover', label: 'استرجاع' }
          ].map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setTab(t.id); setError(''); }}
              className={`flex-1 py-1.5 rounded-xl text-xs font-black transition ${tab === t.id ? 'bg-amber-400 text-[#1c1002]' : 'text-white/75'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div>
            <label className="text-[11px] font-bold text-amber-200 block mb-1">اسم المستخدم</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="3 إلى 20 حرفاً"
              required
              minLength={3}
              maxLength={20}
              className="w-full rounded-xl bg-black/60 border border-white/20 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
            />
          </div>

          {tab === 'recover' && (
            <div>
              <label className="text-[11px] font-bold text-cyan-200 block mb-1">كود الاسترجاع</label>
              <input
                type="text"
                value={recoveryCode}
                onChange={e => setRecoveryCode(e.target.value)}
                placeholder="XXXX-XXXX"
                required
                dir="ltr"
                className="w-full rounded-xl bg-black/60 border border-cyan-400/40 px-3 py-2.5 text-sm text-center font-mono text-amber-300 outline-none focus:border-cyan-400"
              />
            </div>
          )}

          <div>
            <label className="text-[11px] font-bold text-amber-200 block mb-1">
              {tab === 'recover' ? 'كلمة المرور الجديدة' : 'كلمة المرور'}
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="6 أحرف على الأقل"
              required
              minLength={6}
              className="w-full rounded-xl bg-black/60 border border-white/20 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
            />
          </div>

          {error && (
            <div className="text-xs font-black text-rose-200 bg-rose-900/70 border border-rose-400/60 rounded-xl p-2 text-center">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="w-full btn-gold py-2.5 rounded-xl text-sm font-black active:scale-95 transition">
            {loading ? 'جاري التحقق...' : tab === 'register' ? 'إنشاء حساب وحفظ كل تقدمي' : tab === 'recover' ? 'استرجاع الحساب وتغيير كلمة المرور' : 'تسجيل الدخول'}
          </button>
        </form>

        {tab === 'register' && (
          <p className="text-[11px] text-emerald-300/90 font-bold text-center">
            تحصل فوراً على 500 عملة + 30 جوهرة + 8 أكواد استرجاع!
          </p>
        )}

        {onGuestPlay && (
          <button
            type="button"
            onClick={onGuestPlay}
            className="w-full py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 border border-white/15 text-amber-100"
          >
            تجربة سريعة كضيف (تدريب ضد البوتات فقط)
          </button>
        )}
      </div>
    </div>
  );
}
