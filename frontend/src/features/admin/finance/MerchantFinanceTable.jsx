import { Store, Edit3, ArrowDownLeft, Receipt } from 'lucide-react';
import { Button, PageLoader } from '../../../components/ui';
import { formatMoney } from '../../../utils/formatters';

export function MerchantFinanceTable({
  loading,
  merchants,
  balanceFilter,
  onEditCommission,
  onOpenPayout,
}) {
  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center">
        <PageLoader />
        <span className="text-xs text-ink-muted mt-2 font-medium">
          جارٍ تحميل السجلات المالية...
        </span>
      </div>
    );
  }

  if (merchants.length === 0) {
    return (
      <div className="py-16 text-center p-6 flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-paper-subtle text-ink-muted flex items-center justify-center mb-3">
          <Receipt size={22} />
        </div>
        <h3 className="text-sm font-bold text-ink">
          {balanceFilter === 'pending'
            ? 'لا توجد مستحقات معلقة حالياً'
            : 'لا توجد مطاعم مطابقة للبحث أو الفلتر'}
        </h3>
        <p className="text-xs text-ink-muted mt-1 max-w-sm">
          {balanceFilter === 'pending'
            ? 'تم سداد وتسوية حسابات كافة المطاعم الشريكة بنجاح!'
            : 'جرب تغيير نص البحث أو اختيار تبويب آخر لعرض البيانات.'}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-right text-xs">
        <thead className="bg-paper border-b border-rule text-ink-muted font-medium text-[11px]">
          <tr>
            <th className="py-3.5 px-4 font-semibold">المطعم</th>
            <th className="py-3.5 px-4 font-semibold">المالك المسؤول</th>
            <th className="py-3.5 px-4 font-semibold text-center">نسبة العمولة</th>
            <th className="py-3.5 px-4 font-semibold">إجمالي المبيعات</th>
            <th className="py-3.5 px-4 font-semibold">عمولة المنصة</th>
            <th className="py-3.5 px-4 font-semibold">الرصيد المتاح للصرف</th>
            <th className="py-3.5 px-4 font-semibold text-center">الإجراء</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule/60">
          {merchants.map((m) => {
            const hasBalance = Number(m.balance || 0) > 0;
            return (
              <tr
                key={m.merchantId || m.id}
                className={`transition-colors ${
                  hasBalance ? 'bg-amber-50/20 hover:bg-amber-50/40' : 'hover:bg-paper-subtle/40'
                }`}
              >
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-paper border border-rule overflow-hidden shrink-0 flex items-center justify-center">
                      {m.logoUrl ? (
                        <img
                          src={m.logoUrl}
                          alt={m.storeName}
                          loading="lazy"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <Store size={16} className="text-accent" />
                      )}
                    </div>
                    <span
                      className="font-bold text-ink text-xs truncate max-w-[170px]"
                      title={m.storeName}
                    >
                      {m.storeName}
                    </span>
                  </div>
                </td>

                <td className="py-3.5 px-4 text-ink-secondary text-xs truncate max-w-[140px]">
                  {m.ownerName || '—'}
                </td>

                <td className="py-3.5 px-4 text-center">
                  <button
                    type="button"
                    onClick={() => onEditCommission(m)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rule hover:border-accent bg-surface hover:bg-accent-light text-ink font-mono font-bold text-xs transition-colors cursor-pointer group"
                    title="تعديل نسبة العمولة"
                  >
                    <span className="text-accent">{m.commissionRate}%</span>
                    <Edit3
                      size={11}
                      className="text-ink-muted group-hover:text-accent transition-colors"
                    />
                  </button>
                </td>

                <td className="py-3.5 px-4 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-ink" dir="ltr">
                    <span className="font-mono">{formatMoney(m.totalSales)}</span>
                    <span className="text-ink-muted text-[11px] font-normal">ج.م</span>
                  </span>
                </td>

                <td className="py-3.5 px-4 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-accent" dir="ltr">
                    <span className="font-mono">{formatMoney(m.totalCommissionPaid)}</span>
                    <span className="text-accent/70 text-[11px] font-normal">ج.م</span>
                  </span>
                </td>

                <td className="py-3.5 px-4 text-xs">
                  {hasBalance ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-bold shadow-2xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse shrink-0" />
                      <span className="text-[11px]">مستحق:</span>
                      <span dir="ltr" className="font-mono">
                        {formatMoney(m.balance)}
                      </span>
                      <span className="text-[10px] font-normal">ج.م</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium">
                      <span>✓ تم السداد بالكامل</span>
                    </div>
                  )}
                </td>

                <td className="py-3.5 px-4 text-center">
                  {hasBalance ? (
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<ArrowDownLeft size={13} />}
                      onClick={() => onOpenPayout(m)}
                      className="font-bold shadow-xs hover:shadow-sm"
                    >
                      سداد الأرباح
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled
                      className="opacity-50 text-ink-faint border border-rule cursor-not-allowed text-[11px]"
                    >
                      تمت التسوية
                    </Button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
