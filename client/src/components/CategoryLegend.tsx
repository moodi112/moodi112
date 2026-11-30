import { CATEGORIES } from "../../../shared/categories";
import { useLanguage } from "../contexts/LanguageContext";

interface CategoryLegendProps {
  /** Currently selected category value (matches event.category string) */
  selected: string;
  onChange: (category: string) => void;
}

/**
 * Interactive colour-coded category legend / filter.
 * Clicking a chip sets the category filter; clicking the active chip clears it.
 */
export default function CategoryLegend({ selected, onChange }: CategoryLegendProps) {
  const { language } = useLanguage();

  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIES.map((cat) => {
        const isActive = selected === cat.slug;
        const label = language === "ar" ? cat.nameAr : cat.nameEn;
        return (
          <button
            key={cat.slug}
            onClick={() => onChange(isActive ? "" : cat.slug)}
            aria-pressed={isActive}
            title={language === "ar" ? cat.nameEn : cat.nameAr}
            className={[
              "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all",
              "border focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
              isActive
                ? "text-white border-transparent shadow-lg scale-105"
                : "text-white/70 border-white/10 bg-white/5 hover:bg-white/10 hover:text-white",
            ].join(" ")}
            style={
              isActive
                ? { backgroundColor: cat.color, borderColor: cat.color }
                : {}
            }
          >
            {/* Colour dot */}
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: cat.color }}
            />
            {label}
          </button>
        );
      })}
    </div>
  );
}
