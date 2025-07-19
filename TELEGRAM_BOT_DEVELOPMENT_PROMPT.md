# 🚨 ПРОМПТ ДЛЯ РАЗРАБОТКИ TELEGRAM БОТОВ
## Предотвращение критических ошибок и лучшие практики

---

## 🎯 **ОБЯЗАТЕЛЬНЫЕ ПРИНЦИПЫ РАЗРАБОТКИ**

### 1. **ПРОВЕРКА API МЕТОДОВ ПЕРЕД ИСПОЛЬЗОВАНИЕМ**
```
❌ НЕ ДЕЛАЙ:
- Не используй методы, которых нет в официальной документации
- Не предполагай существование методов типа bot.setWebhook(), bot.deleteWebhook()
- Не копируй код без проверки совместимости версий

✅ ДЕЛАЙ:
- ВСЕГДА читай официальную документацию node-telegram-bot-api
- Проверяй примеры использования перед написанием кода
- Тестируй API методы в изоляции
- Используй только документированные методы
```

### 2. **WEBHOOK РЕЖИМ РАБОТЫ**
```
❌ НЕ ДЕЛАЙ:
- Не пытайся настроить webhook через bot.setWebhook()
- Не смешивай polling и webhook режимы
- Не игнорируйте ошибки webhook

✅ ДЕЛАЙ:
- Используй прямые HTTP запросы к Telegram API для настройки webhook
- Создавай HTTP endpoint для получения обновлений
- Обрабатывай обновления через bot.handleUpdate() или собственную логику
- Логируй все webhook ошибки
```

### 3. **ОБРАБОТКА ОБНОВЛЕНИЙ**
```
❌ НЕ ДЕЛАЙ:
- Не вызывай this.bot.handleUpdate() если метод не существует
- Не игнорируй структуру update объекта
- Не обрабатывай обновления без проверки типа

✅ ДЕЛАЙ:
- Проверяй существование методов перед вызовом
- Анализируй структуру update: { message, callback_query, etc. }
- Обрабатывай каждый тип обновления отдельно
- Добавляй логирование для отладки
```

### 4. **КЛАВИАТУРЫ TELEGRAM**
```
❌ НЕ ДЕЛАЙ:
- Не отправляй inline_keyboard и keyboard одновременно
- Не используй неправильную структуру reply_markup
- Не игнорируй ограничения Telegram API

✅ ДЕЛАЙ:
- Отправляй inline_keyboard и keyboard в разных сообщениях
- Проверяй структуру: { inline_keyboard: [[{text, callback_data}]] }
- Используй правильные типы кнопок для задач
```

---

## 🔧 **ТЕХНИЧЕСКИЕ ТРЕБОВАНИЯ**

### **ОБЯЗАТЕЛЬНЫЕ ПРОВЕРКИ ПЕРЕД КОДИРОВАНИЕМ:**

1. **Документация:**
   - Прочитай официальную документацию библиотеки
   - Проверь версию и совместимость методов
   - Изучи примеры использования

2. **API Методы:**
   - Проверь существование методов в документации
   - Не используй недокументированные методы
   - Тестируй методы в изоляции

3. **Структура данных:**
   - Изучи структуру update объекта
   - Проверь типы сообщений и callback_query
   - Валидируй входные данные

### **ОБЯЗАТЕЛЬНЫЕ ПРОВЕРКИ ПОСЛЕ КОДИРОВАНИЯ:**

1. **Синтаксис:**
   - Проверь синтаксис: `node -c filename.js`
   - Убедись в корректности импортов
   - Проверь совместимость зависимостей

2. **Функциональность:**
   - Протестируй каждый метод отдельно
   - Проверь обработку ошибок
   - Убедись в корректности webhook

3. **Безопасность:**
   - Валидируй все входные данные
   - Используй параметризованные запросы
   - Защити от инъекций

---

## 📋 **ШАБЛОН РАЗРАБОТКИ TELEGRAM БОТА**

### **1. Инициализация бота:**
```javascript
const TelegramBot = require('node-telegram-bot-api');

// ✅ Правильно - проверяем токен
if (!process.env.TELEGRAM_BOT_TOKEN) {
    throw new Error('TELEGRAM_BOT_TOKEN не установлен');
}

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, {
    polling: false // Отключаем polling для webhook
});
```

### **2. Webhook сервер:**
```javascript
const express = require('express');
const app = express();

app.use(express.json());

// ✅ Правильно - обрабатываем webhook
app.post('/webhook', async (req, res) => {
    try {
        const update = req.body;
        console.log('📨 Получено обновление:', JSON.stringify(update, null, 2));
        
        // Обрабатываем обновление
        await handleUpdate(update);
        
        res.status(200).json({ ok: true });
    } catch (error) {
        console.error('❌ Ошибка webhook:', error);
        res.status(500).json({ error: 'Webhook processing failed' });
    }
});
```

