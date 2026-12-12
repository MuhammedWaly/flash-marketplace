import { Store, User, MapPin, Receipt } from 'lucide-react';
import { Modal, OrderStatusBadge } from '../../../components/ui';

export function AdminOrderDetailsModal({ order, onClose }) {
  return (
    <Modal
      isOpen={!!order}
      onClose={onClose}
      title={`تفاصيل الطلب #${order?.id || ''}`}
      size="lg"
    >
      {order && (
        <div className="space-y-5 text-ink text-xs">
          <div className="p-4 rounded-xl bg-paper-subtle border border-rule flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-ink-muted block text-[11px]">حالة الأوردر الحالية:</span>
              <div className="mt-1">
                <OrderStatusBadge status={order.status} />
              </div>
            </div>
            <div>
              <span className="text-ink-muted block text-[11px]">طريقة السداد:</span>
              <span className="font-bold text-ink">
                {order.paymentMethod === 'Card' ? 'بطاقة بنكية إلكترونية' : 'الدفع نقداً عند الاستلام'}
              </span>
            </div>
            <div>
              <span className="text-ink-muted block text-[11px]">إجمالي الفاتورة:</span>
              <span className="font-bold text-accent text-sm tabular-nums">
                {Number(order.totalAmount).toLocaleString('ar-EG')} ج.م
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl border border-rule bg-surface space-y-1.5">
              <span className="font-bold text-ink flex items-center gap-1.5">
                <Store size={14} className="text-accent" />
                <span>المطعم المنفذ</span>
              </span>
              <p className="text-ink font-semibold">{order.restaurantName}</p>
            </div>

            <div className="p-3.5 rounded-xl border border-rule bg-surface space-y-1.5">
              <span className="font-bold text-ink flex items-center gap-1.5">
                <User size={14} className="text-accent" />
                <span>بيانات العميل والتوصيل</span>
              </span>
              <p className="text-ink font-semibold">
                {order.customerName} ({order.customerPhone})
              </p>
              <p className="text-ink-muted text-[11px] flex items-center gap-1">
                <MapPin size={12} />
                <span>{order.deliveryAddress}</span>
              </p>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-ink mb-2 flex items-center gap-1.5">
              <Receipt size={14} />
              <span>الوجبات والأصناف المطلوبة</span>
            </h4>
            <div className="rounded-xl border border-rule overflow-hidden">
              <table className="w-full text-right text-xs">
                <thead className="bg-paper text-ink-muted font-medium border-b border-rule">
                  <tr>
                    <th className="py-2.5 px-3">الصنف</th>
                    <th className="py-2.5 px-3 text-center">الكمية</th>
                    <th className="py-2.5 px-3 text-left">السعر</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule/60">
                  {(order.items || []).map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3 font-medium text-ink">{item.name}</td>
                      <td className="py-2.5 px-3 text-center font-bold text-ink">×{item.quantity}</td>
                      <td className="py-2.5 px-3 text-left font-mono tabular-nums">
                        {Number(item.price).toLocaleString('ar-EG')} ج.م
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
