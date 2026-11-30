ALTER TABLE `orders` ADD `sms_sent` boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE `orders` ADD `sms_sent_at` timestamp;--> statement-breakpoint
ALTER TABLE `orders` ADD `sms_channel` varchar(20);