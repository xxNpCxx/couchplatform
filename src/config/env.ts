import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(10000),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'success']).default('info'),

  TELEGRAM_BOT_TOKEN: z.string().min(1),
  ADMIN_USER_ID: z.string().optional(),
  DATABASE_URL: z.string().min(1),
  TABLE_PREFIX: z.string().default('consultation_'),
  TIMEZONE: z.string().default('Europe/Moscow'),

  WEBHOOK_URL: z.string().optional(),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(100),

  ENABLE_METRICS: z.coerce.boolean().default(true),
  METRICS_PORT: z.coerce.number().default(9090),

  DB_POOL_SIZE: z.coerce.number().default(10),
  DB_IDLE_TIMEOUT: z.coerce.number().default(30000),
  DB_CONNECTION_TIMEOUT: z.coerce.number().default(2000)
});

export type Env = z.infer<typeof EnvSchema>;

export function parseEnv(env: NodeJS.ProcessEnv): Env {
  const result = EnvSchema.safeParse(env);
  if (!result.success) {
    const formatted = result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ');
    throw new Error(`Invalid environment variables: ${formatted}`);
  }
  return result.data;
}


