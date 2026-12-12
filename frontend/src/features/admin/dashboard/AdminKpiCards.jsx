import { TrendingUp, CircleDollarSign, Clock, Store } from "lucide-react";
import { splitMoneyParts } from "../../../utils/formatters";

function KpiMoneyValue({ amount, valueClassName = "text-ink" }) {
  const { integer, fraction } = splitMoneyParts(amount);
  return (
    <div className="mt-3 flex items-baseline gap-1.5">
      <span
        dir="ltr"
        className={`inline-flex items-baseline tabular-nums tracking-normal ${valueClassName}`}
      >
        <span className="text-2xl font-extrabold">{integer}</span>
        {fraction && (
          <span className="text-xs font-semibold text-ink-muted">.{fraction}</span>
        )}
      </span>
      <span className="text-xs text-ink-muted font-semibold">ج.م</span>
    </div>
  );
}

export function AdminKpiCards({
  totalGmv,
  platformRevenue,
  pendingCount,
  activeMerchants,
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-surface p-5 rounded-2xl border border-rule shadow-xs hover:border-rule-strong transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-ink-muted">
            إجمالي مبيعات المنصة (GMV)
          </span>
          <div className="w-8 h-8 rounded-xl bg-accent-light text-accent flex items-center justify-center">
            <TrendingUp size={16} />
          </div>
        </div>
        <KpiMoneyValue amount={totalGmv} />
        <p className="text-[11px] text-ink-faint mt-2">
          إجمالي حجم المبيعات المسجلة عبر المنصة
        </p>
      </div>

      <div className="bg-surface p-5 rounded-2xl border border-rule shadow-xs hover:border-rule-strong transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-ink-muted">
            صافي إيرادات العمولات
          </span>
          <div className="w-8 h-8 rounded-xl bg-success-light text-success flex items-center justify-center">
            <CircleDollarSign size={16} />
          </div>
        </div>
        <KpiMoneyValue amount={platformRevenue} valueClassName="text-emerald-700" />
        <p className="text-[11px] text-ink-faint mt-2">
          مستحقات المنصة بعد خصم مستحقات الشركاء
        </p>
      </div>

      <div className="bg-surface p-5 rounded-2xl border border-rule shadow-xs hover:border-rule-strong transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-ink-muted">
            طلبات انضمام معلقة (KYC)
          </span>
          <div className="w-8 h-8 rounded-xl bg-warning-light text-warning flex items-center justify-center">
            <Clock size={16} />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-extrabold tabular-nums text-ink">
            {pendingCount}
          </span>
          <span className="text-xs text-ink-muted">مطعم بانتظار المراجعة</span>
        </div>
        <p className="text-[11px] text-warning mt-2 font-medium">
          {pendingCount > 0 ? "يتطلب إجراء مباشر للاعتماد" : "تم اعتماد كافة المطاعم"}
        </p>
      </div>

      <div className="bg-surface p-5 rounded-2xl border border-rule shadow-xs hover:border-rule-strong transition-all">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-ink-muted">
            المطاعم الشريكة النشطة
          </span>
          <div className="w-8 h-8 rounded-xl bg-info-light text-info flex items-center justify-center">
            <Store size={16} />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-extrabold tabular-nums text-ink">
            {activeMerchants}
          </span>
          <span className="text-xs text-ink-muted">متجر شريك معتمد</span>
        </div>
        <p className="text-[11px] text-ink-faint mt-2">
          جاهزون لاستقبال الطلبات الفورية
        </p>
      </div>
    </div>
  );
}
