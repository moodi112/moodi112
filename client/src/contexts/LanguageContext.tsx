import React, { createContext, useContext, useEffect, useState } from "react";

// ─── Translation Interface ────────────────────────────────────────────────────
export interface Translations {
  // Navigation
  nav_home: string;
  nav_events: string;
  nav_venues: string;
  nav_calendar: string;
  nav_vip: string;
  nav_about: string;
  nav_admin: string;
  nav_search_placeholder: string;
  nav_get_tickets: string;
  nav_sign_in: string;
  nav_sign_out: string;

  // Home
  home_hero_badge: string;
  home_hero_title: string;
  home_hero_subtitle: string;
  home_cta_tickets: string;
  home_cta_whatsapp: string;
  home_this_weekend: string;
  home_happening_soon: string;
  home_top_venues: string;
  home_categories: string;
  home_browse_categories: string;
  home_browse_categories_subtitle: string;
  home_deals: string;
  home_social_proof: string;
  home_view_all: string;
  home_trust_secure: string;
  home_trust_secure_desc: string;
  home_trust_instant: string;
  home_trust_instant_desc: string;
  home_trust_verified: string;
  home_trust_verified_desc: string;
  home_trust_whatsapp: string;
  home_trust_whatsapp_desc: string;
  home_no_events: string;
  home_trending: string;
  home_trending_subtitle: string;
  home_for_you: string;
  home_for_you_subtitle: string;
  home_for_you_anon: string;
  home_festivals: string;
  home_festivals_subtitle: string;
  home_this_weekend_city: string;
  home_this_weekend_city_subtitle: string;
  rec_similar: string;
  rec_also_liked: string;
  rec_popular_month: string;
  rec_related_searches: string;
  rec_related_festivals: string;
  rec_related_festivals_subtitle: string;
  rec_filter_based: string;
  rec_filter_based_subtitle: string;
  rec_highlighted_week: string;
  rec_highlighted_week_subtitle: string;
  rec_highlighted_month: string;
  rec_highlighted_month_subtitle: string;
  rec_you_may_like: string;
  rec_you_may_like_subtitle: string;
  // Calendar
  cal_title: string;
  cal_subtitle: string;
  cal_this_week: string;
  cal_this_month: string;
  cal_no_events: string;
  cal_highlighted: string;
  cal_highlighted_subtitle: string;
  cal_filter_date_range: string;
  cal_date_from: string;
  cal_date_to: string;
  cal_date_range_placeholder: string;
  cal_date_range_active: string;
  cal_clear_dates: string;
  cal_apply_dates: string;
  // VIP Access
  vip_title: string;
  vip_subtitle: string;
  vip_badge: string;
  vip_search_placeholder: string;
  vip_trending: string;
  vip_trending_subtitle: string;
  vip_perks_title: string;

  // Events
  events_title: string;
  events_subtitle: string;
  events_filter_date: string;
  events_filter_city: string;
  events_filter_category: string;
  events_filter_price: string;
  events_filter_language: string;
  events_sort: string;
  events_sort_soonest: string;
  events_sort_popular: string;
  events_sort_price_asc: string;
  events_sort_price_desc: string;
  events_date_today: string;
  events_date_weekend: string;
  events_date_month: string;
  events_all_cities: string;
  events_all_categories: string;
  events_results: string;
  events_no_results: string;
  events_clear_filters: string;
  events_load_more: string;

  // Event Detail
  event_get_tickets: string;
  event_whatsapp_reserve: string;
  event_doors_open: string;
  event_venue: string;
  event_directions: string;
  event_about: string;
  event_lineup: string;
  event_schedule: string;
  event_what_to_expect: string;
  event_dress_code: string;
  event_age_policy: string;
  event_faqs: string;
  event_refund_policy: string;
  event_organizer: string;
  event_organizer_verified: string;
  event_share: string;
  event_share_whatsapp: string;
  event_share_instagram: string;
  event_tickets_from: string;
  event_sold_out: string;
  event_selling_fast: string;
  event_limited: string;
  event_capacity: string;
  event_related: string;
  event_gallery: string;
  event_social_proof: string;

  // Ticket Tiers
  tier_early_bird: string;
  tier_regular: string;
  tier_vip: string;
  tier_quantity: string;
  tier_subtotal: string;
  tier_total: string;
  tier_add: string;
  tier_sold_out: string;
  tier_sale_ends: string;
  tier_available: string;

  // Checkout
  checkout_title: string;
  checkout_step1: string;
  checkout_step2: string;
  checkout_name: string;
  checkout_email: string;
  checkout_phone: string;
  checkout_order_summary: string;
  checkout_promo: string;
  checkout_promo_apply: string;
  checkout_promo_applied: string;
  checkout_subtotal: string;
  checkout_service_fee: string;
  checkout_discount: string;
  checkout_total: string;
  checkout_continue: string;
  checkout_pay_now: string;
  checkout_payment_method: string;
  checkout_card: string;
  checkout_apple_pay: string;
  checkout_google_pay: string;
  checkout_secure_note: string;
  checkout_whatsapp_help: string;
  checkout_guest_note: string;

  // Confirmation
  confirm_title: string;
  confirm_subtitle: string;
  confirm_order_ref: string;
  confirm_download_ticket: string;
  confirm_add_calendar: string;
  confirm_add_google: string;
  confirm_add_apple: string;
  confirm_share_whatsapp: string;
  confirm_share_instagram: string;
  confirm_directions: string;
  confirm_email_sent: string;
  confirm_you_may_like: string;
  confirm_qr_instruction: string;

  // Venues
  venues_title: string;
  venues_subtitle: string;
  venues_upcoming: string;
  venues_capacity: string;
  venues_parking: string;
  venues_amenities: string;
  venues_view_map: string;
  venues_no_events: string;

  // About
  about_title: string;
  about_subtitle: string;
  about_contact: string;
  about_email: string;
  about_whatsapp: string;
  about_hours: string;
  about_social: string;
  about_vision_badge: string;
  about_vision_title: string;
  about_vision_subtitle: string;
  about_vision_p1_title: string;
  about_vision_p1_desc: string;
  about_vision_p2_title: string;
  about_vision_p2_desc: string;
  about_vision_p3_title: string;
  about_vision_p3_desc: string;
  about_vision_p4_title: string;
  about_vision_p4_desc: string;
  about_vision_impact_title: string;
  about_vision_eco_label: string;
  about_vision_eco_desc: string;

  // Policies
  policy_refund: string;
  policy_terms: string;
  policy_privacy: string;

