
import "reflect-metadata";

import { DataSource } from "typeorm";
import pg from "pg";

import { Profile } from "@/domain/users/backend/profile.entity";

const databaseUrl = process.env.DATABASE_URL ?? "";

const isLocalDatabase =
  databaseUrl.includes("localhost") ||
  databaseUrl.includes("127.0.0.1");

const ssl = isLocalDatabase
  ? false
  : { rejectUnauthorized: false };

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,

  // Necesario para resolver pg correctamente con pnpm.
  driver: pg,

  ssl,

  // El esquema se administra mediante SQL y migraciones.
  synchronize: false,

  logging: process.env.NODE_ENV === "development",

  entities: [
    Profile,
  ],

  migrations: [],
  subscribers: [],

  extra: {
    max: Number(process.env.DB_POOL_MAX ?? 3),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  },
});

// ------------------------------------------------------------
// Lazy connection accessor
// ------------------------------------------------------------

const globalForDataSource = globalThis as typeof globalThis & {
  __appDataSourcePromise?: Promise<DataSource> | null;
};

export function getDataSource(): Promise<DataSource> {
  if (AppDataSource.isInitialized) {
    return Promise.resolve(AppDataSource);
  }

  if (!globalForDataSource.__appDataSourcePromise) {
    globalForDataSource.__appDataSourcePromise =
      AppDataSource.initialize().catch((error) => {
        globalForDataSource.__appDataSourcePromise = null;
        throw error;
      });
  }

  return globalForDataSource.__appDataSourcePromise;
}
