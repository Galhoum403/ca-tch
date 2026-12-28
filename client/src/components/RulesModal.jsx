import React from 'react';

export default function RulesModal({ isOpen, catalog, onClose }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[480] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3" onClick={onClose}>
      <div className="glass-card border-2 border-amber-400/70 rounded-3xl p-4 w-full max-w-md max-h-[88vh] flex flex-col gap-3 text-right animate-pop-in" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
          <h3 className="text-base font-black text-amber-300">القواعد الرسمية — كاتش</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 text-white font-bold">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 text-xs leading-relaxed text-amber-50">
          <div className="bg-black/45 p-3 rounded-2xl border border-amber-400/25">
            <p className="font-black text-amber-300 mb-1">الهدف والفوز</p>
            <p>جمّع أكبر عدد من اللّمّات (كل لِمّة = 4 كروت من نفس الرقم من 0 إلى 12). لِمّتا «كا» (11) و«تش» (12) معاً تمنح بونص +1 لِمّة إضافية!</p>
          </div>
          <div className="bg-black/45 p-3 rounded-2xl border border-amber-400/25">
            <p className="font-black text-amber-300 mb-1">دورك بيتمشي إزاي</p>
            <p>اطلب رقم معاك من لاعب تختاره: لو معاه هيديهولك وتكمل طلب، ولو مش معاه هيقول CATCH وتسحب كارت ويخلص دورك (إلا لو سحبت نفس الرقم اللي طلبته أو كمّلت لِمّة، ساعتها تكمل). لو معندكش أرقام أصلاً اسحب من الديك. الكروت الفيروزية بتتلعب في دورك بس، والحمرا في أي وقت.</p>
          </div>
          <div className="bg-black/45 p-3 rounded-2xl border border-emerald-400/25">
            <p className="font-black text-emerald-300 mb-1">القواعد الموحّدة للكروت الخاصة</p>
            <ul className="space-y-1.5 list-disc pr-4">
              {Object.entries(catalog?.actionCards || {}).map(([key, meta]) => (
                <li key={key}>
                  <strong className="text-amber-200">{meta.name}:</strong> {meta.desc}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-black/45 p-3 rounded-2xl border border-cyan-400/25">
            <p className="font-black text-cyan-300 mb-1">الأمان والعدالة</p>
            <p>كل الكروت والخلط والحسابات والجوائز والـ EXP والمشتريات تُحسب وتُحفظ على السيرفر فقط. لا يمكن تعديل الرصيد أو الفوز أو الليفل من المتصفح.</p>
          </div>
        </div>

        <button onClick={onClose} className="w-full btn-gold py-2.5 rounded-xl text-xs font-black">فهمت</button>
      </div>
    </div>
  );
}
