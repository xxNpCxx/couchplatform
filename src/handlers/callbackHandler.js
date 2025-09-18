const calendarService = require('../services/calendarService');
const calendarKeyboard = require('../utils/calendarKeyboard');
const usersService = require('../services/usersService');
const moment = require('moment-timezone');

class CallbackHandler {
    constructor(bot, messageHandler) {
        this.bot = bot;
        this.messageHandler = messageHandler;
        this.timezone = process.env.TIMEZONE || 'Europe/Moscow';
    }

    // Обработка callback запросов
    async handleCallback(callbackQuery) {
        const chatId = callbackQuery.message.chat.id;
        const userId = callbackQuery.from.id;
        const data = callbackQuery.data;

        try {
            // Отвечаем на callback чтобы убрать "часики" у кнопки
            await this.bot.answerCallbackQuery(callbackQuery.id);

            // Обрабатываем различные типы callback
            if (data.startsWith('date_')) {
                await this.handleDateSelection(chatId, userId, data, callbackQuery);
            } else if (data.startsWith('month_')) {
                await this.handleMonthSelection(chatId, data, callbackQuery);
            } else if (data.startsWith('slot_')) {
                await this.handleSlotSelection(chatId, userId, data, callbackQuery);
            } else if (data.startsWith('confirm_booking_')) {
                await this.handleBookingConfirmation(chatId, userId, data, callbackQuery);
            } else if (data.startsWith('cancel_booking_')) {
                await this.handleBookingCancellation(chatId, userId, data);
            } else if (data.startsWith('admin_')) {
                await this.handleAdminCallback(chatId, userId, data);
            } else {
                await this.handleGeneralCallback(chatId, userId, data);
            }

        } catch (error) {
            console.error('Error handling callback:', error);
            await this.bot.sendMessage(chatId, '❌ Произошла ошибка. Попробуй снова.');
        }
    }

    // Обработка выбора даты
    async handleDateSelection(chatId, userId, data, callbackQuery) {
        const date = data.replace('date_', '');
        
        try {
            // Проверяем, есть ли уже слоты для этой даты
            let slots = await calendarService.getAvailableSlotsForDate(date);
            
            if (slots.length === 0) {
                // Генерируем слоты для этой даты
                await calendarService.addAvailableSlots(date);
                slots = await calendarService.getAvailableSlotsForDate(date);
            }

            const keyboard = calendarKeyboard.generateTimeSlotsKeyboard(slots, date);
            
            await this.bot.editMessageText(
                `📅 Выбери удобное время для записи на ${this.formatRussianDate(date)}:`,
                {
                    chat_id: chatId,
                    message_id: callbackQuery.message.message_id,
                    reply_markup: {
                        inline_keyboard: keyboard
                    }
                }
            );

        } catch (error) {
            console.error('❌ Error handling date selection:', error);
            
            // Более подробное сообщение об ошибке
            let errorMessage = '❌ Ошибка при загрузке временных слотов.';
            
            if (error.message.includes('relation') && error.message.includes('does not exist')) {
                errorMessage = '❌ Таблицы базы данных не найдены. Проверьте настройки.';
            } else if (error.message.includes('connection')) {
                errorMessage = '❌ Ошибка подключения к базе данных.';
            } else if (error.message.includes('permission')) {
                errorMessage = '❌ Ошибка прав доступа к базе данных.';
            }
            
            await this.bot.sendMessage(chatId, errorMessage);
        }
    }

    // Обработка выбора месяца
    async handleMonthSelection(chatId, data, callbackQuery) {
        const [year, month] = data.replace('month_', '').split('_').map(Number);
        
        try {
            // Получаем ближайший свободный день
            const nextAvailableDay = await calendarService.getNextAvailableDay();
            
            const keyboard = await calendarKeyboard.generateMonthCalendar(year, month, null, nextAvailableDay);
            
            await this.bot.editMessageText(
                `📅 Выбери дату для записи:`,
                {
                    chat_id: chatId,
                    message_id: callbackQuery.message.message_id,
                    reply_markup: {
                        inline_keyboard: keyboard
                    }
                }
            );

        } catch (error) {
            console.error('Error handling month selection:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при загрузке календаря.');
        }
    }

