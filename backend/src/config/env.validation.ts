/**
 * Lightweight environment validator. Ensures critical secrets are present
 * before the application boots, without pulling in joi as a dependency.
 */
type EnvRecord = Record<string, unknown>;

const REQUIRED_KEYS = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'] as const;

export function validateEnv(config: EnvRecord): EnvRecord {
  const missing = REQUIRED_KEYS.filter((key) => {
    const value = config[key];
    return value === undefined || value === null || value === '';
  });

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  return config;
}
