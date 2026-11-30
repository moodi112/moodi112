import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  Minus,
  Plus,
  Save,
  Settings,
  Ticket,
  Wand2,
  XCircle,
} from "lucide-react";
import RichTextEditor from "../../components/RichTextEditor";
import { MapView } from "../../components/Map";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocation, useParams } from "wouter";
import { CategoryMultiSelect } from "../../components/CategoryMultiSelect";
import Navigation from "../../components/Navigation";
import { useLanguage } from "../../contexts/LanguageContext";
import {
  CreateEventSchema,
  UpdateEventSchema,
  type CreateEventInput,
  type UpdateEventInput,
} from "../../../../shared/schemas/event";

// ─── Ticket tier local form shape ─────────────────────────────────────────────
interface TierForm {
  id?: number;
  name: string;
  nameAr: string;
  description: string;
  price: string;
  totalInventory: string;
  maxPerOrder: string;
  sellingFastThreshold: string;
  saleEndsAt: string;
}

const defaultTier = (): TierForm => ({
  name: "",
  nameAr: "",
  description: "",
  price: "0",
  totalInventory: "100",
  maxPerOrder: "10",
  sellingFastThreshold: "20",
  saleEndsAt: "",
});

// ─── Slug helpers ─────────────────────────────────────────────────────────────
function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    // Transliterate common Arabic characters to Latin equivalents
    .replace(/[\u0600-\u06FF]/g, "")
    // Replace spaces and underscores with hyphens
    .replace(/[\s_]+/g, "-")
    // Remove all non-alphanumeric characters except hyphens
    .replace(/[^a-z0-9-]/g, "")
    // Collapse multiple hyphens
    .replace(/-{2,}/g, "-")
    // Strip leading/trailing hyphens
    .replace(/^-+|-+$/g, "");
}

// ─── Inline error helper ───────────────────────────────────────────────────────
function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
      <span aria-hidden>⚠</span> {message}
    </p>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
