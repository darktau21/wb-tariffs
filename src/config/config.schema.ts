import { z } from 'zod';

export const ConfigSchema = z.object({
  APP_PORT: z.coerce.number().default(3000),
  LOG_LEVEL: z
    .enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal'])
    .default('info'),
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  DB_HOST: z.string().nonempty(),
  DB_PORT: z.coerce.number().nonnegative(),
  DB_NAME: z.string().nonempty(),
  DB_USER: z.string().nonempty(),
  DB_PASSWORD: z.string().nonempty(),
  REDIS_HOST: z.string().nonempty(),
  REDIS_PORT: z.coerce.number().nonnegative(),
  REDIS_PASSWORD: z.string().optional(),
  REDIS_USER: z.string().optional(),
  WB_API_URL: z.url().nonempty(),
  WB_API_KEY: z.string().nonempty(),
  GOOGLE_EMAIL: z.string().nonempty(),
  GOOGLE_PRIVATE_KEY: z.string().nonempty(),
});

export type ConfigSchema = Required<z.output<typeof ConfigSchema>>;
