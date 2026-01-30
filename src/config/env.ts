import dotenv from "dotenv";

dotenv.config();

const requireEnv = (key: string): string => {
  const value = process.env[key];
  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required env var: ${key}`);
  }
  return value;
};

export const env = {
  appPort: Number(process.env.APP_PORT || 3000),
  dbHost: requireEnv("DB_HOST"),
  dbPort: Number(process.env.DB_PORT || 3306),
  dbUser: requireEnv("DB_USER"),
  dbPassword: requireEnv("DB_PASSWORD"),
  dbName: requireEnv("DB_NAME"),
};
