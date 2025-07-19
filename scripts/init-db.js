require('dotenv').config();
const db = require('../src/database/connection');
const calendarService = require('../src/services/calendarService');
const moment = require('moment-timezone');

async function initializeDatabase() {
    try {
        console.log('🚀 Инициализация базы данных...');

        // Создаем таблицы
        const { createTables } = require('../src/database/migrate');
        await createTables();
        console.log('✅ Таблицы созданы');

        // Добавляем тестовые слоты на ближайшие дни
        const timezone = process.env.TIMEZONE || 'Europe/Moscow';
        const tablePrefix = process.env.TABLE_PREFIX || 'consultation_';
        const today = moment.tz(timezone);
        
        console.log(`📅 Добавление тестовых слотов (префикс таблиц: ${tablePrefix})...`);
        
        // Добавляем слоты на ближайшие 7 дней
        for (let i = 0; i < 7; i++) {
            const date = today.clone().add(i, 'days');
            const dateStr = date.format('YYYY-MM-DD');
            
            // Пропускаем выходные (суббота и воскресенье)
            if (date.day() === 0 || date.day() === 6) {
                console.log(`⏭️ Пропускаем выходной: ${dateStr}`);
                continue;
            }
            
            try {
                const slots = await calendarService.addAvailableSlots(dateStr);
                console.log(`✅ Добавлено ${slots.length} слотов для ${dateStr}`);
            } catch (error) {
                console.log(`⚠️ Слоты для ${dateStr} уже существуют`);
            }
        }

        console.log('🎉 База данных успешно инициализирована!');
        console.log('\n📋 Что дальше:');
        console.log('1. Настрой переменные окружения в .env файле');
        console.log('2. Запусти бота командой: npm start');
        console.log('3. Отправь /start боту в Telegram');

    } catch (error) {
        console.error('❌ Ошибка инициализации базы данных:', error);
        process.exit(1);
    } finally {
        await db.close();
    }
}

// Запускаем инициализацию
if (require.main === module) {
    initializeDatabase();
}

module.exports = { initializeDatabase }; 