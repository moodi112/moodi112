CREATE TABLE `attendees` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`order_item_id` int NOT NULL,
	`event_id` int NOT NULL,
	`tier_id` int NOT NULL,
	`qr_code` varchar(100) NOT NULL,
	`name` varchar(255),
	`email` varchar(320),
	`checked_in` boolean DEFAULT false,
	`checked_in_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attendees_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendees_qr_code_unique` UNIQUE(`qr_code`)
);
--> statement-breakpoint
CREATE TABLE `cms_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(100) NOT NULL,
	`value` json,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cms_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `cms_settings_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `contact_submissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`message` text NOT NULL,
	`status` enum('new','reviewed','replied') NOT NULL DEFAULT 'new',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contact_submissions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(255) NOT NULL,
	`title` varchar(255) NOT NULL,
	`title_ar` varchar(255),
	`tagline` varchar(500),
	`tagline_ar` varchar(500),
	`description` text,
	`description_ar` text,
	`category` varchar(100) NOT NULL DEFAULT 'Music',
	`city` varchar(100) NOT NULL DEFAULT 'Muscat',
	`venue_id` int,
	`venue_name` varchar(255),
	`venue_name_ar` varchar(255),
	`venue_address` varchar(500),
	`venue_lat` decimal(10,7),
	`venue_lng` decimal(10,7),
	`date` timestamp NOT NULL,
	`end_date` timestamp,
	`doors_open` varchar(20),
	`image_url` varchar(500),
	`video_url` varchar(500),
	`gallery_urls` json,
	`artist_lineup` json,
	`schedule` json,
	`what_to_expect` json,
	`dress_code` varchar(255),
	`dress_code_ar` varchar(255),
	`age_policy` varchar(255),
	`age_policy_ar` varchar(255),
	`faqs` json,
	`refund_policy` text,
	`refund_policy_ar` text,
	`organizer_name` varchar(255),
	`organizer_contact` varchar(255),
	`organizer_verified` boolean DEFAULT false,
	`price_from` decimal(10,3) DEFAULT '0',
	`currency` varchar(10) DEFAULT 'OMR',
	`total_capacity` int,
	`tickets_sold` int DEFAULT 0,
	`is_featured` boolean DEFAULT false,
	`is_weekend_pick` boolean DEFAULT false,
	`is_deal` boolean DEFAULT false,
	`deal_label` varchar(100),
	`is_sustainable` boolean DEFAULT false,
	`status` enum('draft','upcoming','live','sold_out','cancelled','past') DEFAULT 'upcoming',
	`language` enum('en','ar','both') DEFAULT 'both',
	`categories` json,
	`tags` json,
	`meta_title` varchar(255),
	`meta_description` varchar(500),
	`avg_rating` decimal(3,1),
	`review_count` int DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `events_id` PRIMARY KEY(`id`),
	CONSTRAINT `events_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `investor_enquiries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`organisation` varchar(255),
	`interest_area` enum('general','partnership','fintech','other') NOT NULL DEFAULT 'general',
	`message` text,
	`status` enum('new','reviewed','replied') NOT NULL DEFAULT 'new',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `investor_enquiries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `login_codes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`code_hash` varchar(64) NOT NULL,
	`attempts` int NOT NULL DEFAULT 0,
	`expires_at` timestamp NOT NULL,
	`consumed_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `login_codes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `media_accreditations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`outlet` varchar(255) NOT NULL,
	`outlet_type` enum('newspaper','magazine','tv','radio','online','podcast','influencer','other') NOT NULL DEFAULT 'online',
	`website` varchar(500),
	`social_handle` varchar(255),
	`coverage_type` enum('review','interview','photography','videography','live_coverage','feature','other') NOT NULL DEFAULT 'review',
	`event_interest` text,
	`message` text,
	`status` enum('pending','approved','declined') NOT NULL DEFAULT 'pending',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `media_accreditations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notification_recipients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`notification_id` int NOT NULL,
	`user_id` int NOT NULL,
	`read_at` timestamp,
	`delivered_at` timestamp DEFAULT (now()),
	CONSTRAINT `notification_recipients_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`message` text NOT NULL,
	`type` enum('info','success','warning','urgent','promotion') NOT NULL DEFAULT 'info',
	`link_url` varchar(500),
	`event_id` int,
	`order_id` int,
	`created_by_admin_id` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`sent_at` timestamp,
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`tier_id` int NOT NULL,
	`tier_name` varchar(100),
	`quantity` int NOT NULL DEFAULT 1,
	`unit_price` decimal(10,3) NOT NULL,
	`subtotal` decimal(10,3) NOT NULL,
	CONSTRAINT `order_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`reference` varchar(20) NOT NULL,
	`event_id` int NOT NULL,
	`user_id` int,
	`guest_name` varchar(255),
	`guest_email` varchar(320),
	`guest_phone` varchar(50),
	`promo_code_id` int,
	`promo_code` varchar(50),
	`subtotal` decimal(10,3) NOT NULL,
	`discount_amount` decimal(10,3) DEFAULT '0',
	`total` decimal(10,3) NOT NULL,
	`currency` varchar(10) DEFAULT 'OMR',
	`status` enum('pending','paid','cancelled','refunded') DEFAULT 'pending',
	`payment_method` varchar(50),
	`payment_reference` varchar(255),
	`utm_source` varchar(100),
	`utm_medium` varchar(100),
	`utm_campaign` varchar(100),
	`utm_content` varchar(100),
	`thawani_session_id` varchar(255),
	`email_sent` boolean DEFAULT false,
	`email_sent_at` timestamp,
	`sms_sent` boolean DEFAULT false,
	`sms_sent_at` timestamp,
	`sms_channel` varchar(20),
	`reminder_enabled` boolean DEFAULT false,
	`schedule_cron_task_uid` varchar(65),
	`reminder_sent_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `orders_reference_unique` UNIQUE(`reference`)
);
--> statement-breakpoint
CREATE TABLE `organizer_enquiries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`phone` varchar(50),
	`company` varchar(255),
	`event_type` enum('nightlife','concerts','family','corporate','sports','cultural','other') NOT NULL DEFAULT 'other',
	`expected_attendees` varchar(50),
	`message` text,
	`status` enum('new','contacted','onboarded','declined') NOT NULL DEFAULT 'new',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `organizer_enquiries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `paypal_orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`paypal_order_id` varchar(64) NOT NULL,
	`status` enum('created','approved','captured','failed','cancelled') NOT NULL DEFAULT 'created',
	`amount` decimal(10,3) NOT NULL,
	`currency` varchar(8) NOT NULL DEFAULT 'USD',
	`capture_id` varchar(64),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`captured_at` timestamp,
	CONSTRAINT `paypal_orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `paypal_orders_paypal_order_id_unique` UNIQUE(`paypal_order_id`)
);
--> statement-breakpoint
CREATE TABLE `promo_codes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`event_id` int,
	`code` varchar(50) NOT NULL,
	`discount_type` enum('percent','fixed') NOT NULL DEFAULT 'percent',
	`discount_value` decimal(10,3) NOT NULL,
	`max_uses` int,
	`used_count` int DEFAULT 0,
	`valid_from` timestamp,
	`valid_until` timestamp,
	`is_active` boolean DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `promo_codes_id` PRIMARY KEY(`id`),
	CONSTRAINT `promo_codes_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `push_broadcasts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`event_id` int,
	`event_title` varchar(255),
	`audience` enum('all','ticket_holders') NOT NULL DEFAULT 'all',
	`title` varchar(255) NOT NULL,
	`body` text NOT NULL,
	`sent_count` int NOT NULL DEFAULT 0,
	`failed_count` int NOT NULL DEFAULT 0,
	`stale_count` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `push_broadcasts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `push_subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`endpoint` varchar(2048) NOT NULL,
	`p256dh` varchar(512) NOT NULL,
	`auth` varchar(256) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `push_subscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sponsor_enquiries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`email` varchar(255) NOT NULL,
	`company` varchar(255) NOT NULL,
	`phone` varchar(50),
	`package_interest` enum('title','gold','silver','bronze','custom') NOT NULL DEFAULT 'gold',
	`budget` varchar(100),
	`target_audience` text,
	`message` text,
	`status` enum('new','contacted','negotiating','signed','declined') NOT NULL DEFAULT 'new',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sponsor_enquiries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ticket_tiers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`event_id` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`name_ar` varchar(100),
	`description` text,
	`description_ar` text,
	`price` decimal(10,3) NOT NULL DEFAULT '0',
	`currency` varchar(10) DEFAULT 'OMR',
	`total_inventory` int NOT NULL DEFAULT 100,
	`sold_count` int DEFAULT 0,
	`max_per_order` int DEFAULT 10,
	`min_per_order` int DEFAULT 1,
	`sale_starts_at` timestamp,
	`sale_ends_at` timestamp,
	`countdown_ends_at` timestamp,
	`selling_fast_threshold` int DEFAULT 20,
	`is_active` boolean DEFAULT true,
	`sort_order` int DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ticket_tiers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
