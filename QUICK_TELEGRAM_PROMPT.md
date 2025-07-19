# ⚡ Краткий промпт для Telegram ботов

## 🚨 КРИТИЧЕСКИ ВАЖНО

**Telegram боты - это НЕ веб-приложения!** У них своя архитектура безопасности.

## ✅ Что Telegram сам обеспечивает:
- Аутентификация пользователей
- CSRF защита
- XSS защита  
- Rate limiting
- Управление сессиями

## 🚫 НЕ используй для Telegram ботов:
- `SESSION_SECRET` ❌
- `JWT токены` ❌
- `CSRF токены` ❌
- `Пароли пользователей` ❌
- `Веб-сессии` ❌

## 🔧 Обязательные настройки:

### 1. Webhook (production)
```javascript
// После запуска сервера
await bot.setWebhook(`${process.env.WEBHOOK_URL}/webhook`);
```

### 2. Клавиатуры
```javascript
// ❌ НЕ смешивай inline и reply клавиатуры
// ✅ Отправляй отдельными сообщениями
await bot.sendMessage(chatId, 'Действия:', { reply_markup: inlineKeyboard });
await bot.sendMessage(chatId, 'Меню:', { reply_markup: replyKeyboard });
```

### 3. Безопасность
```javascript
// Проверка администратора
const isAdmin = msg.from.id.toString() === process.env.ADMIN_USER_ID;

// Параметризованные SQL запросы
await db.query('SELECT * FROM users WHERE telegram_id = $1', [msg.from.id]);

// Обработка ошибок
try {
    await processRequest(msg);
} catch (error) {
    logger.error('Ошибка:', error);
    await bot.sendMessage(chatId, '❌ Произошла ошибка');
}
```

### 4. Переменные окружения
```env
TELEGRAM_BOT_TOKEN=your_token
ADMIN_USER_ID=your_telegram_id
DATABASE_URL=postgresql://...
WEBHOOK_URL=https://your-domain.com
```

## 🚨 Частые ошибки:
1. **Смешивание клавиатур** - отправляй отдельно
2. **Несуществующие методы** - проверяй документацию
3. **Игнорирование ошибок** - всегда используй try-catch
4. **Хардкод токенов** - используй переменные окружения

## 📋 Быстрый чек-лист:
- [ ] Webhook настроен в Telegram API
- [ ] Клавиатуры отправляются отдельно
- [ ] Все ошибки обрабатываются
- [ ] SQL запросы параметризованы
- [ ] Токены в переменных окружения

---

**Помни: Telegram сам обеспечивает безопасность - не дублируй!** 