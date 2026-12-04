/**
 * Environment variable validation.
 *
 * Import this once in the server entry to assert that required variables
 * are set. In production, missing secrets throw immediately so the app
 * fails fast rather than running with insecure defaults.
 */
import "server-only";

const isProd = process.env.NODE_ENV === "production";

const required = isProd
  ? ["SESSION_SECRET", "DATABASE_URL"]
  : [];

const missing = required.filter((k) => !process.env[k]);
if (missing.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missing.join(", ")}. ` +
      `Set them in your .env file or deployment platform.`,
  );
}

// Warn (not throw) if SESSION_SECRET is the dev default in production.
if (
  isProd &&
  (process.env.SESSION_SECRET?.includes("dev-secret-change-me") ||
   process.env.SESSION_SECRET?.includes("replace-with-a-long-random-secret"))
) {
  console.warn(
    "[security] SESSION_SECRET is using the dev default. Set a strong, unique secret.",
  );
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  SESSION_SECRET: process.env.SESSION_SECRET ?? "",
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  isProd,
};
