#!/usr/bin/env node

/**
 * Скрипт для проверки и настройки рабочих часов
 */

require('dotenv').config();
const calendarService = require('../src/services/calendarService');

async function checkWorkingHours() {
    try {
        console.log('🔍 Проверка настроек рабочих часов...\n');
        
        // Получаем текущие настройки
        const settings = await calendarService.getAdminSettings();
        
        console.log('📋 Текущие настройки:');
        console.log(`🕐 Рабочие часы: ${settings.working_hours_start}:00 - ${settings.working_hours_end}:00`);
        console.log(`⏱️ Длительность консультации: ${settings.consultation_duration} минут`);
        console.log(`🌍 Часовой пояс: ${settings.timezone}\n`);
        
        // Генерируем слоты для сегодняшней даты для проверки
        const today = new Date().toISOString().split('T')[0];
        console.log(`📅 Генерация слотов для даты: ${today}`);
        
        const slots = await calendarService.generateSlotsForDate(today);
        
        console.log(`✅ Сгенерировано слотов: ${slots.length}`);
        
        if (slots.length > 0) {
            console.log('\n📋 Временные слоты:');
            slots.forEach((slot, index) => {
                console.log(`${index + 1}. ${slot.start_time} - ${slot.end_time}`);
            });
        } else {
            console.log('❌ Слоты не сгенерированы. Проверьте настройки рабочих часов.');
        }
        
        // Проверяем, что слоты соответствуют рабочим часам
        const startHour = settings.working_hours_start;
        const endHour = settings.working_hours_end;
        const duration = settings.consultation_duration;
        
        console.log(`\n🔍 Проверка соответствия настройкам:`);
        console.log(`Начало: ${startHour}:00`);
        console.log(`Конец: ${endHour}:00`);
        console.log(`Длительность: ${duration} минут`);
        
        if (slots.length > 0) {
            const firstSlot = slots[0];
            const lastSlot = slots[slots.length - 1];
            
            console.log(`\n📊 Первый слот: ${firstSlot.start_time}`);
            console.log(`📊 Последний слот: ${lastSlot.end_time}`);
            
            if (firstSlot.start_time === `${startHour.toString().padStart(2, '0')}:00`) {
                console.log('✅ Первый слот соответствует началу рабочего дня');
            } else {
                console.log('❌ Первый слот не соответствует началу рабочего дня');
            }
            
            const expectedEndTime = `${endHour.toString().padStart(2, '0')}:00`;
            if (lastSlot.end_time === expectedEndTime) {
                console.log('✅ Последний слот соответствует концу рабочего дня');
            } else {
                console.log(`❌ Последний слот не соответствует концу рабочего дня (ожидается: ${expectedEndTime})`);
            }
        }
        
    } catch (error) {
        console.error('❌ Ошибка при проверке рабочих часов:', error);
    }
}

// Запуск проверки
if (require.main === module) {
    checkWorkingHours().then(() => {
        console.log('\n✅ Проверка завершена');
        process.exit(0);
    }).catch(error => {
        console.error('💥 Критическая ошибка:', error);
        process.exit(1);
    });
}

module.exports = { checkWorkingHours }; 