--> statement-breakpoint
CREATE TABLE `venues` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(255) NOT NULL,
	`name` varchar(255) NOT NULL,
	`name_ar` varchar(255),
	`description` text,
	`description_ar` text,
	`city` varchar(100) NOT NULL DEFAULT 'Muscat',
	`address` varchar(500),
	`address_ar` varchar(500),
	`lat` decimal(10,7),
	`lng` decimal(10,7),
	`image_url` varchar(500),
	`capacity` int,
	`amenities` json,
	`parking_info` text,
	`parking_info_ar` text,
	`is_active` boolean DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `venues_id` PRIMARY KEY(`id`),
	CONSTRAINT `venues_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `waitlist_entries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`event_id` int NOT NULL,
	`tier_id` int,
	`email` varchar(255) NOT NULL,
	`name` varchar(255),
	`phone` varchar(32),
	`notified_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `waitlist_entries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `attendees` ADD CONSTRAINT `attendees_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendees` ADD CONSTRAINT `attendees_order_item_id_order_items_id_fk` FOREIGN KEY (`order_item_id`) REFERENCES `order_items`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendees` ADD CONSTRAINT `attendees_event_id_events_id_fk` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendees` ADD CONSTRAINT `attendees_tier_id_ticket_tiers_id_fk` FOREIGN KEY (`tier_id`) REFERENCES `ticket_tiers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `events` ADD CONSTRAINT `events_venue_id_venues_id_fk` FOREIGN KEY (`venue_id`) REFERENCES `venues`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_recipients` ADD CONSTRAINT `notification_recipients_notification_id_notifications_id_fk` FOREIGN KEY (`notification_id`) REFERENCES `notifications`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_recipients` ADD CONSTRAINT `notification_recipients_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_event_id_events_id_fk` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_created_by_admin_id_users_id_fk` FOREIGN KEY (`created_by_admin_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_tier_id_ticket_tiers_id_fk` FOREIGN KEY (`tier_id`) REFERENCES `ticket_tiers`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_event_id_events_id_fk` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_promo_code_id_promo_codes_id_fk` FOREIGN KEY (`promo_code_id`) REFERENCES `promo_codes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `promo_codes` ADD CONSTRAINT `promo_codes_event_id_events_id_fk` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `push_subscriptions` ADD CONSTRAINT `push_subscriptions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ticket_tiers` ADD CONSTRAINT `ticket_tiers_event_id_events_id_fk` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `waitlist_entries` ADD CONSTRAINT `waitlist_entries_event_id_events_id_fk` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `waitlist_entries` ADD CONSTRAINT `waitlist_entries_tier_id_ticket_tiers_id_fk` FOREIGN KEY (`tier_id`) REFERENCES `ticket_tiers`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `login_codes_email_idx` ON `login_codes` (`email`,`created_at`);