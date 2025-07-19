# 🔧 Настройка Webhook для Render

## 🚨 Проблема

Бот запускается, но не реагирует на команды `/start`, потому что webhook не настроен в Telegram API.

## 🔍 Диагностика

### Проверьте текущий статус webhook:
```bash
# Локально (если у вас есть доступ к production переменным)
npm run webhook:check

# Или через curl
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo"
```

### Ожидаемый результат:
```json
{
  "ok": true,
  "result": {
    "url": "https://couchplatform.onrender.com/webhook",
    "has_custom_certificate": false,
    "pending_update_count": 0,
    "last_error_date": null,
    "last_error_message": null,
    "max_connections": 40
  }
}
```

## 🛠️ Решение

### Шаг 1: Настройка переменных в Render

1. Зайдите в [Render Dashboard](https://dashboard.render.com)
2. Найдите ваш сервис `couchplatform`
3. Перейдите в раздел "Environment"
4. Добавьте/обновите переменную:
   ```
   WEBHOOK_URL=https://couchplatform.onrender.com
   ```

### Шаг 2: Настройка webhook через Telegram API

#### Вариант A: Через браузер
1. Откройте в браузере:
   ```
   https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook?url=https://couchplatform.onrender.com/webhook
   ```
2. Замените `<YOUR_BOT_TOKEN>` на ваш реальный токен
3. Должен вернуться ответ:
   ```json
   {"ok":true,"result":true,"description":"Webhook was set"}
   ```

#### Вариант B: Через curl
```bash
curl -X POST "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://couchplatform.onrender.com/webhook"}'
```

#### Вариант C: Через наш скрипт (локально)
```bash
# Убедитесь, что у вас настроены переменные окружения
npm run webhook:setup
```

### Шаг 3: Проверка настройки

#### Проверьте webhook статус:
```bash
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo"
```

#### Проверьте health check:
```bash
curl https://couchplatform.onrender.com/health
```

#### Проверьте webhook endpoint:
```bash
curl -X POST https://couchplatform.onrender.com/webhook \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'
```

## 🧪 Тестирование

### 1. Отправьте команду боту
```
/start
```

### 2. Проверьте логи в Render
- Зайдите в Render Dashboard
- Перейдите в раздел "Logs"
- Должны появиться логи обработки сообщения

### 3. Проверьте webhook info
```bash
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo"
```

## 🚨 Возможные проблемы

### Проблема 1: "Webhook URL is not accessible"
**Решение:**
- Убедитесь, что сервис запущен в Render
- Проверьте, что URL правильный: `https://couchplatform.onrender.com/webhook`
- Убедитесь, что endpoint `/webhook` отвечает

### Проблема 2: "SSL certificate error"
**Решение:**
- Render автоматически предоставляет SSL сертификаты
- Убедитесь, что используете HTTPS URL
- Проверьте, что сервис полностью загрузился

### Проблема 3: "Invalid webhook URL"
**Решение:**
- URL должен быть HTTPS для production
- URL должен быть публично доступен
- URL должен указывать на endpoint `/webhook`

### Проблема 4: "Webhook was set but not working"
**Решение:**
- Проверьте логи в Render
- Убедитесь, что бот обрабатывает webhook запросы
- Проверьте, что нет ошибок в коде

## 🔄 Альтернативное решение (Polling)

Если webhook не работает, можно временно переключиться на polling:

### 1. Удалите webhook:
```bash
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/deleteWebhook"
```

### 2. Обновите код для polling:
```javascript
// В src/index.js замените webhook на polling
this.bot = new TelegramBot(config.TELEGRAM_BOT_TOKEN, {
    polling: true,
    parse_mode: 'HTML'
});
```

## 📋 Чек-лист

- [ ] WEBHOOK_URL настроен в Render
- [ ] Webhook установлен через Telegram API
- [ ] Health check отвечает
- [ ] Webhook endpoint доступен
- [ ] Логи показывают обработку сообщений
- [ ] Бот отвечает на `/start`

## 🆘 Если ничего не помогает

1. **Проверьте токен бота** - убедитесь, что он правильный
2. **Проверьте права бота** - бот должен быть активен
3. **Проверьте логи Render** - ищите ошибки
4. **Проверьте базу данных** - убедитесь, что она доступна
5. **Перезапустите сервис** - иногда помогает

## 📞 Поддержка

Если проблема остается, предоставьте:
1. Логи из Render
2. Результат `getWebhookInfo`
3. Результат health check
4. Описание того, что происходит при отправке `/start` 