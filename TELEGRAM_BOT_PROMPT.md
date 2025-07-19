# 🤖 Промпт для разработки Telegram ботов

## 🎯 Основные принципы

При разработке Telegram ботов **ОБЯЗАТЕЛЬНО** учитывай следующие особенности:

### ✅ Telegram сам обеспечивает безопасность:
- **Аутентификация** - пользователи уже аутентифицированы в Telegram
- **Telegram ID** - уникален и не подделывается
- **CSRF защита** - все запросы идут через Telegram API
- **XSS защита** - Telegram интерфейс защищен
- **Rate Limiting** - встроенные ограничения от Telegram

### 🚫 НЕ используй для Telegram ботов:
- `SESSION_SECRET` - не нужен, нет веб-сессий
- `JWT токены` - Telegram ID уже является идентификатором
- `CSRF токены` - нет веб-форм для атак
- `Пароли пользователей` - Telegram сам управляет аутентификацией
- `Веб-сессии` - Telegram управляет сессиями

## 🔧 Архитектура Telegram бота

### 1. **Webhook vs Polling**
```javascript
// ✅ Webhook (рекомендуется для production)
const bot = new TelegramBot(token, {
    webHook: {
        port: 3000
    }
});

// ✅ Polling (для разработки)
const bot = new TelegramBot(token, {
    polling: true
});
```

### 2. **Обработка команд**
```javascript
// ✅ Правильно - используй onText для команд
bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, 'Привет!');
});

// ✅ Правильно - используй on('message') для текста
bot.on('message', async (msg) => {
    if (msg.text && !msg.text.startsWith('/')) {
        // Обработка текстовых сообщений
    }
});
```

### 3. **Inline клавиатуры**
```javascript
// ✅ Правильно - отправляй inline и reply клавиатуры отдельно
const inlineKeyboard = {
    inline_keyboard: [[
        { text: 'Кнопка 1', callback_data: 'btn1' },
        { text: 'Кнопка 2', callback_data: 'btn2' }
    ]]
};

const replyKeyboard = {
    keyboard: [[
        { text: 'Главное меню' }
    ]],
    resize_keyboard: true
};

// Отправляй в двух сообщениях
await bot.sendMessage(chatId, 'Выберите действие:', { reply_markup: inlineKeyboard });
await bot.sendMessage(chatId, 'Или используйте меню:', { reply_markup: replyKeyboard });
```

## 🔒 Безопасность

### 1. **Защита токена**
```javascript
// ✅ Правильно - используй переменные окружения
const token = process.env.TELEGRAM_BOT_TOKEN;

// ❌ Неправильно - не хардкоди токен
const token = '1234567890:ABCdefGHIjklMNOpqrsTUVwxyz';
```

### 2. **Проверка администратора**
```javascript
// ✅ Правильно - проверяй Telegram ID
const isAdmin = msg.from.id.toString() === process.env.ADMIN_USER_ID;
if (!isAdmin) {
    await bot.sendMessage(chatId, '❌ Доступ запрещен');
    return;
}
```

### 3. **Валидация данных**
```javascript
// ✅ Всегда валидируй входные данные
function validateUserInput(data) {
    if (!data || typeof data !== 'object') return false;
    if (!data.name || data.name.length < 2) return false;
    if (!data.phone || !/^\+?[\d\s\-\(\)]+$/.test(data.phone)) return false;
    return true;
}
```

### 4. **Защита от SQL инъекций**
```javascript
// ✅ Используй параметризованные запросы
const result = await db.query(
    'SELECT * FROM users WHERE telegram_id = $1',
    [msg.from.id]
);

// ❌ Неправильно - не используй конкатенацию строк
const result = await db.query(
    `SELECT * FROM users WHERE telegram_id = ${msg.from.id}`
);
```

## 🌐 Webhook настройка

### 1. **Обязательные переменные**
```env
TELEGRAM_BOT_TOKEN=your_bot_token
WEBHOOK_URL=https://your-domain.com
```

### 2. **Настройка webhook**
```javascript
// ✅ После запуска сервера настрой webhook
const webhookUrl = `${process.env.WEBHOOK_URL}/webhook`;
await bot.setWebhook(webhookUrl);
```

### 3. **Express сервер для webhook**
```javascript
const express = require('express');
const app = express();

app.use(express.json());

app.post('/webhook', async (req, res) => {
    try {
        await bot.handleUpdate(req.body);
        res.status(200).json({ ok: true });
    } catch (error) {
        console.error('Webhook error:', error);
        res.status(500).json({ error: 'Webhook failed' });
    }
});
```

## 📊 Логирование

### 1. **Безопасное логирование**
```javascript
// ✅ Логируй события безопасности
logger.info('Новая запись', {
    userId: msg.from.id,
    username: msg.from.username,
    action: 'booking_created'
});

// ❌ НЕ логируй конфиденциальные данные
logger.info('Токен бота:', token); // НЕ ДЕЛАЙ ТАК!
```

