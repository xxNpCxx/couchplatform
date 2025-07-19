require('dotenv').config();
const moment = require('moment-timezone');
const db = require('../src/database/connection');

async function fixTimeFormat() {
    try {
        console.log('🔧 Исправление формата времени в слотах...\n');

        // Получаем все слоты с неправильным форматом времени
        const result = await db.query(`
            SELECT id, date, start_time, end_time 
            FROM consultation_available_slots 
            WHERE start_time LIKE '%:%:%' OR end_time LIKE '%:%:%'
            ORDER BY date, start_time
        `);

        if (result.rows.length === 0) {
            console.log('✅ Все слоты уже имеют правильный формат времени (HH:mm)');
            return;
        }

        console.log(`📊 Найдено слотов с неправильным форматом: ${result.rows.length}\n`);

        let fixedCount = 0;

        for (const slot of result.rows) {
            console.log(`🔄 Исправление слота ID: ${slot.id}`);
            console.log(`   Дата: ${slot.date}`);
            console.log(`   Старое время: ${slot.start_time} - ${slot.end_time}`);

            // Исправляем формат времени
            let newStartTime = slot.start_time;
            let newEndTime = slot.end_time;

            // Если время в формате HH:mm:ss, обрезаем до HH:mm
            if (slot.start_time.includes(':')) {
                const startParts = slot.start_time.split(':');
                newStartTime = `${startParts[0]}:${startParts[1]}`;
            }

            if (slot.end_time.includes(':')) {
                const endParts = slot.end_time.split(':');
                newEndTime = `${endParts[0]}:${endParts[1]}`;
            }

            console.log(`   Новое время: ${newStartTime} - ${newEndTime}`);

            // Обновляем слот в базе данных
            await db.query(`
                UPDATE consultation_available_slots 
                SET start_time = $1, end_time = $2 
                WHERE id = $3
            `, [newStartTime, newEndTime, slot.id]);

            fixedCount++;
            console.log(`   ✅ Исправлено\n`);
        }

        console.log(`📊 Итоги исправления:`);
        console.log(`   Исправлено слотов: ${fixedCount}`);

        // Проверяем, что все исправлено
        const checkResult = await db.query(`
            SELECT COUNT(*) as count 
            FROM consultation_available_slots 
            WHERE start_time LIKE '%:%:%' OR end_time LIKE '%:%:%'
        `);

        if (checkResult.rows[0].count === 0) {
            console.log(`✅ Все слоты теперь имеют правильный формат времени!`);
        } else {
            console.log(`⚠️ Осталось слотов с неправильным форматом: ${checkResult.rows[0].count}`);
        }

        console.log('\n✅ Исправление завершено!');

    } catch (error) {
        console.error('❌ Ошибка при исправлении формата времени:', error);
        throw error;
    } finally {
        await db.end();
    }
}

// Запуск скрипта
if (require.main === module) {
    fixTimeFormat()
        .then(() => {
            console.log('\n🎉 Скрипт выполнен успешно!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('\n💥 Ошибка выполнения скрипта:', error);
            process.exit(1);
        });
}

module.exports = { fixTimeFormat }; 