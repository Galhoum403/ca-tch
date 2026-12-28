import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  componentDidCatch(error) {
    try { window.__reportClientError?.(error?.message || error, 'react'); } catch {}
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'حدث خطأ غير متوقع في الواجهة' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen portrait-game-bg flex items-center justify-center p-6 text-center font-cairo">
          <div className="glass-card border-2 border-rose-500/60 rounded-3xl p-6 max-w-sm space-y-4">
            <h2 className="text-lg font-black text-rose-300">حصل خطأ في العرض</h2>
            <p className="text-xs text-white/80 break-words">{this.state.message}</p>
            <p className="text-[11px] text-emerald-300 font-bold">
              حسابك ورصيدك محفوظان بأمان على السيرفر — لن يتم مسح أي بيانات.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="btn-gold w-full py-2.5 rounded-xl text-sm font-black"
            >
              إعادة تحميل اللعبة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
