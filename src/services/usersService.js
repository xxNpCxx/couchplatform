const db = require('../database/connection');

class UsersService {
    constructor() {
        this.tablePrefix = process.env.TABLE_PREFIX || 'consultation_';
    }

    async upsertUser(input) {
        const { user_id, first_name, last_name, username, phone, language_code } = input;
        const nowFields = ', updated_at = CURRENT_TIMESTAMP';
        await db.query(`
            INSERT INTO ${this.tablePrefix}users (user_id, first_name, last_name, username, phone, language_code)
            VALUES ($1, $2, $3, $4, COALESCE($5, ''), $6)
            ON CONFLICT (user_id) DO UPDATE SET
                first_name = EXCLUDED.first_name,
                last_name = EXCLUDED.last_name,
                username = EXCLUDED.username,
                phone = CASE WHEN EXCLUDED.phone IS NOT NULL AND EXCLUDED.phone <> '' THEN EXCLUDED.phone ELSE ${this.tablePrefix}users.phone END,
                language_code = EXCLUDED.language_code,
                updated_at = CURRENT_TIMESTAMP
        `, [user_id, first_name || null, last_name || null, username || null, phone || null, language_code || null]);
    }

    async getById(userId) {
        const res = await db.query(`
            SELECT user_id, first_name, last_name, username, phone, language_code
            FROM ${this.tablePrefix}users
            WHERE user_id = $1
        `, [userId]);
        return res.rows[0] || null;
    }
}

module.exports = new UsersService();



