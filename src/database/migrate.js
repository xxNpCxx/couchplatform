const db = require('./connection');

const createTables = async () => {
    try {
        const tablePrefix = process.env.TABLE_PREFIX || 'consultation_';
        
        // Таблица для хранения доступных слотов времени
        await db.query(`
            CREATE TABLE IF NOT EXISTS ${tablePrefix}available_slots (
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

        // Таблица для хранения пользователей бота
        await db.query(`
            CREATE TABLE IF NOT EXISTS ${tablePrefix}users (
                user_id BIGINT PRIMARY KEY,
                first_name VARCHAR(255),
                last_name VARCHAR(255),
                username VARCHAR(100),
                phone VARCHAR(32),
                language_code VARCHAR(10),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Таблица для хранения записей на консультации
        await db.query(`
            CREATE TABLE IF NOT EXISTS ${tablePrefix}consultations (
                id SERIAL PRIMARY KEY,
                slot_id INTEGER REFERENCES ${tablePrefix}available_slots(id) ON DELETE CASCADE,
                user_id BIGINT NOT NULL,
                user_name VARCHAR(255),
                user_phone VARCHAR(20),
                username VARCHAR(100),
                status VARCHAR(20) DEFAULT 'confirmed',
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Таблица для хранения настроек администратора
        await db.query(`
            CREATE TABLE IF NOT EXISTS ${tablePrefix}admin_settings (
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
            CREATE INDEX IF NOT EXISTS idx_${tablePrefix}available_slots_date ON ${tablePrefix}available_slots(date);
            CREATE INDEX IF NOT EXISTS idx_${tablePrefix}available_slots_available ON ${tablePrefix}available_slots(is_available);
            CREATE INDEX IF NOT EXISTS idx_${tablePrefix}users_username ON ${tablePrefix}users(username);
            CREATE INDEX IF NOT EXISTS idx_${tablePrefix}users_phone ON ${tablePrefix}users(phone);
            CREATE INDEX IF NOT EXISTS idx_${tablePrefix}consultations_user_id ON ${tablePrefix}consultations(user_id);
            CREATE INDEX IF NOT EXISTS idx_${tablePrefix}consultations_slot_id ON ${tablePrefix}consultations(slot_id);
        `);

        // Вставляем дефолтные настройки администратора
        await db.query(`
            INSERT INTO ${tablePrefix}admin_settings (working_hours_start, working_hours_end, consultation_duration, timezone)
            VALUES (9, 18, 60, 'Europe/Moscow')
            ON CONFLICT DO NOTHING;
        `);

        console.log(`✅ Database tables created successfully with prefix: ${tablePrefix}`);
    } catch (error) {
        console.error('❌ Error creating tables:', error);
        throw error;
    }
};

// Миграция для добавления поля username к существующим таблицам
const addUsernameField = async () => {
    try {
        const tablePrefix = process.env.TABLE_PREFIX || 'consultation_';
        
        // Проверяем, существует ли поле username
        const checkColumn = await db.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = '${tablePrefix}consultations' 
            AND column_name = 'username'
        `);
        
        if (checkColumn.rows.length === 0) {
            // Добавляем поле username
            await db.query(`
                ALTER TABLE ${tablePrefix}consultations 
                ADD COLUMN username VARCHAR(100)
            `);
            console.log('✅ Field username added to consultations table');
        } else {
            console.log('ℹ️ Field username already exists');
        }
    } catch (error) {
        console.error('❌ Error adding username field:', error);
        throw error;
    }
};

// Миграция для создания таблицы пользователей, если она отсутствует
const addUsersTable = async () => {
    try {
        const tablePrefix = process.env.TABLE_PREFIX || 'consultation_';

        await db.query(`
            CREATE TABLE IF NOT EXISTS ${tablePrefix}users (
                user_id BIGINT PRIMARY KEY,
                first_name VARCHAR(255),
                last_name VARCHAR(255),
                username VARCHAR(100),
                phone VARCHAR(32),
                language_code VARCHAR(10),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(`
            CREATE INDEX IF NOT EXISTS idx_${tablePrefix}users_username ON ${tablePrefix}users(username);
            CREATE INDEX IF NOT EXISTS idx_${tablePrefix}users_phone ON ${tablePrefix}users(phone);
        `);

        console.log('✅ Users table ensured');
    } catch (error) {
        console.error('❌ Error ensuring users table:', error);
        throw error;
    }
};

// Миграция для добавления флага отправленного напоминания за 15 минут
const addReminderField = async () => {
    try {
        const tablePrefix = process.env.TABLE_PREFIX || 'consultation_';
        const checkColumn = await db.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = '${tablePrefix}consultations' 
            AND column_name = 'reminder_15_sent'
        `);

        if (checkColumn.rows.length === 0) {
            await db.query(`
                ALTER TABLE ${tablePrefix}consultations 
                ADD COLUMN reminder_15_sent BOOLEAN DEFAULT false
            `);
            console.log('✅ Field reminder_15_sent added to consultations table');
        } else {
            console.log('ℹ️ Field reminder_15_sent already exists');
        }
    } catch (error) {
        console.error('❌ Error adding reminder_15_sent field:', error);
        throw error;
    }
};

const runMigrations = async () => {
    try {
        await createTables();
        await addUsersTable();
        await addUsernameField();
        await addReminderField();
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

// Безопасный запуск миграций из кода приложения
const ensureMigrations = async () => {
    try {
        await addUsersTable();
        await addUsernameField();
        await addReminderField();
    } catch (error) {
        console.error('❌ ensureMigrations failed:', error);
        // не пробрасываем, чтобы не ронять приложение при минорных миграциях
    }
};

module.exports = { createTables, addUsernameField, addReminderField, ensureMigrations, addUsersTable };