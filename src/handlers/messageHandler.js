const calendarService = require('../services/calendarService');
const calendarKeyboard = require('../utils/calendarKeyboard');
const usersService = require('../services/usersService');
const moment = require('moment-timezone');

class MessageHandler {
    constructor(bot) {
        this.bot = bot;
        this.userStates = new Map(); // Хранение состояний пользователей
        this.timezone = process.env.TIMEZONE || 'Europe/Moscow';
    }

    // Обработка команды /start
    async handleStart(msg) {
        const chatId = msg.chat.id;
        const userId = msg.from.id;
        const userName = msg.from.first_name || msg.from.username || 'Пользователь';

        // Апсерт пользователя (без телефона)
        try {
            await usersService.upsertUser({
                user_id: userId,
                first_name: msg.from.first_name || null,
                last_name: msg.from.last_name || null,
                username: msg.from.username || null,
                phone: null,
                language_code: msg.from.language_code || null
            });
        } catch (e) {
            console.warn('⚠️ Не удалось сохранить пользователя при /start:', e?.message);
        }

        const welcomeText = `👋 Привет, ${userName}!

🎯 Я помогу тебе записаться на консультацию.

📅 Выбери удобную дату и время из календаря, и я забронирую для тебя слот.

💡 Что ты можешь сделать:
• 📅 Записаться на консультацию
• 📋 Посмотреть свои записи
• ❌ Отменить запись
• ℹ️ Получить информацию

Нажми кнопку ниже, чтобы начать:`;

        const inlineKeyboard = calendarKeyboard.generateMainInlineKeyboard();
        const replyKeyboard = calendarKeyboard.generateMainReplyKeyboard();

        // Сначала отправляем inline клавиатуру
        await this.bot.sendMessage(chatId, welcomeText, {
            reply_markup: {
                inline_keyboard: inlineKeyboard
            }
        });

        // Затем отправляем reply клавиатуру с валидным текстом
        await this.bot.sendMessage(chatId, 'Используй кнопки ниже для навигации:', {
            reply_markup: replyKeyboard
        });
    }

    // Обработка команды /admin (только для администратора)
    async handleAdmin(msg) {
        const chatId = msg.chat.id;
        const userId = msg.from.id;

        if (userId.toString() !== process.env.ADMIN_USER_ID) {
            await this.bot.sendMessage(chatId, '❌ У вас нет доступа к административной панели.');
            return;
        }

        const adminText = `🔧 Панель администратора

Здесь ты можешь управлять:
• 📅 Календарем и доступными слотами
• 👥 Просматривать все записи
• ⚙️ Настраивать рабочие часы и длительность консультаций
• 📊 Смотреть статистику

Выбери действие:`;

        const keyboard = calendarKeyboard.generateAdminKeyboard();

        await this.bot.sendMessage(chatId, adminText, {
            reply_markup: {
                inline_keyboard: keyboard
            }
        });
    }

    // Обработка команды /help
    async handleHelp(msg) {
        const chatId = msg.chat.id;

        const helpText = `ℹ️ Справка по использованию бота

📅 **Запись на консультацию:**
1. Нажми "📅 Записаться на консультацию"
2. Выбери удобную дату в календаре
3. Выбери подходящее время
4. Подтверди запись

📋 **Мои записи:**
• Просмотр всех твоих активных записей
• Информация о дате, времени и статусе

❌ **Отмена записи:**
• Выбери запись для отмены
• Подтверди отмену

💡 **Дополнительно:**
• Бот работает в часовом поясе: ${this.timezone}
• Записи можно отменить не позднее чем за 24 часа
• При возникновении проблем обращайся к администратору`;

        await this.bot.sendMessage(chatId, helpText, {
            parse_mode: 'Markdown'
        });
    }

