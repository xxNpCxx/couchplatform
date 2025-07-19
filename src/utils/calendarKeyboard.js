const moment = require('moment-timezone');

class CalendarKeyboard {
    constructor() {
        this.timezone = process.env.TIMEZONE || 'Europe/Moscow';
    }

    // Генерация календаря на месяц
    generateMonthCalendar(year, month, selectedDate = null) {
        const keyboard = [];
        const currentDate = moment.tz(`${year}-${month.toString().padStart(2, '0')}-01`, this.timezone);
        const daysInMonth = currentDate.daysInMonth();
        const firstDayOfWeek = currentDate.day();
        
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
            const isToday = moment.tz(dateStr, this.timezone).isSame(moment.tz(this.timezone), 'day');
            const isSelected = selectedDate === dateStr;
            
            let dayText = day.toString();
            if (isToday) dayText = `[${day}]`;
            if (isSelected) dayText = `(${day})`;
            
            week.push({
                text: dayText,
                callback_data: `date_${dateStr}`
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
        
        // Кнопка "Назад" - всегда показываем, но ограничиваем прошлые месяцы
        const currentMonth = moment.tz(this.timezone);
        const minMonth = currentMonth.clone().subtract(1, 'year'); // Можно смотреть на год назад
        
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

        navRow.push({
            text: 'Сегодня',
            callback_data: `date_${moment.tz(this.timezone).format('YYYY-MM-DD')}`
        });

        // Кнопка "Вперед" - можно смотреть на 6 месяцев вперед
        const maxMonth = currentMonth.clone().add(6, 'months');
        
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

    // Генерация клавиатуры с временными слотами
    generateTimeSlotsKeyboard(slots, date) {
        const keyboard = [];
        
        // Заголовок с датой
        const dateMoment = moment.tz(date, this.timezone);
        const dateText = dateMoment.format('DD MMMM YYYY, dddd');
        keyboard.push([{
            text: `📅 ${dateText}`,
            callback_data: 'date_header'
        }]);

        // Временные слоты
        if (slots.length === 0) {
            keyboard.push([{
                text: '❌ Нет доступных слотов',
                callback_data: 'no_slots'
            }]);
        } else {
            const timeButtons = [];
            slots.forEach((slot, index) => {
                const timeText = `${slot.start_time} - ${slot.end_time}`;
                timeButtons.push({
                    text: timeText,
                    callback_data: `slot_${slot.id}`
                });

                // Размещаем по 2 кнопки в ряд
                if (timeButtons.length === 2 || index === slots.length - 1) {
                    keyboard.push([...timeButtons]);
                    timeButtons.length = 0;
                }
            });
        }

        // Кнопка возврата к календарю
        keyboard.push([{
            text: '🔙 Назад к календарю',
            callback_data: 'back_to_calendar'
        }]);

        return keyboard;
    }

    // Генерация клавиатуры подтверждения бронирования
    generateBookingConfirmationKeyboard(slotId, date, time) {
        return [
            [{
                text: `✅ Подтвердить запись`,
                callback_data: `confirm_booking_${slotId}`
            }],
            [{
                text: '❌ Отменить',
                callback_data: 'cancel_booking'
            }],
            [{
                text: '🔙 Назад к времени',
                callback_data: `back_to_slots_${date}`
            }]
        ];
    }

    // Генерация клавиатуры для администратора
    generateAdminKeyboard() {
        return [
            [{
                text: '📅 Управление календарем',
                callback_data: 'admin_calendar'
            }],
            [{
                text: '👥 Все записи',
                callback_data: 'admin_bookings'
            }],
            [{
                text: '⚙️ Настройки',
                callback_data: 'admin_settings'
            }],
            [{
                text: '📊 Статистика',
                callback_data: 'admin_stats'
            }]
        ];
    }

    // Генерация клавиатуры настроек администратора
    generateAdminSettingsKeyboard() {
        return [
            [{
                text: '🕐 Рабочие часы',
                callback_data: 'admin_working_hours'
            }],
            [{
                text: '⏱️ Длительность консультации',
                callback_data: 'admin_duration'
            }],
            [{
                text: '🌍 Часовой пояс',
                callback_data: 'admin_timezone'
            }],
            [{
                text: '🔙 Назад',
                callback_data: 'admin_back'
            }]
        ];
    }

    // Генерация клавиатуры для отмены записи
    generateCancelBookingKeyboard(bookings) {
        const keyboard = [];
        
        if (bookings.length === 0) {
            keyboard.push([{
                text: '❌ У вас нет активных записей',
                callback_data: 'no_bookings'
            }]);
        } else {
            bookings.forEach(booking => {
                const dateText = moment.tz(booking.date, this.timezone).format('DD.MM.YYYY');
                const timeText = `${booking.start_time} - ${booking.end_time}`;
                
                keyboard.push([{
                    text: `❌ ${dateText} ${timeText}`,
                    callback_data: `cancel_booking_${booking.id}`
                }]);
            });
        }

        keyboard.push([{
            text: '🔙 Назад',
            callback_data: 'back_to_main'
        }]);

        return keyboard;
    }

    // Генерация основной inline клавиатуры (без кнопки главного меню)
    generateMainInlineKeyboard() {
        return [
            [{
                text: '📅 Записаться на консультацию',
                callback_data: 'book_consultation'
            }],
            [{
                text: '📋 Мои записи',
                callback_data: 'my_bookings'
            }],
            [{
                text: '❌ Отменить запись',
                callback_data: 'cancel_my_booking'
            }],
            [{
                text: 'ℹ️ Информация',
                callback_data: 'info'
            }]
        ];
    }

    // Генерация reply клавиатуры с кнопкой главного меню
    generateMainReplyKeyboard() {
        return {
            keyboard: [
                ['🏠 Главное меню']
            ],
            resize_keyboard: true,
            one_time_keyboard: false
        };
    }

    // Генерация inline клавиатуры для выбора действия
    generateInlineKeyboard(buttons) {
        return buttons.map(row => 
            row.map(button => ({
                text: button.text,
                callback_data: button.callback_data
            }))
        );
    }
}

module.exports = new CalendarKeyboard(); 