    // Обработка выбора временного слота
    async handleSlotSelection(chatId, userId, data, callbackQuery) {
        const slotId = data.replace('slot_', '');
        
        try {
            const slot = await calendarService.getSlotById(slotId);
            if (!slot) {
                await this.bot.sendMessage(chatId, '❌ Слот не найден.');
                return;
            }

            const dateText = this.formatRussianDate(slot.date);
            const timeText = `${slot.start_time} - ${slot.end_time}`;

            // Вычисляем длительность безопасно (работает и для HH:mm, и для HH:mm:ss)
            const parseTimeParts = (timeStr) => {
                const parts = String(timeStr).split(':');
                const hours = parseInt(parts[0], 10);
                const minutes = parseInt(parts[1], 10);
                const isValidTime = Number.isInteger(hours) && Number.isInteger(minutes);
                return { hours, minutes, isValidTime };
            };

            const startParts = parseTimeParts(slot.start_time);
            const endParts = parseTimeParts(slot.end_time);
            const isTimesParsable = startParts.isValidTime && endParts.isValidTime;
            const durationMinutes = isTimesParsable
                ? (endParts.hours * 60 + endParts.minutes) - (startParts.hours * 60 + startParts.minutes)
                : NaN;

            const confirmationText = `📅 Подтверждение записи

📅 Дата: ${dateText}
🕐 Время: ${timeText} (${durationMinutes} минут)

Для завершения записи нужно ввести твои данные.`;

            const keyboard = calendarKeyboard.generateBookingConfirmationKeyboard(slotId, slot.date, timeText);

            await this.bot.editMessageText(confirmationText, {
                chat_id: chatId,
                message_id: callbackQuery.message.message_id,
                reply_markup: {
                    inline_keyboard: keyboard
                }
            });

        } catch (error) {
            console.error('Error handling slot selection:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при выборе времени.');
        }
    }

    // Обработка подтверждения бронирования
    async handleBookingConfirmation(chatId, userId, data, callbackQuery) {
        const slotId = data.replace('confirm_booking_', '');
        
        console.log('✅ Подтверждение бронирования:', {
            userId,
            slotId,
            data
        });
        
        // Проверяем, не установлено ли уже состояние
        const existingState = this.messageHandler.getUserState(userId);
        if (existingState && existingState.type === 'waiting_contact') {
            console.log('⚠️ Состояние уже установлено, игнорируем повторное нажатие');
            return;
        }
        
        // Проверяем, есть ли уже сохранённый телефон у пользователя
        let userRecord = null;
        try {
            userRecord = await usersService.getById(userId);
        } catch (e) {
            console.warn('⚠️ Не удалось получить пользователя:', e?.message);
        }

        const isPhoneKnown = !!(userRecord && userRecord.phone && String(userRecord.phone).trim() !== '');

        if (isPhoneKnown) {
            // Пропускаем запрос контакта, сразу спрашиваем комментарий
            const fullName = [userRecord.first_name, userRecord.last_name].filter(Boolean).join(' ') || 'Пользователь';
            this.messageHandler.setUserState(userId, {
                type: 'waiting_notes',
                slotId: slotId,
                userName: fullName,
                userPhone: userRecord.phone,
                contactProcessed: true
            });

            await this.bot.answerCallbackQuery(callbackQuery.id, { text: '✅ Данные уже есть' });

            await this.bot.sendMessage(chatId,
                '✅ Твои контактные данные уже сохранены.\n\n📝 Хочешь добавить комментарий к записи? (или напиши "нет" для пропуска):',
                { reply_markup: { remove_keyboard: true } }
            );

            console.log('✅ Телефон известен, пропустили запрос контакта');
            return;
        }

        // Устанавливаем состояние пользователя для сбора данных
        this.messageHandler.setUserState(userId, {
            type: 'waiting_contact',
            slotId: slotId
        });

        console.log('📱 Состояние установлено, отправляем клавиатуру с контактом');

        // Создаем клавиатуру с кнопкой для отправки контакта
        const contactKeyboard = {
            keyboard: [
                [{
                    text: '📱 Отправить мой контакт',
                    request_contact: true
                }]
            ],
            resize_keyboard: true,
            one_time_keyboard: true
        };

        // Сначала отвечаем на callback_query чтобы убрать "часики"
        await this.bot.answerCallbackQuery(callbackQuery.id, {
            text: '📱 Отправь свой контакт'
        });

        await this.bot.sendMessage(chatId, 
            '👤 Для завершения записи нужно получить твои данные.\n\nНажми кнопку ниже, чтобы автоматически отправить имя и номер телефона:', {
            reply_markup: contactKeyboard
        });
        
        console.log('📤 Сообщение с клавиатурой контакта отправлено');
    }

