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
