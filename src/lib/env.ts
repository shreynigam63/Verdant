import "server-only";

/** Read an environment variable; returns undefined if it is missing or blank. */
export function env(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() !== "" ? v.trim() : undefined;
}

/** Read an environment variable that the app cannot work without. */
export function requireEnv(name: string): string {
  const v = env(name);
  if (!v) throw new Error(`Missing required environment variable: ${name}`);
  return v;
}

export function siteUrl(): string {
  return (env("SITE_URL") ?? "http://localhost:3000").replace(/\/+$/, "");
}

/** Which optional integrations are configured (shown on the dashboard). */
export function integrationStatus() {
  return {
    cloudinary: !!(env("CLOUDINARY_CLOUD_NAME") && env("CLOUDINARY_API_KEY") && env("CLOUDINARY_API_SECRET")),
    email: !!(env("RESEND_API_KEY") && env("NOTIFY_EMAIL_TO")),
    whatsapp: !!(env("CALLMEBOT_PHONE") && env("CALLMEBOT_API_KEY")),
    siteUrl: !!env("SITE_URL"),
  };
}
