const db = require('./connection');

const createTables = async () => {
    try {
        // Таблица для хранения доступных слотов времени
        await db.query(`
            CREATE TABLE IF NOT EXISTS available_slots (
                id SERIAL PRIMARY KEY,
                date DATE NOT NULL,
                start_time TIME NOT NULL,
                end_time TIME NOT NULL,
                is_available BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(date, start_time)
            );
        `);

        // Таблица для хранения записей на консультации
        await db.query(`
            CREATE TABLE IF NOT EXISTS consultations (
                id SERIAL PRIMARY KEY,
                slot_id INTEGER REFERENCES available_slots(id) ON DELETE CASCADE,
                user_id BIGINT NOT NULL,
                user_name VARCHAR(255),
                user_phone VARCHAR(20),
                status VARCHAR(20) DEFAULT 'confirmed',
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Таблица для хранения настроек администратора
        await db.query(`
            CREATE TABLE IF NOT EXISTS admin_settings (
                id SERIAL PRIMARY KEY,
                working_hours_start INTEGER DEFAULT 9,
                working_hours_end INTEGER DEFAULT 18,
                consultation_duration INTEGER DEFAULT 60,
                timezone VARCHAR(50) DEFAULT 'Europe/Moscow',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Создаем индексы для оптимизации
        await db.query(`
            CREATE INDEX IF NOT EXISTS idx_available_slots_date ON available_slots(date);
            CREATE INDEX IF NOT EXISTS idx_available_slots_available ON available_slots(is_available);
            CREATE INDEX IF NOT EXISTS idx_consultations_user_id ON consultations(user_id);
            CREATE INDEX IF NOT EXISTS idx_consultations_slot_id ON consultations(slot_id);
        `);

        // Вставляем дефолтные настройки администратора
        await db.query(`
            INSERT INTO admin_settings (working_hours_start, working_hours_end, consultation_duration, timezone)
            VALUES (9, 18, 60, 'Europe/Moscow')
            ON CONFLICT DO NOTHING;
        `);

        console.log('✅ Database tables created successfully');
    } catch (error) {
        console.error('❌ Error creating tables:', error);
        throw error;
    }
};

const runMigrations = async () => {
    try {
        await createTables();
        console.log('🎉 All migrations completed successfully');
        process.exit(0);
    } catch (error) {
        console.error('💥 Migration failed:', error);
        process.exit(1);
    }
};

if (require.main === module) {
    runMigrations();
}

module.exports = { createTables }; 