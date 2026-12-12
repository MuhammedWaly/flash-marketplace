import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2, Clock, RefreshCw } from 'lucide-react';
import { paymentService } from '../../../services/paymentService';
import { formatCurrency } from '../../../utils/formatters';

export function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const orderId =
    searchParams.get('orderId') ||
    searchParams.get('order_id') ||
    localStorage.getItem('last_stripe_order_id');

  const [order, setOrder] = useState(null);
  const [verificationState, setVerificationState] = useState(
    orderId ? 'verifying' : 'failed'
  ); // 'verifying' | 'paid' | 'pending_timeout' | 'failed'
  const [errorMessage, setErrorMessage] = useState(
    orderId ? '' : 'لم يتم العثور على رقم الطلب للتحقق من الدفع.'
  );
  const [retryCount, setRetryCount] = useState(0);

  const handleRetry = useCallback(() => {
    setErrorMessage('');
    setVerificationState('verifying');
    setRetryCount((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!orderId) return;

    let isMounted = true;
    let intervalId;
    let attempts = 0;
    const maxAttempts = 15;

    const checkStatus = async () => {
      try {
        attempts++;
        const data = await paymentService.getPaymentStatus(orderId);
        if (!isMounted) return;

        setOrder(data);

        if (data?.paymentStatus === 'Paid') {
          localStorage.removeItem('last_stripe_order_id');
          setVerificationState('paid');
          clearInterval(intervalId);
        } else if (data?.paymentStatus === 'Failed') {
          localStorage.removeItem('last_stripe_order_id');
          setVerificationState('failed');
          setErrorMessage(data?.failureReason || 'فشلت معالجة الدفع عبر البطاقة.');
          clearInterval(intervalId);
        } else if (attempts >= maxAttempts) {
          setVerificationState('pending_timeout');
          clearInterval(intervalId);
        }
      } catch (err) {
        if (!isMounted) return;
        setErrorMessage(err.message || 'تعذر التحقق من حالة الدفع حالياً.');
        setVerificationState('failed');
        clearInterval(intervalId);
      }
    };

    checkStatus();
    intervalId = setInterval(checkStatus, 2000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [orderId, retryCount]);

  return (
    <div className="max-w-[600px] mx-auto px-4 py-16 text-center font-readex">
      <div className="bg-surface border border-rule rounded-2xl p-8 space-y-5 shadow-sm">
        {verificationState === 'verifying' ? (
          <div className="space-y-4">
            <Loader2 className="w-12 h-12 text-accent animate-spin mx-auto" />
            <h2 className="text-lg font-bold text-ink">جاري التحقق من عملية الدفع البنكية...</h2>
            <p className="text-xs text-ink-muted">
              يرجى الانتظار ثوانٍ معدودة ريثما نؤكد استلام المبلغ من Stripe.
            </p>
          </div>
        ) : verificationState === 'failed' ? (
          <div className="space-y-4">
            <AlertCircle className="w-14 h-14 text-danger mx-auto" />
            <h2 className="text-lg font-bold text-ink">تعذر تأكيد عملية الدفع</h2>
            <p className="text-xs text-danger bg-danger-light p-3 rounded-lg border border-danger/20">
              {errorMessage || order?.failureReason || 'فشلت معالجة الدفع عبر البطاقة.'}
            </p>
            <div className="pt-2 flex gap-3 justify-center">
              <Link
                to="/checkout"
                className="inline-block py-2.5 px-6 rounded-lg bg-ink text-white text-xs font-semibold hover:bg-black transition-colors"
              >
                العودة لمحاولة الدفع مرة أخرى
              </Link>
              <Link
                to="/my-orders"
                className="inline-block py-2.5 px-6 rounded-lg bg-surface border border-rule text-ink text-xs font-semibold hover:bg-paper transition-colors"
              >
                سجل طلباتي
              </Link>
            </div>
          </div>
        ) : verificationState === 'pending_timeout' ? (
          <div className="space-y-4">
            <Clock className="w-14 h-14 text-warning mx-auto" />
            <h2 className="text-lg font-bold text-ink">عملية الدفع قيد المراجعة</h2>
            <p className="text-xs text-ink-muted leading-relaxed">
              لم يصلنا تأكيد الدفع النهائي من البنك بعد. إذا تم خصم المبلغ، سيتحدث الطلب تلقائياً خلال لحظات.
            </p>
            {order?.orderNumber && (
              <div className="bg-paper p-3 rounded-xl border border-rule text-xs flex justify-between">
                <span className="text-ink-muted">رقم الطلب:</span>
                <span className="font-bold text-ink">{order.orderNumber}</span>
              </div>
            )}
            <div className="pt-2 flex gap-3 justify-center">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 py-2.5 px-5 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
              >
                <RefreshCw size={14} />
                <span>إعادة الفحص الآن</span>
              </button>
              <Link
                to="/my-orders"
                className="py-2.5 px-5 rounded-lg bg-surface border border-rule text-ink text-xs font-semibold hover:bg-paper transition-colors"
              >
                متابعة في سجل طلباتي
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <CheckCircle2 className="w-14 h-14 text-success mx-auto" />
            <h2 className="text-lg font-bold text-ink">تم تأكيد الدفع بنجاح!</h2>
            <p className="text-xs text-ink-muted">
              تم استلام المبلغ بنجاح وجاري إرسال الطلب للمطبخ لبدء التحضير.
            </p>

            <div className="bg-paper p-4 rounded-xl border border-rule text-right text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-ink-muted">رقم الطلب:</span>
                <span className="font-bold text-ink">{order?.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">حالة الدفع:</span>
                <span className="font-semibold text-success">{order?.paymentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">المبلغ الإجمالي:</span>
                <span className="font-bold text-accent tabular-nums">
                  {formatCurrency(order?.amount, true)}
                </span>
              </div>
            </div>

            <div className="pt-2 flex gap-3 justify-center">
              <Link
                to="/my-orders"
                className="py-2.5 px-6 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors"
              >
                متابعة حالة الطلب
              </Link>
              <Link
                to="/"
                className="py-2.5 px-6 rounded-lg bg-surface border border-rule text-ink text-xs font-semibold hover:bg-paper transition-colors"
              >
                الرئيسية
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PaymentSuccessPage;
