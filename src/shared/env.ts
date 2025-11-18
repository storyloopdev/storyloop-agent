import { z } from 'zod'

const nodeEnvEnum = z.enum(['development', 'test', 'production'])
const emailProviderEnum = z.enum(['resend', 'sendgrid', 'postmark', 'console'])

const baseSchema = z.object({
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid database connection string'),
  ENCRYPTION_KEY: z.string().min(1, 'ENCRYPTION_KEY must be provided'),
  NODE_ENV: nodeEnvEnum.default('development'),
  AZURE_OPENAI_API_VERSION: z.string().optional(),
  // Email configuration
  EMAIL_PROVIDER: emailProviderEnum.default('console'),
  RESEND_API_KEY: z.string().optional(),
  FROM_EMAIL: z.string().email().optional(),
})

const webSchema = z.object({
  NEXTAUTH_SECRET: z.string().min(1, 'NEXTAUTH_SECRET is required'),
  NEXTAUTH_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('NEXT_PUBLIC_SUPABASE_URL must be a valid URL'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'NEXT_PUBLIC_SUPABASE_ANON_KEY is required'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, 'SUPABASE_SERVICE_ROLE_KEY is required'),
})

const workerSchema = z.object({
  WORKER_ID: z.string().optional(),
  POLL_INTERVAL_MS: z.coerce.number().int().positive().default(5000),
  LOCK_TIMEOUT_MS: z.coerce.number().int().positive().default(300000),
  OPENAI_MAX_TOKENS_PER_MINUTE: z.coerce.number().positive().default(90000),
  OPENAI_MAX_REQUESTS_PER_MINUTE: z.coerce.number().positive().default(60),
  OPENAI_MAX_COST_PER_HOUR: z.coerce.number().positive().default(5),
  OPENAI_TOKEN_COST_PER_1K: z.coerce.number().positive().default(0.06),
})

const parsedBase = baseSchema.parse(process.env)

export const sharedEnv = {
  databaseUrl: parsedBase.DATABASE_URL,
  encryptionKey: parsedBase.ENCRYPTION_KEY,
  nodeEnv: parsedBase.NODE_ENV,
  azureOpenAiApiVersion: parsedBase.AZURE_OPENAI_API_VERSION ?? '2024-02-15-preview',
  // Email configuration
  emailProvider: parsedBase.EMAIL_PROVIDER,
  resendApiKey: parsedBase.RESEND_API_KEY,
  fromEmail: parsedBase.FROM_EMAIL ?? 'noreply@example.com',
}

export const workerEnv = workerSchema.parse(process.env)

export type SharedEnv = typeof sharedEnv
export type WorkerEnv = typeof workerEnv

export function getWebEnv() {
  const parsed = webSchema.safeParse(process.env)
  if (!parsed.success) {
    throw new Error(
      `Invalid web environment configuration: ${parsed.error.issues
        .map((issue) => issue.message)
        .join(', ')}`
    )
  }
  return parsed.data
}

