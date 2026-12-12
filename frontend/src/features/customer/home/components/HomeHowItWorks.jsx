import { MapPin, Store, CreditCard } from "lucide-react";
import { useLocationState } from "../../../../context/LocationContext";

/**
 * HomeHowItWorks Component
 * Compact, calm editorial 3-step strip aligned to the 1200px page rail,
 * harmonizing with Flash's warm paper & persimmon design system.
 */
export function HomeHowItWorks() {
  const { openLocationModal } = useLocationState();

  const scrollToRestaurants = () => {
    document.getElementById("restaurants-grid-section")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const steps = [
    {
      num: "01",
      title: "حدد موقعك",
      description: "ثبّت موقعك بالدبوس على الخريطة لعرض أقرب المطاعم المتاحة.",
      Icon: MapPin,
      onClick: openLocationModal,
    },
    {
      num: "02",
      title: "اختار مطعمك",
      description: "تصفح القوائم والأسعار الحقيقية واختر وجبتك المفضلة بسهولة.",
      Icon: Store,
      onClick: scrollToRestaurants,
    },
    {
      num: "03",
      title: "ادفع واستلم",
      description: "ادفع بأمان بالبطاقة أو كاش عند الاستلام وتابع طلبك لحظة بلحظة.",
      Icon: CreditCard,
      onClick: null,
    },
  ];

  return (
    <section aria-labelledby="how-it-works-title" className="bg-paper pb-6 sm:pb-8">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="bg-surface border border-rule rounded-2xl p-5 sm:p-6 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-4 mb-4 border-b border-rule/70">
            <h2
              id="how-it-works-title"
              className="text-sm sm:text-base font-bold text-ink"
            >
              في 3 خطوات بسيطة، اطلب واستلم بسرعة البرق
            </h2>
            <span className="text-[11px] text-ink-muted">
              تجربة واضحة من أول ضغطة حتى باب بيتك
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {steps.map(({ num, title, description, Icon, onClick }) => {
              const Wrapper = onClick ? "button" : "div";
              return (
                <Wrapper
                  key={num}
                  type={onClick ? "button" : undefined}
                  onClick={onClick || undefined}
                  className={`flex items-start gap-3.5 p-3 rounded-xl text-right transition-colors ${
                    onClick
                      ? "hover:bg-paper cursor-pointer group"
                      : "bg-paper/40"
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-accent-light text-accent border border-accent/15 flex items-center justify-center shrink-0 group-hover:bg-accent group-hover:text-white transition-colors">
                    <Icon size={19} strokeWidth={2} aria-hidden="true" />
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold text-accent/80">
                        {num}
                      </span>
                      <h3 className="text-xs sm:text-sm font-bold text-ink group-hover:text-accent transition-colors">
                        {title}
                      </h3>
                    </div>
                    <p className="text-xs text-ink-muted leading-relaxed">
                      {description}
                    </p>
                  </div>
                </Wrapper>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
