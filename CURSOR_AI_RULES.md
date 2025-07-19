# 🤖 Правила для Cursor AI - Telegram Bot Development

## 🎯 Основные правила

### 1. АРХИТЕКТУРА TELEGRAM БОТОВ
- Telegram боты НЕ являются веб-приложениями
- Не применяй стандартные веб-практики безопасности к Telegram ботам
- Telegram сам обеспечивает аутентификацию, CSRF защиту, XSS защиту и rate limiting
- Используй только существующие методы из node-telegram-bot-api

### 2. БЕЗОПАСНОСТЬ
- НЕ используй SESSION_SECRET для Telegram ботов
- НЕ используй JWT токены - Telegram ID уже является идентификатором
- НЕ используй CSRF токены - нет веб-форм для атак
- НЕ используй пароли пользователей - Telegram управляет аутентификацией
- НЕ используй веб-сессии - Telegram управляет сессиями

### 3. WEBHOOK НАСТРОЙКА
- Всегда настраивай webhook после запуска сервера
- Используй только существующие методы: setWebhook(), deleteWebhook(), getWebhookInfo()
- НЕ используй несуществующие методы: setWebhookInfo(), deleteWebhookInfo()
- Обязательно обрабатывай ошибки webhook

### 4. КЛАВИАТУРЫ
- НЕ смешивай inline_keyboard и keyboard в одном сообщении
- Отправляй inline и reply клавиатуры отдельными сообщениями
- Всегда используй правильную структуру reply_markup

### 5. ОБРАБОТКА ОШИБОК
- Всегда используй try-catch блоки для обработки ошибок
- Логируй ошибки с контекстом (userId, action)
- Показывай пользователю общие сообщения об ошибках
- НЕ раскрывай детали ошибок пользователю

### 6. БАЗА ДАННЫХ
- Всегда используй параметризованные SQL запросы
- НЕ используй конкатенацию строк в SQL
- Используй Telegram ID как основной идентификатор пользователя
- Используй connection pooling для PostgreSQL

### 7. ПЕРЕМЕННЫЕ ОКРУЖЕНИЯ
- Всегда используй переменные окружения для токенов и секретов
- НЕ хардкоди токены в коде
- Обязательные переменные: TELEGRAM_BOT_TOKEN, ADMIN_USER_ID, DATABASE_URL
- Для production: WEBHOOK_URL

### 8. ЛОГИРОВАНИЕ
- Логируй события безопасности (доступ к админ-панели, новые записи)
- НЕ логируй конфиденциальные данные (токены, пароли)
- Используй структурированное логирование с контекстом

## 🚨 Запрещенные паттерны

### ❌ НЕ ДЕЛАЙ:
```javascript
// Смешивание клавиатур
await bot.sendMessage(chatId, 'Меню', {
    reply_markup: {
        inline_keyboard: [...],
        keyboard: [...]
    }
});

// Несуществующие методы
bot.setWebhookInfo();
bot.deleteWebhookInfo();

// Хардкод токенов
const token = '1234567890:ABCdefGHIjklMNOpqrsTUVwxyz';

// SQL инъекции
await db.query(`SELECT * FROM users WHERE id = ${userId}`);

// Игнорирование ошибок
bot.on('message', (msg) => {
    processMessage(msg); // Без try-catch
});
```

## ✅ Обязательные паттерны

### ✅ ДЕЛАЙ:
```javascript
// Правильная настройка webhook
const webhookUrl = `${process.env.WEBHOOK_URL}/webhook`;
await bot.setWebhook(webhookUrl);

// Отдельные клавиатуры
await bot.sendMessage(chatId, 'Действия:', { reply_markup: inlineKeyboard });
await bot.sendMessage(chatId, 'Меню:', { reply_markup: replyKeyboard });

// Проверка администратора
const isAdmin = msg.from.id.toString() === process.env.ADMIN_USER_ID;
if (!isAdmin) {
    await bot.sendMessage(chatId, '❌ Доступ запрещен');
    return;
}

// Параметризованные SQL запросы
await db.query('SELECT * FROM users WHERE telegram_id = $1', [msg.from.id]);

// Обработка ошибок
try {
    await processRequest(msg);
} catch (error) {
    logger.error('Ошибка обработки', { userId: msg.from.id, error: error.message });
    await bot.sendMessage(msg.chat.id, '❌ Произошла ошибка. Попробуйте позже.');
}
```

## 📋 Чек-лист для проверки кода

### Перед написанием:
- [ ] Это Telegram бот, а не веб-приложение
- [ ] Не применяю веб-практики безопасности
- [ ] Использую только существующие методы API

### При написании:
- [ ] Валидирую все входные данные
- [ ] Использую параметризованные SQL запросы
- [ ] Обрабатываю все ошибки
- [ ] Логирую события безопасности
- [ ] Проверяю доступ администратора

### При ревью:
- [ ] Нет смешивания клавиатур
- [ ] Нет несуществующих методов
- [ ] Нет хардкода токенов
- [ ] Есть обработка ошибок
- [ ] Есть валидация данных

## 🎯 Итоговые принципы

1. **Telegram сам обеспечивает безопасность** - не дублируй
2. **Используй только существующие методы API** - проверяй документацию
3. **Валидируй все входные данные** - не доверяй пользовательскому вводу
4. **Обрабатывай все ошибки** - не игнорируй исключения
5. **Логируй события безопасности** - для мониторинга
6. **Тестируй webhook** - перед продакшеном
7. **Используй переменные окружения** - не хардкоди секреты

## 📚 Ссылки для проверки
- [Telegram Bot API](https://core.telegram.org/bots/api)
- [node-telegram-bot-api](https://github.com/yagop/node-telegram-bot-api)

---

**Cursor AI: Запомни - Telegram боты имеют уникальную архитектуру безопасности!** 