    // Обработка отмены бронирования
    async handleBookingCancellation(chatId, userId, data) {
        const consultationId = data.replace('cancel_booking_', '');
        
        try {
            // Получаем информацию о записи перед отменой
            const booking = await calendarService.getBookingById(consultationId);
            
            const result = await calendarService.cancelBooking(consultationId, userId);
            
            if (result) {
                await this.bot.sendMessage(chatId, '✅ Запись успешно отменена.');
                
                // Уведомляем администратора об отмене
                if (booking) {
                    await this.notifyAdminAboutCancellation(booking);
                }
            } else {
                await this.bot.sendMessage(chatId, '❌ Запись не найдена или уже отменена.');
            }
        } catch (error) {
            console.error('Error cancelling booking:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при отмене записи.');
        }
        
        // Возвращаемся в главное меню
        await this.showMainMenu(chatId, userId);
    }

    // Обработка админских callback
    async handleAdminCallback(chatId, userId, data) {
        // Проверяем права администратора
        if (userId.toString() !== process.env.ADMIN_USER_ID) {
            await this.bot.sendMessage(chatId, '❌ У вас нет доступа к административной панели.');
            return;
        }

        switch (data) {
            case 'admin_calendar':
                await this.showAdminCalendar(chatId);
                break;
            case 'admin_bookings':
                await this.showAllBookings(chatId);
                break;
            case 'admin_settings':
                await this.showAdminSettings(chatId);
                break;
            case 'admin_stats':
                await this.showAdminStats(chatId);
                break;
            case 'admin_working_hours':
                await this.handleAdminWorkingHours(chatId, userId);
                break;
            case 'admin_duration':
                await this.handleAdminDuration(chatId, userId);
                break;
            case 'admin_timezone':
                await this.handleAdminTimezone(chatId, userId);
                break;
            case 'admin_back':
                await this.showAdminMenu(chatId);
                break;
            default:
                await this.bot.sendMessage(chatId, '❌ Неизвестная команда администратора.');
        }
    }

    // Обработка общих callback
    async handleGeneralCallback(chatId, userId, data) {
        switch (data) {
            case 'book_consultation':
                await this.showCalendar(chatId);
                break;
            case 'my_bookings':
                await this.showUserBookings(chatId, userId);
                break;
            case 'cancel_my_booking':
                await this.showCancelBookings(chatId, userId);
                break;
            case 'info':
                await this.showInfo(chatId);
                break;
            case 'back_to_calendar':
                await this.showCalendar(chatId);
                break;
            case 'back_to_main':
                await this.showMainMenu(chatId, userId);
                break;
            case 'cancel_booking':
                await this.messageHandler.clearUserState(userId);
                await this.messageHandler.showMainMenu(chatId, userId);
                break;
            case 'no_slots':
                await this.bot.sendMessage(chatId, '❌ На эту дату нет доступных слотов.');
                break;
            case 'no_bookings':
                await this.bot.sendMessage(chatId, '❌ У вас нет активных записей.');
                break;
            case 'month_limit_reached':
                await this.bot.sendMessage(chatId, '⚠️ Достигнут лимит навигации по месяцам.');
                break;
            case 'calendar_header':
            case 'date_header':
            case 'weekday':
            case 'empty':
                // Игнорируем служебные callback
                break;
            case 'past_date':
                await this.bot.sendMessage(chatId, '❌ Нельзя выбрать прошедшую дату.');
                break;
            default:
                if (data.startsWith('back_to_slots_')) {
                    const slotId = data.replace('back_to_slots_', '');
                    // Создаем объект callbackQuery для handleSlotSelection
                    const fakeCallbackQuery = {
                        message: { message_id: 0 } // handleSlotSelection не использует message_id
                    };
                    await this.handleSlotSelection(chatId, userId, `slot_${slotId}`, fakeCallbackQuery);
                } else {
                    console.log('Unknown callback data:', data);
                }
                break;
        }
    }

