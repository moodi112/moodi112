const list = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);

export const ENV = {
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  /** Comma-separated emails that get the admin role when they sign in. */
  adminEmails: list(process.env.ADMIN_EMAILS),
  /** Shared secret for triggering scheduled jobs over HTTP. */
  cronSecret: process.env.CRON_SECRET ?? "",
  isProduction: process.env.NODE_ENV === "production",
  vapidPublicKey: process.env.VAPID_PUBLIC_KEY ?? "",
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY ?? "",
};
