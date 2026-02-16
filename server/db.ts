import { eq, and, desc, gte, lte, like, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, 
  users, 
  healthcareRecords, 
  HealthcareRecord,
  accessPermissions,
  auditLogs,
  blockchainBlocks,
  accessRequests,
  notifications,
  Notification,
  AuditLog,
  AccessPermission,
  BlockchainBlock,
} from "../drizzle/schema";
import { ENV } from './_core/env';
import crypto from 'crypto';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ==================== USER FUNCTIONS ====================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ==================== BLOCKCHAIN FUNCTIONS ====================

function generateHash(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

export async function createBlockchainRecord(recordData: any): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const recordString = JSON.stringify(recordData);
  const hash = generateHash(recordString);
  
  return hash;
}

export async function verifyBlockchainIntegrity(recordId: number, expectedHash: string): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  const record = await db.select().from(healthcareRecords).where(eq(healthcareRecords.id, recordId)).limit(1);
  
  if (record.length === 0) return false;

  const recordData = {
    id: record[0].id,
    patientId: record[0].patientId,
    title: record[0].title,
    recordType: record[0].recordType,
    data: record[0].data,
    createdAt: record[0].createdAt,
  };

  const calculatedHash = generateHash(JSON.stringify(recordData));
  return calculatedHash === expectedHash;
}

export async function createBlockchainBlock(recordIds: number[]): Promise<BlockchainBlock> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const lastBlock = await db.select().from(blockchainBlocks).orderBy(desc(blockchainBlocks.blockIndex)).limit(1);
  
  const blockIndex = lastBlock.length > 0 ? lastBlock[0].blockIndex + 1 : 0;
  const previousHash = lastBlock.length > 0 ? lastBlock[0].blockHash : "0";
  
  const blockData = {
    index: blockIndex,
    previousHash,
    recordIds,
    timestamp: new Date().toISOString(),
  };

  const blockHash = generateHash(JSON.stringify(blockData));

  const result = await db.insert(blockchainBlocks).values({
    blockIndex,
    previousHash,
    blockHash,
    recordIds: JSON.stringify(recordIds),
    isVerified: 1,
  });

  const newBlock = await db.select().from(blockchainBlocks).where(eq(blockchainBlocks.blockHash, blockHash)).limit(1);
  return newBlock[0];
}

// ==================== HEALTHCARE RECORD FUNCTIONS ====================