### **3. Обработка обновлений:**
```javascript
// ✅ Правильно - проверяем тип обновления
async function handleUpdate(update) {
    try {
        if (update.message) {
            await handleMessage(update.message);
        } else if (update.callback_query) {
            await handleCallback(update.callback_query);
        } else {
            console.log('⚠️ Неизвестный тип обновления:', update);
        }
    } catch (error) {
        console.error('❌ Ошибка обработки обновления:', error);
        throw error;
    }
}

// ✅ Правильно - обрабатываем сообщения
async function handleMessage(message) {
    if (message.text && message.text.startsWith('/')) {
        // Обработка команд
        switch (message.text) {
            case '/start':
                await handleStart(message);
                break;
            case '/help':
                await handleHelp(message);
                break;
            default:
                await handleUnknownCommand(message);
        }
    } else if (message.text) {
        // Обработка текстовых сообщений
        await handleTextMessage(message);
    }
}
```

### **4. Настройка webhook:**
```javascript
// ✅ Правильно - используем HTTP запросы
async function setupWebhook() {
    const webhookUrl = 'https://your-domain.com/webhook';
    const token = process.env.TELEGRAM_BOT_TOKEN;
    
    const url = `https://api.telegram.org/bot${token}/setWebhook`;
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: webhookUrl })
    });
    
    const result = await response.json();
    console.log('Webhook setup result:', result);
}
```

---

## 🚨 **КРИТИЧЕСКИЕ ОШИБКИ ДЛЯ ИЗБЕЖАНИЯ**

### **1. Несуществующие методы:**
```javascript
// ❌ НЕ ДЕЛАЙ - этих методов нет в node-telegram-bot-api
bot.setWebhook(url);
bot.deleteWebhook();
bot.getWebhookInfo();

// ✅ ДЕЛАЙ - используй HTTP запросы
const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: 'POST',
    body: JSON.stringify({ url })
});
```

### **2. Неправильная обработка webhook:**
```javascript
// ❌ НЕ ДЕЛАЙ - метод может не существовать
await this.bot.handleUpdate(update);

// ✅ ДЕЛАЙ - обрабатывай самостоятельно
if (update.message) {
    await handleMessage(update.message);
} else if (update.callback_query) {
    await handleCallback(update.callback_query);
}
```

### **3. Смешивание клавиатур:**
```javascript
// ❌ НЕ ДЕЛАЙ - нельзя отправлять одновременно
bot.sendMessage(chatId, text, {
    reply_markup: {
        keyboard: [...],
        inline_keyboard: [...]
    }
});

// ✅ ДЕЛАЙ - отправляй отдельно
await bot.sendMessage(chatId, text, {
    reply_markup: { keyboard: [...] }
});

await bot.sendMessage(chatId, 'Выберите действие:', {
    reply_markup: { inline_keyboard: [...] }
});
```

---

## 🧪 **ТЕСТИРОВАНИЕ И ОТЛАДКА**

### **Обязательные тесты:**
1. **Webhook endpoint** - проверь ответ 200 OK
2. **Обработка команд** - протестируй /start, /help
3. **Клавиатуры** - проверь inline и reply кнопки
4. **Обработка ошибок** - убедись в graceful degradation

### **Отладка:**
```javascript
// Добавляй логирование
console.log('📨 Получено обновление:', JSON.stringify(update, null, 2));
console.log('🔍 Обрабатываю сообщение:', message.text);
console.log('✅ Команда обработана успешно');
```

---

## 📚 **РЕСУРСЫ ДЛЯ ИЗУЧЕНИЯ**

1. **Официальная документация:**
   - [node-telegram-bot-api](https://github.com/yagop/node-telegram-bot-api)
   - [Telegram Bot API](https://core.telegram.org/bots/api)

2. **Примеры кода:**
   - [Webhook примеры](https://github.com/yagop/node-telegram-bot-api/tree/master/examples)
   - [Обработка обновлений](https://core.telegram.org/bots/api#update)

3. **Лучшие практики:**
   - Всегда проверяй документацию
   - Тестируй код пошагово
   - Обрабатывай все ошибки
   - Логируй важные события

---

## 🎯 **ИТОГОВЫЙ ЧЕКЛИСТ**

Перед коммитом кода проверь:

- [ ] Прочитана официальная документация
- [ ] Проверены все используемые методы
- [ ] Протестирован webhook endpoint
- [ ] Обработаны все типы обновлений
- [ ] Добавлено логирование
- [ ] Обработаны ошибки
- [ ] Проверен синтаксис кода
- [ ] Протестированы клавиатуры
- [ ] Проверена безопасность

**Помни: Лучше потратить время на проверку, чем на исправление ошибок в production!** 🚀 