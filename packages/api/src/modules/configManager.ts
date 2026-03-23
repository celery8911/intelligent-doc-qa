import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import { db } from '@intelligent-doc-qa/db';
import { config } from '@intelligent-doc-qa/db';
import { env } from '@intelligent-doc-qa/env/server';

export interface ProviderConfig {
  providerType: 'openai' | 'claude' | 'deepseek' | 'compatible';
  apiBase: string;
  apiKey: string;
  modelName: string;
}

export interface ProviderConfigMasked {
  providerType: 'openai' | 'claude' | 'deepseek' | 'compatible';
  apiBase: string;
  apiKey: string; // 脱敏后的值，如 "sk-1****"
  modelName: string;
}

const PROVIDER_CONFIG_KEY = 'provider_config';
const VALID_PROVIDER_TYPES = ['openai', 'claude', 'deepseek', 'compatible'] as const;

function getEncryptionKey(): Buffer {
  return Buffer.from(env.ENCRYPTION_KEY, 'hex');
}

function encrypt(text: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(12); // 96-bit IV for GCM
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decrypt(encryptedText: string): string {
  const key = getEncryptionKey();
  const [ivHex, authTagHex, encryptedHex] = encryptedText.split(':');
  const iv = Buffer.from(ivHex!, 'hex');
  const authTag = Buffer.from(authTagHex!, 'hex');
  const encrypted = Buffer.from(encryptedHex!, 'hex');
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  return decipher.update(encrypted) + decipher.final('utf8');
}

function maskApiKey(apiKey: string): string {
  if (apiKey.length <= 4) {
    return `${apiKey}****`;
  }
  return `${apiKey.slice(0, 4)}****`;
}

function validateConfig(config: Partial<ProviderConfig>): void {
  const requiredFields: (keyof ProviderConfig)[] = ['providerType', 'apiBase', 'apiKey', 'modelName'];

  for (const field of requiredFields) {
    if (!config[field]) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: `缺少必填字段：${field}`,
      });
    }
  }

  if (!VALID_PROVIDER_TYPES.includes(config.providerType as ProviderConfig['providerType'])) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `providerType 必须是 ${VALID_PROVIDER_TYPES.join(' | ')} 之一`,
    });
  }
}

export async function saveProviderConfig(providerConfig: ProviderConfig): Promise<void> {
  validateConfig(providerConfig);

  const encryptedApiKey = encrypt(providerConfig.apiKey);

  const value = JSON.stringify({
    providerType: providerConfig.providerType,
    apiBase: providerConfig.apiBase,
    apiKey: encryptedApiKey,
    modelName: providerConfig.modelName,
  });

  await db
    .insert(config)
    .values({ key: PROVIDER_CONFIG_KEY, value })
    .onConflictDoUpdate({
      target: config.key,
      set: { value },
    });
}

export async function getProviderConfig(): Promise<ProviderConfigMasked> {
  const rows = await db
    .select()
    .from(config)
    .where(eq(config.key, PROVIDER_CONFIG_KEY));

  if (rows.length === 0) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: '尚未配置 AI 服务提供商',
    });
  }

  const stored = JSON.parse(rows[0]!.value) as {
    providerType: ProviderConfig['providerType'];
    apiBase: string;
    apiKey: string;
    modelName: string;
  };

  return {
    providerType: stored.providerType,
    apiBase: stored.apiBase,
    apiKey: maskApiKey(decrypt(stored.apiKey)),
    modelName: stored.modelName,
  };
}

export async function getActiveProvider(): Promise<ProviderConfig> {
  const rows = await db
    .select()
    .from(config)
    .where(eq(config.key, PROVIDER_CONFIG_KEY));

  if (rows.length === 0) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: '尚未配置 AI 服务提供商',
    });
  }

  const stored = JSON.parse(rows[0]!.value) as {
    providerType: ProviderConfig['providerType'];
    apiBase: string;
    apiKey: string;
    modelName: string;
  };

  return {
    providerType: stored.providerType,
    apiBase: stored.apiBase,
    apiKey: decrypt(stored.apiKey),
    modelName: stored.modelName,
  };
}
