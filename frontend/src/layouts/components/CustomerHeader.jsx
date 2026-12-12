import { Link } from "react-router-dom";
import { MapPin, ShoppingCart } from "lucide-react";
import { HeaderSearchBar } from "../../features/customer/search/HeaderSearchBar";
import { BrandLogo } from "../../components/shared/BrandLogo";

export function CustomerHeader({
  isHomePage,
  selectedLocation,
  openLocationModal,
  itemsCount,
  openDrawer,
  isAdmin,
  isAuthenticated,
  user,
  logout,
}) {
  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 border-b border-rule backdrop-blur">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand & Location Pin */}
          <div className="flex items-center gap-6">
            <Link to="/" className="group inline-flex items-center">
              <BrandLogo size="md" />
            </Link>

            <button
              type="button"
              onClick={openLocationModal}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-paper border border-rule hover:border-rule-strong text-xs font-medium text-ink-secondary transition-colors whitespace-nowrap cursor-pointer"
            >
              <MapPin size={15} className="text-accent shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[160px]">
                {selectedLocation?.isConfigured && selectedLocation?.addressName
                  ? selectedLocation.addressName
                  : "تحديد موقع التوصيل"}
              </span>
              <span className="text-ink-faint">
                {selectedLocation?.isConfigured ? "تغيير" : "اختيار"}
              </span>
            </button>
          </div>

          {/* Quick Search Bar */}
          {!isHomePage ? (
            <div className="hidden md:flex flex-1 justify-center">
              <HeaderSearchBar />
            </div>
          ) : (
            <div className="flex-1" />
          )}

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={openDrawer}
              className="relative p-2 rounded-lg text-ink-secondary hover:bg-paper transition-colors cursor-pointer"
              aria-label="عرض سلة الطلبات"
            >
              <ShoppingCart size={20} strokeWidth={1.75} aria-hidden="true" />
              {itemsCount > 0 && (
                <span className="absolute -top-1 -left-1 w-4 h-4 bg-accent text-white rounded-full text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {itemsCount}
                </span>
              )}
            </button>

            <Link
              to="/my-orders"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink rounded-md transition-colors"
            >
              <span>سجل طلباتي</span>
            </Link>

            <Link
              to="/vendor"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink rounded-md transition-colors"
            >
              <span>بوابة المطاعم</span>
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-accent-light text-accent border border-accent/20 rounded-lg hover:bg-accent hover:text-surface transition-colors"
              >
                <span>لوحة الإدارة ⚡</span>
              </Link>
            )}

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-ink px-2">
                  {user?.name || "حسابي"}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="text-xs text-ink-muted hover:text-danger transition cursor-pointer"
                >
                  خروج
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                >
                  دخول
                </Link>
                <Link
                  to="/register-customer"
                  className="btn btn-primary text-xs py-1.5 px-3"
                >
                  حساب جديد
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Address Bar */}
      <div className="sm:hidden bg-paper-subtle border-b border-rule px-4 py-2 flex items-center justify-between text-xs text-ink-muted">
        <div className="flex items-center gap-1.5 truncate">
          <MapPin size={13} className="text-accent shrink-0" aria-hidden="true" />
          <span className="truncate">
            موقع التوصيل:{" "}
            <strong className="text-ink">
              {selectedLocation?.isConfigured && selectedLocation?.addressName
                ? selectedLocation.addressName
                : "تحديد موقع التوصيل"}
            </strong>
          </span>
        </div>
        <button
          type="button"
          onClick={openLocationModal}
          className="text-accent font-medium text-[11px] whitespace-nowrap mr-2 cursor-pointer"
        >
          {selectedLocation?.isConfigured ? "تعديل" : "اختيار"}
        </button>
      </div>
    </>
  );
}
