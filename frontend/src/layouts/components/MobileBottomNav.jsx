import { NavLink } from "react-router-dom";
import { Home, Search, ShoppingCart, ClipboardList } from "lucide-react";

export function MobileBottomNav({ itemsCount, openDrawer }) {
  return (
    <nav
      aria-label="التنقل السريع للموبايل"
      className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur border-t border-rule h-16 px-2 grid grid-cols-4 items-center"
    >
      <NavLink
        to="/"
        end
        className={({ isActive }) =>
          `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors ${
            isActive ? "text-accent font-semibold" : "text-ink-muted"
          }`
        }
      >
        <Home size={18} aria-hidden="true" />
        <span>الرئيسية</span>
      </NavLink>

      <NavLink
        to="/search"
        className={({ isActive }) =>
          `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors ${
            isActive ? "text-accent font-semibold" : "text-ink-muted"
          }`
        }
      >
        <Search size={18} aria-hidden="true" />
        <span>بحث</span>
      </NavLink>

      <button
        type="button"
        onClick={openDrawer}
        className="relative flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium text-ink-muted hover:text-accent transition-colors cursor-pointer"
      >
        <span className="relative inline-flex">
          <ShoppingCart size={18} aria-hidden="true" />
          {itemsCount > 0 && (
            <span className="absolute -top-1.5 -left-2 min-w-4 h-4 px-1 bg-accent text-white rounded-full text-[10px] font-semibold flex items-center justify-center tabular-nums">
              {itemsCount}
            </span>
          )}
        </span>
        <span>السلة</span>
      </button>

      <NavLink
        to="/my-orders"
        className={({ isActive }) =>
          `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors ${
            isActive ? "text-accent font-semibold" : "text-ink-muted"
          }`
        }
      >
        <ClipboardList size={18} aria-hidden="true" />
        <span>طلباتي</span>
      </NavLink>
    </nav>
  );
}
