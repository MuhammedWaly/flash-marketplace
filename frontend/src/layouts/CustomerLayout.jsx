import { useState, useCallback, lazy, Suspense } from "react";
import { Outlet, Link, useLocation, useNavigate, Navigate } from "react-router-dom";
import { useLocationState } from "../context/LocationContext";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useOrderHub } from "../hooks/useOrderHub";
import { useAudioUnlock } from "../hooks/useAudioUnlock";
import { playOrderStatusSound } from "../utils/soundEffects";
import { RealtimeToast } from "../components/ui";
import { CartDrawer } from "../features/customer/cart/CartDrawer";
import { CartConflictModal } from "../features/customer/cart/CartConflictModal";
import { CustomerHeader } from "./components/CustomerHeader";
import { MobileBottomNav } from "./components/MobileBottomNav";

const LocationModal = lazy(() =>
  import("../features/customer/location/LocationModal").then((m) => ({
    default: m.LocationModal,
  }))
);

function getStatusLabel(status) {
  const s = String(status || "").toLowerCase();
  switch (s) {
    case "1":
    case "pending":
    case "placed":
      return "تم استلام طلبك بنجاح";
    case "confirmed":
      return "المطعم قبل طلبك وبدأ في التجهيز";
    case "2":
    case "processing":
    case "preparing":
      return "وجبتك الآن قيد التحضير في المطبخ";
    case "3":
    case "shipped":
    case "outfordelivery":
      return "الطيار استلم الوجبة وفي الطريق إليك!";
    case "4":
    case "delivered":
      return "بالهناء والشفاء! تم تسليم طلبك بنجاح";
    case "5":
    case "cancelled":
    case "canceled":
      return "تم إلغاء الطلب";
    default:
      return status || "تحديث جديد في الطلب";
  }
}

export function CustomerLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { selectedLocation, isLocationModalOpen, openLocationModal } = useLocationState();
  const { itemsCount, openDrawer } = useCart();
  const { user, isAuthenticated, isVendor, isAdmin, logout } = useAuth();
  const [toastNotification, setToastNotification] = useState(null);

  useAudioUnlock();

  const handleOrderStatusChanged = useCallback((payload) => {
    playOrderStatusSound();
    const label = getStatusLabel(payload.newStatus);
    setToastNotification({
      title: "تحديث في حالة طلبك",
      message: `طلبك من "${payload.restaurantName || "المطعم"}": ${label}`,
      orderId: payload.orderId,
    });
    window.dispatchEvent(
      new CustomEvent("customer-order-status-changed", { detail: payload })
    );
  }, []);

  useOrderHub({
    onOrderStatusChanged: isAuthenticated && !isVendor ? handleOrderStatusChanged : undefined,
  });

  if (isAuthenticated && isVendor) {
    return <Navigate to="/vendor" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink font-readex pb-16 sm:pb-0">
      <CustomerHeader
        isHomePage={location.pathname === "/"}
        selectedLocation={selectedLocation}
        openLocationModal={openLocationModal}
        itemsCount={itemsCount}
        openDrawer={openDrawer}
        isAdmin={isAdmin}
        isAuthenticated={isAuthenticated}
        user={user}
        logout={logout}
      />

      <main className="flex-1">
        <Outlet />
      </main>

      {isLocationModalOpen && (
        <Suspense fallback={null}>
          <LocationModal />
        </Suspense>
      )}
      <CartDrawer />
      <CartConflictModal />

      <RealtimeToast
        isOpen={Boolean(toastNotification)}
        onClose={() => setToastNotification(null)}
        type="customer"
        title={toastNotification?.title}
        message={toastNotification?.message}
        actionText="سجل طلباتي"
        onAction={() => navigate("/my-orders")}
      />

      <footer className="border-t border-rule bg-white py-10 mt-16 text-xs text-ink-muted">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Flash. منصة طلب الطعام بسرعة البرق وبدقة الموقع على الخريطة.</p>
          <div className="flex items-center gap-5">
            <Link to="/vendor" className="hover:text-accent transition-colors">
              بوابة أصحاب المطاعم
            </Link>
            <Link to="/my-orders" className="hover:text-accent transition-colors">
              تتبع الطلبات
            </Link>
            <a href="#" className="hover:text-accent transition-colors">
              الشروط والأحكام
            </a>
          </div>
        </div>
      </footer>

      <MobileBottomNav itemsCount={itemsCount} openDrawer={openDrawer} />
    </div>
  );
}
