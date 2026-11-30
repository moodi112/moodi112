/**
 * CategoryMultiSelect
 *
 * A colour-coded, searchable, multi-select popover for event categories.
 * Reuses the central CATEGORIES constant so new categories appear automatically.
 * Styled to match the dark admin form design system.
 *
 * Usage:
 *   <CategoryMultiSelect value={selectedSlugs} onChange={setSelectedSlugs} />
 *
 * For single-select (primary category):
 *   <CategoryMultiSelect value={category ? [category] : []} onChange={(v) => setCategory(v[0] ?? "")} max={1} />
 */

import { Check, ChevronsUpDown, X } from "lucide-react";
import { useRef, useState } from "react";
import { CATEGORIES } from "../../../shared/categories";
import { useLanguage } from "../contexts/LanguageContext";

interface CategoryMultiSelectProps {
  /** Array of selected category slugs */
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  className?: string;
  /** Maximum number of selections (default: unlimited) */
  max?: number;
}

export function CategoryMultiSelect({
  value = [],
  onChange,
  placeholder,
  className = "",
  max,
}: CategoryMultiSelectProps) {
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const ph = placeholder ?? (language === "ar" ? "اختر الفئات..." : "Select categories...");

  const selectedCategories = CATEGORIES.filter((cat) => value.includes(cat.slug));

  const filteredCategories = CATEGORIES.filter((cat) => {
    const q = search.toLowerCase();
    return (
      cat.nameEn.toLowerCase().includes(q) ||
      cat.nameAr.includes(search)
    );
  });

  const toggleCategory = (slug: string) => {
    if (value.includes(slug)) {
      onChange(value.filter((s) => s !== slug));
    } else {
      if (max && value.length >= max) {
        // Replace the first selection when max=1 (single-select mode)
        onChange(max === 1 ? [slug] : value);
      } else {
        onChange([...value, slug]);
      }
    }
  };

  const removeCategory = (slug: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    onChange(value.filter((s) => s !== slug));
  };

  // Close on outside click
  const handleBlur = (e: React.FocusEvent) => {
    if (!containerRef.current?.contains(e.relatedTarget as Node)) {
      setOpen(false);
      setSearch("");
    }
  };

  const handleOpen = () => {
    setOpen(true);
    setTimeout(() => searchRef.current?.focus(), 50);
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${className}`}
      onBlur={handleBlur}
    >
      {/* Trigger */}
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : handleOpen())}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={[
          "flex w-full min-h-[42px] items-center justify-between gap-2",
          "rounded-lg border bg-white/5 px-3 py-2 text-left text-sm",
          "transition-colors outline-none",
          open
            ? "border-primary/60 ring-1 ring-primary/30"
            : "border-white/10 hover:border-white/20",
        ].join(" ")}
      >
        <div className="flex flex-wrap gap-1.5 flex-1 min-w-0">
          {selectedCategories.length > 0 ? (
            selectedCategories.map((cat) => {
              const label = language === "ar" ? cat.nameAr : cat.nameEn;
              return (
                <span
                  key={cat.slug}
                  className="flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
                  style={{
                    color: cat.color,
                    backgroundColor: `${cat.color}1A`,
                    border: `1px solid ${cat.color}33`,
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  {label}
                  <button
                    type="button"
                    onClick={(e) => removeCategory(cat.slug, e)}
                    aria-label={`Remove ${label}`}
                    className="ml-0.5 text-current opacity-60 hover:opacity-100 transition-opacity"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              );
            })
          ) : (
            <span className="text-white/40">{ph}</span>
          )}
        </div>
        <ChevronsUpDown className="w-4 h-4 text-white/30 flex-shrink-0" />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label={language === "ar" ? "اختر الفئات" : "Select categories"}
          className={[
            "absolute z-[300] top-full mt-1.5 w-full",
            "bg-[#14141C] border border-white/10 rounded-xl shadow-2xl",
            "overflow-hidden",
          ].join(" ")}
        >
          {/* Search */}
          <div className="p-2 border-b border-white/5">
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={language === "ar" ? "بحث..." : "Search..."}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-white/30 outline-none focus:border-primary/50"
            />
          </div>

          {/* Options */}
          <div className="max-h-[260px] overflow-y-auto py-1">
            {filteredCategories.length === 0 ? (
              <div className="px-4 py-3 text-sm text-white/40 text-center">
                {language === "ar" ? "لا توجد نتائج" : "No categories found"}
              </div>
            ) : (
              filteredCategories.map((cat) => {
                const isSelected = value.includes(cat.slug);
                const label = language === "ar" ? cat.nameAr : cat.nameEn;
                const sublabel = language === "ar" ? cat.nameEn : cat.nameAr;
                return (
                  <div
                    key={cat.slug}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => toggleCategory(cat.slug)}
                    className={[
                      "flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors",
                      isSelected ? "bg-white/8" : "hover:bg-white/5",
                    ].join(" ")}
                  >
                    {/* Colour dot */}
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0 border"
                      style={{
                        backgroundColor: cat.color,
                        borderColor: `${cat.color}80`,
                      }}
                    />
                    {/* Labels */}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-white">{label}</div>
                      <div className="text-xs text-white/35">{sublabel}</div>
                    </div>
                    {/* Checkmark */}
                    {isSelected && (
                      <Check
                        className="w-4 h-4 flex-shrink-0"
                        style={{ color: cat.color }}
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {selectedCategories.length > 0 && (
            <div className="px-3 py-2 border-t border-white/5 flex items-center justify-between">
              <span className="text-xs text-white/30">
                {selectedCategories.length}{" "}
                {language === "ar" ? "محدد" : "selected"}
              </span>
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-xs text-white/40 hover:text-white/70 transition-colors"
              >
                {language === "ar" ? "مسح الكل" : "Clear all"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
