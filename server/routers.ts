import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import {
  createHealthcareRecord,
  getHealthcareRecord,
  getHealthcareRecordByRecordId,
  getPatientRecords,
  getUserCreatedRecords,
  grantAccess,
  revokeAccess,
  checkAccess,
  getRecordPermissions,
  logAction,
  getAuditLogs,
  getRecordAuditLogs,
  getUserAuditLogs,
  createNotification,
  getUserNotifications,
  markNotificationAsRead,
  createAccessRequest,
  getPendingAccessRequests,
  approveAccessRequest,
  rejectAccessRequest,
  getUserById,
  verifyBlockchainIntegrity,
} from "./db";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ==================== HEALTHCARE RECORDS ====================
  records: router({
    create: protectedProcedure
      .input(z.object({
        patientId: z.string(),
        recordType: z.string(),
        title: z.string(),
        description: z.string().optional(),
        data: z.record(z.string(), z.any()),
      }))
      .mutation(async ({ input, ctx }) => {
        // Only admins can create records (healthcare provider role not defined in schema)
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only admins can create records" });
        }

        const record = await createHealthcareRecord(
          input.patientId,
          ctx.user.id,
          input.recordType,
          input.title,
          input.description || null,
          input.data
        ) as any;

        // Log the action
        await logAction(ctx.user.id, "CREATE_RECORD", record.id, "success", {
          recordId: record.recordId,
          patientId: input.patientId,
        });

        // Create notification for the patient
        await createNotification(
          parseInt(input.patientId),
          "record_created",
          "New Medical Record Created",
          `A new ${input.recordType} record has been created for you.`,
          record.id
        );

        return record;
      }),

    get: protectedProcedure
      .input(z.object({ recordId: z.number() }))
      .query(async ({ input, ctx }) => {
        const record = await getHealthcareRecord(input.recordId);

        if (!record) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Record not found" });
        }

        // Check access permissions
        const isOwner = record.createdByUserId === ctx.user.id;
        const isPatient = parseInt(record.patientId) === ctx.user.id;
        const hasPermission = await checkAccess(input.recordId, ctx.user.id);

        if (!isOwner && !isPatient && !hasPermission && ctx.user.role !== "admin") {
          // Log unauthorized access attempt
          await logAction(ctx.user.id, "UNAUTHORIZED_READ_ATTEMPT", input.recordId, "unauthorized");
          throw new TRPCError({ code: "FORBIDDEN", message: "Access denied" });
        }

        // Log successful access
        await logAction(ctx.user.id, "READ_RECORD", input.recordId, "success");

        return record;
      }),

    list: protectedProcedure
      .input(z.object({
        patientId: z.string().optional(),
        limit: z.number().default(50),
        offset: z.number().default(0),
      }))
      .query(async ({ input, ctx }) => {
        let records = [];

        if (input.patientId) {
          // Only the patient or admin can view their records
          if (parseInt(input.patientId) !== ctx.user.id && ctx.user.role !== "admin") {
            throw new TRPCError({ code: "FORBIDDEN", message: "Access denied" });
          }
          records = await getPatientRecords(input.patientId);
        } else {
          // Get records created by the user
          records = await getUserCreatedRecords(ctx.user.id);
        }

        return records.slice(input.offset, input.offset + input.limit);
      }),

    verify: protectedProcedure
      .input(z.object({ recordId: z.number() }))
      .query(async ({ input, ctx }) => {
        const record = await getHealthcareRecord(input.recordId);

        if (!record || !record.blockchainHash) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Record not found" });
        }

        const isValid = await verifyBlockchainIntegrity(input.recordId, record.blockchainHash);

        return {
          recordId: input.recordId,
          isValid,
          blockchainHash: record.blockchainHash,
          verifiedAt: new Date(),
        };
      }),
  }),

  // ==================== ACCESS PERMISSIONS ====================
  permissions: router({
    grant: protectedProcedure
      .input(z.object({
        recordId: z.number(),
        grantToUserId: z.number(),
        permissionType: z.enum(["read", "write", "admin"]).default("read"),
      }))
      .mutation(async ({ input, ctx }) => {
        const record = await getHealthcareRecord(input.recordId);

        if (!record) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Record not found" });
        }

        // Only the record owner or admin can grant access
        if (record.createdByUserId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only the record owner can grant access" });
        }

        const permission = await grantAccess(
          input.recordId,
          ctx.user.id,
          input.grantToUserId,
          input.permissionType
        );

        // Log the action
        await logAction(ctx.user.id, "GRANT_ACCESS", input.recordId, "success", {
          grantedToUserId: input.grantToUserId,
          permissionType: input.permissionType,
        });

        // Create notification for the user who received access
        const grantedUser = await getUserById(input.grantToUserId);
        if (grantedUser) {
          await createNotification(
            input.grantToUserId,
            "access_granted",
            "Access Granted to Medical Record",
            `You have been granted ${input.permissionType} access to a medical record.`,
            input.recordId,
            ctx.user.id
          );
        }

        return permission;
      }),

    revoke: protectedProcedure
      .input(z.object({
        recordId: z.number(),
        revokeFromUserId: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        const record = await getHealthcareRecord(input.recordId);

        if (!record) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Record not found" });
        }

        // Only the record owner or admin can revoke access
        if (record.createdByUserId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only the record owner can revoke access" });
        }

        await revokeAccess(input.recordId, input.revokeFromUserId);

        // Log the action
        await logAction(ctx.user.id, "REVOKE_ACCESS", input.recordId, "success", {
          revokedFromUserId: input.revokeFromUserId,
        });

        // Create notification for the user who lost access
        const revokedUser = await getUserById(input.revokeFromUserId);
        if (revokedUser) {
          await createNotification(
            input.revokeFromUserId,
            "access_revoked",
            "Access Revoked",
            "Your access to a medical record has been revoked.",
            input.recordId,
            ctx.user.id
          );
        }

        return { success: true };
      }),

    list: protectedProcedure
      .input(z.object({ recordId: z.number() }))
      .query(async ({ input, ctx }) => {
        const record = await getHealthcareRecord(input.recordId);

        if (!record) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Record not found" });
        }

        // Only the record owner or admin can view permissions
        if (record.createdByUserId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Access denied" });
        }

        return await getRecordPermissions(input.recordId);
      }),
  }),

  // ==================== AUDIT LOGS ====================
  auditLogs: router({
    list: protectedProcedure
      .input(z.object({
        limit: z.number().default(100),
        offset: z.number().default(0),
      }))
      .query(async ({ input, ctx }) => {
        // Only admins can view all audit logs
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only admins can view audit logs" });
        }

        return await getAuditLogs(input.limit, input.offset);
      }),

    getRecordLogs: protectedProcedure
      .input(z.object({ recordId: z.number() }))
      .query(async ({ input, ctx }) => {
        const record = await getHealthcareRecord(input.recordId);

        if (!record) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Record not found" });
        }

        // Only the record owner or admin can view record logs
        if (record.createdByUserId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Access denied" });
        }

        return await getRecordAuditLogs(input.recordId);
      }),

    getUserLogs: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input, ctx }) => {
        // Users can only view their own logs, admins can view anyone's
        if (input.userId !== ctx.user.id && ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Access denied" });
        }

        return await getUserAuditLogs(input.userId);
      }),
  }),

  // ==================== NOTIFICATIONS ====================
  notifications: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await getUserNotifications(ctx.user.id);
    }),

    markAsRead: protectedProcedure
      .input(z.object({ notificationId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await markNotificationAsRead(input.notificationId);
        return { success: true };
      }),
  }),

  // ==================== ACCESS REQUESTS ====================
  accessRequests: router({
    create: protectedProcedure
      .input(z.object({
        recordId: z.number(),
        requestedToUserId: z.number(),
        permissionType: z.enum(["read", "write", "admin"]).default("read"),
        reason: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const record = await getHealthcareRecord(input.recordId);

        if (!record) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Record not found" });
        }

        const request = await createAccessRequest(
          input.recordId,
          ctx.user.id,
          input.requestedToUserId,
          input.permissionType,
          input.reason
        );

        // Create notification for the record owner
        const recordOwner = await getUserById(record.createdByUserId);
        if (recordOwner) {
          await createNotification(
            record.createdByUserId,
            "access_request",
            "Access Request Received",
            `A user has requested ${input.permissionType} access to your medical record.`,
            input.recordId,
            ctx.user.id
          );
        }

        return request;
      }),

    getPending: protectedProcedure.query(async ({ ctx }) => {
      return await getPendingAccessRequests(ctx.user.id);
    }),

    approve: protectedProcedure
      .input(z.object({
        requestId: z.number(),
        recordId: z.number(),
        grantedToUserId: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        await approveAccessRequest(input.requestId, input.recordId, input.grantedToUserId, ctx.user.id);

        // Create notification
        await createNotification(
          input.grantedToUserId,
          "access_granted",
          "Access Request Approved",
          "Your access request has been approved.",
          input.recordId,
          ctx.user.id
        );

        return { success: true };
      }),

    reject: protectedProcedure
      .input(z.object({
        requestId: z.number(),
        grantedToUserId: z.number(),
        recordId: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        await rejectAccessRequest(input.requestId);

        // Create notification
        await createNotification(
          input.grantedToUserId,
          "access_rejected",
          "Access Request Rejected",
          "Your access request has been rejected.",
          input.recordId,
          ctx.user.id
        );

        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
