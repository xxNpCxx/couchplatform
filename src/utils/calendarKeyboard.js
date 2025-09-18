const moment = require('moment-timezone');

class CalendarKeyboard {
    constructor() {
        this.timezone = process.env.TIMEZONE || 'Europe/Moscow';
    }

    // Генерация календаря на месяц
    async generateMonthCalendar(year, month, selectedDate = null, nextAvailableDay = null) {
        const keyboard = [];
        const currentDate = moment.tz(`${year}-${month.toString().padStart(2, '0')}-01`, this.timezone);
        const daysInMonth = currentDate.daysInMonth();
        const firstDayOfWeek = currentDate.isoWeekday() - 1; // Понедельник=0, Воскресенье=6
        const today = moment.tz(this.timezone);
        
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
            const dateMoment = moment.tz(dateStr, this.timezone);
            const isToday = dateMoment.isSame(today, 'day');
            const isPast = dateMoment.isBefore(today, 'day');
            const isSelected = selectedDate === dateStr;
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
            } else if (isSelected) {
                // Выбранный день
                dayText = `(${day})`;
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
        const minMonth = today.clone().subtract(1, 'year'); // Можно смотреть на год назад
        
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

        // Кнопка "Сегодня" - только если сегодня в этом месяце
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

        // Кнопка "Вперед" - можно смотреть на 6 месяцев вперед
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

    // Генерация клавиатуры с временными слотами
    generateTimeSlotsKeyboard(slots, date) {
        const keyboard = [];
        
        // Заголовок с датой
        const dateMoment = moment.tz(date, this.timezone);
        const dateText = this.formatRussianDate(date);
        
        // Вычисляем длительность из первого слота
        let durationText = '';
        if (slots.length > 0) {
            const firstSlot = slots[0];
            const startTime = moment.tz(`${date} ${firstSlot.start_time}`, this.timezone);
            const endTime = moment.tz(`${date} ${firstSlot.end_time}`, this.timezone);
            const durationMinutes = endTime.diff(startTime, 'minutes');
            durationText = ` (${durationMinutes} мин)`;
        }
        
        keyboard.push([{
            text: `📅 ${dateText}${durationText}`,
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
                callback_data: `back_to_slots_${slotId}`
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
                
                // Вычисляем длительность
                const startTime = moment.tz(`${booking.date} ${booking.start_time}`, this.timezone);
                const endTime = moment.tz(`${booking.date} ${booking.end_time}`, this.timezone);
                const durationMinutes = endTime.diff(startTime, 'minutes');
                
                keyboard.push([{
                    text: `❌ ${dateText} ${timeText} (${durationMinutes} мин)`,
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

    // Генерация reply клавиатуры для администратора
    generateAdminReplyKeyboard() {
        return {
            keyboard: [
                ['🏠 Главное меню'],
                ['🔧 Админ панель']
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

    // Форматирование даты на русском языке
    formatRussianDate(date) {
        const dateMoment = moment.tz(date, this.timezone);
        const day = dateMoment.date();
        const month = dateMoment.month();
        const year = dateMoment.year();
        const weekday = dateMoment.day();
        
        const monthNames = [
            'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
            'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
        ];
        
        const weekdayNames = [
            'воскресенье', 'понедельник', 'вторник', 'среда', 
            'четверг', 'пятница', 'суббота'
        ];
        
        return `${day} ${monthNames[month]} ${year}, ${weekdayNames[weekday]}`;
    }
}

module.exports = new CalendarKeyboard(); 