CREATE TABLE `access_permissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recordId` int NOT NULL,
	`grantedByUserId` int NOT NULL,
	`grantedToUserId` int NOT NULL,
	`permissionType` enum('read','write','admin') NOT NULL DEFAULT 'read',
	`expiresAt` timestamp,
	`isActive` int DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`revokedAt` timestamp,
	CONSTRAINT `access_permissions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `access_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recordId` int NOT NULL,
	`requestedByUserId` int NOT NULL,
	`requestedToUserId` int NOT NULL,
	`permissionType` enum('read','write','admin') NOT NULL DEFAULT 'read',
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`reason` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`respondedAt` timestamp,
	CONSTRAINT `access_requests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recordId` int,
	`userId` int NOT NULL,
	`action` varchar(64) NOT NULL,
	`actionDetails` text,
	`ipAddress` varchar(45),
	`userAgent` text,
	`status` varchar(32) DEFAULT 'success',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `blockchain_blocks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`blockIndex` int NOT NULL,
	`previousHash` varchar(256),
	`blockHash` varchar(256) NOT NULL,
	`recordIds` text,
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	`nonce` int DEFAULT 0,
	`isVerified` int DEFAULT 1,
	CONSTRAINT `blockchain_blocks_id` PRIMARY KEY(`id`),
	CONSTRAINT `blockchain_blocks_blockIndex_unique` UNIQUE(`blockIndex`),
	CONSTRAINT `blockchain_blocks_blockHash_unique` UNIQUE(`blockHash`)
);
--> statement-breakpoint
CREATE TABLE `healthcare_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recordId` varchar(64) NOT NULL,
	`patientId` varchar(64) NOT NULL,
	`createdByUserId` int NOT NULL,
	`recordType` varchar(64) NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`data` text,
	`blockchainHash` varchar(256),
	`blockIndex` int,
	`isVerified` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `healthcare_records_id` PRIMARY KEY(`id`),
	CONSTRAINT `healthcare_records_recordId_unique` UNIQUE(`recordId`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` varchar(64) NOT NULL,
	`title` text NOT NULL,
	`message` text,
	`relatedRecordId` int,
	`relatedUserId` int,
	`isRead` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`readAt` timestamp,
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