    // Показать главное меню
    async showMainMenu(chatId, userId = null) {
        const inlineKeyboard = calendarKeyboard.generateMainInlineKeyboard();
        
        // Определяем, является ли пользователь администратором
        const isAdmin = userId && userId.toString() === process.env.ADMIN_USER_ID;
        const replyKeyboard = isAdmin ? 
            calendarKeyboard.generateAdminReplyKeyboard() : 
            calendarKeyboard.generateMainReplyKeyboard();

        // Отправляем inline клавиатуру
        await this.bot.sendMessage(chatId, 'Выбери действие:', {
            reply_markup: {
                inline_keyboard: inlineKeyboard
            }
        });

        // Отправляем reply клавиатуру с валидным текстом
        await this.bot.sendMessage(chatId, 'Используй кнопки ниже для навигации:', {
            reply_markup: replyKeyboard
        });
    }

    // Показать календарь
    async showCalendar(chatId) {
        const currentDate = moment.tz(this.timezone);
        
        try {
            // Получаем ближайший свободный день
            const nextAvailableDay = await calendarService.getNextAvailableDay();
            
            const keyboard = await calendarKeyboard.generateMonthCalendar(
                currentDate.year(), 
                currentDate.month() + 1,
                null,
                nextAvailableDay
            );

            await this.bot.sendMessage(chatId, '📅 Выбери дату для записи:', {
                reply_markup: {
                    inline_keyboard: keyboard
                }
            });
        } catch (error) {
            console.error('Error showing calendar:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при загрузке календаря.');
        }
    }

    // Показать записи пользователя
    async showUserBookings(chatId, userId) {
        try {
            const bookings = await calendarService.getUserBookings(userId);
            
            if (bookings.length === 0) {
                await this.bot.sendMessage(chatId, '📋 У вас пока нет активных записей.');
                return;
            }

            let bookingsText = '📋 Ваши записи:\n\n';
            bookings.forEach((booking, index) => {
                const dateText = moment.tz(booking.date, this.timezone).format('DD.MM.YYYY');
                const timeText = `${booking.start_time} - ${booking.end_time}`;

                // Вычисляем длительность безопасно (работает и для HH:mm, и для HH:mm:ss)
                const parseTimeParts = (timeStr) => {
                    const parts = String(timeStr).split(':');
                    const hours = parseInt(parts[0], 10);
                    const minutes = parseInt(parts[1], 10);
                    const isValidTime = Number.isInteger(hours) && Number.isInteger(minutes);
                    return { hours, minutes, isValidTime };
                };

                const startParts = parseTimeParts(booking.start_time);
                const endParts = parseTimeParts(booking.end_time);
                const isTimesParsable = startParts.isValidTime && endParts.isValidTime;
                const durationMinutes = isTimesParsable
                    ? (endParts.hours * 60 + endParts.minutes) - (startParts.hours * 60 + startParts.minutes)
                    : NaN;
                
                bookingsText += `${index + 1}. 📅 ${dateText} 🕐 ${timeText} (${durationMinutes} мин)\n`;
                if (booking.notes) {
                    bookingsText += `   📝 ${booking.notes}\n`;
                }
                bookingsText += '\n';
            });

            await this.bot.sendMessage(chatId, bookingsText);

        } catch (error) {
            console.error('Error showing user bookings:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при загрузке записей.');
        }
    }

    // Показать отмену записей
    async showCancelBookings(chatId, userId) {
        try {
            const bookings = await calendarService.getUserBookings(userId);
            
            if (bookings.length === 0) {
                await this.bot.sendMessage(chatId, '❌ У вас нет активных записей для отмены.');
                return;
            }
            
            const keyboard = calendarKeyboard.generateCancelBookingKeyboard(bookings);

            await this.bot.sendMessage(chatId, '❌ Выбери запись для отмены:', {
                reply_markup: {
                    inline_keyboard: keyboard
                }
            });

        } catch (error) {
            console.error('Error showing cancel bookings:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при загрузке записей.');
        }
    }

