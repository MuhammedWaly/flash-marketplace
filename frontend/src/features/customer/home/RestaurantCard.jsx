import { useState } from "react";
import { Link } from "react-router-dom";
import { Star, Clock, Banknote, MapPin, ChevronLeft } from "lucide-react";
import { getFullImageUrl } from "../../../utils/imageUrl";

/**
 * Editorial Food Marketplace Restaurant Card
 * Displays restaurant cover banner, overlapping brand logo, real API metrics,
 * and deliverability status with zero synthetic placeholders.
 */
export function RestaurantCard({ restaurant }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  if (!restaurant) return null;

  const {
    id,
    name,
    cuisine,
    category,
    logoUrl,
    coverImageUrl,
    rating = restaurant.averageRating || null,
    reviewsCount = restaurant.reviewCount || null,
    deliveryTimeMinutes = restaurant.estimatedDeliveryTime || null,
    deliveryFee = restaurant.deliveryFee !== undefined ? restaurant.deliveryFee : null,
    distanceKm = restaurant.distance || null,
    isDeliverable = restaurant.isDeliverable !== undefined ? restaurant.isDeliverable : true,
  } = restaurant;

  const brandInitial = name ? name.trim().charAt(0) : "م";

  const specialties =
    cuisine || category
      ? (cuisine || category)
          .split(/[،,]/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 3)
      : [];

  const coverSrc = getFullImageUrl(coverImageUrl);
  const logoSrc = getFullImageUrl(logoUrl);
  const showCover = Boolean(coverSrc) && !coverFailed;
  const showLogo = Boolean(logoSrc) && !logoFailed;

  return (
    <article
      className={`group bg-surface rounded-2xl border border-rule overflow-hidden transition-[border-color,box-shadow,transform] duration-200 hover:border-rule-strong hover:shadow-md flex flex-col ${
        !isDeliverable ? "opacity-80" : ""
      }`}
    >
      {/* ── Cover Banner ── */}
      <Link
        to={`/restaurant/${id}`}
        className="relative block h-40 sm:h-44 w-full overflow-hidden bg-paper-subtle"
        aria-label={`عرض قائمة ${name}`}
      >
        {showCover ? (
          <img
            src={coverSrc}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setCoverFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-paper-subtle via-accent-light/70 to-paper-muted flex items-center justify-center">
            <span className="text-4xl font-bold text-accent/25 select-none">
              {brandInitial}
            </span>
          </div>
        )}

        {/* Subtle top/bottom contrast scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-ink/15 pointer-events-none"
        />

        {/* Top-Right: Deliverability Badge */}
        <div className="absolute top-3 right-3">
          {isDeliverable ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface/92 backdrop-blur text-success border border-success/20 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-success inline-block" />
              توصيل متاح
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface/92 backdrop-blur text-ink-muted border border-rule shadow-2xs">
              خارج النطاق
            </span>
          )}
        </div>

        {/* Top-Left: Rating Glass Pill */}
        <div className="absolute top-3 left-3">
          {rating ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-surface/92 backdrop-blur text-ink border border-rule/80 shadow-2xs tabular-nums">
              <Star
                size={12}
                className="text-amber-500 fill-amber-500 shrink-0"
                aria-hidden="true"
              />
              <span>{Number(rating).toFixed(1)}</span>
              {reviewsCount ? (
                <span className="text-[10px] font-normal text-ink-muted">
                  ({reviewsCount})
                </span>
              ) : null}
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface/92 backdrop-blur text-ink-muted border border-rule/80 shadow-2xs">
              جديد
            </span>
          )}
        </div>
      </Link>

      {/* ── Card Body ── */}
      <div className="px-5 pb-5 pt-0 flex-1 flex flex-col">
        {/* Overlapping Brand Logo + Name */}
        <div className="flex items-end gap-3 -mt-6 mb-3 relative z-10">
          <div className="w-12 h-12 rounded-xl bg-surface border-2 border-surface shadow-sm overflow-hidden shrink-0 ring-1 ring-rule">
            {showLogo ? (
              <img
                src={logoSrc}
                alt={`شعار ${name}`}
                loading="lazy"
                decoding="async"
                onError={() => setLogoFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-accent-light flex items-center justify-center text-accent font-bold text-lg">
                {brandInitial}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 pt-7">
            <h3 className="text-base font-bold text-ink group-hover:text-accent transition-colors line-clamp-1 leading-snug">
              <Link to={`/restaurant/${id}`} className="hover:underline">
                {name}
              </Link>
            </h3>
          </div>
        </div>

        {/* Specialty Pills */}
        {specialties.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap mb-4 min-h-[26px]">
            {specialties.map((item, idx) => (
              <span
                key={idx}
                className="px-2.5 py-0.5 bg-paper rounded-md text-[11px] font-medium text-ink-secondary border border-rule/70"
              >
                {item}
              </span>
            ))}
          </div>
        )}

        {/* Key Metrics Bar & CTA */}
        <div className="pt-3 border-t border-rule mt-auto">
          <div className="flex items-center justify-between py-1 text-xs text-ink-muted gap-2">
            {deliveryTimeMinutes ? (
              <div className="flex items-center gap-1.5">
                <Clock size={13} className="text-ink-faint shrink-0" aria-hidden="true" />
                <span className="tabular-nums font-medium text-ink">
                  {deliveryTimeMinutes} دقيقة
                </span>
              </div>
            ) : (
              <span className="text-[11px] text-ink-faint">تحضير مباشر</span>
            )}

            {deliveryFee !== null ? (
              <div className="flex items-center gap-1.5">
                <Banknote size={13} className="text-ink-faint shrink-0" aria-hidden="true" />
                <span className="tabular-nums font-medium text-ink">
                  {Number(deliveryFee).toFixed(0)} ج.م توصيل
                </span>
              </div>
            ) : (
              <span className="text-[11px] text-ink-faint">حسب العنوان</span>
            )}

            {distanceKm ? (
              <div className="flex items-center gap-1">
                <MapPin size={13} className="text-ink-faint shrink-0" aria-hidden="true" />
                <span className="tabular-nums font-medium text-ink">{distanceKm} كم</span>
              </div>
            ) : null}
          </div>

          <div className="mt-3">
            <Link
              to={`/restaurant/${id}`}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold text-accent bg-accent-light/60 hover:bg-accent hover:text-white border border-accent/20 transition-colors"
            >
              <span>قائمة الوجبات والأسعار</span>
              <ChevronLeft size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
