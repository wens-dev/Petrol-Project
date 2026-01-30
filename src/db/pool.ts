import mysql, { PoolConnection, ResultSetHeader } from "mysql2/promise";
import { env } from "../config/env";

export const pool = mysql.createPool({
  host: env.dbHost,
  port: env.dbPort,
  user: env.dbUser,
  password: env.dbPassword,
  database: env.dbName,
  connectionLimit: 10,
  namedPlaceholders: true,
});

export const query = async <T>(sql: string, params?: Record<string, unknown>) => {
  const [rows] = await pool.execute(sql, params);
  return rows as T;
};

export const execute = async (
  sql: string,
  params?: Record<string, unknown>
): Promise<ResultSetHeader> => {
  const [result] = await pool.execute(sql, params);
  return result as ResultSetHeader;
};

export const withTransaction = async <T>(
  handler: (connection: PoolConnection) => Promise<T>
): Promise<T> => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await handler(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
