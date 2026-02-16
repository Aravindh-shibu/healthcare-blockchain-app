import { getDb } from "./db";
import { users, healthcareRecords, accessPermissions, auditLogs } from "../drizzle/schema";
import { generateHash } from "./blockchain";

/**
 * Seed Demo Data
 * 
 * This script populates the database with sample healthcare records,
 * users, and permissions for demonstration purposes.
 */

async function seedDemoData() {
  const db = await getDb();
  if (!db) {
    console.error("Database not available");
    process.exit(1);
  }

  console.log("🌱 Seeding demo data...");

  try {
    // Create demo users
    console.log("📝 Creating demo users...");
    
    const demoUsers = [
      {
        openId: "demo-admin-001",
        name: "Dr. Admin",
        email: "admin@healthcare.local",
        loginMethod: "demo",
        role: "admin" as const,
      },
      {
        openId: "demo-patient-001",
        name: "John Patient",
        email: "patient@healthcare.local",
        loginMethod: "demo",
        role: "user" as const,
      },
      {
        openId: "demo-patient-002",
        name: "Jane Smith",
        email: "jane@healthcare.local",
        loginMethod: "demo",
        role: "user" as const,
      },
    ];

    for (const user of demoUsers) {
      await db.insert(users).values({
        ...user,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
      }).onDuplicateKeyUpdate({
        set: {
          updatedAt: new Date(),
        },
      });
    }

    console.log("✅ Users created");

    // Create demo healthcare records
    console.log("📋 Creating demo healthcare records...");

    const demoRecords = [
      {
        recordId: `REC-${Date.now()}-demo001`,
        patientId: "2",
        createdByUserId: 1,
        recordType: "diagnosis",
        title: "Hypertension Diagnosis",
        description: "Patient diagnosed with Stage 2 Hypertension",
        data: JSON.stringify({
          systolic: 160,
          diastolic: 100,
          diagnosis: "Essential Hypertension",
          severity: "Stage 2",
          date: new Date().toISOString(),
        }),
        blockchainHash: generateHash(JSON.stringify({
          patientId: "2",
          title: "Hypertension Diagnosis",
          recordType: "diagnosis",
        })),
        isVerified: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        recordId: `REC-${Date.now()}-demo002`,
        patientId: "2",
        createdByUserId: 1,
        recordType: "prescription",
        title: "Blood Pressure Medication",
        description: "Prescribed Lisinopril for hypertension management",
        data: JSON.stringify({
          medication: "Lisinopril",
          dosage: "10mg",
          frequency: "Once daily",
          duration: "30 days",
          startDate: new Date().toISOString(),
        }),
        blockchainHash: generateHash(JSON.stringify({
          patientId: "2",
          title: "Blood Pressure Medication",
          recordType: "prescription",
        })),
        isVerified: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        recordId: `REC-${Date.now()}-demo003`,
        patientId: "3",
        createdByUserId: 1,
        recordType: "lab_result",
        title: "Complete Blood Count",
        description: "Annual CBC test results",
        data: JSON.stringify({
          wbc: 7.2,
          rbc: 4.8,
          hemoglobin: 14.5,
          hematocrit: 43.2,
          platelets: 250,
          testDate: new Date().toISOString(),
        }),
        blockchainHash: generateHash(JSON.stringify({
          patientId: "3",
          title: "Complete Blood Count",
          recordType: "lab_result",
        })),
        isVerified: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        recordId: `REC-${Date.now()}-demo004`,
        patientId: "3",
        createdByUserId: 1,
        recordType: "imaging",
        title: "Chest X-Ray",
        description: "Routine chest imaging - No abnormalities detected",
        data: JSON.stringify({
          imagingType: "X-Ray",
          bodyPart: "Chest",
          findings: "No acute cardiopulmonary process",
          impression: "Normal",
          date: new Date().toISOString(),
        }),
        blockchainHash: generateHash(JSON.stringify({
          patientId: "3",
          title: "Chest X-Ray",
          recordType: "imaging",
        })),
        isVerified: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    for (const record of demoRecords) {
      await db.insert(healthcareRecords).values(record);
    }

    console.log("✅ Healthcare records created");

    // Create demo access permissions
    console.log("🔐 Creating demo access permissions...");

    const demoPermissions = [
      {
        recordId: 1,
        grantedByUserId: 1,
        grantedToUserId: 2,
        permissionType: "read" as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        recordId: 2,
        grantedByUserId: 1,
        grantedToUserId: 2,
        permissionType: "read" as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    for (const perm of demoPermissions) {
      await db.insert(accessPermissions).values(perm);
    }

    console.log("✅ Access permissions created");

    // Create demo audit logs
    console.log("📊 Creating demo audit logs...");

    const demoLogs = [
      {
        userId: 1,
        action: "CREATE_RECORD",
        recordId: 1,
        status: "success",
        actionDetails: JSON.stringify({ recordId: 1, patientId: "2" }),
        createdAt: new Date(),
      },
      {
        userId: 1,
        action: "GRANT_ACCESS",
        recordId: 1,
        status: "success",
        actionDetails: JSON.stringify({ grantedToUserId: 2, permissionType: "read" }),
        createdAt: new Date(),
      },
      {
        userId: 2,
        action: "READ_RECORD",
        recordId: 1,
        status: "success",
        actionDetails: JSON.stringify({ recordId: 1 }),
        createdAt: new Date(),
      },
      {
        userId: 3,
        action: "UNAUTHORIZED_READ_ATTEMPT",
        recordId: 1,
        status: "unauthorized",
        actionDetails: JSON.stringify({ recordId: 1, userId: 3 }),
        createdAt: new Date(),
      },
    ];

    for (const log of demoLogs) {
      await db.insert(auditLogs).values(log);
    }

    console.log("✅ Audit logs created");

    console.log("\n✨ Demo data seeding complete!");
    console.log("\nDemo Credentials:");
    console.log("- Admin: admin@healthcare.local (Role: Admin)");
    console.log("- Patient 1: patient@healthcare.local (Role: User)");
    console.log("- Patient 2: jane@healthcare.local (Role: User)");

  } catch (error) {
    console.error("❌ Error seeding demo data:", error);
    process.exit(1);
  }
}

seedDemoData();
