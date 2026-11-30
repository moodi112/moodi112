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
