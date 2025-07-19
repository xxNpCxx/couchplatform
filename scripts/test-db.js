require('dotenv').config();
const db = require('../src/database/connection');

async function testDatabase() {
    try {
        console.log('🧪 Тестирование подключения к базе данных...');
        
        // Проверяем подключение
        const connectionTest = await db.query('SELECT 1 as test');
        console.log('✅ Подключение к базе данных успешно');
        
        // Проверяем переменные окружения
        const tablePrefix = process.env.TABLE_PREFIX || 'consultation_';
        console.log(`📋 Префикс таблиц: ${tablePrefix}`);
        console.log(`🔗 DATABASE_URL: ${process.env.DATABASE_URL ? 'Установлен' : 'НЕ УСТАНОВЛЕН'}`);
        
        // Проверяем существование таблиц
        const tables = [
            `${tablePrefix}admin_settings`,
            `${tablePrefix}available_slots`, 
            `${tablePrefix}consultations`
        ];
        
        for (const table of tables) {
            const result = await db.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = $1
                ) as exists
            `, [table]);
            
            if (result.rows[0].exists) {
                console.log(`✅ Таблица ${table} существует`);
                
                // Проверяем количество записей
                const countResult = await db.query(`SELECT COUNT(*) as count FROM ${table}`);
                console.log(`   📊 Записей в таблице: ${countResult.rows[0].count}`);
            } else {
                console.log(`❌ Таблица ${table} НЕ существует`);
            }
        }
        
        // Проверяем доступные слоты
        const slotsResult = await db.query(`
            SELECT COUNT(*) as count 
            FROM ${tablePrefix}available_slots 
            WHERE is_available = true
        `);
        console.log(`📅 Доступных слотов: ${slotsResult.rows[0].count}`);
        
        // Проверяем записи
        const consultationsResult = await db.query(`
            SELECT COUNT(*) as count 
            FROM ${tablePrefix}consultations 
            WHERE status = 'confirmed'
        `);
        console.log(`📋 Подтвержденных записей: ${consultationsResult.rows[0].count}`);
        
        console.log('\n🎉 Тестирование завершено успешно!');
        
    } catch (error) {
        console.error('❌ Ошибка при тестировании базы данных:', error);
        console.error('💡 Проверьте:');
        console.error('   - Правильность DATABASE_URL');
        console.error('   - Доступность базы данных');
        console.error('   - Права доступа пользователя');
    } finally {
        await db.close();
    }
}

// Запускаем тест
if (require.main === module) {
    testDatabase();
}

module.exports = { testDatabase }; 