  // Admin
  admin_dashboard: string;
  admin_events: string;
  admin_create_event: string;
  admin_edit_event: string;
  admin_venues: string;
  admin_analytics: string;
  admin_attendees: string;
  admin_promos: string;
  admin_cms: string;
  admin_export_csv: string;
  admin_check_in: string;
  admin_save: string;
  admin_cancel: string;
  admin_delete: string;
  admin_confirm_delete: string;
  admin_revenue: string;
  admin_tickets_sold: string;
  admin_conversion: string;
  admin_utm_sources: string;
  admin_top_promos: string;

  // Common
  common_loading: string;
  common_error: string;
  common_retry: string;
  common_back: string;
  common_close: string;
  common_save: string;
  common_cancel: string;
  common_yes: string;
  common_no: string;
  common_free: string;
  common_omr: string;
  common_from: string;
  common_per_ticket: string;
  common_tickets: string;
  common_ticket: string;
  common_date: string;
  common_time: string;
  common_location: string;
  common_price: string;
  common_category: string;
  common_city: string;
  common_search: string;
  common_filter: string;
  common_sort: string;
  common_view_details: string;
  common_see_all: string;
  common_share: string;
  common_copy_link: string;
  common_copied: string;
  common_lang_toggle: string;
  // My Tickets
  my_tickets_title: string;
  my_tickets_subtitle: string;
  my_tickets_empty: string;
  my_tickets_empty_cta: string;
  my_tickets_tab_all: string;
  my_tickets_tab_upcoming: string;
  my_tickets_tab_past: string;
  my_tickets_order_ref: string;
  my_tickets_purchased: string;
  my_tickets_total: string;
  my_tickets_download: string;
  my_tickets_view_event: string;
  my_tickets_add_calendar: string;
  my_tickets_share_wa: string;
  my_tickets_status_paid: string;
  my_tickets_status_pending: string;
  my_tickets_status_cancelled: string;
  my_tickets_status_refunded: string;
  my_tickets_checked_in: string;
  my_tickets_not_checked_in: string;
  my_tickets_attendee: string;
  my_tickets_nav: string;
  my_tickets_reminder_on_label: string;
  my_tickets_reminder_off_label: string;
  my_tickets_reminder_on: string;
  my_tickets_reminder_off: string;
  my_tickets_reminder_error: string;
  // Push notifications
  push_enabled_title: string;
  push_enabled_desc: string;
  push_disabled_title: string;
  push_disabled_desc: string;
  push_error_title: string;
  push_permission_denied: string;
  push_banner_title: string;
  push_banner_desc: string;
  push_enable_label: string;
  push_enable_short: string;
  push_disable_label: string;
  push_active_label: string;
  push_dismiss: string;
  // Investors page
  inv_hero_badge: string;
  inv_hero_title: string;
  inv_hero_subtitle: string;
  inv_hero_cta: string;
  inv_hero_deck: string;
  inv_stats_title: string;
  inv_stat_events: string;
  inv_stat_tickets: string;
  inv_stat_cities: string;
  inv_stat_gmv: string;
  inv_stat_subscribers: string;
  inv_stat_growth: string;
  inv_fintech_title: string;
  inv_fintech_subtitle: string;
  inv_why_title: string;
  inv_why_subtitle: string;
  inv_vision_title: string;
  inv_vision_subtitle: string;
  inv_partners_title: string;
  inv_partners_subtitle: string;
  inv_contact_title: string;
  inv_contact_subtitle: string;
  inv_contact_cta: string;
  nav_investors: string;
  // Investor Enquiry Form
  inv_form_title: string;
  inv_form_subtitle: string;
  inv_form_name: string;
  inv_form_email: string;
  inv_form_organisation: string;
  inv_form_interest: string;
  inv_form_interest_general: string;
  inv_form_interest_partnership: string;
  inv_form_interest_fintech: string;
  inv_form_interest_other: string;
  inv_form_message: string;
  inv_form_submit: string;
  inv_form_submitting: string;
  inv_form_success_title: string;
  inv_form_success_body: string;
  inv_form_error: string;
  // Organizers Page
  nav_organizers: string;
  org_hero_badge: string;
  org_hero_title: string;
  org_hero_subtitle: string;
  org_hero_cta: string;
  org_why_title: string;
  org_why_subtitle: string;
  org_pricing_title: string;
  org_pricing_subtitle: string;
  org_form_title: string;
  org_form_subtitle: string;
  org_form_name: string;
  org_form_email: string;
  org_form_phone: string;
  org_form_company: string;
  org_form_event_type: string;
  org_form_attendees: string;
  org_form_message: string;
  org_form_submit: string;
  org_form_submitting: string;
  org_form_success_title: string;
  org_form_success_body: string;
  org_form_error: string;
  // Ecosystem Pillar Nav
  nav_media: string;
  nav_sponsors: string;
  nav_gcc_network: string;
}

