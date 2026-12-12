import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { adminService } from "../../../services/adminService";
import { Badge, PageLoader } from "../../../components/ui";
import { AdminKpiCards } from "./AdminKpiCards";
import { PendingMerchantsSection } from "./PendingMerchantsSection";
import {
  Store,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  CircleDollarSign,
  Activity,
} from "lucide-react";

export function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [pendingMerchants, setPendingMerchants] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchDashboardData() {
      setLoading(true);
      setError(null);
      try {
        const [overviewRes, merchantsRes] = await Promise.allSettled([
          adminService.getFinanceOverview(),
          adminService.getMerchants({ status: "pending", pageSize: 5 }),
        ]);

        if (isMounted) {
          if (overviewRes.status === "fulfilled" && overviewRes.value) {
            setOverview(overviewRes.value);
          }
          if (merchantsRes.status === "fulfilled" && merchantsRes.value) {
            setPendingMerchants(merchantsRes.value.items || []);
          }
        }
      } catch (err) {
        console.error("فشل تحميل بيانات لوحة الإدارة:", err);
        if (isMounted) setError("تعذر تحميل بعض مؤشرات النظام");
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchDashboardData();
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center">
        <PageLoader />
        <span className="text-xs text-ink-muted mt-3 font-medium">
          جاري تجميع مؤشرات المنصة المركزية...
        </span>
      </div>
    );
  }

  const totalGmv = overview?.totalGmv ?? overview?.totalPlatformVolume ?? 0;
  const platformRevenue =
    overview?.totalPlatformCommission ??
    overview?.platformRevenue ??
    overview?.totalCommissionEarned ??
    0;
  const pendingCount = overview?.pendingMerchantsCount ?? pendingMerchants.length ?? 0;
  const activeMerchants = overview?.activeMerchantsCount ?? 0;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-rule">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink tracking-tight">نظرة عامة على المنصة</h1>
            <Badge variant="accent" icon={<Activity size={12} className="animate-pulse" />}>
              مباشر
            </Badge>
          </div>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">
            متابعة حركة المبيعات الكلية، طلبات انضمام المطاعم الجديدة، وأداء العمولات المركزية لـ Flash
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/admin/merchants" className="btn btn-outline btn-sm inline-flex items-center gap-1.5">
            <Store size={15} />
            <span>إدارة المطاعم</span>
          </Link>
          <Link to="/admin/finance" className="btn btn-primary btn-sm inline-flex items-center gap-1.5">
            <CircleDollarSign size={15} />
            <span>التقرير المالي</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-danger-light border border-danger/30 text-danger text-xs font-medium flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <AdminKpiCards
        totalGmv={totalGmv}
        platformRevenue={platformRevenue}
        pendingCount={pendingCount}
        activeMerchants={activeMerchants}
      />

      <PendingMerchantsSection
        pendingCount={pendingCount}
        pendingMerchants={pendingMerchants}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface p-5 rounded-2xl border border-rule flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-xl bg-success-light text-success flex items-center justify-center mb-3">
              <CheckCircle2 size={18} />
            </div>
            <h3 className="text-sm font-bold text-ink">حالة خوادم Flash</h3>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed">
              جميع خدمات الـ Backend والـ SignalR Hub ومعالجة المدفوعات متصلة وتعمل بنجاح.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-rule flex items-center justify-between text-xs">
            <span className="text-ink-faint font-mono">API Version 1.0</span>
            <Badge variant="success">متصل 100%</Badge>
          </div>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-rule flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-xl bg-accent-light text-accent flex items-center justify-center mb-3">
              <Store size={18} />
            </div>
            <h3 className="text-sm font-bold text-ink">إدارة العمولات المالية</h3>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed">
              يمكنك تخصيص نسبة عمولة المنصة لكل مطعم شريك على حدة بناءً على حجم مبيعاته.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-rule">
            <Link
              to="/admin/finance"
              className="text-xs font-semibold text-accent hover:underline flex items-center justify-between"
            >
              <span>فتح سجل العمولات والتسويات</span>
              <ExternalLink size={13} />
            </Link>
          </div>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-rule flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-xl bg-info-light text-info flex items-center justify-center mb-3">
              <Activity size={18} />
            </div>
            <h3 className="text-sm font-bold text-ink">مراقبة الطلبات الحية</h3>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed">
              تتبع جميع طلبات المنصة الحالية، نسب التوصيل، والتنبيه على الأوردرات المتأخرة.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-rule">
            <Link
              to="/admin/orders"
              className="text-xs font-semibold text-accent hover:underline flex items-center justify-between"
            >
              <span>فتح مراقبة الطلبات</span>
              <ExternalLink size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