/** Convert a JS Date or ISO string to "YYYY-MM-DDTHH:mm" for datetime-local inputs */
function toDatetimeLocal(value: Date | string | null | undefined): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return "";
  // Pad to YYYY-MM-DDTHH:mm
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminEventForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id && id !== "new");
  const eventId = isEdit ? Number(id) : undefined;
  const { user } = useAuth();
  const { t, isRTL } = useLanguage();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  // ── Ticket tiers (managed outside RHF) ────────────────────────────────────
  const [tiers, setTiers] = React.useState<TierForm[]>([defaultTier()]);
  const [tierErrors, setTierErrors] = React.useState<Record<number, string>>({});

  const setTierField = (i: number, key: keyof TierForm, value: string) =>
    setTiers((prev) => prev.map((t, idx) => (idx === i ? { ...t, [key]: value } : t)));

  // ── react-hook-form ────────────────────────────────────────────────────────
  const schema = isEdit ? UpdateEventSchema : CreateEventSchema;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateEventInput | UpdateEventInput>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      slug: "",
      title: "",
      titleAr: "",
      tagline: "",
      taglineAr: "",
      description: "",
      descriptionAr: "",
      category: "Music",
      categories: ["Music"],
      city: "Muscat",
      venueName: "",
      venueAddress: "",
      venueLat: undefined,
      venueLng: undefined,
      doorsOpen: "",
      imageUrl: "",
      videoUrl: "",
      organizerName: "",
      organizerContact: "",
      organizerVerified: false,
      totalCapacity: undefined,
      isFeatured: false,
      isWeekendPick: false,
      isDeal: false,
      isSustainable: false,
      dealLabel: "",
      status: "upcoming",
      language: "both",
      agePolicy: "",
      dressCode: "",
      refundPolicy: "",
      galleryUrls: ["", ""],
      artistLineup: [],
      priceFrom: "0",
      currency: "OMR",
    },
  });

  // ── Artist lineup (useFieldArray) ──────────────────────────────────────────
  const {
    fields: artistFields,
    append: appendArtist,
    remove: removeArtist,
  } = useFieldArray({ control, name: "artistLineup" as any });

  // ── Gallery URLs (useFieldArray) ───────────────────────────────────────────
  const {
    fields: galleryFields,
    append: appendGallery,
    remove: removeGallery,
  } = useFieldArray({ control, name: "galleryUrls" as any });

  // ── Watched values ─────────────────────────────────────────────────────────
  const isDeal = watch("isDeal");
  const selectedCategories = (watch("categories") as string[]) ?? ["Music"];
  const watchedSlug = watch("slug" as any) as string;
  const watchedLat = watch("venueLat" as any) as string;
  const watchedLng = watch("venueLng" as any) as string;
  const mapMarkerRef = useRef<any>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const geocoderRef = useRef<google.maps.Geocoder | null>(null);
  const placesSearchRef = useRef<google.maps.places.Autocomplete | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [placeSearchQuery, setPlaceSearchQuery] = useState("");

  // ── Debounced slug uniqueness check ───────────────────────────────────────
  const [debouncedSlug, setDebouncedSlug] = useState("");
  const slugDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const val = (watchedSlug ?? "").trim();
    if (slugDebounceRef.current) clearTimeout(slugDebounceRef.current);
    slugDebounceRef.current = setTimeout(() => setDebouncedSlug(val), 500);
    return () => { if (slugDebounceRef.current) clearTimeout(slugDebounceRef.current); };
  }, [watchedSlug]);

  const { data: slugCheck, isFetching: isCheckingSlug } = trpc.admin.checkSlugAvailable.useQuery(
    { slug: debouncedSlug, excludeId: eventId },
    { enabled: debouncedSlug.length >= 3 }
  );

  // ── Update map marker when lat/lng changes ──────────────────────────────
  useEffect(() => {
    const lat = parseFloat(watchedLat);
    const lng = parseFloat(watchedLng);
    if (!mapInstanceRef.current || isNaN(lat) || isNaN(lng)) return;
    const pos = { lat, lng };
    mapInstanceRef.current.setCenter(pos);
    mapInstanceRef.current.setZoom(15);
    if (mapMarkerRef.current) {
      mapMarkerRef.current.position = pos;
    } else {
      mapMarkerRef.current = new google.maps.marker.AdvancedMarkerElement({
        map: mapInstanceRef.current,
        position: pos,
        title: "Venue location",
      });
    }
  }, [watchedLat, watchedLng]);

  // ── Fetch existing event in edit mode ──────────────────────────────────────
  const { data: existingEvent, isLoading: isLoadingEvent } = trpc.admin.getEvent.useQuery(
    { id: eventId! },
    { enabled: isEdit && !!eventId }
  );

  // ── Populate form when event data arrives ──────────────────────────────────
  useEffect(() => {
    if (!existingEvent) return;

    const ev = existingEvent as any;

    // Populate tiers from fetched data
    if (Array.isArray(ev.tiers) && ev.tiers.length > 0) {
      setTiers(
        ev.tiers.map((tier: any) => ({
          id: tier.id,
          name: tier.name ?? "",
          nameAr: tier.nameAr ?? "",
          description: tier.description ?? "",
          price: String(tier.price ?? "0"),
          totalInventory: String(tier.totalInventory ?? "100"),
          maxPerOrder: String(tier.maxPerOrder ?? "10"),
          sellingFastThreshold: String(tier.sellingFastThreshold ?? "20"),
          saleEndsAt: toDatetimeLocal(tier.saleEndsAt),
        }))
      );
    }

    // Reset the RHF form with mapped values
    reset({
      slug: ev.slug ?? "",
      title: ev.title ?? "",
      titleAr: ev.titleAr ?? "",
      tagline: ev.tagline ?? "",
      taglineAr: ev.taglineAr ?? "",
      description: ev.description ?? "",
      descriptionAr: ev.descriptionAr ?? "",
      category: ev.category ?? "Music",
      categories: Array.isArray(ev.categories) && ev.categories.length > 0
        ? ev.categories
        : [ev.category ?? "Music"],
      city: ev.city ?? "Muscat",
      venueName: ev.venueName ?? "",
      venueAddress: ev.venueAddress ?? "",
      venueLat: ev.venueLat ?? "",
      venueLng: ev.venueLng ?? "",
      date: toDatetimeLocal(ev.date) as any,
      endDate: toDatetimeLocal(ev.endDate) as any,
      doorsOpen: ev.doorsOpen ?? "",
      imageUrl: ev.imageUrl ?? "",
      videoUrl: ev.videoUrl ?? "",
      galleryUrls: Array.isArray(ev.galleryUrls) && ev.galleryUrls.length > 0
        ? ev.galleryUrls
        : ["", ""],
      artistLineup: Array.isArray(ev.artistLineup) ? ev.artistLineup : [],
      organizerName: ev.organizerName ?? "",
      organizerContact: ev.organizerContact ?? "",
      organizerVerified: ev.organizerVerified ?? false,
      totalCapacity: ev.totalCapacity ?? undefined,
      isFeatured: ev.isFeatured ?? false,
      isWeekendPick: ev.isWeekendPick ?? false,
      isDeal: ev.isDeal ?? false,
      dealLabel: ev.dealLabel ?? "",
      isSustainable: ev.isSustainable ?? false,
      status: ev.status ?? "upcoming",
      language: ev.language ?? "both",
      agePolicy: ev.agePolicy ?? "",
      dressCode: ev.dressCode ?? "",
      refundPolicy: ev.refundPolicy ?? "",
      priceFrom: String(ev.priceFrom ?? "0"),
      currency: ev.currency ?? "OMR",
    });
  }, [existingEvent, reset]);

  // ── tRPC mutations ─────────────────────────────────────────────────────────
  const createEvent = trpc.admin.createEvent.useMutation({
    onSuccess: () => {
      toast.success("Event created successfully!");
      utils.admin.listEvents.invalidate();
      navigate("/admin/events");
    },
    onError: (err) => toast.error(err.message),
  });

  const updateEvent = trpc.admin.updateEvent.useMutation({
    onSuccess: () => {
      toast.success("Event updated successfully!");
      utils.admin.listEvents.invalidate();
      utils.admin.getEvent.invalidate({ id: eventId! });
      navigate("/admin/events");
    },
    onError: (err) => toast.error(err.message),
  });

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <Navigation />
        <p className="text-white/50">Access denied</p>
      </div>
    );
  }

  // ── Validate tiers ─────────────────────────────────────────────────────────
  const validateTiers = (): boolean => {
    const newErrors: Record<number, string> = {};
    tiers.forEach((tier, i) => {
      if (!tier.name.trim()) newErrors[i] = "Tier name is required";
      else if (Number(tier.price) < 0) newErrors[i] = "Price cannot be negative";
      else if (Number(tier.totalInventory) < 1) newErrors[i] = "Inventory must be at least 1";
      else if (Number(tier.maxPerOrder) < 1) newErrors[i] = "Max per order must be at least 1";
    });
    setTierErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ── Build tier payload ─────────────────────────────────────────────────────
  const buildTierPayload = () =>
    tiers.map((tier) => ({
      name: tier.name,
      nameAr: tier.nameAr || undefined,
      description: tier.description || undefined,
      price: Number(tier.price),
      totalInventory: Number(tier.totalInventory),
      maxPerOrder: Number(tier.maxPerOrder) || 10,
      sellingFastThreshold: Number(tier.sellingFastThreshold) || 20,
      saleEndsAt: tier.saleEndsAt ? new Date(tier.saleEndsAt) : undefined,
    }));

  // ── Form submit ────────────────────────────────────────────────────────────
  const onValid = (data: CreateEventInput | UpdateEventInput) => {
    if (!validateTiers()) {
      toast.error("Please fix the ticket tier errors before saving.");
      return;
    }

    // Block submission if slug is already taken
    if (slugCheck?.available === false) {
      toast.error("This slug is already in use. Please choose a different slug.");
      return;
    }

    const cleanGallery = ((data.galleryUrls ?? []) as string[]).filter(Boolean);
    const cleanLineup = ((data.artistLineup ?? []) as any[]).filter((a) => a.name?.trim());

    if (isEdit && eventId) {
      updateEvent.mutate({
        id: eventId,
        data: {
          ...data,
          galleryUrls: cleanGallery,
          artistLineup: cleanLineup,
          tiers: buildTierPayload(),
        },
      });
    } else {
      createEvent.mutate({
        ...(data as CreateEventInput),
        galleryUrls: cleanGallery,
        artistLineup: cleanLineup,
        tiers: buildTierPayload(),
      });
    }
  };

  const onInvalid = () => {
    toast.error("Please fix the highlighted errors before saving.");
  };

  // ── Style helpers ──────────────────────────────────────────────────────────
  const inputCls = (hasError?: boolean) =>
    `w-full bg-white/5 border ${hasError ? "border-red-400/60" : "border-white/10"} rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none focus:border-primary/50 transition-all`;
  const labelCls = "text-xs font-semibold text-white/50 block mb-1.5";

  const isPending = createEvent.isPending || updateEvent.isPending || isSubmitting;

  // ── Loading skeleton for edit mode ─────────────────────────────────────────
  if (isEdit && isLoadingEvent) {
    return (
      <div className="min-h-screen bg-[#0B0B0F]">
        <Navigation />
        <div className="container pt-20 pb-16">
          <div className="flex gap-6 mt-6">
            <div className="w-56 shrink-0 hidden lg:block" />
            <div className="flex-1 max-w-3xl space-y-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-[#14141C] rounded-2xl p-6 border border-white/5 animate-pulse">
                  <div className="h-5 w-40 bg-white/10 rounded mb-4" />
                  <div className="grid grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map((j) => (
                      <div key={j} className="h-10 bg-white/5 rounded-xl" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#0B0B0F]">
      <Navigation />
      <div className="container pt-20 pb-16">
        <div className="flex gap-6 mt-6">
          {/* Sidebar */}
          <div className="w-56 shrink-0 hidden lg:block">
            <div className="sticky top-24 bg-[#14141C] rounded-2xl border border-white/5 p-3">
              {[
                { href: "/admin", icon: LayoutDashboard, label: t.admin_dashboard },
                { href: "/admin/events", icon: Calendar, label: t.admin_events },
                { href: "/admin/venues", icon: ExternalLink, label: t.admin_venues },
                { href: "/admin/cms", icon: Settings, label: t.admin_cms },
              ].map(({ href, icon: Icon, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/60 hover:text-white hover:bg-white/5 transition-all"
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex-1 min-w-0 max-w-3xl">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-black text-white">
                {isEdit ? "Edit Event" : t.admin_create_event}
              </h1>
              <button
                type="button"
                onClick={handleSubmit(onValid, onInvalid)}
                disabled={isPending}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 disabled:opacity-60 transition-opacity"
              >
                <Save className="w-4 h-4" />
                {isPending ? "Saving..." : t.admin_save}
              </button>
            </div>

            <div className="space-y-6">
              {/* ── Basic Info ──────────────────────────────────────────── */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <h2 className="font-bold text-white mb-4">📋 Basic Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Slug (URL) *</label>
                    <div className="flex gap-2 items-start">
                      <div className="flex-1">
                        <input
                          {...register("slug")}
                          placeholder="summer-festival-2025"
                          className={inputCls(!!(errors as any).slug || slugCheck?.available === false)}
                        />
                        <FieldError message={(errors as any).slug?.message} />
                        {/* Slug availability indicator */}
                        {debouncedSlug.length >= 3 && !((errors as any).slug) && (
                          <div className="flex items-center gap-1.5 mt-1.5">
                            {isCheckingSlug ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 text-white/30 animate-spin" />
                                <span className="text-xs text-white/30">Checking availability…</span>
                              </>
                            ) : slugCheck?.available === true ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-xs text-emerald-400">Slug is available</span>
                              </>
                            ) : slugCheck?.available === false ? (
                              <>
                                <XCircle className="w-3.5 h-3.5 text-red-400" />
                                <span className="text-xs text-red-400">Slug already taken — choose another</span>
                              </>
                            ) : null}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        title="Auto-generate slug from title"
                        onClick={() => {
                          const title = (watch("title" as any) as string) || "";
                          if (!title.trim()) {
                            toast.error("Enter a title first to generate a slug.");
                            return;
                          }
                          const generated = slugify(title);
                          if (!generated) {
                            toast.error("Could not generate a slug from the current title.");
                            return;
                          }
                          setValue("slug" as any, generated, { shouldValidate: true });
                          toast.success(`Slug set to "${generated}"`);
                        }}
                        className="mt-0 flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/60 hover:text-primary hover:border-primary/40 text-xs font-medium transition-all shrink-0"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Auto</span>
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>
                      Categories{" "}
                      <span className="text-white/30 font-normal">(select up to 3)</span>
                    </label>
                    <CategoryMultiSelect
                      value={selectedCategories}
                      onChange={(vals) => {
                        setValue("categories" as any, vals, { shouldValidate: true });
                        if (vals[0]) setValue("category" as any, vals[0], { shouldValidate: true });
                      }}
                      max={3}
                      placeholder="Select categories..."
                    />
                    <FieldError message={(errors as any).categories?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Title (EN) *</label>
                    <input
                      {...register("title")}
                      placeholder="Summer Music Festival"
                      className={inputCls(!!(errors as any).title)}
                    />
                    <FieldError message={(errors as any).title?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Title (AR)</label>
                    <input
                      dir="rtl"
                      {...register("titleAr" as any)}
                      placeholder="مهرجان الصيف الموسيقي"
                      className={inputCls(!!(errors as any).titleAr)}
                    />
                    <FieldError message={(errors as any).titleAr?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Tagline (EN)</label>
                    <input
                      {...register("tagline" as any)}
                      placeholder="One night. Unforgettable."
                      className={inputCls(!!(errors as any).tagline)}
                    />
                    <FieldError message={(errors as any).tagline?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Tagline (AR)</label>
                    <input
                      dir="rtl"
                      {...register("taglineAr" as any)}
                      placeholder="ليلة واحدة. لا تُنسى."
                      className={inputCls(!!(errors as any).taglineAr)}
                    />
                    <FieldError message={(errors as any).taglineAr?.message} />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelCls}>Description (EN)</label>
                    <RichTextEditor
                      value={watch("description" as any) as string}
                      onChange={(html) => setValue("description" as any, html, { shouldValidate: true })}
                      placeholder="Describe the event in English…"
                      dir="ltr"
                      hasError={!!(errors as any).description}
                    />
                    <FieldError message={(errors as any).description?.message} />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelCls}>Description (AR)</label>
                    <RichTextEditor
                      value={watch("descriptionAr" as any) as string}
                      onChange={(html) => setValue("descriptionAr" as any, html, { shouldValidate: true })}
                      placeholder="صف الفعالية بالعربية…"
                      dir="rtl"
                      hasError={!!(errors as any).descriptionAr}
                    />
                    <FieldError message={(errors as any).descriptionAr?.message} />
                  </div>
                </div>
              </div>

              {/* ── Date & Venue ─────────────────────────────────────────── */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <h2 className="font-bold text-white mb-4">📍 Date & Venue</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Event Date & Time *</label>
                    <input
                      type="datetime-local"
                      {...register("date" as any)}
                      className={inputCls(!!(errors as any).date)}
                    />
                    <FieldError message={(errors as any).date?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>End Date & Time</label>
                    <input
                      type="datetime-local"
                      {...register("endDate" as any)}
                      className={inputCls(!!(errors as any).endDate)}
                    />
                    <FieldError message={(errors as any).endDate?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Doors Open</label>
                    <input
                      type="time"
                      {...register("doorsOpen" as any)}
                      className={inputCls(!!(errors as any).doorsOpen)}
                    />
                    <FieldError message={(errors as any).doorsOpen?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>City</label>
                    <select
                      {...register("city" as any)}
                      className={inputCls(!!(errors as any).city)}
                    >
                      {["Muscat", "Salalah", "Sohar", "Nizwa", "Sur", "Duqm", "Khasab"].map(
                        (c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        )
                      )}
                    </select>
                    <FieldError message={(errors as any).city?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Venue Name</label>
                    <input
                      {...register("venueName" as any)}
                      placeholder="Muscat Grand Hall"
                      className={inputCls(!!(errors as any).venueName)}
                    />
                    <FieldError message={(errors as any).venueName?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Venue Address</label>
                    <input
                      {...register("venueAddress" as any)}
                      placeholder="Al Qurum, Muscat"
                      className={inputCls(!!(errors as any).venueAddress)}
                    />
                    <FieldError message={(errors as any).venueAddress?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Total Capacity</label>
                    <input
                      type="number"
                      {...register("totalCapacity" as any, { valueAsNumber: true })}
                      placeholder="5000"
                      className={inputCls(!!(errors as any).totalCapacity)}
                    />
                    <FieldError message={(errors as any).totalCapacity?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Latitude</label>
                    <input
                      {...register("venueLat" as any)}
                      placeholder="23.5880"
                      className={inputCls(!!(errors as any).venueLat)}
                    />
                    <FieldError message={(errors as any).venueLat?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Longitude</label>
                    <input
                      {...register("venueLng" as any)}
                      placeholder="58.3829"
                      className={inputCls(!!(errors as any).venueLng)}
                    />
                    <FieldError message={(errors as any).venueLng?.message} />
                  </div>
                </div>

                {/* ── Inline map preview (click to reverse-geocode) ──────────── */}
                {(() => {
                  const lat = parseFloat(watchedLat);
                  const lng = parseFloat(watchedLng);
                  const hasCoords = !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0;
                  const defaultCenter = { lat: 23.5880, lng: 58.3829 }; // Muscat

                  const handleMapReady = (map: google.maps.Map) => {
                    mapInstanceRef.current = map;
                    geocoderRef.current = new google.maps.Geocoder();

                    // Set up Places Autocomplete on the search input
                    if (searchInputRef.current && window.google?.maps?.places) {
                      placesSearchRef.current = new google.maps.places.Autocomplete(
                        searchInputRef.current,
                        { types: ["establishment", "geocode"], fields: ["geometry", "name", "formatted_address", "address_components"] }
                      );
                      placesSearchRef.current.addListener("place_changed", () => {
                        const place = placesSearchRef.current!.getPlace();
                        if (!place.geometry?.location) return;
                        const lat = place.geometry.location.lat();
                        const lng = place.geometry.location.lng();
                        const pos = { lat, lng };
                        map.setCenter(pos);
                        map.setZoom(16);
                        setValue("venueLat" as any, lat.toFixed(6));
                        setValue("venueLng" as any, lng.toFixed(6));
                        if (place.formatted_address) setValue("venueAddress" as any, place.formatted_address);
                        if (place.name) setValue("venueName" as any, place.name);
                        const cityComp = place.address_components?.find(
                          (c: google.maps.GeocoderAddressComponent) =>
                            c.types.includes("locality") || c.types.includes("administrative_area_level_1")
                        );
                        if (cityComp) setValue("venueCity" as any, cityComp.long_name);
                        if (mapMarkerRef.current) {
                          mapMarkerRef.current.position = pos;
                        } else {
                          mapMarkerRef.current = new google.maps.marker.AdvancedMarkerElement({ map, position: pos, title: place.name || "Venue" });
                        }
                        setPlaceSearchQuery("");
                      });
                    }

                    // Place initial marker if coords already set
                    if (hasCoords) {
                      mapMarkerRef.current = new google.maps.marker.AdvancedMarkerElement({
                        map,
                        position: { lat, lng },
                        title: "Venue location",
                      });
                    }

                    // Click handler — reverse-geocode and fill lat/lng + address
                    map.addListener("click", async (e: google.maps.MapMouseEvent) => {
                      if (!e.latLng) return;
                      const clickedLat = e.latLng.lat();
                      const clickedLng = e.latLng.lng();

                      // Move / create marker
                      const pos = { lat: clickedLat, lng: clickedLng };
                      if (mapMarkerRef.current) {
                        mapMarkerRef.current.position = pos;
                      } else {
                        mapMarkerRef.current = new google.maps.marker.AdvancedMarkerElement({
                          map,
                          position: pos,
                          title: "Venue location",
                        });
                      }

                      // Fill lat/lng fields immediately
                      setValue("venueLat" as any, clickedLat.toFixed(6));
                      setValue("venueLng" as any, clickedLng.toFixed(6));

                      // Reverse-geocode to get address
                      if (geocoderRef.current) {
                        setIsReverseGeocoding(true);
                        try {
                          const result = await geocoderRef.current.geocode({ location: pos });
                          if (result.results[0]) {
                            const addr = result.results[0].formatted_address;
                            setValue("venueAddress" as any, addr);
                            // Try to extract city from address components
                            const cityComp = result.results[0].address_components.find(
                              (c: google.maps.GeocoderAddressComponent) =>
                                c.types.includes("locality") || c.types.includes("administrative_area_level_1")
                            );
                            if (cityComp) setValue("venueCity" as any, cityComp.long_name);
                          }
                        } catch {
                          // Geocoding failed silently — lat/lng already filled
                        } finally {
                          setIsReverseGeocoding(false);
                        }
                      }
                    });
                  };

                  return (
                    <div className="mt-4">
                      <label className={labelCls}>
                        Venue Map
                        <span className="text-white/40 font-normal ml-2 text-xs">
                          {isReverseGeocoding ? "📍 Detecting address…" : "Click anywhere to pin location"}
                        </span>
                      </label>
                      {/* Places Autocomplete search input */}
                      <div className="relative mb-2">
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={placeSearchQuery}
                          onChange={e => setPlaceSearchQuery(e.target.value)}
                          placeholder="Search for a venue or address…"
                          className="w-full bg-[#0e0e1a] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#00D4FF]/50"
                        />
                      </div>
                    <div
                        className="relative w-full rounded-xl overflow-hidden border border-white/10"
                        style={{ height: 260 }}
                      >
                        <MapView
                          initialCenter={hasCoords ? { lat, lng } : defaultCenter}
                          initialZoom={hasCoords ? 15 : 11}
                          onMapReady={handleMapReady}
                        />
                        {isReverseGeocoding && (
                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center pointer-events-none">
                            <div className="bg-[#1a1a2e] text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-2">
                              <span className="animate-spin">⏳</span> Detecting address…
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* ── Media ────────────────────────────────────────────────── */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <h2 className="font-bold text-white mb-4">🖼️ Media</h2>
                <div className="space-y-3">
                  <div>
                    <label className={labelCls}>Hero Image URL</label>
                    <input
                      {...register("imageUrl" as any)}
                      placeholder="https://..."
                      className={inputCls(!!(errors as any).imageUrl)}
                    />
                    <FieldError message={(errors as any).imageUrl?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Video URL (YouTube embed)</label>
                    <input
                      {...register("videoUrl" as any)}
                      placeholder="https://www.youtube.com/embed/..."
                      className={inputCls(!!(errors as any).videoUrl)}
                    />
                    <FieldError message={(errors as any).videoUrl?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Gallery Image URLs</label>
                    {galleryFields.map((field, i) => (
                      <div key={field.id} className="flex gap-2 mb-2">
                        <input
                          {...register(`galleryUrls.${i}` as any)}
                          placeholder={`Gallery image ${i + 1} URL`}
                          className={inputCls()}
                        />
                        {galleryFields.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeGallery(i)}
                            className="text-red-400/60 hover:text-red-400 transition-colors shrink-0"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => appendGallery("" as any)}
                      className="text-primary text-xs hover:underline"
                    >
                      + Add image
                    </button>
                  </div>
                </div>
              </div>

              {/* ── Flags & Status ───────────────────────────────────────── */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <h2 className="font-bold text-white mb-4">🏷️ Flags & Status</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { key: "isFeatured", label: "⭐ Featured" },
                    { key: "isWeekendPick", label: "📅 Weekend Pick" },
                    { key: "isDeal", label: "🔥 Deal" },
                    { key: "isSustainable", label: "🌿 Eco-Friendly" },
                    { key: "organizerVerified", label: "✅ Verified Organizer" },
                  ].map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        {...register(key as any)}
                        className="w-4 h-4 rounded"
                      />
                      <span className="text-white/70 text-sm">{label}</span>
                    </label>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Status</label>
                    <select
                      {...register("status" as any)}
                      className={inputCls(!!(errors as any).status)}
                    >
                      {["draft", "upcoming", "live", "sold_out", "cancelled", "past"].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <FieldError message={(errors as any).status?.message} />
                  </div>
                  {isDeal && (
                    <div>
                      <label className={labelCls}>Deal Label</label>
                      <input
                        {...register("dealLabel" as any)}
                        placeholder="20% OFF"
                        className={inputCls(!!(errors as any).dealLabel)}
                      />
                      <FieldError message={(errors as any).dealLabel?.message} />
                    </div>
                  )}
                </div>
              </div>

              {/* ── Ticket Tiers ─────────────────────────────────────────── */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-white flex items-center gap-2">
                    <Ticket className="w-4 h-4 text-primary" />
                    Ticket Tiers
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTiers((p) => [...p, defaultTier()])}
                    className="flex items-center gap-1 text-primary text-xs hover:underline"
                  >
                    <Plus className="w-3 h-3" /> Add Tier
                  </button>
                </div>
                <div className="space-y-4">
                  {tiers.map((tier, i) => (
                    <div
                      key={i}
                      className={`bg-white/3 rounded-xl p-4 border ${tierErrors[i] ? "border-red-400/40" : "border-white/5"}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-white/60 text-xs font-semibold">TIER {i + 1}</span>
                        {tiers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setTiers((p) => p.filter((_, j) => j !== i));
                              setTierErrors((prev) => {
                                const next = { ...prev };
                                delete next[i];
                                return next;
                              });
                            }}
                            className="text-red-400/60 hover:text-red-400 transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {tierErrors[i] && (
                        <p className="mb-3 text-xs text-red-400 flex items-center gap-1">
                          <span aria-hidden>⚠</span> {tierErrors[i]}
                        </p>
                      )}
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div>
                          <label className={labelCls}>Name (EN) *</label>
                          <input
                            value={tier.name}
                            onChange={(e) => setTierField(i, "name", e.target.value)}
                            placeholder="General Admission"
                            className={inputCls(!!tierErrors[i] && !tier.name)}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Name (AR)</label>
                          <input
                            dir="rtl"
                            value={tier.nameAr}
                            onChange={(e) => setTierField(i, "nameAr", e.target.value)}
                            placeholder="دخول عام"
                            className={inputCls()}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Price (OMR)</label>
                          <input
                            type="number"
                            step="0.001"
                            value={tier.price}
                            onChange={(e) => setTierField(i, "price", e.target.value)}
                            placeholder="15.000"
                            className={inputCls()}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Total Inventory</label>
                          <input
                            type="number"
                            value={tier.totalInventory}
                            onChange={(e) => setTierField(i, "totalInventory", e.target.value)}
                            placeholder="100"
                            className={inputCls()}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Max Per Order</label>
                          <input
                            type="number"
                            value={tier.maxPerOrder}
                            onChange={(e) => setTierField(i, "maxPerOrder", e.target.value)}
                            placeholder="10"
                            className={inputCls()}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Selling Fast Threshold</label>
                          <input
                            type="number"
                            value={tier.sellingFastThreshold}
                            onChange={(e) =>
                              setTierField(i, "sellingFastThreshold", e.target.value)
                            }
                            placeholder="20"
                            className={inputCls()}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Sale Ends At</label>
                          <input
                            type="datetime-local"
                            value={tier.saleEndsAt}
                            onChange={(e) => setTierField(i, "saleEndsAt", e.target.value)}
                            className={inputCls()}
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className={labelCls}>Description</label>
                          <input
                            value={tier.description}
                            onChange={(e) => setTierField(i, "description", e.target.value)}
                            placeholder="Includes access to main stage"
                            className={inputCls()}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Artist Lineup ─────────────────────────────────────────── */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-white flex items-center gap-2">
                    🎵 Artist Lineup
                  </h2>
                  <button
                    type="button"
                    onClick={() => appendArtist({ name: "", role: "" })}
                    className="flex items-center gap-1 text-primary text-xs hover:underline"
                  >
                    <Plus className="w-3 h-3" /> Add Artist
                  </button>
                </div>
                {artistFields.length === 0 && (
                  <p className="text-white/30 text-sm">
                    No artists added yet. Click "Add Artist" to add performers.
                  </p>
                )}
                <div className="space-y-3">
                  {artistFields.map((field, i) => (
                    <div key={field.id} className="flex gap-3 items-start">
                      <div className="flex-1 grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Name *</label>
                          <input
                            {...register(`artistLineup.${i}.name` as any)}
                            placeholder="DJ Armin van Buuren"
                            className={inputCls(!!(errors as any).artistLineup?.[i]?.name)}
                          />
                          <FieldError
                            message={(errors as any).artistLineup?.[i]?.name?.message}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Role</label>
                          <input
                            {...register(`artistLineup.${i}.role` as any)}
                            placeholder="DJ, Live, Comedian…"
                            className={inputCls()}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeArtist(i)}
                        className="mt-6 text-red-400/60 hover:text-red-400 transition-colors shrink-0"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Organizer ─────────────────────────────────────────────── */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <h2 className="font-bold text-white mb-4">👤 Organizer</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Organizer Name</label>
                    <input
                      {...register("organizerName" as any)}
                      placeholder="Oman Events Co."
                      className={inputCls(!!(errors as any).organizerName)}
                    />
                    <FieldError message={(errors as any).organizerName?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Organizer Contact</label>
                    <input
                      {...register("organizerContact" as any)}
                      placeholder="+968 9XXX XXXX"
                      className={inputCls(!!(errors as any).organizerContact)}
                    />
                    <FieldError message={(errors as any).organizerContact?.message} />
                  </div>
                </div>
              </div>

              {/* ── Policies ──────────────────────────────────────────────── */}
              <div className="bg-[#14141C] rounded-2xl p-6 border border-white/5">
                <h2 className="font-bold text-white mb-4">📜 Policies</h2>
                <div className="space-y-4">
                  <div>
                    <label className={labelCls}>Age Policy</label>
                    <input
                      {...register("agePolicy" as any)}
                      placeholder="18+ only"
                      className={inputCls(!!(errors as any).agePolicy)}
                    />
                    <FieldError message={(errors as any).agePolicy?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Dress Code</label>
                    <input
                      {...register("dressCode" as any)}
                      placeholder="Smart casual"
                      className={inputCls(!!(errors as any).dressCode)}
                    />
                    <FieldError message={(errors as any).dressCode?.message} />
                  </div>
                  <div>
                    <label className={labelCls}>Refund Policy</label>
                    <textarea
                      {...register("refundPolicy" as any)}
                      rows={2}
                      className={`${inputCls(!!(errors as any).refundPolicy)} resize-none`}
                    />
                    <FieldError message={(errors as any).refundPolicy?.message} />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSubmit(onValid, onInvalid)}
                disabled={isPending}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 disabled:opacity-60 transition-opacity"
              >
                <Save className="w-4 h-4" />
                {isPending
                  ? isEdit
                    ? "Updating Event..."
                    : "Creating Event..."
                  : isEdit
                  ? "Update Event"
                  : "Create Event"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
