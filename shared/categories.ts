export interface Category {
  slug: string;
  nameEn: string;
  nameAr: string;
  color: string;
}

export const CATEGORIES: Category[] = [
  { slug: "Music",                nameEn: "Music",                nameAr: "الموسيقى",                   color: "#9C27B0" },
  { slug: "Nightlife",            nameEn: "Nightlife",            nameAr: "الحياة الليلية",              color: "#FF5722" },
  { slug: "Family",               nameEn: "Family",               nameAr: "العائلة",                    color: "#4CAF50" },
  { slug: "Sports",               nameEn: "Sports",               nameAr: "الرياضة",                    color: "#2196F3" },
  { slug: "Arts",                 nameEn: "Arts",                 nameAr: "الفنون",                     color: "#FF9800" },
  { slug: "Food & Drink",         nameEn: "Food & Drink",         nameAr: "الطعام والشراب",              color: "#E91E63" },
  { slug: "Comedy",               nameEn: "Comedy",               nameAr: "الكوميديا",                  color: "#FFC107" },
  { slug: "Cultural",             nameEn: "Cultural",             nameAr: "ثقافي",                      color: "#3F51B5" },
  { slug: "Festival",             nameEn: "Festival",             nameAr: "مهرجان",                     color: "#00BCD4" },
  { slug: "Corporate",            nameEn: "Corporate",            nameAr: "شركات",                      color: "#607D8B" },
  { slug: "Fintech & Innovation", nameEn: "Fintech & Innovation", nameAr: "التكنولوجيا المالية والابتكار", color: "#008080" },
  { slug: "Cultural Heritage",     nameEn: "Cultural Heritage",     nameAr: "التراث الثقافي",                color: "#A0522D" },
];

export const getCategoryBySlug = (slug: string): Category | undefined =>
  CATEGORIES.find((cat) => cat.slug === slug);

/** Returns the hex colour for a given category slug, or a default grey */
export const getCategoryColor = (slug: string): string =>
  getCategoryBySlug(slug)?.color ?? "#6B7280";
