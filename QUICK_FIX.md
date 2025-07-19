# 🚨 Быстрое исправление: Бот не отвечает на /start

## 🔍 Проблема
Бот запускается в Render, но не реагирует на команды, потому что webhook не настроен.

## ⚡ Быстрое решение (5 минут)

### 1. Настройте переменную в Render
1. Зайдите в [Render Dashboard](https://dashboard.render.com)
2. Найдите сервис `couchplatform`
3. Перейдите в "Environment"
4. Добавьте переменную:
   ```
   WEBHOOK_URL=https://couchplatform.onrender.com
   ```

### 2. Настройте webhook через браузер
1. Откройте в браузере (замените `<YOUR_BOT_TOKEN>` на ваш токен):
   ```
   https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook?url=https://couchplatform.onrender.com/webhook
   ```
2. Должен вернуться ответ:
   ```json
   {"ok":true,"result":true,"description":"Webhook was set"}
   ```

### 3. Проверьте настройку
Откройте в браузере:
```
https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo
```

Должно показать:
```json
{
  "ok": true,
  "result": {
    "url": "https://couchplatform.onrender.com/webhook",
    "pending_update_count": 0
  }
}
```

### 4. Протестируйте бота
Отправьте боту команду `/start`

## ✅ Проверка работы

### Health Check
```bash
curl https://couchplatform.onrender.com/health
```

### Логи в Render
- Зайдите в Render Dashboard → Logs
- Должны появиться логи обработки сообщений

## 🆘 Если не работает

### Вариант A: Проверьте токен
1. Найдите [@BotFather](https://t.me/botfather)
2. Отправьте `/mybots`
3. Выберите вашего бота
4. Проверьте токен

### Вариант B: Перезапустите сервис
1. В Render Dashboard нажмите "Manual Deploy"
2. Дождитесь завершения деплоя
3. Повторите настройку webhook

### Вариант C: Временное решение (Polling)
Если webhook не работает, удалите его:
```
https://api.telegram.org/bot<YOUR_BOT_TOKEN>/deleteWebhook
```

## 📞 Нужна помощь?
Смотрите подробную инструкцию: [WEBHOOK_SETUP.md](./WEBHOOK_SETUP.md) 