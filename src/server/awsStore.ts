import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {CreateTableCommand, DescribeTableCommand, DynamoDBClient} from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';
import {DEFAULT_FISCAL_PROFILE, type FiscalProfile} from './clinicCatalog';
import {
  createSeedAppointments,
  createSeedPets,
  createSeedReceipts,
  type StoredAppointment,
  type StoredPet,
  type StoredReceipt,
} from './seedData';

export interface StoredUserRecord {
  id: string;
  tenantId: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  avatarUrl: string;
  provider: 'google' | 'password' | 'demo';
  passwordSalt?: string;
  passwordHash?: string;
  fiscalProfile: FiscalProfile;
  privacyAcceptedVersion: string;
  privacyAcceptedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredSessionRecord {
  sessionId: string;
  userId: string;
  email: string;
  tenantId: string;
  accessToken?: string;
  expiresAt: number;
}

export interface StoredResetTokenRecord {
  token: string;
  email: string;
  tenantId: string;
  expiresAt: number;
}

export interface StoredStripeOrder {
  sessionId: string;
  tenantId: string;
  ownerId: string;
  customerEmail?: string;
  appointments: {
    id: string;
    folio: string;
    petName: string;
    serviceName: string;
    amountMxn: number;
  }[];
  totalMxn: number;
  status: 'pending' | 'paid' | 'expired' | 'failed';
  createdAt: number;
}

export interface AuditLogRecord {
  id: string;
  tenantId: string;
  ownerId: string;
  actorEmail: string;
  category: 'auth' | 'clinical' | 'appointment' | 'payment' | 'cfdi' | 'notification';
  action: string;
  resourceId: string;
  summary: string;
  ipAddress: string;
  createdAt: string;
}

export interface NotificationLogRecord {
  id: string;
  tenantId: string;
  ownerId: string;
  channel: 'aws-ses' | 'aws-sns' | 'resend' | 'sandbox';
  type: 'password_reset' | 'appointment_confirmation' | 'payment_receipt' | 'vaccine_reminder';
  recipient: string;
  subject: string;
  previewText: string;
  status: 'sent' | 'logged';
  providerMessageId?: string;
  createdAt: string;
}

interface ItemDoc {
  PK: string;
  SK: string;
  entityType: string;
  tenantId: string;
  payload: unknown;
  updatedAt: string;
  ttl?: number;
}

function getAwsTableName(): string {
  return 'vetcare_enterprise_prod';
}

export function isAwsDynamoConfigured(): boolean {
  return Boolean(
    process.env['AWS_ACCESS_KEY_ID']?.trim() &&
      process.env['AWS_SECRET_ACCESS_KEY']?.trim() &&
      process.env['AWS_REGION']?.trim(),
  );
}

class AwsClinicDataStore {
  private docClient: DynamoDBDocumentClient | null = null;
  private dynamoClient: DynamoDBClient | null = null;
  private tableVerified = false;
  private writeQueue: Promise<unknown> = Promise.resolve();
  private localCache: Map<string, ItemDoc> | null = null;
  private localStorePathOverride: string | null = null;

  setLocalStorePath(filePath: string | null): void {
    this.localStorePathOverride = filePath;
    this.localCache = null;
  }

  private getLocalStorePath(): string {
    return (
      this.localStorePathOverride ||
      path.resolve(process.cwd(), '.data', 'vetcare-dynamodb-store.json')
    );
  }

  private async getDynamo(): Promise<DynamoDBDocumentClient> {
    if (this.docClient && this.tableVerified) return this.docClient;
    const region = process.env['AWS_REGION']!.trim();
    const accessKeyId = process.env['AWS_ACCESS_KEY_ID']!.trim();
    const secretAccessKey = process.env['AWS_SECRET_ACCESS_KEY']!.trim();

    this.dynamoClient = new DynamoDBClient({
      region,
      credentials: {accessKeyId, secretAccessKey},
    });
    this.docClient = DynamoDBDocumentClient.from(this.dynamoClient, {
      marshallOptions: {removeUndefinedValues: true},
    });

    if (!this.tableVerified) {
      const tableName = getAwsTableName();
      try {
        await this.dynamoClient.send(new DescribeTableCommand({TableName: tableName}));
      } catch (err: unknown) {
        const name = (err as {name?: string} | null)?.name;
        if (name === 'ResourceNotFoundException') {
          await this.dynamoClient.send(
            new CreateTableCommand({
              TableName: tableName,
              AttributeDefinitions: [
                {AttributeName: 'PK', AttributeType: 'S'},
                {AttributeName: 'SK', AttributeType: 'S'},
              ],
              KeySchema: [
                {AttributeName: 'PK', KeyType: 'HASH'},
                {AttributeName: 'SK', KeyType: 'RANGE'},
              ],
              BillingMode: 'PAY_PER_REQUEST',
            }),
          );
        } else {
          throw err;
        }
      }
      this.tableVerified = true;
    }

    return this.docClient;
  }

