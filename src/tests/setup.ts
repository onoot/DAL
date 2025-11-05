import { afterAll, beforeAll } from 'bun:test';
import { initDatabase } from '../infrastructure/config/database';

const db = initDatabase(process.env.DATABASE_URL!);

beforeAll(async () => {
  await db.authenticate();
  await db.getQueryInterface().dropAllTables();
  await db.sync();
});

afterAll(async () => {
  await db.close();
});