    // Обработка текстовых сообщений
    async handleTextMessage(msg) {
        const chatId = msg.chat.id;
        const userId = msg.from.id;
        const text = msg.text;

        // Апсерт пользователя на любое сообщение (без телефона)
        try {
            await usersService.upsertUser({
                user_id: userId,
                first_name: msg.from.first_name || null,
                last_name: msg.from.last_name || null,
                username: msg.from.username || null,
                phone: null,
                language_code: msg.from.language_code || null
            });
        } catch (e) {
            console.warn('⚠️ Не удалось сохранить пользователя при сообщении:', e?.message);
        }

        console.log('📨 Обработка текстового сообщения:', {
            userId,
            hasContact: !!msg.contact,
            text: text?.substring(0, 50),
            allUserStates: Array.from(this.userStates.keys())
        });

        // Проверяем состояние пользователя ПЕРВЫМ
        const userState = this.userStates.get(userId);
        
        console.log('🔍 Найденное состояние:', userState);
        
        if (userState) {
            console.log('✅ Состояние найдено, переходим к обработке');
            await this.handleUserState(msg, userState);
            return;
        }

        console.log('❌ Состояние не найдено');

        // Проверяем, есть ли контакт в сообщении (только если нет состояния)
        if (msg.contact) {
            console.log('📱 Контакт без состояния - отклоняем');
            await this.bot.sendMessage(chatId, '❌ Контакт можно отправить только при записи на консультацию.');
            return;
        }

        // Обработка обычных текстовых сообщений
        switch (text.toLowerCase()) {
            case 'меню':
            case 'главное меню':
            case '🏠 главное меню':
            case 'начать':
                await this.showMainMenu(chatId, userId);
                break;
            case '🔧 админ панель':
            case 'админ панель':
            case 'админ':
                // Проверяем, является ли пользователь администратором
                if (userId.toString() === process.env.ADMIN_USER_ID) {
                    await this.showAdminMenu(chatId);
                } else {
                    await this.bot.sendMessage(chatId, '❌ У вас нет доступа к панели администратора.');
                }
                break;
            case 'помощь':
            case 'help':
                await this.handleHelp(msg);
                break;
            default:
                await this.bot.sendMessage(chatId, 
                    'Не понимаю эту команду. Используй кнопки меню или напиши "помощь" для справки.');
        }
    }

    // Обработка состояний пользователя
    async handleUserState(msg, state) {
        const chatId = msg.chat.id;
        const userId = msg.from.id;
        const text = msg.text;

        console.log('🔄 Обработка состояния пользователя:', {
            userId,
            stateType: state.type,
            hasContact: !!msg.contact,
            text: text?.substring(0, 50) // Логируем только первые 50 символов
        });

        switch (state.type) {
            case 'waiting_contact':
                console.log('📱 Переходим к обработке контакта');
                await this.handleContactInput(msg);
                break;
            case 'waiting_name':
                console.log('👤 Переходим к обработке имени');
                await this.handleNameInput(msg, text);
                break;
            case 'waiting_phone':
                console.log('📱 Переходим к обработке телефона');
                await this.handlePhoneInput(msg, text);
                break;
            case 'waiting_notes':
                console.log('📝 Переходим к обработке комментария');
                await this.handleNotesInput(msg, text);
                break;
            case 'admin_working_hours':
                console.log('⏰ Переходим к обработке рабочих часов');
                await this.handleAdminWorkingHours(msg, text);
                break;
            case 'admin_duration':
                console.log('⏱️ Переходим к обработке длительности');
                await this.handleAdminDuration(msg, text);
                break;
            default:
                console.log('❌ Неизвестное состояние:', state.type);
                this.userStates.delete(userId);
                await this.bot.sendMessage(chatId, 'Произошла ошибка. Попробуй снова.');
        }
    }

    // Обработка ввода контакта
    async handleContactInput(msg) {
        const chatId = msg.chat.id;
        const userId = msg.from.id;

        console.log('📱 Обработка контакта:', {
            userId,
            contact: msg.contact,
            userState: this.userStates.get(userId)
        });

        // Проверяем, что это контакт
        if (!msg.contact) {
            console.log('❌ Нет контакта в сообщении');
            await this.bot.sendMessage(chatId, '❌ Пожалуйста, используй кнопку "📱 Отправить мой контакт" для отправки данных.');
            return;
        }

        // Проверяем, что контакт принадлежит пользователю
        if (msg.contact.user_id !== userId) {
            console.log('❌ Контакт не принадлежит пользователю:', {
                contactUserId: msg.contact.user_id,
                messageUserId: userId
            });
            await this.bot.sendMessage(chatId, '❌ Можно отправлять только свой контакт.');
            return;
        }

        const userState = this.userStates.get(userId);
        if (!userState) {
            console.log('❌ Нет состояния пользователя');
            await this.bot.sendMessage(chatId, '❌ Произошла ошибка. Начни запись заново.');
            return;
        }

        // Проверяем, не обработан ли уже контакт
        if (userState.contactProcessed) {
            console.log('⚠️ Контакт уже обработан, игнорируем дублирование');
            return;
        }

        console.log('✅ Контакт валиден, сохраняем данные');
        userState.userName = msg.contact.first_name || 'Пользователь';
        if (msg.contact.last_name) {
            userState.userName += ` ${msg.contact.last_name}`;
        }
        userState.userPhone = msg.contact.phone_number;
        userState.type = 'waiting_notes';
        userState.contactProcessed = true; // Отмечаем что контакт обработан
        this.userStates.set(userId, userState);

        // Апсерт пользователя с телефоном
        try {
            await usersService.upsertUser({
                user_id: userId,
                first_name: msg.contact.first_name || msg.from.first_name || null,
                last_name: msg.contact.last_name || msg.from.last_name || null,
                username: msg.from.username || null,
                phone: msg.contact.phone_number || null,
                language_code: msg.from.language_code || null
            });
        } catch (e) {
            console.warn('⚠️ Не удалось сохранить контакт пользователя:', e?.message);
        }

        console.log('📝 Переходим к вводу комментария');

        // Убираем клавиатуру с контактом
        await this.bot.sendMessage(chatId, 
            '✅ Данные получены!\n\n📝 Хочешь добавить комментарий к записи? (или напиши "нет" для пропуска):', {
            reply_markup: {
                remove_keyboard: true
            }
        });
    }