export async function createHealthcareRecord(
  patientId: string,
  createdByUserId: number,
  recordType: string,
  title: string,
  description: string | null,
  data: any
): Promise<HealthcareRecord> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const recordId = `REC-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const blockchainHash = generateHash(JSON.stringify({ patientId, title, recordType, data, createdAt: new Date() }));

  const result = await db.insert(healthcareRecords).values({
    recordId,
    patientId,
    createdByUserId,
    recordType,
    title,
    description,
    data: JSON.stringify(data),
    blockchainHash,
    isVerified: 1,
  });

  const newRecord = await db.select().from(healthcareRecords).where(eq(healthcareRecords.recordId, recordId)).limit(1);
  return newRecord[0];
}

export async function getHealthcareRecord(recordId: number): Promise<HealthcareRecord | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(healthcareRecords).where(eq(healthcareRecords.id, recordId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getHealthcareRecordByRecordId(recordId: string): Promise<HealthcareRecord | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(healthcareRecords).where(eq(healthcareRecords.recordId, recordId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getPatientRecords(patientId: string): Promise<HealthcareRecord[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(healthcareRecords)
    .where(eq(healthcareRecords.patientId, patientId))
    .orderBy(desc(healthcareRecords.createdAt));
}

export async function getUserCreatedRecords(userId: number): Promise<HealthcareRecord[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(healthcareRecords)
    .where(eq(healthcareRecords.createdByUserId, userId))
    .orderBy(desc(healthcareRecords.createdAt));
}

// ==================== ACCESS PERMISSION FUNCTIONS ====================

export async function grantAccess(
  recordId: number,
  grantedByUserId: number,
  grantedToUserId: number,
  permissionType: "read" | "write" | "admin" = "read"
): Promise<AccessPermission> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(accessPermissions).values({
    recordId,
    grantedByUserId,
    grantedToUserId,
    permissionType,
    isActive: 1,
  });

  const newPermission = await db.select().from(accessPermissions)
    .where(and(eq(accessPermissions.recordId, recordId), eq(accessPermissions.grantedToUserId, grantedToUserId)))
    .limit(1);
  
  return newPermission[0];
}

export async function revokeAccess(recordId: number, grantedToUserId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(accessPermissions)
    .set({ isActive: 0, revokedAt: new Date() })
    .where(and(eq(accessPermissions.recordId, recordId), eq(accessPermissions.grantedToUserId, grantedToUserId)));
}

export async function checkAccess(recordId: number, userId: number): Promise<AccessPermission | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(accessPermissions)
    .where(and(
      eq(accessPermissions.recordId, recordId),
      eq(accessPermissions.grantedToUserId, userId),
      eq(accessPermissions.isActive, 1)
    ))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

export async function getRecordPermissions(recordId: number): Promise<AccessPermission[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(accessPermissions)
    .where(and(eq(accessPermissions.recordId, recordId), eq(accessPermissions.isActive, 1)))
    .orderBy(desc(accessPermissions.createdAt));
}

// ==================== AUDIT LOG FUNCTIONS ====================

export async function logAction(
  userId: number,
  action: string,
  recordId?: number | null,
  status: string = "success",
  actionDetails?: any
): Promise<AuditLog> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(auditLogs).values({
    userId,
    recordId: recordId || undefined,
    action,
    status,
    actionDetails: actionDetails ? JSON.stringify(actionDetails) : undefined,
  });

  const newLog = await db.select().from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(1);

  return newLog[0];
}

export async function getAuditLogs(limit: number = 100, offset: number = 0): Promise<AuditLog[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit)
    .offset(offset);
}


export async function getRecordAuditLogs(recordId: number): Promise<AuditLog[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(auditLogs)
    .where(eq(auditLogs.recordId, recordId))
    .orderBy(desc(auditLogs.createdAt));
}

export async function getUserAuditLogs(userId: number): Promise<AuditLog[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(auditLogs)
    .where(eq(auditLogs.userId, userId))
    .orderBy(desc(auditLogs.createdAt));
}

// ==================== NOTIFICATION FUNCTIONS ====================

export async function createNotification(
  userId: number,
  type: string,
  title: string,
  message?: string,
  relatedRecordId?: number,
  relatedUserId?: number
): Promise<Notification> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(notifications).values({
    userId,
    type,
    title,
    message,
    relatedRecordId,
    relatedUserId,
    isRead: 0,
  });

  const newNotification = await db.select().from(notifications)
    .orderBy(desc(notifications.createdAt))
    .limit(1);

  return newNotification[0];
}

export async function getUserNotifications(userId: number): Promise<Notification[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt));
}

export async function markNotificationAsRead(notificationId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(notifications)
    .set({ isRead: 1, readAt: new Date() })
    .where(eq(notifications.id, notificationId));
}

// ==================== ACCESS REQUEST FUNCTIONS ====================

export async function createAccessRequest(
  recordId: number,
  requestedByUserId: number,
  requestedToUserId: number,
  permissionType: "read" | "write" | "admin" = "read",
  reason?: string
): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(accessRequests).values({
    recordId,
    requestedByUserId,
    requestedToUserId,
    permissionType,
    reason,
    status: "pending",
  });

  const newRequest = await db.select().from(accessRequests)
    .orderBy(desc(accessRequests.createdAt))
    .limit(1);

  return newRequest[0];
}

export async function getPendingAccessRequests(userId: number): Promise<any[]> {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(accessRequests)
    .where(and(eq(accessRequests.requestedToUserId, userId), eq(accessRequests.status, "pending")))
    .orderBy(desc(accessRequests.createdAt));
}

export async function approveAccessRequest(requestId: number, recordId: number, grantedToUserId: number, grantedByUserId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(accessRequests)
    .set({ status: "approved", respondedAt: new Date() })
    .where(eq(accessRequests.id, requestId));

  // Grant the access
  await grantAccess(recordId, grantedByUserId, grantedToUserId, "read");
}

export async function rejectAccessRequest(requestId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(accessRequests)
    .set({ status: "rejected", respondedAt: new Date() })
    .where(eq(accessRequests.id, requestId));
}
