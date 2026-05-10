CREATE TABLE `customers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`contact` varchar(50),
	`phone` varchar(20),
	`address` text,
	`receivable` bigint NOT NULL DEFAULT 0,
	`remark` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `customers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inventory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`quantity` int NOT NULL DEFAULT 0,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `inventory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inventory_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`changeType` enum('purchase','sale','adjust') NOT NULL,
	`changeQty` int NOT NULL,
	`afterQty` int NOT NULL,
	`refId` int,
	`remark` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `inventory_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`brand` varchar(50) DEFAULT '陈克明',
	`category` varchar(50),
	`spec` varchar(100),
	`unit` varchar(20) DEFAULT '袋',
	`costPrice` bigint NOT NULL DEFAULT 0,
	`salePrice` bigint NOT NULL DEFAULT 0,
	`alertStock` int NOT NULL DEFAULT 10,
	`remark` text,
	`isActive` enum('1','0') NOT NULL DEFAULT '1',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `purchase_order_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` int NOT NULL,
	`productId` int NOT NULL,
	`productName` varchar(100) NOT NULL,
	`spec` varchar(100),
	`unit` varchar(20),
	`quantity` int NOT NULL,
	`unitPrice` bigint NOT NULL,
	`subtotal` bigint NOT NULL,
	CONSTRAINT `purchase_order_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `purchase_orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderNo` varchar(32) NOT NULL,
	`supplierId` int,
	`supplierName` varchar(100),
	`totalAmount` bigint NOT NULL DEFAULT 0,
	`paidAmount` bigint NOT NULL DEFAULT 0,
	`status` enum('pending','completed','cancelled') NOT NULL DEFAULT 'completed',
	`remark` text,
	`orderDate` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `purchase_orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `purchase_orders_orderNo_unique` UNIQUE(`orderNo`)
);
--> statement-breakpoint
CREATE TABLE `sale_order_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` int NOT NULL,
	`productId` int NOT NULL,
	`productName` varchar(100) NOT NULL,
	`spec` varchar(100),
	`unit` varchar(20),
	`quantity` int NOT NULL,
	`unitPrice` bigint NOT NULL,
	`subtotal` bigint NOT NULL,
	`costPrice` bigint NOT NULL DEFAULT 0,
	CONSTRAINT `sale_order_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sale_orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderNo` varchar(32) NOT NULL,
	`customerId` int,
	`customerName` varchar(100),
	`totalAmount` bigint NOT NULL DEFAULT 0,
	`paidAmount` bigint NOT NULL DEFAULT 0,
	`debtAmount` bigint NOT NULL DEFAULT 0,
	`status` enum('pending','completed','cancelled') NOT NULL DEFAULT 'completed',
	`remark` text,
	`orderDate` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sale_orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `sale_orders_orderNo_unique` UNIQUE(`orderNo`)
);
--> statement-breakpoint
CREATE TABLE `suppliers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`contact` varchar(50),
	`phone` varchar(20),
	`address` text,
	`remark` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `suppliers_id` PRIMARY KEY(`id`)
);
