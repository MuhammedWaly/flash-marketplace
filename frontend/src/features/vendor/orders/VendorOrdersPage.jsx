import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { vendorService } from "../../../services/vendorService";
import { STATUS_TABS } from "./constants";
import { buildDriverWhatsAppText } from "./utils/driverWhatsAppHelper";
import { VendorOrderCard } from "./components/VendorOrderCard";
import { CancelOrderModal } from "./components/CancelOrderModal";
import { ClipboardList } from "lucide-react";

const DriverDeliveryMapModal = lazy(() =>
  import("./components/DriverDeliveryMapModal").then((m) => ({
    default: m.DriverDeliveryMapModal,
  }))
);

export function VendorOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState(null);
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [selectedOrderForMap, setSelectedOrderForMap] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  // الاستماع للأحداث اللحظية من الـ VendorLayout العام
  useEffect(() => {
    const handleNewOrder = (e) => {
      const newOrder = e.detail;
      if (!newOrder) return;
      setOrders((prev) => {
        const exists = prev.some(
          (o) => (o.id || o.orderId) === (newOrder.id || newOrder.orderId)
        );
        return exists ? prev : [newOrder, ...prev];
      });
    };

    const handleStatusChanged = (e) => {
      const payload = e.detail;
      if (!payload) return;
      setOrders((prev) =>
        prev.map((ord) => {
          const id = ord.id || ord.orderId;
          if (id === payload.orderId || ord.orderNumber === payload.orderId) {
            return { ...ord, status: payload.newStatus };
          }
          return ord;
        })
      );
    };

    window.addEventListener("vendor-new-order", handleNewOrder);
    window.addEventListener("vendor-order-status-changed", handleStatusChanged);

    return () => {
      window.removeEventListener("vendor-new-order", handleNewOrder);
      window.removeEventListener("vendor-order-status-changed", handleStatusChanged);
    };
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await vendorService.getOrders({ status: filterStatus });
      setOrders(Array.isArray(data) ? data : data?.items || []);
    } catch (err) {
      console.error("فشل جلب الطلبات من السيرفر:", err);
      setError("تعذر تحميل الطلبات من الخادم حالياً.");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchOrders();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchOrders]);

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    setError(null);
    try {
      await vendorService.updateOrderStatus(orderId, newStatus);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId || o.orderId === orderId ? { ...o, status: newStatus } : o
        )
      );
    } catch (err) {
      console.error("فشل تحديث حالة الطلب:", err);
      setError(err.message || "حدث خطأ أثناء تحديث حالة الطلب بالسيرفر.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCopyForDelivery = (ord) => {
    const text = buildDriverWhatsAppText(ord);
    const orderId = ord.orderNumber || ord.orderId || ord.id;
    navigator.clipboard.writeText(text);
    setCopiedId(orderId);
    setTimeout(() => setCopiedId(null), 3000);
  };

  const getTabCount = (tabValue) => {
    if (tabValue === "all") return orders.length;
    return orders.filter((o) => {
      const s = String(o.status || "").toLowerCase();
      if (tabValue === "pending") return s === "1" || s === "pending" || s === "placed";
      if (tabValue === "preparing")
        return s === "2" || s === "processing" || s === "preparing" || s === "confirmed";
      if (tabValue === "active") return s === "3" || s === "shipped" || s === "outfordelivery";
      if (tabValue === "delivered") return s === "4" || s === "delivered";
      if (tabValue === "cancelled") return s === "5" || s === "cancelled" || s === "canceled";
      return false;
    }).length;
  };

  return (
    <div className="flex-1 flex flex-col font-readex max-w-6xl w-full min-w-0 p-4 sm:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-rule">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink">إدارة الطلبات</h1>
          <p className="text-xs text-ink-muted mt-1">
            تابع تحضير الأطباق في المطبخ لحظياً وشارك خريطة وموقع العميل مباشرة مع كباتن التوصيل
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-surface border border-rule rounded-xl px-4 py-2 shadow-2xs">
        <div className="flex flex-wrap gap-2 py-1">
          {STATUS_TABS.map((tab) => {
            const count = getTabCount(tab.value);
            const isActive = filterStatus === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilterStatus(tab.value)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  isActive
                    ? "bg-accent text-white shadow-xs"
                    : "text-ink-muted hover:text-ink hover:bg-paper"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isActive ? "bg-white/20 text-white font-bold" : "bg-paper-subtle text-ink-muted"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders List */}
      <section className="space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-surface rounded-2xl border border-rule p-6 animate-pulse space-y-3 shadow-xs"
              >
                <div className="h-4 bg-paper-subtle rounded w-1/4" />
                <div className="h-3 bg-paper-subtle rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12 bg-surface rounded-2xl border border-rule p-6">
            <p className="text-sm text-ink-muted mb-2">{error}</p>
            <button
              type="button"
              onClick={fetchOrders}
              className="btn btn-outline text-xs px-4 py-1.5 cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((ord) => (
              <VendorOrderCard
                key={ord.id || ord.orderId || ord.orderNumber}
                order={ord}
                updatingId={updatingId}
                copiedId={copiedId}
                onStatusChange={handleStatusChange}
                onOpenMapModal={setSelectedOrderForMap}
                onCopyForDelivery={handleCopyForDelivery}
                onRequestCancel={setOrderToCancel}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-surface rounded-2xl border border-rule/80 p-8 space-y-3 shadow-2xs">
            <div className="w-12 h-12 mx-auto rounded-full bg-paper flex items-center justify-center text-ink-muted">
              <ClipboardList size={24} />
            </div>
            <p className="text-sm font-bold text-ink">لا توجد طلبات في هذا القسم حالياً</p>
            <p className="text-xs text-ink-muted max-w-sm mx-auto">
              سيظهر أي طلب جديد وارد للمطبخ هنا مباشرة مع إشعار صوتي وبيانات التوصيل الدقيقة.
            </p>
          </div>
        )}
      </section>

      {selectedOrderForMap && (
        <Suspense fallback={null}>
          <DriverDeliveryMapModal
            order={selectedOrderForMap}
            onClose={() => setSelectedOrderForMap(null)}
            onCopyForDelivery={handleCopyForDelivery}
          />
        </Suspense>
      )}

      <CancelOrderModal
        order={orderToCancel}
        isUpdating={Boolean(
          orderToCancel && updatingId === (orderToCancel.id || orderToCancel.orderId)
        )}
        onClose={() => setOrderToCancel(null)}
        onConfirm={async () => {
          const id = orderToCancel.id || orderToCancel.orderId;
          await handleStatusChange(id, "Cancelled");
          setOrderToCancel(null);
        }}
      />
    </div>
  );
}
