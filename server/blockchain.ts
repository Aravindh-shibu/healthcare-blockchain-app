import crypto from 'crypto';
import { getDb } from './db';
import { blockchainBlocks, healthcareRecords } from '../drizzle/schema';
import { desc, eq } from 'drizzle-orm';

/**
 * Blockchain Simulation Module
 * 
 * This module demonstrates blockchain concepts including:
 * - Cryptographic hashing for data integrity
 * - Block chain structure with linked hashes
 * - Tamper detection through hash verification
 * - Immutability verification
 */

export interface Block {
  index: number;
  previousHash: string;
  blockHash: string;
  recordIds: number[];
  timestamp: Date;
  nonce: number;
  isVerified: boolean;
}

export interface BlockchainState {
  blocks: Block[];
  isValid: boolean;
  lastVerifiedBlock: number;
}

/**
 * Generate SHA-256 hash of data
 */
export function generateHash(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Create a new block with the given record IDs
 */
export async function createBlock(recordIds: number[]): Promise<Block> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Get the last block to link to
  const lastBlockResult = await db
    .select()
    .from(blockchainBlocks)
    .orderBy(desc(blockchainBlocks.blockIndex))
    .limit(1);

  const lastBlock = lastBlockResult[0];
  const index = lastBlock ? lastBlock.blockIndex + 1 : 0;
  const previousHash = lastBlock ? lastBlock.blockHash : '0';

  // Create block data
  const blockData = {
    index,
    previousHash,
    recordIds,
    timestamp: new Date().toISOString(),
    nonce: 0,
  };

  // Calculate block hash
  const blockHash = generateHash(JSON.stringify(blockData));

  // Store in database
  await db.insert(blockchainBlocks).values({
    blockIndex: index,
    previousHash,
    blockHash,
    recordIds: JSON.stringify(recordIds),
    timestamp: new Date(),
    nonce: 0,
    isVerified: 1,
  });

  return {
    index,
    previousHash,
    blockHash,
    recordIds,
    timestamp: new Date(),
    nonce: 0,
    isVerified: true,
  };
}

/**
 * Verify the integrity of a single block
 */
export function verifyBlock(block: Block): boolean {
  const blockData = {
    index: block.index,
    previousHash: block.previousHash,
    recordIds: block.recordIds,
    timestamp: block.timestamp.toISOString(),
    nonce: block.nonce,
  };

  const calculatedHash = generateHash(JSON.stringify(blockData));
  return calculatedHash === block.blockHash;
}

/**
 * Verify the entire blockchain chain
 */
export async function verifyBlockchain(): Promise<BlockchainState> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const blocksData = await db
    .select()
    .from(blockchainBlocks)
    .orderBy(blockchainBlocks.blockIndex);

  const blocks: Block[] = blocksData.map(b => ({
    index: b.blockIndex,
    previousHash: b.previousHash || '0',
    blockHash: b.blockHash,
    recordIds: JSON.parse(b.recordIds || '[]'),
    timestamp: b.timestamp,
    nonce: b.nonce || 0,
    isVerified: b.isVerified === 1,
  }));

  let isValid = true;
  let lastVerifiedBlock = -1;

  // Verify each block
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];

    // Verify block hash
    if (!verifyBlock(block)) {
      isValid = false;
      break;
    }

    // Verify chain link (except for genesis block)
    if (i > 0) {
      const previousBlock = blocks[i - 1];
      if (block.previousHash !== previousBlock.blockHash) {
        isValid = false;
        break;
      }
    }

    lastVerifiedBlock = i;
  }

  return {
    blocks,
    isValid,
    lastVerifiedBlock,
  };
}

/**
 * Verify a record's blockchain integrity
 */