// ─── English Translations ─────────────────────────────────────────────────────
const en: Translations = {
  nav_home: "Home",
  nav_events: "Events",
  nav_venues: "Venues",
  nav_calendar: "Calendar",
  nav_vip: "VIP Access",
  nav_about: "About",
  nav_admin: "Admin",
  nav_search_placeholder: "Search events...",
  nav_get_tickets: "Get Tickets",
  nav_sign_in: "Sign In",
  nav_sign_out: "Sign Out",

  home_hero_badge: "Oman's #1 Event Platform",
  home_hero_title: "Live the Moment.",
  home_hero_subtitle: "Discover the best concerts, festivals, and experiences in Oman. Instant booking, zero hassle.",
  home_cta_tickets: "Get Tickets",
  home_cta_whatsapp: "WhatsApp Reserve",
  home_this_weekend: "This Weekend",
  home_happening_soon: "Happening Soon",
  home_top_venues: "Top Venues",
  home_categories: "Popular Categories",
  home_browse_categories: "Browse by Category",
  home_browse_categories_subtitle: "Find events that match your vibe",
  home_deals: "Deals & Offers",
  home_social_proof: "Memories Made Here",
  home_view_all: "View All",
  home_trust_secure: "Secure Checkout",
  home_trust_secure_desc: "256-bit SSL encryption on every transaction",
  home_trust_instant: "Instant Confirmation",
  home_trust_instant_desc: "QR tickets delivered to your inbox immediately",
  home_trust_verified: "Verified Events",
  home_trust_verified_desc: "Every organizer is vetted and approved",
  home_trust_whatsapp: "WhatsApp Support",
  home_trust_whatsapp_desc: "Real humans, 7 days a week, 9am–11pm",
  home_no_events: "No events this weekend. Check back soon!",
  home_trending: "Trending in Oman Right Now",
  home_trending_subtitle: "The hottest events everyone is talking about",
  home_for_you: "Recommended for You",
  home_for_you_subtitle: "Based on your past events and interests",
  home_for_you_anon: "Sign in to unlock personalised picks",
  home_festivals: "Don't Miss These Festivals",
  home_festivals_subtitle: "Cultural celebrations and Vision 2040 experiences",
  home_this_weekend_city: "This Weekend in Muscat",
  home_this_weekend_city_subtitle: "Hand-picked events happening this Friday–Sunday",
  rec_similar: "Similar Events You'll Love",
  rec_also_liked: "People Who Viewed This Also Liked",
  rec_popular_month: "Popular This Month",
  rec_related_searches: "Related Searches",
  rec_related_festivals: "Related Festivals in Oman",
  rec_related_festivals_subtitle: "More cultural celebrations you'll love",
  rec_filter_based: "Recommended Based on Your Filters",
  rec_filter_based_subtitle: "Events matching your current search",
  rec_highlighted_week: "Highlighted Events This Week",
  rec_highlighted_week_subtitle: "The best of what's happening in the next 7 days",
  rec_highlighted_month: "Highlighted Events This Month",
  rec_highlighted_month_subtitle: "Top picks for the rest of the month",
  rec_you_may_like: "You May Also Like",
  rec_you_may_like_subtitle: "Curated picks based on this event",
  cal_title: "Events Calendar",
  cal_subtitle: "Browse all upcoming events by date",
  cal_this_week: "This Week",
  cal_this_month: "This Month",
  cal_no_events: "No events scheduled. Check back soon!",
  cal_highlighted: "Highlighted Events This Week",
  cal_highlighted_subtitle: "The hottest events in the next 7 days",
  cal_filter_date_range: "Filter by Date Range",
  cal_date_from: "From",
  cal_date_to: "To",
  cal_date_range_placeholder: "Pick a date range",
  cal_date_range_active: "Date range active",
  cal_clear_dates: "Clear Dates",
  cal_apply_dates: "Apply",
  vip_title: "VIP Access",
  vip_subtitle: "Exclusive premium experiences across Oman",
  vip_badge: "EXCLUSIVE",
  vip_search_placeholder: "Search VIP events, artists, venues…",
  vip_trending: "Trending VIP Experiences",
  vip_trending_subtitle: "The most sought-after premium events right now",
  vip_perks_title: "VIP Member Perks",

  events_title: "All Events",
  events_subtitle: "Discover what's happening across Oman",
  events_filter_date: "Date",
  events_filter_city: "City",
  events_filter_category: "Category",
  events_filter_price: "Price",
  events_filter_language: "Language",
  events_sort: "Sort By",
  events_sort_soonest: "Soonest",
  events_sort_popular: "Most Popular",
  events_sort_price_asc: "Price: Low to High",
  events_sort_price_desc: "Price: High to Low",
  events_date_today: "Today",
  events_date_weekend: "This Weekend",
  events_date_month: "This Month",
  events_all_cities: "All Cities",
  events_all_categories: "All Categories",
  events_results: "events found",
  events_no_results: "No events match your filters. Try adjusting your search.",
  events_clear_filters: "Clear Filters",
  events_load_more: "Load More",

  event_get_tickets: "Get Tickets",
  event_whatsapp_reserve: "WhatsApp Reserve",
  event_doors_open: "Doors Open",
  event_venue: "Venue",
  event_directions: "Get Directions",
  event_about: "About This Event",
  event_lineup: "Artist Lineup",
  event_schedule: "Schedule",
  event_what_to_expect: "What to Expect",
  event_dress_code: "Dress Code",
  event_age_policy: "Age Policy",
  event_faqs: "FAQs",
  event_refund_policy: "Refund Policy",
  event_organizer: "Organizer",
  event_organizer_verified: "Verified Organizer",
  event_share: "Share Event",
  event_share_whatsapp: "Share on WhatsApp",
  event_share_instagram: "Share on Instagram",
  event_tickets_from: "Tickets from",
  event_sold_out: "Sold Out",
  event_selling_fast: "Selling Fast",
  event_limited: "Limited",
  event_capacity: "Capacity",
  event_related: "You May Also Like",
  event_gallery: "Gallery",
  event_social_proof: "Past Highlights",

  tier_early_bird: "Early Bird",
  tier_regular: "Regular",
  tier_vip: "VIP",
  tier_quantity: "Qty",
  tier_subtotal: "Subtotal",
  tier_total: "Total",
  tier_add: "Add",
  tier_sold_out: "Sold Out",
  tier_sale_ends: "Sale ends",
  tier_available: "available",

  checkout_title: "Checkout",
  checkout_step1: "Your Details",
  checkout_step2: "Payment",
  checkout_name: "Full Name",
  checkout_email: "Email Address",
  checkout_phone: "Phone Number",
  checkout_order_summary: "Order Summary",
  checkout_promo: "Promo Code",
  checkout_promo_apply: "Apply",
  checkout_promo_applied: "Promo applied!",
  checkout_subtotal: "Subtotal",
  checkout_service_fee: "Service Fee (3%)",
  checkout_discount: "Discount",
  checkout_total: "Total",
  checkout_continue: "Continue to Payment",
  checkout_pay_now: "Pay Now",
  checkout_payment_method: "Payment Method",
  checkout_card: "Credit / Debit Card",
  checkout_apple_pay: "Apple Pay",
  checkout_google_pay: "Google Pay",
  checkout_secure_note: "Your payment is secured with 256-bit SSL encryption",
  checkout_whatsapp_help: "Need help? Chat on WhatsApp",
  checkout_guest_note: "No account needed — checkout as guest",

  confirm_title: "You're In! 🎉",
  confirm_subtitle: "Your tickets are confirmed. Check your email for the receipt.",
  confirm_order_ref: "Order Reference",
  confirm_download_ticket: "Download Ticket",
  confirm_add_calendar: "Add to Calendar",
  confirm_add_google: "Google Calendar",
  confirm_add_apple: "Apple Calendar",
  confirm_share_whatsapp: "Share on WhatsApp",
  confirm_share_instagram: "Share on Instagram",
  confirm_directions: "Get Directions",
  confirm_email_sent: "Receipt sent to",
  confirm_you_may_like: "You May Also Like",
  confirm_qr_instruction: "Show this QR code at the entrance",

  venues_title: "Venues",
  venues_subtitle: "Explore Oman's top event spaces",
  venues_upcoming: "Upcoming Events",
  venues_capacity: "Capacity",
  venues_parking: "Parking",
  venues_amenities: "Amenities",
  venues_view_map: "View on Map",
  venues_no_events: "No upcoming events at this venue",

  about_title: "About Oman Events",
  about_subtitle: "Oman's premier event discovery and ticketing platform",
  about_contact: "Contact Us",
  about_email: "Email",
  about_whatsapp: "WhatsApp",
  about_hours: "Support Hours",
  about_social: "Follow Us",
  about_vision_badge: "Aligned with Oman Vision 2040",
  about_vision_title: "Supporting Oman Vision 2040",
  about_vision_subtitle: "OmanEvents is built to advance Oman's national transformation agenda — connecting people, preserving culture, and powering a diversified digital economy.",
  about_vision_p1_title: "Diversified Economy",
  about_vision_p1_desc: "We reduce reliance on oil by growing the entertainment, tourism, and creative economy sectors through digital ticketing and event discovery.",
  about_vision_p2_title: "Digital Society",
  about_vision_p2_desc: "Our mobile-first, bilingual platform advances Oman's digital transformation by bringing event commerce fully online for all citizens.",
  about_vision_p3_title: "Cultural Identity",
  about_vision_p3_desc: "A dedicated Cultural Heritage category spotlights Omani traditions, heritage festivals, and local arts — preserving identity for future generations.",
  about_vision_p4_title: "Sustainable Environment",
  about_vision_p4_desc: "Eco-Friendly event badges promote environmentally responsible events, supporting Oman's commitment to sustainability and green growth.",
  about_vision_impact_title: "Our Contribution to Vision 2040",
  about_vision_eco_label: "Eco-Friendly Event",
  about_vision_eco_desc: "This event meets Oman Vision 2040 sustainability standards",

  policy_refund: "Refund Policy",
  policy_terms: "Terms & Conditions",
  policy_privacy: "Privacy Policy",

  admin_dashboard: "Dashboard",
  admin_events: "Events",
  admin_create_event: "Create Event",
  admin_edit_event: "Edit Event",
  admin_venues: "Venues",
  admin_analytics: "Analytics",
  admin_attendees: "Attendees",
  admin_promos: "Promo Codes",
  admin_cms: "Homepage CMS",
  admin_export_csv: "Export CSV",
  admin_check_in: "Check In",
  admin_save: "Save",
  admin_cancel: "Cancel",
  admin_delete: "Delete",
  admin_confirm_delete: "Are you sure you want to delete this?",
  admin_revenue: "Revenue",
  admin_tickets_sold: "Tickets Sold",
  admin_conversion: "Conversion Funnel",
  admin_utm_sources: "Traffic Sources",
  admin_top_promos: "Top Promo Codes",

  common_loading: "Loading...",
  common_error: "Something went wrong. Please try again.",
  common_retry: "Retry",
  common_back: "Back",
  common_close: "Close",
  common_save: "Save",
  common_cancel: "Cancel",
  common_yes: "Yes",
  common_no: "No",
  common_free: "Free",
  common_omr: "OMR",
  common_from: "from",
  common_per_ticket: "per ticket",
  common_tickets: "tickets",
  common_ticket: "ticket",
  common_date: "Date",
  common_time: "Time",
  common_location: "Location",
  common_price: "Price",
  common_category: "Category",
  common_city: "City",
  common_search: "Search",
  common_filter: "Filter",
  common_sort: "Sort",
  common_view_details: "View Details",
  common_see_all: "See All",
  common_share: "Share",
  common_copy_link: "Copy Link",
  common_copied: "Copied!",
  common_lang_toggle: "عربي",
  // My Tickets
  my_tickets_title: "My Tickets",
  my_tickets_subtitle: "Your complete order history and QR codes",
  my_tickets_empty: "No tickets yet",
  my_tickets_empty_cta: "Browse Events",
  my_tickets_tab_all: "All Orders",
  my_tickets_tab_upcoming: "Upcoming",
  my_tickets_tab_past: "Past",
  my_tickets_order_ref: "Order Ref",
  my_tickets_purchased: "Purchased",
  my_tickets_total: "Total",
  my_tickets_download: "Download Ticket",
  my_tickets_view_event: "View Event",
  my_tickets_add_calendar: "Add to Calendar",
  my_tickets_share_wa: "Share via WhatsApp",
  my_tickets_status_paid: "Confirmed",
  my_tickets_status_pending: "Pending",
  my_tickets_status_cancelled: "Cancelled",
  my_tickets_status_refunded: "Refunded",
  my_tickets_checked_in: "Checked In",
  my_tickets_not_checked_in: "Not Checked In",
  my_tickets_attendee: "Attendee",
  my_tickets_nav: "My Tickets",
  my_tickets_reminder_on_label: "Reminder On",
  my_tickets_reminder_off_label: "Remind Me",
  my_tickets_reminder_on: "Reminder set! We'll notify you 24h before the event.",
  my_tickets_reminder_off: "Reminder cancelled.",
  my_tickets_reminder_error: "Failed to update reminder. Please try again.",
  // Push notifications
  push_enabled_title: "Push notifications enabled",
  push_enabled_desc: "You'll receive a push notification 24h before your events.",
  push_disabled_title: "Push notifications disabled",
  push_disabled_desc: "You won't receive push notifications for events.",
  push_error_title: "Push notification error",
  push_permission_denied: "Notification permission denied. Please enable it in your browser settings.",
  push_banner_title: "Never miss an event",
  push_banner_desc: "Enable push notifications to get a reminder 24 hours before your event.",
  push_enable_label: "Enable",
  push_enable_short: "Enable push",
  push_disable_label: "Disable push notifications",
  push_active_label: "Push on",
  push_dismiss: "Not now",
  // Investors page
  inv_hero_badge: "Investor Relations",
  inv_hero_title: "Powering Oman's Event Economy",
  inv_hero_subtitle: "OmanEvents is the Sultanate's leading digital ticketing and event discovery platform — built for Vision 2040, powered by Thawani, and growing at the speed of Oman's fintech revolution.",
  inv_hero_cta: "Request Investor Deck",
  inv_hero_deck: "View Pitch Deck",
  inv_stats_title: "Platform at a Glance",
  inv_stat_events: "Events Listed",
  inv_stat_tickets: "Tickets Sold",
  inv_stat_cities: "Cities Covered",
  inv_stat_gmv: "GMV (OMR)",
  inv_stat_subscribers: "Push Subscribers",
  inv_stat_growth: "YoY Growth",
  inv_fintech_title: "Riding Oman's Fintech Wave",
  inv_fintech_subtitle: "Oman's fintech market is expanding at 16% annually, valued at over OMR 1.1 billion. Non-cash transactions surged 703% between 2020–2025. OmanEvents sits at the intersection of digital payments, event commerce, and the national digital economy.",
  inv_why_title: "Why OmanEvents",
  inv_why_subtitle: "A defensible, technology-first platform with deep local roots and a clear path to regional expansion.",
  inv_vision_title: "Aligned with Vision 2040",
  inv_vision_subtitle: "Fintech is a dedicated program within Oman's National Digital Economy Program, targeting a 10× increase in the digital economy's GDP contribution by 2040. OmanEvents contributes through digital ticketing, Thawani-powered payments, bilingual accessibility, and offline-first PWA technology.",
  inv_partners_title: "Partnership Tiers",
  inv_partners_subtitle: "We welcome strategic, technology, and financial partners who share our vision for Oman's digital future.",
  inv_contact_title: "Start a Conversation",
  inv_contact_subtitle: "Interested in partnering, investing, or exploring co-branded experiences? Our team is ready to discuss opportunities.",
  inv_contact_cta: "Contact Investor Relations",
  nav_investors: "Investors",
  // Investor Enquiry Form
  inv_form_title: "Send Us an Enquiry",
  inv_form_subtitle: "Fill in the form below and our investor relations team will respond within 2 business days.",
  inv_form_name: "Full Name",
  inv_form_email: "Email Address",
  inv_form_organisation: "Organisation (optional)",
  inv_form_interest: "Area of Interest",
  inv_form_interest_general: "General Enquiry",
  inv_form_interest_partnership: "Strategic Partnership",
  inv_form_interest_fintech: "Fintech & Innovation",
  inv_form_interest_other: "Other",
  inv_form_message: "Message (optional)",
  inv_form_submit: "Submit Enquiry",
  inv_form_submitting: "Submitting...",
  inv_form_success_title: "Enquiry Received!",
  inv_form_success_body: "Thank you for reaching out. We will get back to you within 2 business days.",
  inv_form_error: "Failed to submit enquiry. Please try again.",
  // Organizers Page
  nav_organizers: "For Organizers",
  org_hero_badge: "Grow Your Events",
  org_hero_title: "Sell Tickets. Build Audiences. Get Paid Fast.",
  org_hero_subtitle: "Oman's leading ticketing platform gives you the tools to sell out your event — with zero upfront cost on your first event.",
  org_hero_cta: "Apply to List Your Event",
  org_why_title: "Why Organizers Choose Us",
  org_why_subtitle: "Built for Oman's event industry — from intimate gatherings to 10,000-seat festivals.",
  org_pricing_title: "Simple, Transparent Pricing",
  org_pricing_subtitle: "No hidden fees. No monthly subscription. Pay only when you sell.",
  org_form_title: "Apply to List Your Event",
  org_form_subtitle: "Tell us about your event and we'll get back to you within 1 business day.",
  org_form_name: "Full Name",
  org_form_email: "Email Address",
  org_form_phone: "Phone Number (optional)",
  org_form_company: "Company / Organisation (optional)",
  org_form_event_type: "Event Type",
  org_form_attendees: "Expected Attendees",
  org_form_message: "Tell us about your event (optional)",
  org_form_submit: "Submit Application",
  org_form_submitting: "Submitting...",
  org_form_success_title: "Application Received!",
  org_form_success_body: "Thank you for your interest. Our team will review your application and contact you within 1 business day.",
  org_form_error: "Failed to submit. Please try again.",
  // Ecosystem Pillar Nav
  nav_media: "Media",
  nav_sponsors: "Sponsors",
  nav_gcc_network: "GCC Network",
};

