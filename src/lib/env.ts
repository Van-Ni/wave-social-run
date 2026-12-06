import { z } from "zod";

const postgresUrlSchema = z
  .string()
  .trim()
  .min(1, "PostgreSQL URL is required")
  .refine(
    (value) =>
      value.startsWith("postgresql://") || value.startsWith("postgres://"),
    "Must be a PostgreSQL connection URL",
  );

export const serverEnvSchema = z.object({
  DATABASE_URL: postgresUrlSchema,
  DIRECT_URL: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) =>
        value === undefined ||
        value === "" ||
        value.startsWith("postgresql://") ||
        value.startsWith("postgres://"),
      "DIRECT_URL must be a PostgreSQL connection URL",
    ),
  AUTH_SECRET: z
    .string()
    .trim()
    .min(32, "AUTH_SECRET must be at least 32 characters"),
  ADMIN_SIGNUP_CODE: z
    .string()
    .trim()
    .min(6, "ADMIN_SIGNUP_CODE must be at least 6 characters"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(
  rawEnv: Record<string, string | undefined>,
): ServerEnv {
  const result = serverEnvSchema.safeParse({
    DATABASE_URL: rawEnv.DATABASE_URL,
    DIRECT_URL: rawEnv.DIRECT_URL,
    AUTH_SECRET: rawEnv.AUTH_SECRET,
    ADMIN_SIGNUP_CODE: rawEnv.ADMIN_SIGNUP_CODE,
  });

  if (!result.success) {
    const invalidKeys = Object.keys(result.error.flatten().fieldErrors);
    throw new Error(
      `Invalid or missing server environment variables: ${invalidKeys.join(", ")}`,
    );
  }

  return result.data;
}

export function getServerEnv(): ServerEnv {
  return parseServerEnv(process.env);
}

