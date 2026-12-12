import { Store, Eye, ShieldCheck, PauseCircle, PlayCircle } from "lucide-react";
import { Button, Badge, PageLoader } from "../../../components/ui";

export function MerchantsTable({
  loading,
  merchants,
  onSelectMerchant,
  onApprove,
  onToggleStatus,
}) {
  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center">
        <PageLoader />
        <span className="text-xs text-ink-muted mt-2 font-medium">
          جارٍ تحميل بيانات المطاعم...
        </span>
      </div>
    );
  }

  if (merchants.length === 0) {
    return (
      <div className="py-16 text-center p-6 flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-paper-subtle text-ink-muted flex items-center justify-center mb-3">
          <Store size={22} />
        </div>
        <h3 className="text-sm font-bold text-ink">لا توجد مطاعم مطابقة</h3>
        <p className="text-xs text-ink-muted mt-1 max-w-sm">
          لم يتم العثور على أي مطاعم تتطابق مع معايير الفلترة أو البحث المحددة.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-right text-xs">
        <thead className="bg-paper border-b border-rule text-ink-muted font-medium text-[11px]">
          <tr>
            <th className="py-3.5 px-4 font-semibold">المطعم والتصنيف</th>
            <th className="py-3.5 px-4 font-semibold">المالك والاتصال</th>
            <th className="py-3.5 px-4 font-semibold">المقر الجغرافي</th>
            <th className="py-3.5 px-4 font-semibold text-center">العمولة</th>
            <th className="py-3.5 px-4 font-semibold text-center">الحالة</th>
            <th className="py-3.5 px-4 font-semibold text-center">الإجراءات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule/60">
          {merchants.map((m) => {
            const isPending = !m.isApproved;
            return (
              <tr key={m.id} className="hover:bg-paper-subtle/40 transition-colors">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-paper border border-rule overflow-hidden shrink-0 flex items-center justify-center">
                      {m.logoUrl ? (
                        <img
                          src={m.logoUrl}
                          alt={m.storeName}
                          loading="lazy"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <Store size={18} className="text-accent" />
                      )}
                    </div>
                    <div>
                      <span
                        className="font-bold text-ink text-xs truncate max-w-[170px] block"
                        title={m.storeName}
                      >
                        {m.storeName}
                      </span>
                      <span className="text-[11px] text-ink-muted block mt-0.5">
                        {m.category || "أطعمة ومشروبات"}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="py-3.5 px-4">
                  <p className="font-semibold text-ink text-xs">{m.ownerName || "—"}</p>
                  <div
                    className="flex items-center gap-1 text-[11px] text-ink-faint font-mono mt-0.5"
                    dir="ltr"
                  >
                    <span>{m.phoneNumber}</span>
                  </div>
                </td>

                <td
                  className="py-3.5 px-4 text-ink-secondary text-xs truncate max-w-[180px]"
                  title={m.addressTitle}
                >
                  {m.addressTitle || "غير مسجل"}
                </td>

                <td className="py-3.5 px-4 text-center font-mono font-bold text-xs text-accent tabular-nums">
                  {m.commissionRate}%
                </td>

                <td className="py-3.5 px-4 text-center">
                  <Badge variant={isPending ? "warning" : m.isActive ? "success" : "danger"}>
                    {isPending ? "بانتظار الاعتماد" : m.isActive ? "معتمد" : "موقوف"}
                  </Badge>
                </td>

                <td className="py-3.5 px-4 text-center">
                  <div className="inline-flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Eye size={14} />}
                      onClick={() => onSelectMerchant(m)}
                    >
                      معاينة
                    </Button>

                    {isPending ? (
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<ShieldCheck size={14} />}
                        onClick={() => onApprove(m.id)}
                      >
                        اعتماد
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        icon={m.isActive ? <PauseCircle size={14} /> : <PlayCircle size={14} />}
                        onClick={() => onToggleStatus(m.id, m.isActive)}
                      >
                        {m.isActive ? "تجميد" : "تنشيط"}
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