export async function verifyRecordIntegrity(recordId: number): Promise<{
  isValid: boolean;
  recordHash: string;
  blockHash: string;
  blockIndex: number;
  message: string;
}> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Get the record
  const recordResult = await db
    .select()
    .from(healthcareRecords)
    .where(eq(healthcareRecords.id, recordId))
    .limit(1);

  if (!recordResult.length) {
    return {
      isValid: false,
      recordHash: '',
      blockHash: '',
      blockIndex: -1,
      message: 'Record not found',
    };
  }

  const record = recordResult[0];

  // Recalculate the record hash
  const recordData = {
    id: record.id,
    recordId: record.recordId,
    patientId: record.patientId,
    title: record.title,
    recordType: record.recordType,
    data: record.data,
    createdAt: record.createdAt.toISOString(),
  };

  const calculatedHash = generateHash(JSON.stringify(recordData));
  const storedHash = record.blockchainHash || '';

  // Find the block containing this record
  const blockResult = await db
    .select()
    .from(blockchainBlocks)
    .where(eq(blockchainBlocks.blockIndex, record.blockIndex || 0))
    .limit(1);

  const block = blockResult[0];

  if (!block) {
    return {
      isValid: false,
      recordHash: calculatedHash,
      blockHash: '',
      blockIndex: -1,
      message: 'Block not found for this record',
    };
  }

  // Verify block integrity
  const blockData = {
    index: block.blockIndex,
    previousHash: block.previousHash,
    recordIds: JSON.parse(block.recordIds || '[]'),
    timestamp: block.timestamp.toISOString(),
    nonce: block.nonce,
  };

  const calculatedBlockHash = generateHash(JSON.stringify(blockData));
  const isValid = calculatedHash === storedHash && calculatedBlockHash === block.blockHash;

  return {
    isValid,
    recordHash: calculatedHash,
    blockHash: block.blockHash,
    blockIndex: block.blockIndex,
    message: isValid
      ? 'Record integrity verified - no tampering detected'
      : 'Warning: Record may have been tampered with',
  };
}

/**
 * Get blockchain statistics
 */
export async function getBlockchainStats(): Promise<{
  totalBlocks: number;
  totalRecords: number;
  isChainValid: boolean;
  lastBlockHash: string;
  createdAt: Date;
}> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const blockCount = await db.select().from(blockchainBlocks);
  const recordCount = await db.select().from(healthcareRecords);

  const lastBlock = blockCount.length > 0 ? blockCount[blockCount.length - 1] : null;

  const chainState = await verifyBlockchain();

  return {
    totalBlocks: blockCount.length,
    totalRecords: recordCount.length,
    isChainValid: chainState.isValid,
    lastBlockHash: lastBlock?.blockHash || '0',
    createdAt: new Date(),
  };
}

/**
 * Simulate tampering detection
 * This demonstrates how the blockchain would detect if data was modified
 */
export async function detectTampering(recordId: number): Promise<{
  isTampered: boolean;
  originalHash: string;
  currentHash: string;
  details: string;
}> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const recordResult = await db
    .select()
    .from(healthcareRecords)
    .where(eq(healthcareRecords.id, recordId))
    .limit(1);

  if (!recordResult.length) {
    return {
      isTampered: false,
      originalHash: '',
      currentHash: '',
      details: 'Record not found',
    };
  }

  const record = recordResult[0];
  const originalHash = record.blockchainHash || '';

  // Recalculate current hash
  const recordData = {
    id: record.id,
    recordId: record.recordId,
    patientId: record.patientId,
    title: record.title,
    recordType: record.recordType,
    data: record.data,
    createdAt: record.createdAt.toISOString(),
  };

  const currentHash = generateHash(JSON.stringify(recordData));
  const isTampered = originalHash !== currentHash;

  return {
    isTampered,
    originalHash,
    currentHash,
    details: isTampered
      ? 'ALERT: Record data has been modified after creation'
      : 'Record data integrity confirmed - no modifications detected',
  };
}

/**
 * Get the complete blockchain as a chain of blocks
 */
export async function getBlockchain(): Promise<Block[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const blocksData = await db
    .select()
    .from(blockchainBlocks)
    .orderBy(blockchainBlocks.blockIndex);

  return blocksData.map(b => ({
    index: b.blockIndex,
    previousHash: b.previousHash || '0',
    blockHash: b.blockHash,
    recordIds: JSON.parse(b.recordIds || '[]'),
    timestamp: b.timestamp,
    nonce: b.nonce || 0,
    isVerified: b.isVerified === 1,
  }));
}
