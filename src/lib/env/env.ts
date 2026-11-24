import { z } from 'zod';

const requiredString = z.string().min(1);

const envSchema = z.object({
  // Database
  DATABASE_URL: z.url(),

  // Better Auth
  BETTER_AUTH_SECRET: requiredString,
  BETTER_AUTH_URL: z.url(),

  // Arcjet
  ARCJET_KEY: requiredString,

  // Social Providers
  GITHUB_CLIENT_ID: requiredString,
  GITHUB_CLIENT_SECRET: requiredString,

  DISCORD_CLIENT_ID: requiredString,
  DISCORD_CLIENT_SECRET: requiredString,

  GOOGLE_CLIENT_ID: requiredString,
  GOOGLE_CLIENT_SECRET: requiredString,

  X_CLIENT_ID: requiredString,
  X_CLIENT_SECRET: requiredString,

  // Resend
  RESEND_API_KEY: requiredString,
  RESEND_FROM_EMAIL: requiredString,

  // Metadata
  NEXT_PUBLIC_BASE_URL: z.url(),

  // JWT
  SUDO_CLIENT_ACTION_PUBLIC_KEY: requiredString,
  SUDO_CLIENT_ACTION_PRIVATE_KEY: requiredString,
  ISSUER: requiredString,

  // Stripe
  STRIPE_SECRET_KEY: requiredString,
  STRIPE_PUBLISHABLE_KEY: requiredString,
  STRIPE_WEBHOOK_SECRET: requiredString,

  STRIPE_STANDARD_SUBSCRIPTION_MONTHLY_PRICE_ID: requiredString,
  STRIPE_STANDARD_SUBSCRIPTION_YEARLY_PRICE_ID: requiredString,

  STRIPE_PRO_SUBSCRIPTION_MONTHLY_PRICE_ID: requiredString,
  STRIPE_PRO_SUBSCRIPTION_YEARLY_PRICE_ID: requiredString,

  STRIPE_ENTERPRISE_SUBSCRIPTION_MONTHLY_PRICE_ID: requiredString,
  STRIPE_ENTERPRISE_SUBSCRIPTION_YEARLY_PRICE_ID: requiredString,

  // Passkey
  PASSKEY_RP_ID: requiredString,
  PASSKEY_RP_NAME: requiredString,
  PASSKEY_ORIGIN: requiredString,

  // R2
  R2_TOKEN_VALUE: requiredString,
  R2_ACCESS_KEY_ID: requiredString,
  R2_SECRET_ACCESS_KEY: requiredString,
  R2_ENDPOINT: z.url(),
  R2_BUCKET_NAME: requiredString,
  R2_UPLOAD_URL_EXPIRES_IN_SECONDS: z.coerce.number(),
  R2_DOWNLOAD_URL_EXPIRES_IN_SECONDS: z.coerce.number(),
});

export const ENV = envSchema.parse(process.env);
