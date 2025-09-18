const { Pool } = require('pg');
require('dotenv').config();

class DatabaseConnection {
    constructor() {
        this.pool = null;
        this.init();
    }

    init() {
        try {
            const shouldUseSSL = (() => {
                const url = process.env.DATABASE_URL || '';
                if (/sslmode=require/i.test(url)) return true;
                const pgssl = (process.env.PGSSLMODE || '').toLowerCase();
                return pgssl === 'require' || pgssl === 'required' || pgssl === 'true' || pgssl === '1';
            })();

            this.pool = new Pool({
                connectionString: process.env.DATABASE_URL,
                ssl: (shouldUseSSL || process.env.NODE_ENV === 'production') ? { rejectUnauthorized: false } : false,
                max: 20,
                idleTimeoutMillis: 30000,
                connectionTimeoutMillis: 2000,
            });

            this.pool.on('error', (err) => {
                console.error('Unexpected error on idle client', err);
                process.exit(-1);
            });

            console.log('✅ Database connection established');
        } catch (error) {
            console.error('❌ Database connection failed:', error);
            throw error;
        }
    }

    async query(text, params) {
        const start = Date.now();
        try {
            const res = await this.pool.query(text, params);
            const duration = Date.now() - start;
            console.log('Executed query', { text, duration, rows: res.rowCount });
            return res;
        } catch (error) {
            console.error('Query error:', error);
            throw error;
        }
    }

    async getClient() {
        const client = await this.pool.connect();
        const query = client.query;
        const release = client.release;

        client.query = (...args) => {
            client.lastQuery = args;
            return query.apply(client, args);
        };

        client.release = () => {
            client.lastQuery = null;
            return release.apply(client);
        };

        return client;
    }

    async close() {
        if (this.pool) {
            await this.pool.end();
            console.log('Database connection closed');
        }
    }
}

module.exports = new DatabaseConnection(); 