    // Обработка ввода имени
    async handleNameInput(msg, name) {
        const chatId = msg.chat.id;
        const userId = msg.from.id;

        if (name.length < 2) {
            await this.bot.sendMessage(chatId, '❌ Имя должно содержать минимум 2 символа. Попробуй снова:');
            return;
        }

        const userState = this.userStates.get(userId);
        userState.userName = name;
        userState.type = 'waiting_phone';
        this.userStates.set(userId, userState);

        await this.bot.sendMessage(chatId, 
            '📱 Теперь введи свой номер телефона (например: +7 999 123-45-67):');
    }

    // Обработка ввода телефона
    async handlePhoneInput(msg, phone) {
        const chatId = msg.chat.id;
        const userId = msg.from.id;

        // Простая валидация телефона
        const phoneRegex = /^[\+]?[0-9\s\-\(\)]{10,}$/;
        if (!phoneRegex.test(phone)) {
            await this.bot.sendMessage(chatId, 
                '❌ Неверный формат номера телефона. Попробуй снова (например: +7 999 123-45-67):');
            return;
        }

        const userState = this.userStates.get(userId);
        userState.userPhone = phone;
        userState.type = 'waiting_notes';
        this.userStates.set(userId, userState);

        await this.bot.sendMessage(chatId, 
            '📝 Хочешь добавить комментарий к записи? (или напиши "нет" для пропуска):');
    }

    // Обработка ввода комментария
    async handleNotesInput(msg, notes) {
        const chatId = msg.chat.id;
        const userId = msg.from.id;

        const userState = this.userStates.get(userId);
        
        if (notes.toLowerCase() !== 'нет') {
            userState.notes = notes;
        }

        // Создаем запись
        try {
            const consultation = await calendarService.bookSlot(
                userState.slotId,
                userId,
                userState.userName,
                userState.userPhone,
                userState.notes || '',
                msg.from.username
            );

            const slot = await calendarService.getSlotById(userState.slotId);
            const dateText = this.formatRussianDate(slot.date);
            const timeText = `${slot.start_time} - ${slot.end_time}`;

            const successText = `✅ Запись успешно создана!

📅 Дата: ${dateText}
🕐 Время: ${timeText}
👤 Имя: ${userState.userName}
📱 Телефон: ${userState.userPhone}
${userState.notes ? `📝 Комментарий: ${userState.notes}` : ''}

Мы свяжемся с тобой для подтверждения записи.`;

            await this.bot.sendMessage(chatId, successText);
            
            // Уведомляем администратора
            await this.notifyAdmin(consultation, slot);

        } catch (error) {
            console.error('Error creating booking:', error);
            await this.bot.sendMessage(chatId, 
                '❌ Произошла ошибка при создании записи. Попробуй снова позже.');
        }

        // Очищаем состояние пользователя
        this.userStates.delete(userId);
        
        // Возвращаемся в главное меню
        await this.showMainMenu(chatId, userId);
    }

