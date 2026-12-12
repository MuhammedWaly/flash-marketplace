import { Link } from "react-router-dom";
import { CheckCircle2, ChevronLeft, ShieldCheck } from "lucide-react";

export function PendingMerchantsSection({ pendingCount, pendingMerchants }) {
  return (
    <div className="bg-surface rounded-2xl border border-rule overflow-hidden shadow-xs">
      <div className="p-5 border-b border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-ink">قائمة اعتماد المطاعم الجديدة</h2>
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-warning-light text-warning text-xs font-bold border border-warning/30">
                {pendingCount} معلق
              </span>
            )}
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            مراجعة سريعة لأحدث طلبات الشراكة وفحص بيانات السجل التجاري والموقع
          </p>
        </div>

        <Link
          to="/admin/merchants"
          className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 group"
        >
          <span>عرض كل الطلبات</span>
          <ChevronLeft
            size={16}
            className="transition-transform group-hover:-translate-x-0.5"
          />
        </Link>
      </div>

      {pendingMerchants.length === 0 ? (
        <div className="p-10 text-center flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-success-light text-success flex items-center justify-center mb-3">
            <CheckCircle2 size={24} />
          </div>
          <h3 className="text-sm font-bold text-ink">لا توجد طلبات انضمام معلقة حالياً</h3>
          <p className="text-xs text-ink-muted mt-1 max-w-sm">
            رائع! تم تدقيق واعتماد كافة المطاعم المسجلة على المنصة حتى اللحظة.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-paper text-ink-muted font-medium border-b border-rule">
              <tr>
                <th className="py-3 px-4">اسم المطعم</th>
                <th className="py-3 px-4">المالك وبيانات الاتصال</th>
                <th className="py-3 px-4">المنطقة الجغرافية</th>
                <th className="py-3 px-4">تاريخ التسجيل</th>
                <th className="py-3 px-4 text-center">الإجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule/60">
              {pendingMerchants.map((merchant) => (
                <tr key={merchant.id} className="hover:bg-paper-subtle/40 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-accent-light text-accent flex items-center justify-center font-bold text-xs shrink-0">
                        {merchant.storeName ? merchant.storeName.charAt(0) : "م"}
                      </div>
                      <div>
                        <p className="font-bold text-ink">{merchant.storeName || "بدون اسم"}</p>
                        <span className="text-[10px] text-ink-muted font-mono">
                          {merchant.commercialRegister || "سجل تجاري قيد الفحص"}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-medium text-ink">{merchant.ownerName || "غير مسجل"}</p>
                    <p className="text-[11px] text-ink-muted font-mono">
                      {merchant.phoneNumber || "—"}
                    </p>
                  </td>

                  <td className="py-3.5 px-4 text-ink-secondary">
                    {merchant.addressTitle ||
                      merchant.governorate ||
                      "الموقع الجغرافي مثبت بالخريطة"}
                  </td>

                  <td className="py-3.5 px-4 text-ink-faint">
                    {merchant.createdAt
                      ? new Date(merchant.createdAt).toLocaleDateString("ar-EG")
                      : "اليوم"}
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <Link
                      to="/admin/merchants"
                      className="btn btn-outline btn-sm inline-flex items-center gap-1.5"
                    >
                      <ShieldCheck size={14} />
                      <span>مراجعة واعتماد</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
