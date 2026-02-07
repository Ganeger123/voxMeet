import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../config/database.js';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Simple migration runner
 * Runs all .sql files in the migrations directory
 */
async function runMigrations() {
    const migrationsDir = path.join(__dirname, '../../migrations');

    console.log('🔄 Running database migrations...\n');

    try {
        // Get all .sql files
        const files = fs.readdirSync(migrationsDir)
            .filter(file => file.endsWith('.sql'))
            .sort();

        if (files.length === 0) {
            console.log('ℹ️  No migration files found');
            return;
        }

        for (const file of files) {
            const filePath = path.join(migrationsDir, file);
            const sql = fs.readFileSync(filePath, 'utf-8');

            console.log(`  📄 Running: ${file}`);

            await pool.query(sql);

            console.log(`  ✅ Completed: ${file}\n`);
        }

        console.log('✅ All migrations completed successfully!\n');
    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

// Run migrations
runMigrations();
