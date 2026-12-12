import { ShoppingBag, Store, User, CreditCard, Banknote, Eye } from 'lucide-react';
import { Button, OrderStatusBadge, PageLoader } from '../../../components/ui';

export function AdminOrdersTable({ loading, orders, onSelectOrder }) {
  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center">
        <PageLoader />
        <span className="text-xs text-ink-muted mt-2 font-medium">جاري تحميل سجل الطلبات...</span>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="py-14 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-paper-subtle text-ink-muted flex items-center justify-center mb-3">
          <ShoppingBag size={22} />
        </div>
        <h3 className="text-sm font-bold text-ink">لا توجد طلبات مطابقة</h3>
        <p className="text-xs text-ink-muted mt-1 max-w-sm">
          لم نجد أي طلبات تتوافق مع معايير البحث والفلترة المحددة حالياً.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-right text-xs">
        <thead className="bg-paper text-ink-muted font-medium border-b border-rule">
          <tr>
            <th className="py-3.5 px-4 font-semibold">رقم الطلب</th>
            <th className="py-3.5 px-4 font-semibold">المطعم الشريك</th>
            <th className="py-3.5 px-4 font-semibold">بيانات العميل</th>
            <th className="py-3.5 px-4 font-semibold">الإجمالي وطريقة الدفع</th>
            <th className="py-3.5 px-4 font-semibold text-center">حالة الطلب</th>
            <th className="py-3.5 px-4 font-semibold text-center">التوقيت</th>
            <th className="py-3.5 px-4 font-semibold text-center">التفاصيل</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule/60">
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-paper-subtle/40 transition-colors">
              <td className="py-3.5 px-4 font-mono font-bold text-ink">#{order.id}</td>

              <td className="py-3.5 px-4">
                <div className="flex items-center gap-2">
                  <Store size={14} className="text-accent shrink-0" />
                  <span className="font-semibold text-ink line-clamp-1">
                    {order.restaurantName || 'مطعم غير محدد'}
                  </span>
                </div>
              </td>

              <td className="py-3.5 px-4">
                <div className="flex items-center gap-1.5">
                  <User size={13} className="text-ink-muted shrink-0" />
                  <span className="font-medium text-ink">{order.customerName || 'عميل'}</span>
                </div>
                <p className="text-[10px] text-ink-faint font-mono mt-0.5">{order.customerPhone}</p>
              </td>

              <td className="py-3.5 px-4">
                <span className="font-bold text-ink tabular-nums">
                  <bdi>{Number(order.totalAmount || 0).toLocaleString('ar-EG')}</bdi> ج.م
                </span>
                <div className="flex items-center gap-1 text-[11px] text-ink-muted mt-0.5">
                  {order.paymentMethod === 'Card' ? (
                    <>
                      <CreditCard size={12} className="text-info" />
                      <span>بطاقة (Stripe)</span>
                    </>
                  ) : (
                    <>
                      <Banknote size={12} className="text-success" />
                      <span>كاش (COD)</span>
                    </>
                  )}
                  <span className="text-ink-faint">
                    • <bdi>{Number(order.itemsCount || 1).toLocaleString('ar-EG')}</bdi> أصناف
                  </span>
                </div>
              </td>

              <td className="py-3.5 px-4 text-center">
                <OrderStatusBadge status={order.status} />
              </td>

              <td className="py-3.5 px-4 text-center text-ink-faint font-mono text-[11px]">
                {order.createdAt
                  ? new Date(order.createdAt).toLocaleTimeString('ar-EG', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '—'}
              </td>

              <td className="py-3.5 px-4 text-center">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Eye size={14} />}
                  onClick={() => onSelectOrder(order)}
                >
                  عرض
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