// ─── Arabic Translations ──────────────────────────────────────────────────────
const ar: Translations = {
  nav_home: "الرئيسية",
  nav_events: "الفعاليات",
  nav_venues: "الأماكن",
  nav_calendar: "التقويم",
  nav_vip: "وصول VIP",
  nav_about: "عننا",
  nav_admin: "الإدارة",
  nav_search_placeholder: "ابحث عن فعاليات...",
  nav_get_tickets: "احجز تذاكر",
  nav_sign_in: "تسجيل الدخول",
  nav_sign_out: "تسجيل الخروج",

  home_hero_badge: "منصة الفعاليات الأولى في عُمان",
  home_hero_title: "عِش اللحظة.",
  home_hero_subtitle: "اكتشف أفضل الحفلات والمهرجانات والتجارب في عُمان. حجز فوري، بدون تعقيدات.",
  home_cta_tickets: "احجز تذاكر",
  home_cta_whatsapp: "احجز عبر واتساب",
  home_this_weekend: "هذا الأسبوع",
  home_happening_soon: "قريباً",
  home_top_venues: "أبرز الأماكن",
  home_categories: "الفئات الشائعة",
  home_browse_categories: "تصفح حسب الفئة",
  home_browse_categories_subtitle: "اعثر على فعاليات تناسب ذوقك",
  home_deals: "عروض وتخفيضات",
  home_social_proof: "ذكريات لا تُنسى",
  home_view_all: "عرض الكل",
  home_trust_secure: "دفع آمن",
  home_trust_secure_desc: "تشفير SSL 256-bit في كل معاملة",
  home_trust_instant: "تأكيد فوري",
  home_trust_instant_desc: "تذاكر QR تصلك فوراً على بريدك",
  home_trust_verified: "فعاليات موثّقة",
  home_trust_verified_desc: "كل منظم تم التحقق منه ومراجعته",
  home_trust_whatsapp: "دعم واتساب",
  home_trust_whatsapp_desc: "فريق حقيقي، 7 أيام، من 9 صباحاً حتى 11 مساءً",
  home_no_events: "لا توجد فعاليات هذا الأسبوع. تابعنا قريباً!",
  home_trending: "الأكثر رواجاً في عُمان الآن",
  home_trending_subtitle: "أبرز الفعاليات التي يتحدث عنها الجميع",
  home_for_you: "مقترح لك",
  home_for_you_subtitle: "بناءً على فعالياتك السابقة واهتماماتك",
  home_for_you_anon: "سجّل دخولك لتحصل على توصيات مخصصة",
  home_festivals: "لا تفوّت هذه المهرجانات",
  home_festivals_subtitle: "احتفالات ثقافية وتجارب رؤية 2040",
  home_this_weekend_city: "هذا الأسبوع في مسقط",
  home_this_weekend_city_subtitle: "فعاليات مختارة من الجمعة إلى الأحد",
  rec_similar: "فعاليات مشابهة ستعجبك",
  rec_also_liked: "من شاهد هذا أعجبه أيضاً",
  rec_popular_month: "الأكثر شعبية هذا الشهر",
  rec_related_searches: "عمليات بحث ذات صلة",
  rec_related_festivals: "مهرجانات ذات صلة في عُمان",
  rec_related_festivals_subtitle: "المزيد من الاحتفالات الثقافية التي ستعجبك",
  rec_filter_based: "موصى به بناءً على فلاترك",
  rec_filter_based_subtitle: "فعاليات تطابق بحثك الحالي",
  rec_highlighted_week: "فعاليات مميزة هذا الأسبوع",
  rec_highlighted_week_subtitle: "أفضل ما يحدث في الأيام السبعة القادمة",
  rec_highlighted_month: "فعاليات مميزة هذا الشهر",
  rec_highlighted_month_subtitle: "أبرز الاختيارات لبقية الشهر",
  rec_you_may_like: "قد يعجبك أيضاً",
  rec_you_may_like_subtitle: "اختيارات مقتطفة بناءً على هذه الفعالية",
  cal_title: "تقويم الفعاليات",
  cal_subtitle: "تصفح جميع الفعاليات القادمة حسب التاريخ",
  cal_this_week: "هذا الأسبوع",
  cal_this_month: "هذا الشهر",
  cal_no_events: "لا توجد فعاليات مجدولة. تحقق لاحقاً!",
  cal_highlighted: "فعاليات مميزة هذا الأسبوع",
  cal_highlighted_subtitle: "أكثر الفعاليات رواجاً في الأيام السبعة القادمة",
  cal_filter_date_range: "تصفية حسب نطاق التاريخ",
  cal_date_from: "من",
  cal_date_to: "إلى",
  cal_date_range_placeholder: "اختر نطاق التاريخ",
  cal_date_range_active: "نطاق التاريخ مفعّل",
  cal_clear_dates: "مسح التواريخ",
  cal_apply_dates: "تطبيق",
  vip_title: "الوصول VIP",
  vip_subtitle: "تجارب فاخرة حصرية في عُمان",
  vip_badge: "حصري",
  vip_search_placeholder: "ابحث عن فعاليات VIP، فنانين، أماكن…",
  vip_trending: "تجارب VIP الرائجة",
  vip_trending_subtitle: "أكثر الفعاليات الفاخرة طلباً الآن",
  vip_perks_title: "مزايا عضوية VIP",

  events_title: "جميع الفعاليات",
  events_subtitle: "اكتشف ما يحدث في عُمان",
  events_filter_date: "التاريخ",
  events_filter_city: "المدينة",
  events_filter_category: "الفئة",
  events_filter_price: "السعر",
  events_filter_language: "اللغة",
  events_sort: "ترتيب حسب",
  events_sort_soonest: "الأقرب",
  events_sort_popular: "الأكثر شعبية",
  events_sort_price_asc: "السعر: من الأقل",
  events_sort_price_desc: "السعر: من الأعلى",
  events_date_today: "اليوم",
  events_date_weekend: "هذا الأسبوع",
  events_date_month: "هذا الشهر",
  events_all_cities: "جميع المدن",
  events_all_categories: "جميع الفئات",
  events_results: "فعالية متاحة",
  events_no_results: "لا توجد فعاليات تطابق البحث. جرّب تعديل الفلاتر.",
  events_clear_filters: "مسح الفلاتر",
  events_load_more: "تحميل المزيد",

  event_get_tickets: "احجز تذاكر",
  event_whatsapp_reserve: "احجز عبر واتساب",
  event_doors_open: "فتح الأبواب",
  event_venue: "المكان",
  event_directions: "الاتجاهات",
  event_about: "عن الفعالية",
  event_lineup: "قائمة الفنانين",
  event_schedule: "البرنامج",
  event_what_to_expect: "ماذا تتوقع",
  event_dress_code: "كود اللباس",
  event_age_policy: "سياسة العمر",
  event_faqs: "الأسئلة الشائعة",
  event_refund_policy: "سياسة الاسترداد",
  event_organizer: "المنظم",
  event_organizer_verified: "منظم موثّق",
  event_share: "مشاركة الفعالية",
  event_share_whatsapp: "مشاركة عبر واتساب",
  event_share_instagram: "مشاركة عبر إنستغرام",
  event_tickets_from: "التذاكر تبدأ من",
  event_sold_out: "نفدت التذاكر",
  event_selling_fast: "تُباع بسرعة",
  event_limited: "محدود",
  event_capacity: "الطاقة الاستيعابية",
  event_related: "قد يعجبك أيضاً",
  event_gallery: "معرض الصور",
  event_social_proof: "أبرز اللحظات",

  tier_early_bird: "الحجز المبكر",
  tier_regular: "عادي",
  tier_vip: "VIP",
  tier_quantity: "الكمية",
  tier_subtotal: "المجموع الفرعي",
  tier_total: "الإجمالي",
  tier_add: "إضافة",
  tier_sold_out: "نفدت",
  tier_sale_ends: "ينتهي البيع",
  tier_available: "متاح",

  checkout_title: "إتمام الحجز",
  checkout_step1: "بياناتك",
  checkout_step2: "الدفع",
  checkout_name: "الاسم الكامل",
  checkout_email: "البريد الإلكتروني",
  checkout_phone: "رقم الهاتف",
  checkout_order_summary: "ملخص الطلب",
  checkout_promo: "كود الخصم",
  checkout_promo_apply: "تطبيق",
  checkout_promo_applied: "تم تطبيق الخصم!",
  checkout_subtotal: "المجموع الفرعي",
  checkout_service_fee: "رسوم الخدمة (3٪)",
  checkout_discount: "الخصم",
  checkout_total: "الإجمالي",
  checkout_continue: "متابعة للدفع",
  checkout_pay_now: "ادفع الآن",
  checkout_payment_method: "طريقة الدفع",
  checkout_card: "بطاقة ائتمان / خصم",
  checkout_apple_pay: "Apple Pay",
  checkout_google_pay: "Google Pay",
  checkout_secure_note: "دفعك مؤمّن بتشفير SSL 256-bit",
  checkout_whatsapp_help: "تحتاج مساعدة؟ تواصل عبر واتساب",
  checkout_guest_note: "لا حاجة لحساب — أكمل الحجز كضيف",

  confirm_title: "تم الحجز! 🎉",
  confirm_subtitle: "تذاكرك مؤكدة. تحقق من بريدك الإلكتروني للإيصال.",
  confirm_order_ref: "رقم الطلب",
  confirm_download_ticket: "تحميل التذكرة",
  confirm_add_calendar: "إضافة للتقويم",
  confirm_add_google: "Google Calendar",
  confirm_add_apple: "Apple Calendar",
  confirm_share_whatsapp: "مشاركة عبر واتساب",
  confirm_share_instagram: "مشاركة عبر إنستغرام",
  confirm_directions: "الاتجاهات",
  confirm_email_sent: "تم إرسال الإيصال إلى",
  confirm_you_may_like: "قد يعجبك أيضاً",
  confirm_qr_instruction: "أظهر هذا الرمز عند المدخل",

  venues_title: "الأماكن",
  venues_subtitle: "استكشف أبرز أماكن الفعاليات في عُمان",
  venues_upcoming: "الفعاليات القادمة",
  venues_capacity: "الطاقة الاستيعابية",
  venues_parking: "المواقف",
  venues_amenities: "المرافق",
  venues_view_map: "عرض على الخريطة",
  venues_no_events: "لا توجد فعاليات قادمة في هذا المكان",

  about_title: "عن Oman Events",
  about_subtitle: "المنصة الرائدة لاكتشاف الفعاليات وحجز التذاكر في عُمان",
  about_contact: "تواصل معنا",
  about_email: "البريد الإلكتروني",
  about_whatsapp: "واتساب",
  about_hours: "ساعات الدعم",
  about_social: "تابعنا",
  about_vision_badge: "متوافق مع رؤية عُمان 2040",
  about_vision_title: "دعم رؤية عُمان 2040",
  about_vision_subtitle: "تم بناء OmanEvents لدفع أجندة التحول الوطني في عُمان — توصيل الناس وصون الثقافة وتعزيز اقتصاد رقمي متنوع.",
  about_vision_p1_title: "التنويع الاقتصادي",
  about_vision_p1_desc: "نقلل الاعتماد على النفط بتنمية قطاعات الترفيه والسياحة والاقتصاد الإبداعي.",
  about_vision_p2_title: "المجتمع الرقمي",
  about_vision_p2_desc: "منصتنا ذات الأولوية للهاتف وثنائية اللغة تدفع التحول الرقمي بإتاحة تجارة الفعاليات بالكامل عبر الإنترنت.",
  about_vision_p3_title: "الهوية الثقافية",
  about_vision_p3_desc: "تسليط الضوء على التراث العُماني والفنون المحلية عبر فئة التراث الثقافي.",
  about_vision_p4_title: "البيئة المستدامة",
  about_vision_p4_desc: "شارات الفعاليات الصديقة للبيئة تدعم التزام عُمان بالاستدامة.",
  about_vision_impact_title: "مساهمتنا في رؤية 2040",
  about_vision_eco_label: "فعالية صديقة للبيئة",
  about_vision_eco_desc: "تستوفي هذه الفعالية معايير الاستدامة لرؤية عُمان 2040",

  policy_refund: "سياسة الاسترداد",
  policy_terms: "الشروط والأحكام",
  policy_privacy: "سياسة الخصوصية",

  admin_dashboard: "لوحة التحكم",
  admin_events: "الفعاليات",
  admin_create_event: "إنشاء فعالية",
  admin_edit_event: "تعديل الفعالية",
  admin_venues: "الأماكن",
  admin_analytics: "التحليلات",
  admin_attendees: "الحضور",
  admin_promos: "أكواد الخصم",
  admin_cms: "إدارة الصفحة الرئيسية",
  admin_export_csv: "تصدير CSV",
  admin_check_in: "تسجيل الحضور",
  admin_save: "حفظ",
  admin_cancel: "إلغاء",
  admin_delete: "حذف",
  admin_confirm_delete: "هل أنت متأكد من الحذف؟",
  admin_revenue: "الإيرادات",
  admin_tickets_sold: "التذاكر المباعة",
  admin_conversion: "مسار التحويل",
  admin_utm_sources: "مصادر الزيارات",
  admin_top_promos: "أفضل أكواد الخصم",

  common_loading: "جارٍ التحميل...",
  common_error: "حدث خطأ. يرجى المحاولة مجدداً.",
  common_retry: "إعادة المحاولة",
  common_back: "رجوع",
  common_close: "إغلاق",
  common_save: "حفظ",
  common_cancel: "إلغاء",
  common_yes: "نعم",
  common_no: "لا",
  common_free: "مجاني",
  common_omr: "ر.ع",
  common_from: "من",
  common_per_ticket: "للتذكرة",
  common_tickets: "تذاكر",
  common_ticket: "تذكرة",
  common_date: "التاريخ",
  common_time: "الوقت",
  common_location: "الموقع",
  common_price: "السعر",
  common_category: "الفئة",
  common_city: "المدينة",
  common_search: "بحث",
  common_filter: "تصفية",
  common_sort: "ترتيب",
  common_view_details: "عرض التفاصيل",
  common_see_all: "عرض الكل",
  common_share: "مشاركة",
  common_copy_link: "نسخ الرابط",
  common_copied: "تم النسخ!",
  common_lang_toggle: "EN",
  // My Tickets
  my_tickets_title: "تذاكري",
  my_tickets_subtitle: "سجل طلباتك الكامل ورموز QR",
  my_tickets_empty: "لا توجد تذاكر بعد",
  my_tickets_empty_cta: "تصفح الفعاليات",
  my_tickets_tab_all: "جميع الطلبات",
  my_tickets_tab_upcoming: "القادمة",
  my_tickets_tab_past: "السابقة",
  my_tickets_order_ref: "رقم الطلب",
  my_tickets_purchased: "تاريخ الشراء",
  my_tickets_total: "الإجمالي",
  my_tickets_download: "تحميل التذكرة",
  my_tickets_view_event: "عرض الفعالية",
  my_tickets_add_calendar: "إضافة للتقويم",
  my_tickets_share_wa: "مشاركة عبر واتساب",
  my_tickets_status_paid: "مؤكد",
  my_tickets_status_pending: "قيد الانتظار",
  my_tickets_status_cancelled: "ملغي",
  my_tickets_status_refunded: "مسترد",
  my_tickets_checked_in: "تم التسجيل",
  my_tickets_not_checked_in: "لم يتم التسجيل",
  my_tickets_attendee: "حامل التذكرة",
  my_tickets_nav: "تذاكري",
  my_tickets_reminder_on_label: "التذكير مفعّل",
  my_tickets_reminder_off_label: "ذكّرني",
  my_tickets_reminder_on: "تم تعيين التذكير! سنخطرك قبل 24 ساعة من الفعالية.",
  my_tickets_reminder_off: "تم إلغاء التذكير.",
  my_tickets_reminder_error: "تعذّر تحديث التذكير. حاول مرة أخرى.",
  // Push notifications
  push_enabled_title: "تم تفعيل الإشعارات",
  push_enabled_desc: "ستتلقى إشعارًا قبل 24 ساعة من فعالياتك.",
  push_disabled_title: "تم إيقاف الإشعارات",
  push_disabled_desc: "لن تتلقى إشعارات للفعاليات.",
  push_error_title: "خطأ في الإشعارات",
  push_permission_denied: "تم رفض إذن الإشعارات. يرجى تفعيله في إعدادات المتصفح.",
  push_banner_title: "لا تفوّت أي فعالية",
  push_banner_desc: "فعّل الإشعارات لتتلقى تذكيرًا قبل 24 ساعة من فعاليتك.",
  push_enable_label: "تفعيل",
  push_enable_short: "تفعيل الإشعارات",
  push_disable_label: "إيقاف الإشعارات",
  push_active_label: "الإشعارات مفعّلة",
  push_dismiss: "ليس الآن",
  // Investors page
  inv_hero_badge: "علاقات المستثمرين",
  inv_hero_title: "نُحرّك اقتصاد الفعاليات في عُمان",
  inv_hero_subtitle: "OmanEvents هي المنصة الرائدة في السلطنة لبيع التذاكر الرقمية واكتشاف الفعاليات — مبنية لرؤية 2040، مدعومة بثواني، وتنمو بسرعة ثورة التكنولوجيا المالية في عُمان.",
  inv_hero_cta: "طلب ملف المستثمر",
  inv_hero_deck: "عرض الملف التقديمي",
  inv_stats_title: "المنصة في لمحة",
  inv_stat_events: "فعالية مدرجة",
  inv_stat_tickets: "تذكرة مباعة",
  inv_stat_cities: "مدينة مشمولة",
  inv_stat_gmv: "حجم المعاملات (ر.ع)",
  inv_stat_subscribers: "مشترك في الإشعارات",
  inv_stat_growth: "نمو سنوي",
  inv_fintech_title: "ركوب موجة التكنولوجيا المالية العُمانية",
  inv_fintech_subtitle: "يتوسع سوق التكنولوجيا المالية في عُمان بنسبة 16% سنوياً، بقيمة تتجاوز 1.1 مليار ريال عُماني. ارتفعت المعاملات غير النقدية بنسبة 703% بين 2020-2025. تقع OmanEvents عند تقاطع المدفوعات الرقمية وتجارة الفعاليات والاقتصاد الرقمي الوطني.",
  inv_why_title: "لماذا OmanEvents",
  inv_why_subtitle: "منصة تقنية متميزة بجذور محلية عميقة ومسار واضح للتوسع الإقليمي.",
  inv_vision_title: "متوافقة مع رؤية 2040",
  inv_vision_subtitle: "التكنولوجيا المالية برنامج متخصص ضمن برنامج الاقتصاد الرقمي الوطني في عُمان، يستهدف مضاعفة مساهمة الاقتصاد الرقمي في الناتج المحلي 10 مرات بحلول 2040. تساهم OmanEvents من خلال التذاكر الرقمية والمدفوعات عبر ثواني وإمكانية الوصول ثنائي اللغة وتقنية PWA.",
  inv_partners_title: "مستويات الشراكة",
  inv_partners_subtitle: "نرحب بالشركاء الاستراتيجيين والتقنيين والماليين الذين يشاركوننا رؤيتنا للمستقبل الرقمي لعُمان.",
  inv_contact_title: "ابدأ محادثة",
  inv_contact_subtitle: "هل تهتم بالشراكة أو الاستثمار أو استكشاف تجارب مشتركة؟ فريقنا مستعد لمناقشة الفرص.",
  inv_contact_cta: "تواصل مع علاقات المستثمرين",
  nav_investors: "المستثمرون",
  // Investor Enquiry Form
  inv_form_title: "أرسل لنا استفساراً",
  inv_form_subtitle: "املأ النموذج أدناه وسيرد عليك فريق علاقات المستثمرين خلال يومي عمل اثنين.",
  inv_form_name: "الاسم الكامل",
  inv_form_email: "عنوان البريد الإلكتروني",
  inv_form_organisation: "المؤسسة (اختياري)",
  inv_form_interest: "مجال الاهتمام",
  inv_form_interest_general: "استفسار عام",
  inv_form_interest_partnership: "شراكة استراتيجية",
  inv_form_interest_fintech: "التقنية المالية والابتكار",
  inv_form_interest_other: "أخرى",
  inv_form_message: "الرسالة (اختياري)",
  inv_form_submit: "إرسال الاستفسار",
  inv_form_submitting: "جاري الإرسال...",
  inv_form_success_title: "تم استلام الاستفسار!",
  inv_form_success_body: "شكراً لتواصلك. سنعود إليك خلال يومي عمل اثنين.",
  inv_form_error: "فشل إرسال الاستفسار. يرجى المحاولة مرة أخرى.",
  // Organizers Page
  nav_organizers: "للمنظمين",
  org_hero_badge: "نمّ فعالياتك",
  org_hero_title: "بع التذاكر. ابنِ جمهورك. استلم مدفوعاتك بسرعة.",
  org_hero_subtitle: "المنصة الرائدة للتذاكر في عُمان تمنحك الأدوات لبيع فعاليتك بالكامل — بدون تكلفة مسبقة لأول فعالية.",
  org_hero_cta: "تقدم لإدراج فعاليتك",
  org_why_title: "لماذا يختارنا المنظمون",
  org_why_subtitle: "مصمم لصناعة الفعاليات في عُمان — من التجمعات الصغيرة إلى المهرجانات الكبيرة.",
  org_pricing_title: "أسعار بسيطة وشفافة",
  org_pricing_subtitle: "لا رسوم خفية. لا اشتراك شهري. ادفع فقط عند البيع.",
  org_form_title: "تقدم لإدراج فعاليتك",
  org_form_subtitle: "أخبرنا عن فعاليتك وسنتواصل معك خلال يوم عمل واحد.",
  org_form_name: "الاسم الكامل",
  org_form_email: "عنوان البريد الإلكتروني",
  org_form_phone: "رقم الهاتف (اختياري)",
  org_form_company: "الشركة / المؤسسة (اختياري)",
  org_form_event_type: "نوع الفعالية",
  org_form_attendees: "عدد الحضور المتوقع",
  org_form_message: "أخبرنا عن فعاليتك (اختياري)",
  org_form_submit: "إرسال الطلب",
  org_form_submitting: "جاري الإرسال...",
  org_form_success_title: "تم استلام الطلب!",
  org_form_success_body: "شكراً لاهتمامك. سيراجع فريقنا طلبك ويتواصل معك خلال يوم عمل واحد.",
  org_form_error: "فشل الإرسال. يرجى المحاولة مرة أخرى.",
  // Ecosystem Pillar Nav
  nav_media: "الإعلام",
  nav_sponsors: "الرعاة",
  nav_gcc_network: "شبكة الخليج",
};

// ─── Context ──────────────────────────────────────────────────────────────────
interface LanguageContextType {
  language: "en" | "ar";
  setLanguage: (lang: "en" | "ar") => void;
  t: Translations;
  isRTL: boolean;
}

const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  setLanguage: () => {},
  t: en,
  isRTL: false,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<"en" | "ar">(() => {
    const stored = localStorage.getItem("oe_lang");
    return (stored === "ar" ? "ar" : "en") as "en" | "ar";
  });

  const isRTL = language === "ar";

  const setLanguage = (lang: "en" | "ar") => {
    setLanguageState(lang);
    localStorage.setItem("oe_lang", lang);
  };

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
    if (isRTL) {
      document.body.style.fontFamily = "'Noto Kufi Arabic', 'Noto Sans Arabic', system-ui, sans-serif";
    } else {
      document.body.style.fontFamily = "'Inter', system-ui, sans-serif";
    }
  }, [language, isRTL]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: language === "ar" ? ar : en, isRTL }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
