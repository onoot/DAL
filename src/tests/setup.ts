import { initDatabase } from '../infrastructure/config/database';

const setupTestDB = async () => {
  const db = initDatabase(process.env.DATABASE_URL!);
  
  try {
    await db.authenticate();
    await db.query(`
      DO $$ DECLARE
        r RECORD;
      BEGIN
        FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
          EXECUTE 'TRUNCATE TABLE ' || quote_ident(r.tablename) || ' RESTART IDENTITY CASCADE';
        END LOOP;
      END $$;
    `);
    console.log('Test database cleaned');
  } catch (error) {
    console.error('Error cleaning test database:', error);
  } finally {
    await db.close();
  }
};

if (import.meta.main) {
  setupTestDB();
}

export { setupTestDB };