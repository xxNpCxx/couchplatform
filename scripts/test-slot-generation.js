#!/usr/bin/env node

/**
 * Тестовый скрипт для проверки генерации слотов
 */

const moment = require('moment-timezone');

// Симуляция настроек из env
const envSettings = {
    TIMEZONE: 'Europe/Moscow',
    CONSULTATION_DURATION_MINUTES: 60,
    WORKING_HOURS_START: 9,
    WORKING_HOURS_END: 18
};

// Симуляция настроек из базы данных
const dbSettings = {
    working_hours_start: 9,
    working_hours_end: 18,
    consultation_duration: 60,
    timezone: 'Europe/Moscow'
};

console.log('🔍 Проверка генерации временных слотов...\n');

console.log('📋 Настройки из env:');
console.log(`   TIMEZONE: ${envSettings.TIMEZONE}`);
console.log(`   CONSULTATION_DURATION_MINUTES: ${envSettings.CONSULTATION_DURATION_MINUTES}`);
console.log(`   WORKING_HOURS_START: ${envSettings.WORKING_HOURS_START}`);
console.log(`   WORKING_HOURS_END: ${envSettings.WORKING_HOURS_END}\n`);

console.log('📋 Настройки из базы данных:');
console.log(`   working_hours_start: ${dbSettings.working_hours_start}`);
console.log(`   working_hours_end: ${dbSettings.working_hours_end}`);
console.log(`   consultation_duration: ${dbSettings.consultation_duration}`);
console.log(`   timezone: ${dbSettings.timezone}\n`);

// Функция генерации слотов (как в calendarService.js)
function generateSlotsForDate(date, settings) {
    const timezone = settings.timezone || 'Europe/Moscow';
    const slots = [];
    const startHour = settings.working_hours_start;
    const endHour = settings.working_hours_end;
    const duration = settings.consultation_duration;

    const currentDate = moment.tz(date, timezone);
    const startTime = currentDate.clone().hour(startHour).minute(0);
    const endTime = currentDate.clone().hour(endHour).minute(0);

    console.log(`📅 Генерация слотов для даты: ${date}`);
    console.log(`   Часовой пояс: ${timezone}`);
    console.log(`   Рабочие часы: ${startHour}:00 - ${endHour}:00`);
    console.log(`   Длительность консультации: ${duration} минут\n`);

    while (startTime.isBefore(endTime)) {
        const slotEndTime = startTime.clone().add(duration, 'minutes');
        
        if (slotEndTime.isAfter(endTime)) break;

        const slot = {
            date: currentDate.format('YYYY-MM-DD'),
            start_time: startTime.format('HH:mm'),
            end_time: slotEndTime.format('HH:mm')
        };

        slots.push(slot);
        console.log(`   🕐 ${slot.start_time} - ${slot.end_time}`);

        startTime.add(duration, 'minutes');
    }

    return slots;
}

// Тестируем с разными настройками
const testDate = '2025-07-20';

console.log('🧪 Тест 1: Настройки из env');
const slotsFromEnv = generateSlotsForDate(testDate, {
    timezone: envSettings.TIMEZONE,
    working_hours_start: envSettings.WORKING_HOURS_START,
    working_hours_end: envSettings.WORKING_HOURS_END,
    consultation_duration: envSettings.CONSULTATION_DURATION_MINUTES
});

console.log(`\n📊 Всего слотов из env: ${slotsFromEnv.length}\n`);

console.log('🧪 Тест 2: Настройки из базы данных');
const slotsFromDb = generateSlotsForDate(testDate, dbSettings);

console.log(`\n📊 Всего слотов из БД: ${slotsFromDb.length}\n`);

// Проверяем совпадение
const slotsMatch = JSON.stringify(slotsFromEnv) === JSON.stringify(slotsFromDb);
console.log(`🔍 Совпадение настроек: ${slotsMatch ? '✅ ДА' : '❌ НЕТ'}`);

if (!slotsMatch) {
    console.log('\n🚨 ПРОБЛЕМА: Настройки не совпадают!');
    console.log('   Возможные причины:');
    console.log('   1. Настройки в базе данных отличаются от env');
    console.log('   2. Нужно обновить настройки в базе данных');
    console.log('   3. Нужно пересоздать слоты для дат');
} else {
    console.log('\n✅ Настройки совпадают!');
}

console.log('\n✅ Проверка завершена'); 