    // Показать информацию
    async showInfo(chatId) {
        try {
            const settings = await calendarService.getAdminSettings();
            
            const infoText = `ℹ️ Информация о консультациях

📅 **Как записаться:**
1. Выбери удобную дату в календаре
2. Выбери подходящее время
3. Введи свои данные
4. Подтверди запись

⏰ **Рабочие часы:**
Будни: ${settings.working_hours_start}:00 - ${settings.working_hours_end}:00
Выходные: по договоренности

⏱️ **Длительность консультации:** ${settings.consultation_duration} минут

💡 **Важно:**
• Записи можно отменить не позднее чем за 24 часа
• Приходи на консультацию вовремя
• При отмене предупреди заранее

🌍 **Часовой пояс:** ${this.timezone}`;

            await this.bot.sendMessage(chatId, infoText, {
                parse_mode: 'Markdown'
            });
        } catch (error) {
            console.error('Error showing info:', error);
            // Fallback к статичной информации
            const fallbackText = `ℹ️ Информация о консультациях

📅 **Как записаться:**
1. Выбери удобную дату в календаре
2. Выбери подходящее время
3. Введи свои данные
4. Подтверди запись

⏰ **Рабочие часы:**
Будни: 9:00 - 18:00
Выходные: по договоренности

💡 **Важно:**
• Записи можно отменить не позднее чем за 24 часа
• Приходи на консультацию вовремя
• При отмене предупреди заранее

🌍 **Часовой пояс:** ${this.timezone}`;

            await this.bot.sendMessage(chatId, fallbackText, {
                parse_mode: 'Markdown'
            });
        }
    }

    // Админские функции
    async showAdminCalendar(chatId) {
        const currentDate = moment.tz(this.timezone);
        
        try {
            // Получаем ближайший свободный день
            const nextAvailableDay = await calendarService.getNextAvailableDay();
            
            const keyboard = await calendarKeyboard.generateMonthCalendar(
                currentDate.year(), 
                currentDate.month() + 1,
                null,
                nextAvailableDay
            );

            await this.bot.sendMessage(chatId, '📅 Управление календарем. Выбери дату:', {
                reply_markup: {
                    inline_keyboard: keyboard
                }
            });
        } catch (error) {
            console.error('Error showing admin calendar:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при загрузке календаря.');
        }
    }

    async showAllBookings(chatId) {
        try {
            const bookings = await calendarService.getAllBookings();
            
            if (bookings.length === 0) {
                await this.bot.sendMessage(chatId, '📋 Записей пока нет.');
                return;
            }

            let bookingsText = '📋 Все записи:\n\n';
            bookings.forEach((booking, index) => {
                const dateText = moment.tz(booking.date, this.timezone).format('DD.MM.YYYY');
                const timeText = `${booking.start_time} - ${booking.end_time}`;

                // Вычисляем длительность безопасно (работает и для HH:mm, и для HH:mm:ss)
                const parseTimeParts = (timeStr) => {
                    const parts = String(timeStr).split(':');
                    const hours = parseInt(parts[0], 10);
                    const minutes = parseInt(parts[1], 10);
                    const isValidTime = Number.isInteger(hours) && Number.isInteger(minutes);
                    return { hours, minutes, isValidTime };
                };

                const startParts = parseTimeParts(booking.start_time);
                const endParts = parseTimeParts(booking.end_time);
                const isTimesParsable = startParts.isValidTime && endParts.isValidTime;
                const durationMinutes = isTimesParsable
                    ? (endParts.hours * 60 + endParts.minutes) - (startParts.hours * 60 + startParts.minutes)
                    : NaN;
                
                const status = booking.status === 'confirmed' ? '✅' : '❌';
                const username = booking.username ? `@${booking.username}` : 'Без username';
                
                bookingsText += `${index + 1}. ${status} ${dateText} ${timeText} (${durationMinutes} мин)\n`;
                bookingsText += `   👤 ${booking.user_name} (${username}) 📱 ${booking.user_phone}\n`;
                if (booking.notes) {
                    bookingsText += `   📝 ${booking.notes}\n`;
                }
                bookingsText += '\n';
            });

            // Разбиваем на части если текст слишком длинный
            if (bookingsText.length > 4096) {
                const parts = bookingsText.match(/.{1,4096}/g);
                for (const part of parts) {
                    await this.bot.sendMessage(chatId, part);
                }
            } else {
                await this.bot.sendMessage(chatId, bookingsText);
            }

        } catch (error) {
            console.error('Error showing all bookings:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при загрузке записей.');
        }
    }

