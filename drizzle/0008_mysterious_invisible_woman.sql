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
