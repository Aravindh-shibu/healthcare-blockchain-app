import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Healthcare Records Table
export const healthcareRecords = mysqlTable("healthcare_records", {
  id: int("id").autoincrement().primaryKey(),
  recordId: varchar("recordId", { length: 64 }).notNull().unique(),
  patientId: varchar("patientId", { length: 64 }).notNull(),
  createdByUserId: int("createdByUserId").notNull(),
  recordType: varchar("recordType", { length: 64 }).notNull(), // "diagnosis", "prescription", "lab_result", etc.
  title: text("title").notNull(),
  description: text("description"),
  data: text("data"), // JSON string of medical data
  blockchainHash: varchar("blockchainHash", { length: 256 }), // SHA-256 hash for blockchain
  blockIndex: int("blockIndex"), // Position in blockchain
  isVerified: int("isVerified").default(0), // 0 = false, 1 = true
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type HealthcareRecord = typeof healthcareRecords.$inferSelect;
export type InsertHealthcareRecord = typeof healthcareRecords.$inferInsert;

// Access Permissions Table
export const accessPermissions = mysqlTable("access_permissions", {
  id: int("id").autoincrement().primaryKey(),
  recordId: int("recordId").notNull(),
  grantedByUserId: int("grantedByUserId").notNull(),
  grantedToUserId: int("grantedToUserId").notNull(),
  permissionType: mysqlEnum("permissionType", ["read", "write", "admin"]).default("read").notNull(),
  expiresAt: timestamp("expiresAt"),
  isActive: int("isActive").default(1), // 0 = revoked, 1 = active
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  revokedAt: timestamp("revokedAt"),
});

export type AccessPermission = typeof accessPermissions.$inferSelect;
export type InsertAccessPermission = typeof accessPermissions.$inferInsert;

// Audit Logs Table
export const auditLogs = mysqlTable("audit_logs", {
  id: int("id").autoincrement().primaryKey(),
  recordId: int("recordId"),
  userId: int("userId").notNull(),
  action: varchar("action", { length: 64 }).notNull(), // "CREATE", "READ", "GRANT_ACCESS", "REVOKE_ACCESS", "UNAUTHORIZED_ACCESS"
  actionDetails: text("actionDetails"), // JSON string with additional context
  ipAddress: varchar("ipAddress", { length: 45 }),
  userAgent: text("userAgent"),
  status: varchar("status", { length: 32 }).default("success"), // "success", "failed", "unauthorized"
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;

// Blockchain Blocks Table (for blockchain simulation)
export const blockchainBlocks = mysqlTable("blockchain_blocks", {
  id: int("id").autoincrement().primaryKey(),
  blockIndex: int("blockIndex").notNull().unique(),
  previousHash: varchar("previousHash", { length: 256 }),
  blockHash: varchar("blockHash", { length: 256 }).notNull().unique(),
  recordIds: text("recordIds"), // JSON array of record IDs in this block
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  nonce: int("nonce").default(0),
  isVerified: int("isVerified").default(1), // 1 = valid, 0 = tampered
});

export type BlockchainBlock = typeof blockchainBlocks.$inferSelect;
export type InsertBlockchainBlock = typeof blockchainBlocks.$inferInsert;

// Access Requests Table (for pending access requests)
export const accessRequests = mysqlTable("access_requests", {
  id: int("id").autoincrement().primaryKey(),
  recordId: int("recordId").notNull(),
  requestedByUserId: int("requestedByUserId").notNull(),
  requestedToUserId: int("requestedToUserId").notNull(),
  permissionType: mysqlEnum("permissionType", ["read", "write", "admin"]).default("read").notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  respondedAt: timestamp("respondedAt"),
});

export type AccessRequest = typeof accessRequests.$inferSelect;
export type InsertAccessRequest = typeof accessRequests.$inferInsert;

// Notifications Table
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  type: varchar("type", { length: 64 }).notNull(), // "access_request", "access_granted", "access_revoked", "record_created"
  title: text("title").notNull(),
  message: text("message"),
  relatedRecordId: int("relatedRecordId"),
  relatedUserId: int("relatedUserId"),
  isRead: int("isRead").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  readAt: timestamp("readAt"),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;