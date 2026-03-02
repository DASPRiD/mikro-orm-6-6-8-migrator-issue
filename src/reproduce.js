'use strict';

/**
 * Reproduction case for MikroORM 6.6.8 migrator snapshot issue.
 *
 * In MikroORM 6.6.8, the migrator was changed to always write a snapshot file
 * after running migrations (when `snapshot: true`, which is the default). This
 * causes failures in read-only environments such as production Docker images,
 * because the snapshot file cannot be written.
 *
 * This script demonstrates the issue by making the migrations directory
 * read-only (simulating a production Docker image) and then running migrations.
 *
 * Usage:
 *   node src/reproduce.js          # demonstrates the bug
 *   node src/reproduce.js --fixed  # demonstrates the fix (snapshot: false)
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { MikroORM } = require('@mikro-orm/core');
const { Migrator } = require('@mikro-orm/migrations');
const { SqliteDriver } = require('@mikro-orm/sqlite');

const isFixed = process.argv.includes('--fixed');
const migrationsDir = path.join(__dirname, 'migrations');

async function run() {
    // Create a temporary directory for the SQLite DB so it's writable
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mikro-orm-repro-'));
    const dbPath = path.join(tmpDir, 'db.sqlite3');

    // Make the migrations directory read-only to simulate a production Docker image
    fs.chmodSync(migrationsDir, 0o555);

    console.log(`Migrations directory is now read-only: ${migrationsDir}`);
    console.log(`Running with snapshot: ${isFixed ? 'false (fix applied)' : 'true (default, demonstrates bug)'}`);
    console.log('---');

    try {
        const orm = await MikroORM.init({
            driver: SqliteDriver,
            dbName: dbPath,
            migrations: {
                path: migrationsDir,
                snapshot: isFixed ? false : true,
            },
            extensions: [Migrator],
            discovery: { warnWhenNoEntities: false },
        });

        try {
            await orm.getMigrator().up();
            console.log('✅ Migrations ran successfully.');
        } finally {
            await orm.close();
        }
    } catch (err) {
        console.error('❌ Migration failed with error:');
        console.error(err.message);
        process.exitCode = 1;
    } finally {
        // Restore write permissions so cleanup can happen
        fs.chmodSync(migrationsDir, 0o755);
        fs.rmSync(tmpDir, { recursive: true });
    }
}

run();
