import { Link } from 'react-router-dom';
import { Compass, Home, Search } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div
      dir="rtl"
      className="min-h-screen bg-paper text-ink font-readex flex items-center justify-center px-4"
    >
      <div className="max-w-md w-full bg-surface border border-rule rounded-2xl p-8 text-center space-y-5 shadow-sm">
        <div className="w-14 h-14 mx-auto rounded-full bg-accent-light text-accent flex items-center justify-center">
          <Compass size={28} />
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-bold text-accent tracking-widest uppercase">404</span>
          <h1 className="text-xl font-bold text-ink">الصفحة غير موجودة</h1>
          <p className="text-xs text-ink-muted leading-relaxed">
            الرابط الذي تحاول الوصول إليه غير متاح أو تم نقله. يمكنك العودة للرئيسية أو تصفح المطاعم المتاحة.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 py-2.5 px-5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors"
          >
            <Home size={14} />
            <span>الصفحة الرئيسية</span>
          </Link>
          <Link
            to="/search"
            className="inline-flex items-center gap-1.5 py-2.5 px-5 rounded-lg bg-surface border border-rule hover:bg-paper text-ink text-xs font-semibold transition-colors"
          >
            <Search size={14} />
            <span>تصفح المطاعم</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
