import { Component } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

/**
 * ErrorBoundary
 * يلتقط أخطاء الـ Runtime في شجرة React ويمنع ظهور شاشة بيضاء فارغة
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Uncaught React Error:', error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-paper text-ink font-readex flex items-center justify-center px-4"
        >
          <div className="max-w-md w-full bg-surface border border-rule rounded-2xl p-8 text-center space-y-5 shadow-sm">
            <div className="w-14 h-14 mx-auto rounded-full bg-danger-light text-danger flex items-center justify-center">
              <AlertTriangle size={28} />
            </div>

            <div className="space-y-2">
              <h1 className="text-lg font-bold text-ink">حدث خطأ غير متوقع</h1>
              <p className="text-xs text-ink-muted leading-relaxed">
                نعتذر عن هذا الخلل المؤقت. يمكنك إعادة تحميل الصفحة أو العودة للصفحة الرئيسية للمتابعة.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-1.5 py-2.5 px-5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw size={14} />
                <span>إعادة تحميل الصفحة</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="inline-flex items-center gap-1.5 py-2.5 px-5 rounded-lg bg-surface border border-rule hover:bg-paper text-ink text-xs font-semibold transition-colors cursor-pointer"
              >
                <Home size={14} />
                <span>الرئيسية</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
