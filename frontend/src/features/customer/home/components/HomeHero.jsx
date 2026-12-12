import { Search } from "lucide-react";

const HERO_BANNER_IMAGE =
  "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1600&auto=format&fit=crop&q=85";

const TRENDING_KEYWORDS = ["شاورما", "برجر", "بيتزا", "مشويات", "أكلات مصرية"];

/**
 * HomeHero Component
 * Full-bleed cinematic editorial card with warm directional scrim,
 * clean floating search bar, and translucent keyword pills.
 */
export function HomeHero({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onKeywordClick,
}) {
  return (
    <section className="bg-paper pt-4 pb-6 sm:pt-6 sm:pb-8">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="relative rounded-3xl overflow-hidden border border-rule shadow-md min-h-[330px] md:min-h-[375px] flex items-center bg-ink">
          {/* Background Food Photography */}
          <img
            src={HERO_BANNER_IMAGE}
            alt="وجبات طازجة من مطاعم Flash"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />

          {/* Warm Directional Scrim (RTL: dark on right for text contrast, open on left for food) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-[#1A1816]/92 via-[#1A1816]/75 to-[#1A1816]/25 sm:to-[#1A1816]/20"
          />

          {/* Foreground Content */}
          <div className="relative z-10 w-full max-w-2xl px-5 sm:px-10 py-8 sm:py-10 space-y-5">
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/90 bg-white/12 backdrop-blur-sm border border-white/15 px-3 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block" />
                <span>توصيل مباشر بدقة الموقع على الخريطة</span>
              </p>

              <h1 className="text-2xl sm:text-3xl md:text-[2.35rem] font-bold text-white tracking-tight leading-[1.22]">
                طعامك المفضل،
                <span className="block text-white/90 mt-0.5">
                  من مطاعم منطقتك المختارة
                </span>
              </h1>

              <p className="text-xs sm:text-sm text-white/75 max-w-lg leading-relaxed">
                حدد موقعك بالدبوس واكتشف أقرب المطاعم مع تتبع لحظي لطلبك من المطبخ حتى باب بيتك.
              </p>
            </div>

            {/* Clean Floating Search Bar */}
            <form
              onSubmit={onSearchSubmit}
              className="bg-surface rounded-2xl p-2 shadow-xl border border-white/20 flex items-center gap-2 max-w-xl"
            >
              <div className="flex-1 flex items-center gap-2.5 px-2.5">
                <Search size={18} className="text-ink-faint shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  placeholder="ابحث باسم المطعم أو نوع الوجبة…"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="flex-1 min-w-0 bg-transparent border-0 py-2 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus-visible:shadow-none"
                />
              </div>

              <button
                type="submit"
                className="bg-accent hover:bg-accent-hover text-white text-xs font-bold px-6 py-2.5 rounded-xl transition-colors cursor-pointer shrink-0"
              >
                بحث
              </button>
            </form>

            {/* Translucent Trending Keyword Pills */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] text-white/65 font-medium ml-1">رائج الآن:</span>
              {TRENDING_KEYWORDS.map((keyword) => (
                <button
                  key={keyword}
                  type="button"
                  onClick={() => onKeywordClick(keyword)}
                  className="px-3 py-1 rounded-full text-xs font-medium bg-white/12 hover:bg-white/22 backdrop-blur-sm text-white/95 border border-white/15 transition-colors cursor-pointer"
                >
                  {keyword}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
