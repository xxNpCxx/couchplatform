require('dotenv').config();
const moment = require('moment-timezone');
const db = require('../src/database/connection');
const CalendarService = require('../src/services/calendarService');

const calendarService = new CalendarService();

async function updateSlots() {
    try {
        console.log('🔄 Обновление временных слотов...\n');

        // Получаем текущие настройки
        const settings = await calendarService.getAdminSettings();
        console.log('📋 Текущие настройки:');
        console.log(`   Рабочие часы: ${settings.working_hours_start}:00 - ${settings.working_hours_end}:00`);
        console.log(`   Длительность консультации: ${settings.consultation_duration} минут`);
        console.log(`   Часовой пояс: ${settings.timezone}\n`);

        // Получаем все даты, для которых есть слоты
        const result = await db.query(`
            SELECT DISTINCT date 
            FROM ${calendarService.tablePrefix}available_slots 
            WHERE date >= CURRENT_DATE
            ORDER BY date
        `);

        if (result.rows.length === 0) {
            console.log('📋 Нет слотов для обновления');
            return;
        }

        console.log(`📅 Найдено дат для обновления: ${result.rows.length}`);

        let updatedCount = 0;
        let deletedCount = 0;

        for (const row of result.rows) {
            const date = row.date;
            console.log(`\n🔄 Обновление слотов для ${date}...`);

            // Удаляем старые слоты для этой даты
            const deleteResult = await db.query(`
                DELETE FROM ${calendarService.tablePrefix}available_slots 
                WHERE date = $1
            `, [date]);
            deletedCount += deleteResult.rowCount;

            // Генерируем новые слоты
            const newSlots = await calendarService.generateSlotsForDate(date);
            
            // Добавляем новые слоты
            for (const slot of newSlots) {
                await db.query(`
                    INSERT INTO ${calendarService.tablePrefix}available_slots (date, start_time, end_time)
                    VALUES ($1, $2, $3)
                `, [slot.date, slot.start_time, slot.end_time]);
            }
            updatedCount += newSlots.length;

            console.log(`   ✅ Удалено старых слотов: ${deleteResult.rowCount}`);
            console.log(`   ✅ Добавлено новых слотов: ${newSlots.length}`);
            
            // Показываем новые слоты
            newSlots.forEach(slot => {
                console.log(`      🕐 ${slot.start_time} - ${slot.end_time}`);
            });
        }

        console.log(`\n📊 Итоги обновления:`);
        console.log(`   Удалено старых слотов: ${deletedCount}`);
        console.log(`   Добавлено новых слотов: ${updatedCount}`);
        console.log(`   Обновлено дат: ${result.rows.length}`);

        console.log('\n✅ Обновление завершено!');

    } catch (error) {
        console.error('❌ Ошибка при обновлении слотов:', error);
        throw error;
    } finally {
        await db.end();
    }
}

// Запуск скрипта
if (require.main === module) {
    updateSlots()
        .then(() => {
            console.log('\n🎉 Скрипт выполнен успешно!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('\n💥 Ошибка выполнения скрипта:', error);
            process.exit(1);
        });
}

module.exports = { updateSlots }; 