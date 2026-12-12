import { AlertTriangle } from 'lucide-react';
import { Modal } from '../../../../components/ui';
import { formatCurrency } from '../../../../utils/formatters';

export function CancelOrderModal({ order, isUpdating, onClose, onConfirm }) {
  if (!order) return null;

  return (
    <Modal
      isOpen={Boolean(order)}
      onClose={onClose}
      title={
        <span className="inline-flex items-center gap-2 text-danger font-bold">
          <AlertTriangle size={18} />
          <span>تأكيد إلغاء الطلب</span>
        </span>
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-paper hover:bg-paper-subtle text-ink border border-rule transition cursor-pointer"
          >
            تراجع وإبقاء الطلب
          </button>
          <button
            type="button"
            disabled={isUpdating}
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-danger hover:opacity-90 text-white transition cursor-pointer disabled:opacity-50"
          >
            {isUpdating ? 'جاري الإلغاء...' : 'تأكيد إلغاء الطلب نهائياً'}
          </button>
        </div>
      }
    >
      <div className="space-y-3.5 text-xs leading-relaxed font-readex">
        <p className="text-ink font-semibold">
          هل أنت متأكد من رغبتك في إلغاء الطلب رقم{' '}
          <span className="font-mono text-accent font-bold">
            #{order.orderNumber || order.orderId}
          </span>
          ؟
        </p>
        <div className="p-3 bg-paper rounded-xl border border-rule space-y-1.5 text-ink-secondary">
          <p>
            العميل:{' '}
            <strong className="text-ink">
              {order.customerName || order.customer || 'العميل'}
            </strong>
          </p>
          <p>
            إجمالي المبلغ:{' '}
            <strong className="text-accent font-mono tabular-nums" dir="ltr">
              {formatCurrency(order.totalAmount || order.total, true)}
            </strong>
          </p>
        </div>
        <div className="p-3 bg-danger-light border border-danger/20 text-danger rounded-xl text-[11px] leading-relaxed">
          <strong>تنبيه:</strong> سيتم إشعار العميل فوراً بإلغاء الطلب عبر البث المباشر، ولا يمكن
          التراجع عن هذه الخطوة بعد تأكيدها.
        </div>
      </div>
    </Modal>
  );
}