    async showAdminSettings(chatId) {
        try {
            const settings = await calendarService.getAdminSettings();
            const settingsText = `⚙️ Текущие настройки:

🕐 Рабочие часы: ${settings.working_hours_start}:00 - ${settings.working_hours_end}:00
⏱️ Длительность консультации: ${settings.consultation_duration} минут
🌍 Часовой пояс: ${settings.timezone}`;

            const keyboard = calendarKeyboard.generateAdminSettingsKeyboard();

            await this.bot.sendMessage(chatId, settingsText, {
                reply_markup: {
                    inline_keyboard: keyboard
                }
            });

        } catch (error) {
            console.error('Error showing admin settings:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при загрузке настроек.');
        }
    }

    async showAdminStats(chatId) {
        try {
            const bookings = await calendarService.getAllBookings();
            const confirmedBookings = bookings.filter(b => b.status === 'confirmed');
            const cancelledBookings = bookings.filter(b => b.status === 'cancelled');

            const statsText = `📊 Статистика:

📅 Всего записей: ${bookings.length}
✅ Подтвержденных: ${confirmedBookings.length}
❌ Отмененных: ${cancelledBookings.length}

📈 За последние 7 дней: ${bookings.filter(b => 
                moment.tz(b.created_at, this.timezone).isAfter(moment.tz(this.timezone).subtract(7, 'days'))
            ).length}`;

            await this.bot.sendMessage(chatId, statsText);

        } catch (error) {
            console.error('Error showing admin stats:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при загрузке статистики.');
        }
    }

    async handleAdminWorkingHours(chatId, userId) {
        this.messageHandler.setUserState(userId, {
            type: 'admin_working_hours'
        });

        await this.bot.sendMessage(chatId, 
            '🕐 Введи рабочие часы в формате "9-18" (начало-конец):');
    }

    async handleAdminDuration(chatId, userId) {
        this.messageHandler.setUserState(userId, {
            type: 'admin_duration'
        });

        await this.bot.sendMessage(chatId, 
            '⏱️ Введи длительность консультации в минутах (от 15 до 480):');
    }

    async handleAdminTimezone(chatId, userId) {
        await this.bot.sendMessage(chatId, 
            '🌍 Для изменения часового пояса отредактируй переменную TIMEZONE в настройках бота.');
    }

    async showAdminMenu(chatId) {
        await this.messageHandler.showAdminMenu(chatId);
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

    // Уведомление администратора об отмене записи
    async notifyAdminAboutCancellation(booking) {
        const adminId = process.env.ADMIN_USER_ID;
        if (!adminId) return;

        const dateText = this.formatRussianDate(booking.date);
        const timeText = `${booking.start_time} - ${booking.end_time}`;
        const username = booking.username ? `@${booking.username}` : 'Без username';

        const notificationText = `❌ Запись отменена!

📅 Дата: ${dateText}
🕐 Время: ${timeText}
👤 Имя: ${booking.user_name} (${username})
📱 Телефон: ${booking.user_phone}
${booking.notes ? `📝 Комментарий: ${booking.notes}` : ''}
🆔 ID пользователя: ${booking.user_id}
🕐 Время отмены: ${moment.tz(this.timezone).format('DD.MM.YYYY HH:mm')}`;

        try {
            await this.bot.sendMessage(adminId, notificationText);
        } catch (error) {
            console.error('Error sending cancellation notification:', error);
        }
    }
}

module.exports = CallbackHandler; 