  private async loadLocalStore(): Promise<Map<string, ItemDoc>> {
    if (this.localCache) return this.localCache;
    const filePath = this.getLocalStorePath();
    try {
      const raw = await fs.readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw) as Record<string, ItemDoc>;
      this.localCache = new Map(Object.entries(parsed));
    } catch {
      this.localCache = new Map();
    }
    return this.localCache;
  }

  private async saveLocalStore(store: Map<string, ItemDoc>): Promise<void> {
    const filePath = this.getLocalStorePath();
    await fs.mkdir(path.dirname(filePath), {recursive: true});
    const obj: Record<string, ItemDoc> = {};
    for (const [k, v] of store.entries()) {
      obj[k] = v;
    }
    const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(obj, null, 2), 'utf8');
    await fs.rename(tmpPath, filePath);
  }

  private enqueueLocal<T>(fn: (store: Map<string, ItemDoc>) => Promise<T> | T): Promise<T> {
    const next = this.writeQueue.then(async () => {
      const store = await this.loadLocalStore();
      const result = await fn(store);
      await this.saveLocalStore(store);
      return result;
    });
    this.writeQueue = next.catch(() => undefined);
    return next;
  }

  private compositeKey(pk: string, sk: string): string {
    return `${pk}:::${sk}`;
  }

  private async putItem(item: ItemDoc): Promise<void> {
    if (isAwsDynamoConfigured()) {
      const ddb = await this.getDynamo();
      await ddb.send(new PutCommand({TableName: getAwsTableName(), Item: item}));
      return;
    }
    await this.enqueueLocal((store) => {
      store.set(this.compositeKey(item.PK, item.SK), item);
    });
  }

  private async getItem<T>(pk: string, sk: string): Promise<T | null> {
    if (isAwsDynamoConfigured()) {
      const ddb = await this.getDynamo();
      const res = await ddb.send(
        new GetCommand({TableName: getAwsTableName(), Key: {PK: pk, SK: sk}}),
      );
      return (res.Item?.['payload'] as T | undefined) ?? null;
    }
    const store = await this.loadLocalStore();
    const found = store.get(this.compositeKey(pk, sk));
    return (found?.payload as T | undefined) ?? null;
  }

  private async deleteItem(pk: string, sk: string): Promise<void> {
    if (isAwsDynamoConfigured()) {
      const ddb = await this.getDynamo();
      await ddb.send(new DeleteCommand({TableName: getAwsTableName(), Key: {PK: pk, SK: sk}}));
      return;
    }
    await this.enqueueLocal((store) => {
      store.delete(this.compositeKey(pk, sk));
    });
  }

  private async queryByPrefix<T>(pk: string, skPrefix: string): Promise<T[]> {
    if (isAwsDynamoConfigured()) {
      const ddb = await this.getDynamo();
      const res = await ddb.send(
        new QueryCommand({
          TableName: getAwsTableName(),
          KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
          ExpressionAttributeValues: {':pk': pk, ':prefix': skPrefix},
        }),
      );
      return (res.Items ?? []).map((item) => item['payload'] as T);
    }
    const store = await this.loadLocalStore();
    const out: T[] = [];
    for (const item of store.values()) {
      if (item.PK === pk && item.SK.startsWith(skPrefix)) {
        out.push(item.payload as T);
      }
    }
    return out;
  }

  async healthStatus(): Promise<{backend: 'aws-dynamodb' | 'local-wal'; table: string}> {
    return {
      backend: isAwsDynamoConfigured() ? 'aws-dynamodb' : 'local-wal',
      table: getAwsTableName(),
    };
  }

  // Users
  async getUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const clean = email.trim().toLowerCase();
    return this.getItem<StoredUserRecord>(`USER#${clean}`, 'PROFILE');
  }

  async saveUser(user: StoredUserRecord): Promise<void> {
    const clean = user.email.trim().toLowerCase();
    await this.putItem({
      PK: `USER#${clean}`,
      SK: 'PROFILE',
      entityType: 'USER',
      tenantId: user.tenantId,
      payload: {...user, email: clean},
      updatedAt: new Date().toISOString(),
    });
  }

  // Sessions
  async createSession(record: StoredSessionRecord): Promise<void> {
    await this.putItem({
      PK: `SESSION#${record.sessionId}`,
      SK: 'META',
      entityType: 'SESSION',
      tenantId: record.tenantId,
      payload: record,
      updatedAt: new Date().toISOString(),
      ttl: Math.floor(record.expiresAt / 1000),
    });
  }

  async getSession(sessionId: string): Promise<StoredSessionRecord | null> {
    const found = await this.getItem<StoredSessionRecord>(`SESSION#${sessionId}`, 'META');
    if (!found) return null;
    if (found.expiresAt <= Date.now()) {
      await this.deleteSession(sessionId);
      return null;
    }
    return found;
  }

  async deleteSession(sessionId: string): Promise<void> {
    await this.deleteItem(`SESSION#${sessionId}`, 'META');
  }

  // Password Reset Tokens
  async createResetToken(record: StoredResetTokenRecord): Promise<void> {
    await this.putItem({
      PK: `RESET#${record.token}`,
      SK: 'META',
      entityType: 'RESET',
      tenantId: record.tenantId,
      payload: record,
      updatedAt: new Date().toISOString(),
      ttl: Math.floor(record.expiresAt / 1000),
    });
  }

  async consumeResetToken(token: string): Promise<StoredResetTokenRecord | null> {
    const found = await this.getItem<StoredResetTokenRecord>(`RESET#${token}`, 'META');
    if (!found) return null;
    await this.deleteItem(`RESET#${token}`, 'META');
    if (found.expiresAt <= Date.now()) return null;
    return found;
  }

  // Multi-Tenant Clinical Workspace Seed & Queries
  async ensureOwnerWorkspace(ownerId: string, tenantId: string): Promise<void> {
    const sentinel = await this.getItem<{seeded: boolean}>(
      `OWNER#${ownerId}`,
      `SEED#${tenantId}`,
    );
    if (sentinel?.seeded) return;

    const pets = createSeedPets(ownerId, tenantId);
    const appts = createSeedAppointments(ownerId, tenantId);
    const receipts = createSeedReceipts(ownerId, tenantId);

    for (const pet of pets) {
      await this.savePet(pet);
    }
    for (const appt of appts) {
      await this.putItem({
        PK: `OWNER#${ownerId}`,
        SK: `TENANT#${tenantId}#APPT#${appt.id}`,
        entityType: 'APPT',
        tenantId,
        payload: appt,
        updatedAt: new Date().toISOString(),
      });
    }
    for (const rec of receipts) {
      await this.saveReceipt(rec);
    }

    await this.putItem({
      PK: `OWNER#${ownerId}`,
      SK: `SEED#${tenantId}`,
      entityType: 'SEED_SENTINEL',
      tenantId,
      payload: {seeded: true},
      updatedAt: new Date().toISOString(),
    });
  }

  async listPets(ownerId: string, tenantId: string): Promise<StoredPet[]> {
    await this.ensureOwnerWorkspace(ownerId, tenantId);
    return this.queryByPrefix<StoredPet>(`OWNER#${ownerId}`, `TENANT#${tenantId}#PET#`);
  }

  async getPet(ownerId: string, tenantId: string, idOrSlug: string): Promise<StoredPet | null> {
    const list = await this.listPets(ownerId, tenantId);
    return list.find((p) => p.id === idOrSlug || p.slug === idOrSlug) ?? null;
  }

  async savePet(pet: StoredPet): Promise<void> {
    await this.putItem({
      PK: `OWNER#${pet.ownerId}`,
      SK: `TENANT#${pet.tenantId}#PET#${pet.id}`,
      entityType: 'PET',
      tenantId: pet.tenantId,
      payload: pet,
      updatedAt: new Date().toISOString(),
    });
  }

  async listAppointments(ownerId: string, tenantId: string): Promise<StoredAppointment[]> {
    await this.ensureOwnerWorkspace(ownerId, tenantId);
    const list = await this.queryByPrefix<StoredAppointment>(
      `OWNER#${ownerId}`,
      `TENANT#${tenantId}#APPT#`,
    );
    return list.sort((a, b) => b.folio.localeCompare(a.folio));
  }

  async listBusySlotsForDate(
    tenantId: string,
    veterinarioId: string,
    fechaIso: string,
  ): Promise<string[]> {
    if (isAwsDynamoConfigured()) {
      const prefix = `LOCK#${tenantId}#${veterinarioId}#${fechaIso}#`;
      const items = await this.queryByPrefix<{horaSlot: string}>(`SLOTLOCKS#${tenantId}`, prefix);
      return items.map((i) => i.horaSlot);
    }
    const store = await this.loadLocalStore();
    const prefix = `LOCK#${tenantId}#${veterinarioId}#${fechaIso}#`;
    const slots: string[] = [];
    for (const item of store.values()) {
      if (item.PK === `SLOTLOCKS#${tenantId}` && item.SK.startsWith(prefix)) {
        const p = item.payload as {horaSlot?: string};
        if (p?.horaSlot) slots.push(p.horaSlot);
      }
    }
    return slots;
  }

  async createAppointmentAtomic(appt: StoredAppointment): Promise<{ok: true} | {ok: false; reason: 'SLOT_CONFLICT'}> {
    const lockSk = `LOCK#${appt.tenantId}#${appt.veterinarioId}#${appt.fechaIso}#${appt.horaSlot}`;
    const lockPk = `SLOTLOCKS#${appt.tenantId}`;
    const now = new Date().toISOString();

    const lockItem: ItemDoc = {
      PK: lockPk,
      SK: lockSk,
      entityType: 'SLOT_LOCK',
      tenantId: appt.tenantId,
      payload: {
        appointmentId: appt.id,
        ownerId: appt.ownerId,
        horaSlot: appt.horaSlot,
      },
      updatedAt: now,
    };

    const apptItem: ItemDoc = {
      PK: `OWNER#${appt.ownerId}`,
      SK: `TENANT#${appt.tenantId}#APPT#${appt.id}`,
      entityType: 'APPT',
      tenantId: appt.tenantId,
      payload: appt,
      updatedAt: now,
    };

    if (isAwsDynamoConfigured()) {
      const ddb = await this.getDynamo();
      try {
        await ddb.send(
          new TransactWriteCommand({
            TransactItems: [
              {
                Put: {
                  TableName: getAwsTableName(),
                  Item: lockItem,
                  ConditionExpression: 'attribute_not_exists(PK) AND attribute_not_exists(SK)',
                },
              },
              {
                Put: {
                  TableName: getAwsTableName(),
                  Item: apptItem,
                },
              },
            ],
          }),
        );
        return {ok: true};
      } catch (err: unknown) {
        const name = (err as {name?: string} | null)?.name;
        if (name === 'TransactionCanceledException' || name === 'ConditionalCheckFailedException') {
          return {ok: false, reason: 'SLOT_CONFLICT'};
        }
        throw err;
      }
    }

    return this.enqueueLocal((store) => {
      const lockComposite = this.compositeKey(lockPk, lockSk);
      if (store.has(lockComposite)) {
        return {ok: false as const, reason: 'SLOT_CONFLICT' as const};
      }
      store.set(lockComposite, lockItem);
      store.set(this.compositeKey(apptItem.PK, apptItem.SK), apptItem);
      return {ok: true as const};
    });
  }

  async updateAppointment(appt: StoredAppointment): Promise<void> {
    await this.putItem({
      PK: `OWNER#${appt.ownerId}`,
      SK: `TENANT#${appt.tenantId}#APPT#${appt.id}`,
      entityType: 'APPT',
      tenantId: appt.tenantId,
      payload: appt,
      updatedAt: new Date().toISOString(),
    });
    if (appt.estado === 'Cancelada') {
      await this.deleteItem(
        `SLOTLOCKS#${appt.tenantId}`,
        `LOCK#${appt.tenantId}#${appt.veterinarioId}#${appt.fechaIso}#${appt.horaSlot}`,
      );
    }
  }

  // Receipts & CFDI
  async listReceipts(ownerId: string, tenantId: string): Promise<StoredReceipt[]> {
    await this.ensureOwnerWorkspace(ownerId, tenantId);
    const list = await this.queryByPrefix<StoredReceipt>(
      `OWNER#${ownerId}`,
      `TENANT#${tenantId}#RECEIPT#`,
    );
    return list.sort((a, b) => b.folio.localeCompare(a.folio));
  }

  async getReceipt(ownerId: string, tenantId: string, folio: string): Promise<StoredReceipt | null> {
    return this.getItem<StoredReceipt>(
      `OWNER#${ownerId}`,
      `TENANT#${tenantId}#RECEIPT#${folio}`,
    );
  }

  async saveReceipt(receipt: StoredReceipt): Promise<void> {
    await this.putItem({
      PK: `OWNER#${receipt.ownerId}`,
      SK: `TENANT#${receipt.tenantId}#RECEIPT#${receipt.folio}`,
      entityType: 'RECEIPT',
      tenantId: receipt.tenantId,
      payload: receipt,
      updatedAt: new Date().toISOString(),
    });
  }

  // Stripe Orders & Idempotency
  async saveStripeOrder(order: StoredStripeOrder): Promise<void> {
    await this.putItem({
      PK: `STRIPE_ORDER#${order.sessionId}`,
      SK: 'META',
      entityType: 'STRIPE_ORDER',
      tenantId: order.tenantId,
      payload: order,
      updatedAt: new Date().toISOString(),
    });
  }

  async getStripeOrder(sessionId: string): Promise<StoredStripeOrder | null> {
    return this.getItem<StoredStripeOrder>(`STRIPE_ORDER#${sessionId}`, 'META');
  }

  async markStripeSessionConsumed(sessionId: string): Promise<boolean> {
    const existing = await this.getItem<{consumed: boolean}>(`STRIPE_CONSUMED#${sessionId}`, 'META');
    if (existing?.consumed) return false;
    await this.putItem({
      PK: `STRIPE_CONSUMED#${sessionId}`,
      SK: 'META',
      entityType: 'STRIPE_CONSUMED',
      tenantId: 'global',
      payload: {consumed: true, consumedAt: new Date().toISOString()},
      updatedAt: new Date().toISOString(),
    });
    return true;
  }

  async isStripeSessionConsumed(sessionId: string): Promise<boolean> {
    const existing = await this.getItem<{consumed: boolean}>(`STRIPE_CONSUMED#${sessionId}`, 'META');
    return Boolean(existing?.consumed);
  }

  // Notifications & Audit Logs
  async appendNotificationLog(entry: NotificationLogRecord): Promise<void> {
    await this.putItem({
      PK: `OWNER#${entry.ownerId}`,
      SK: `TENANT#${entry.tenantId}#NOTIF#${entry.createdAt}#${entry.id}`,
      entityType: 'NOTIFICATION',
      tenantId: entry.tenantId,
      payload: entry,
      updatedAt: entry.createdAt,
    });
  }

  async listNotificationLogs(ownerId: string, tenantId: string): Promise<NotificationLogRecord[]> {
    const list = await this.queryByPrefix<NotificationLogRecord>(
      `OWNER#${ownerId}`,
      `TENANT#${tenantId}#NOTIF#`,
    );
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
  }

  async appendAuditLog(entry: AuditLogRecord): Promise<void> {
    await this.putItem({
      PK: `OWNER#${entry.ownerId}`,
      SK: `TENANT#${entry.tenantId}#AUDIT#${entry.createdAt}#${entry.id}`,
      entityType: 'AUDIT',
      tenantId: entry.tenantId,
      payload: entry,
      updatedAt: entry.createdAt,
    });
  }

  async listAuditLogs(ownerId: string, tenantId: string): Promise<AuditLogRecord[]> {
    const list = await this.queryByPrefix<AuditLogRecord>(
      `OWNER#${ownerId}`,
      `TENANT#${tenantId}#AUDIT#`,
    );
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50);
  }

  async listAllUsers(): Promise<StoredUserRecord[]> {
    if (isAwsDynamoConfigured()) return [];
    const store = await this.loadLocalStore();
    const out: StoredUserRecord[] = [];
    for (const item of store.values()) {
      if (item.entityType === 'USER') out.push(item.payload as StoredUserRecord);
    }
    return out;
  }

  // Helper to get default profile when creating demo/legacy accounts
  buildDefaultUser(partial: {
    id: string;
    tenantId: string;
    fullName: string;
    email: string;
    phone?: string;
    address?: string;
    avatarUrl?: string;
    provider: 'google' | 'password' | 'demo';
  }): StoredUserRecord {
    const now = new Date().toISOString();
    return {
      id: partial.id,
      tenantId: partial.tenantId,
      fullName: partial.fullName,
      email: partial.email.trim().toLowerCase(),
      phone: partial.phone || '5541289034',
      address: partial.address || 'Av. Álvaro Obregón 185, Col. Roma Norte, Cuauhtémoc',
      avatarUrl: partial.avatarUrl || '/src/assets/images/tutor_avatar_1797463760816.jpg',
      provider: partial.provider,
      fiscalProfile: {...DEFAULT_FISCAL_PROFILE, correoFiscal: partial.email.trim().toLowerCase()},
      privacyAcceptedVersion: 'Versión 2.2 · Vigente',
      privacyAcceptedAt: '14 de marzo de 2025, 10:42 h',
      createdAt: now,
      updatedAt: now,
    };
  }
}

export const awsStore = new AwsClinicDataStore();
