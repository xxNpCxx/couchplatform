#!/usr/bin/env node

/**
 * Тестовый скрипт для проверки нового календаря
 */

const moment = require('moment-timezone');

// Тестовая функция генерации календаря (копия из calendarKeyboard)
async function generateTestCalendar(year, month, nextAvailableDay = null) {
    const keyboard = [];
    const timezone = 'Europe/Moscow';
    const currentDate = moment.tz(`${year}-${month.toString().padStart(2, '0')}-01`, timezone);
    const daysInMonth = currentDate.daysInMonth();
    const firstDayOfWeek = currentDate.isoWeekday() - 1; // Понедельник=0, Воскресенье=6
    const today = moment.tz(timezone);
    
    // Заголовок с месяцем и годом
    const monthNames = [
        'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
    ];
    
    keyboard.push([{
        text: `${monthNames[month - 1]} ${year}`,
        callback_data: 'calendar_header'
    }]);

    // Дни недели
    const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    keyboard.push(weekDays.map(day => ({
        text: day,
        callback_data: 'weekday'
    })));

    // Дни месяца
    let week = [];
    
    // Добавляем пустые ячейки для начала месяца
    for (let i = 0; i < firstDayOfWeek; i++) {
        week.push({
            text: ' ',
            callback_data: 'empty'
        });
    }

    // Добавляем дни месяца
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
        const dateMoment = moment.tz(dateStr, timezone);
        const isToday = dateMoment.isSame(today, 'day');
        const isPast = dateMoment.isBefore(today, 'day');
        const isNextAvailable = nextAvailableDay === dateStr;
        
        let dayText = day.toString();
        let callbackData = `date_${dateStr}`;
        
        // Обработка разных состояний дня
        if (isPast) {
            // Прошедшие дни - недоступны
            dayText = `❌${day}`;
            callbackData = 'past_date';
        } else if (isToday) {
            // Сегодняшний день - выделяем цветом
            dayText = `🔵${day}`;
        } else if (isNextAvailable) {
            // Ближайший свободный день - показываем эмодзи
            dayText = `🎯${day}`;
        }
        
        week.push({
            text: dayText,
            callback_data: callbackData
        });

        if (week.length === 7) {
            keyboard.push(week);
            week = [];
        }
    }

    // Добавляем оставшиеся дни
    if (week.length > 0) {
        keyboard.push(week);
    }

    // Навигация по месяцам
    const prevMonth = currentDate.clone().subtract(1, 'month');
    const nextMonth = currentDate.clone().add(1, 'month');
    
    const navRow = [];
    
    // Кнопка "Назад" - ограничиваем прошлые месяцы
    const minMonth = today.clone().subtract(1, 'year');
    
    if (prevMonth.isAfter(minMonth)) {
        navRow.push({
            text: '◀️ Назад',
            callback_data: `month_${prevMonth.year()}_${prevMonth.month() + 1}`
        });
    } else {
        navRow.push({
            text: '◀️ Назад',
            callback_data: 'month_limit_reached'
        });
    }

    // Кнопка "Сегодня"
    if (currentDate.month() === today.month() && currentDate.year() === today.year()) {
        navRow.push({
            text: '🔵 Сегодня',
            callback_data: `date_${today.format('YYYY-MM-DD')}`
        });
    } else {
        navRow.push({
            text: 'Сегодня',
            callback_data: `date_${today.format('YYYY-MM-DD')}`
        });
    }

    // Кнопка "Вперед"
    const maxMonth = today.clone().add(6, 'months');
    
    if (nextMonth.isBefore(maxMonth)) {
        navRow.push({
            text: 'Вперед ▶️',
            callback_data: `month_${nextMonth.year()}_${nextMonth.month() + 1}`
        });
    } else {
        navRow.push({
            text: 'Вперед ▶️',
            callback_data: 'month_limit_reached'
        });
    }

    keyboard.push(navRow);

    return keyboard;
}

// Функция для отображения календаря в консоли
function displayCalendar(keyboard) {
    console.log('\n📅 Календарь:');
    console.log('='.repeat(50));
    
    keyboard.forEach((row, rowIndex) => {
        if (rowIndex === 0) {
            // Заголовок месяца
            console.log(`\n${row[0].text}`);
            console.log('-'.repeat(30));
        } else if (rowIndex === 1) {
            // Дни недели
            const weekDays = row.map(btn => btn.text.padStart(4));
            console.log(weekDays.join(' '));
            console.log('-'.repeat(30));
        } else if (rowIndex < keyboard.length - 1) {
            // Дни месяца
            const days = row.map(btn => {
                if (btn.text === ' ') return '   ';
                return btn.text.padStart(4);
            });
            console.log(days.join(' '));
        } else {
            // Навигация
            const nav = row.map(btn => btn.text);
            console.log('\n' + nav.join(' | '));
        }
    });
    
    console.log('\n' + '='.repeat(50));
}

// Тестирование календаря
async function testCalendar() {
    console.log('🧪 Тестирование нового календаря\n');
    
    const today = moment.tz('Europe/Moscow');
    const currentYear = today.year();
    const currentMonth = today.month() + 1;
    
    console.log(`📅 Сегодня: ${today.format('DD MMMM YYYY')}`);
    console.log(`🎯 Текущий месяц: ${currentMonth}/${currentYear}\n`);
    
    // Тест 1: Текущий месяц
    console.log('📋 Тест 1: Текущий месяц');
    const keyboard1 = await generateTestCalendar(currentYear, currentMonth, '2025-01-25'); // Тестовый ближайший день
    displayCalendar(keyboard1);
    
    // Тест 2: Следующий месяц
    console.log('\n📋 Тест 2: Следующий месяц');
    const nextMonth = today.clone().add(1, 'month');
    const keyboard2 = await generateTestCalendar(nextMonth.year(), nextMonth.month() + 1, '2025-02-15');
    displayCalendar(keyboard2);
    
    // Тест 3: Предыдущий месяц (должен показывать прошедшие дни)
    console.log('\n📋 Тест 3: Предыдущий месяц');
    const prevMonth = today.clone().subtract(1, 'month');
    const keyboard3 = await generateTestCalendar(prevMonth.year(), prevMonth.month() + 1);
    displayCalendar(keyboard3);
    
    // Объяснение символов
    console.log('\n📝 Объяснение символов:');
    console.log('🔵 - Сегодняшний день');
    console.log('🎯 - Ближайший свободный день');
    console.log('❌ - Прошедшие дни (недоступны)');
    console.log('(число) - Обычные дни');
    console.log('🔵 Сегодня - Кнопка "Сегодня" в текущем месяце');
    
    console.log('\n✅ Тестирование завершено');
}

// Запуск тестов
if (require.main === module) {
    testCalendar().catch(error => {
        console.error('💥 Ошибка при тестировании:', error);
        process.exit(1);
    });
}

module.exports = { generateTestCalendar, displayCalendar, testCalendar }; 