### 2. **Обработка ошибок**
```javascript
// ✅ Безопасная обработка ошибок
try {
    await processUserRequest(msg);
} catch (error) {
    logger.error('Ошибка обработки', {
        userId: msg.from.id,
        error: error.message
    });
    
    // Пользователю показывай общее сообщение
    await bot.sendMessage(msg.chat.id, '❌ Произошла ошибка. Попробуйте позже.');
}
```

## 🗄️ База данных

### 1. **Структура таблиц**
```sql
-- ✅ Используй Telegram ID как основной идентификатор
CREATE TABLE users (
    telegram_id BIGINT PRIMARY KEY,
    username VARCHAR(255),
    first_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE consultations (
    id SERIAL PRIMARY KEY,
    user_telegram_id BIGINT REFERENCES users(telegram_id),
    date DATE NOT NULL,
    time TIME NOT NULL,
    status VARCHAR(50) DEFAULT 'pending'
);
```

### 2. **Подключение к БД**
```javascript
// ✅ Используй connection pooling
const { Pool } = require('pg');
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});
```

## 🔧 Переменные окружения

### 1. **Обязательные переменные**
```env
# Telegram Bot
TELEGRAM_BOT_TOKEN=your_bot_token
ADMIN_USER_ID=your_telegram_id

# Database
DATABASE_URL=postgresql://user:pass@host:port/db

# Webhook (для production)
WEBHOOK_URL=https://your-domain.com
```

### 2. **Опциональные переменные**
```env
# Настройки бота
TIMEZONE=Europe/Moscow
CONSULTATION_DURATION_MINUTES=60
WORKING_HOURS_START=9
WORKING_HOURS_END=18

# Безопасность
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Логирование
LOG_LEVEL=info
```

## 🚨 Частые ошибки

### 1. **Смешивание клавиатур**
```javascript
// ❌ Неправильно - нельзя отправлять inline и reply одновременно
await bot.sendMessage(chatId, 'Меню', {
    reply_markup: {
        inline_keyboard: [...],
        keyboard: [...]
    }
});

// ✅ Правильно - отправляй отдельно
await bot.sendMessage(chatId, 'Действия:', { reply_markup: inlineKeyboard });
await bot.sendMessage(chatId, 'Меню:', { reply_markup: replyKeyboard });
```

### 2. **Использование несуществующих методов**
```javascript
// ❌ Неправильно - этих методов нет в node-telegram-bot-api
bot.setWebhookInfo();
bot.deleteWebhookInfo();
bot.getWebhookInfo();

// ✅ Правильно - используй только существующие методы
bot.setWebhook(url);
bot.deleteWebhook();
bot.getWebhookInfo();
```

### 3. **Игнорирование ошибок**
```javascript
// ❌ Неправильно - не игнорируй ошибки
bot.on('message', (msg) => {
    // Обработка без try-catch
});

// ✅ Правильно - обрабатывай ошибки
bot.on('message', async (msg) => {
    try {
        await processMessage(msg);
    } catch (error) {
        logger.error('Ошибка обработки сообщения:', error);
        await bot.sendMessage(msg.chat.id, '❌ Произошла ошибка');
    }
});
```

## 📋 Чек-лист для разработки

### Перед началом:
- [ ] Создан бот через @BotFather
- [ ] Получен токен бота
- [ ] Настроены переменные окружения
- [ ] Создана база данных
- [ ] Настроен webhook URL (для production)

### При разработке:
- [ ] Используются параметризованные SQL запросы
- [ ] Валидируются все входные данные
- [ ] Обрабатываются все ошибки
- [ ] Логируются события безопасности
- [ ] Проверяется доступ администратора

### При деплое:
- [ ] Настроен webhook в Telegram API
- [ ] Проверен health check
- [ ] Протестированы все команды
- [ ] Проверены логи
- [ ] Настроен мониторинг

## 🎯 Итоговые правила

1. **Telegram сам обеспечивает безопасность** - не дублируй
2. **Используй только существующие методы API** - проверяй документацию
3. **Валидируй все входные данные** - не доверяй пользовательскому вводу
4. **Обрабатывай все ошибки** - не игнорируй исключения
5. **Логируй события безопасности** - для мониторинга
6. **Тестируй webhook** - перед продакшеном
7. **Используй переменные окружения** - не хардкоди секреты

## 📚 Полезные ссылки

- [Telegram Bot API](https://core.telegram.org/bots/api)
- [node-telegram-bot-api](https://github.com/yagop/node-telegram-bot-api)
- [Telegram Bot Security](https://core.telegram.org/bots/api#security)

---

**Запомни: Telegram боты - это не веб-приложения! У них своя архитектура и свои правила безопасности.** 