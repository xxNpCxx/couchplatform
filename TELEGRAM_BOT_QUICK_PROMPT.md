# 🚨 КРАТКИЙ ПРОМПТ ДЛЯ TELEGRAM БОТОВ
## Критические правила для предотвращения ошибок

---

## ⚠️ **КРИТИЧЕСКИЕ ОШИБКИ ДЛЯ ИЗБЕЖАНИЯ:**

### 1. **НЕ ИСПОЛЬЗУЙ НЕСУЩЕСТВУЮЩИЕ МЕТОДЫ:**
```javascript
// ❌ НЕ ДЕЛАЙ - этих методов НЕТ в node-telegram-bot-api
bot.setWebhook(url);
bot.deleteWebhook();
bot.getWebhookInfo();
bot.handleUpdate(update);

// ✅ ДЕЛАЙ - используй HTTP запросы к Telegram API
const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: 'POST',
    body: JSON.stringify({ url })
});
```

### 2. **ПРАВИЛЬНАЯ ОБРАБОТКА WEBHOOK:**
```javascript
// ✅ ПРАВИЛЬНО - обрабатывай обновления самостоятельно
app.post('/webhook', async (req, res) => {
    try {
        const update = req.body;
        
        if (update.message) {
            await handleMessage(update.message);
        } else if (update.callback_query) {
            await handleCallback(update.callback_query);
        }
        
        res.status(200).json({ ok: true });
    } catch (error) {
        res.status(500).json({ error: 'Webhook failed' });
    }
});
```

### 3. **НЕ СМЕШИВАЙ КЛАВИАТУРЫ:**
```javascript
// ❌ НЕ ДЕЛАЙ - нельзя отправлять одновременно
bot.sendMessage(chatId, text, {
    reply_markup: {
        keyboard: [...],
        inline_keyboard: [...]
    }
});

// ✅ ДЕЛАЙ - отправляй отдельно
await bot.sendMessage(chatId, text, { reply_markup: { keyboard: [...] } });
await bot.sendMessage(chatId, 'Выберите:', { reply_markup: { inline_keyboard: [...] } });
```

---

## 🔧 **ОБЯЗАТЕЛЬНЫЕ ПРОВЕРКИ:**

### **ПЕРЕД КОДИРОВАНИЕМ:**
- [ ] Прочитай документацию node-telegram-bot-api
- [ ] Проверь существование методов
- [ ] Изучи структуру update объекта

### **ПОСЛЕ КОДИРОВАНИЯ:**
- [ ] Проверь синтаксис: `node -c filename.js`
- [ ] Протестируй webhook endpoint
- [ ] Обработай все ошибки
- [ ] Добавь логирование

---

## 📋 **ШАБЛОН WEBHOOK ОБРАБОТКИ:**

```javascript
// ✅ ПРАВИЛЬНЫЙ ШАБЛОН
app.post('/webhook', async (req, res) => {
    try {
        const update = req.body;
        console.log('📨 Получено:', JSON.stringify(update, null, 2));
        
        if (update.message) {
            const msg = update.message;
            
            if (msg.text && msg.text.startsWith('/')) {
                // Обработка команд
                switch (msg.text) {
                    case '/start': await handleStart(msg); break;
                    case '/help': await handleHelp(msg); break;
                }
            } else if (msg.text) {
                // Обработка текста
                await handleText(msg);
            }
        } else if (update.callback_query) {
            // Обработка кнопок
            await handleCallback(update.callback_query);
        }
        
        res.status(200).json({ ok: true });
    } catch (error) {
        console.error('❌ Webhook error:', error);
        res.status(500).json({ error: 'Failed' });
    }
});
```

---

## 🎯 **ГЛАВНОЕ ПРАВИЛО:**

**ВСЕГДА проверяй документацию перед использованием любого метода!**

**Лучше потратить 5 минут на проверку, чем 2 часа на исправление ошибок!** 🚀 