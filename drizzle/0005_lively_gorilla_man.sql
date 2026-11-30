ALTER TABLE `orders` ADD `reminder_enabled` boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE `orders` ADD `schedule_cron_task_uid` varchar(65);