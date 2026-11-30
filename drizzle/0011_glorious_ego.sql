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