    // Обработка ввода рабочих часов администратором
    async handleAdminWorkingHours(msg, text) {
        const chatId = msg.chat.id;
        const userId = msg.from.id;

        const hoursMatch = text.match(/^(\d{1,2})-(\d{1,2})$/);
        if (!hoursMatch) {
            await this.bot.sendMessage(chatId, 
                '❌ Неверный формат. Введи рабочие часы в формате "9-18":');
            return;
        }

        const startHour = parseInt(hoursMatch[1]);
        const endHour = parseInt(hoursMatch[2]);

        if (startHour < 0 || startHour > 23 || endHour < 0 || endHour > 23 || startHour >= endHour) {
            await this.bot.sendMessage(chatId, 
                '❌ Неверные часы. Начало должно быть меньше конца, часы от 0 до 23:');
            return;
        }

        try {
            const settings = await calendarService.getAdminSettings();
            const result = await calendarService.updateAdminSettings({
                ...settings,
                working_hours_start: startHour,
                working_hours_end: endHour
            });

            // Получаем результат обновления слотов
            const slotsUpdate = await calendarService.updateExistingSlotsForWorkingHours(startHour, endHour);

            let message = `✅ Рабочие часы обновлены: ${startHour}:00 - ${endHour}:00\n\n`;
            
            if (slotsUpdate.removedCount > 0) {
                message += `🗑️ Удалено слотов вне рабочих часов: ${slotsUpdate.removedCount}\n`;
            }
            
            if (slotsUpdate.updatedCount > 0) {
                message += `🚫 Сделано недоступными слотов (есть записи): ${slotsUpdate.updatedCount}\n`;
            }
            
            if (slotsUpdate.removedCount === 0 && slotsUpdate.updatedCount === 0) {
                message += `📅 Все существующие слоты соответствуют новым рабочим часам`;
            }

            await this.bot.sendMessage(chatId, message);
            
        } catch (error) {
            console.error('Error updating working hours:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при обновлении настроек.');
        }

        this.userStates.delete(userId);
        await this.showAdminMenu(chatId);
    }

    // Обработка ввода длительности консультации
    async handleAdminDuration(msg, text) {
        const chatId = msg.chat.id;
        const userId = msg.from.id;

        const duration = parseInt(text);
        if (isNaN(duration) || duration < 15 || duration > 480) {
            await this.bot.sendMessage(chatId, 
                '❌ Неверная длительность. Введи число от 15 до 480 минут:');
            return;
        }

        try {
            const settings = await calendarService.getAdminSettings();
            await calendarService.updateAdminSettings({
                ...settings,
                consultation_duration: duration
            });

            await this.bot.sendMessage(chatId, 
                `✅ Длительность консультации обновлена: ${duration} минут`);
            
        } catch (error) {
            console.error('Error updating duration:', error);
            await this.bot.sendMessage(chatId, '❌ Ошибка при обновлении настроек.');
        }

        this.userStates.delete(userId);
        await this.showAdminMenu(chatId);
    }

    // Показать главное меню
    async showMainMenu(chatId, userId = null) {
        const inlineKeyboard = calendarKeyboard.generateMainInlineKeyboard();
        
        // Определяем, является ли пользователь администратором
        const isAdmin = userId && userId.toString() === process.env.ADMIN_USER_ID;
        const replyKeyboard = isAdmin ? 
            calendarKeyboard.generateAdminReplyKeyboard() : 
            calendarKeyboard.generateMainReplyKeyboard();

        // Сначала отправляем inline клавиатуру
        await this.bot.sendMessage(chatId, 'Выбери действие:', {
            reply_markup: {
                inline_keyboard: inlineKeyboard
            }
        });

        // Затем отправляем reply клавиатуру с валидным текстом
        await this.bot.sendMessage(chatId, 'Используй кнопки ниже для навигации:', {
            reply_markup: replyKeyboard
        });
    }

    // Показать админ меню
    async showAdminMenu(chatId) {
        const adminText = `🔧 Панель администратора

Выбери действие:`;

        const keyboard = calendarKeyboard.generateAdminKeyboard();

        await this.bot.sendMessage(chatId, adminText, {
            reply_markup: {
                inline_keyboard: keyboard
            }
        });
    }

    // Уведомление администратора о новой записи
    async notifyAdmin(consultation, slot) {
        const adminId = process.env.ADMIN_USER_ID;
        if (!adminId) return;

        const dateText = this.formatRussianDate(slot.date);
        const timeText = `${slot.start_time} - ${slot.end_time}`;

        const notificationText = `🔔 Новая запись на консультацию!

📅 Дата: ${dateText}
🕐 Время: ${timeText}
👤 Имя: ${consultation.user_name}
📱 Телефон: ${consultation.user_phone}
${consultation.notes ? `📝 Комментарий: ${consultation.notes}` : ''}
🆔 ID пользователя: ${consultation.user_id}`;

        try {
            await this.bot.sendMessage(adminId, notificationText);
        } catch (error) {
            console.error('Error sending admin notification:', error);
        }
    }

    // Установить состояние пользователя
    setUserState(userId, state) {
        console.log('💾 Установка состояния пользователя:', {
            userId,
            state
        });
        this.userStates.set(userId, state);
    }

    // Получить состояние пользователя
    getUserState(userId) {
        return this.userStates.get(userId);
    }

    // Очистить состояние пользователя
    clearUserState(userId) {
        this.userStates.delete(userId);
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

module.exports = MessageHandler; 