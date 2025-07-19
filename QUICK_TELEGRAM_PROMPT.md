# ⚡ Быстрые правила Cursor AI - Telegram боты

## 🚨 КРИТИЧЕСКИ ВАЖНО

### ❌ НЕ ДЕЛАЙ
```javascript
// ❌ Бесконтрольное меню
await showInfo(chatId);
await showMainMenu(chatId); // НЕ НУЖНО!

// ❌ Смешивание клавиатур
await bot.sendMessage(chatId, 'Меню', {
    reply_markup: {
        inline_keyboard: [...],
        keyboard: [...]
    }
});

// ❌ Несуществующие методы
bot.setWebhookInfo(); // НЕ СУЩЕСТВУЕТ
```

### ✅ ПРАВИЛЬНО
```javascript
// ✅ Меню только после завершения процесса
async handleBookingCompletion(chatId) {
    await bot.sendMessage(chatId, '✅ Готово!');
    await showMainMenu(chatId); // ТОЛЬКО здесь
}

// ✅ Отдельные клавиатуры
await bot.sendMessage(chatId, 'Действия:', { reply_markup: inlineKeyboard });
await bot.sendMessage(chatId, 'Меню:', { reply_markup: replyKeyboard });

// ✅ Существующие методы
await bot.setWebhook(`${process.env.WEBHOOK_URL}/webhook`);
```

## 🎯 ПРАВИЛА НАВИГАЦИИ

### Автоматическое меню ТОЛЬКО после:
- ✅ Завершения записи/отмены
- ✅ Явного запроса пользователя
- ✅ Критических ошибок

### НЕ показывай меню после:
- ❌ Просмотра информации
- ❌ Просмотра записей
- ❌ Обычных ошибок
- ❌ Выбора даты/времени

## 📋 БЫСТРЫЙ ЧЕК-ЛИСТ

- [ ] Меню только после завершения процесса?
- [ ] Клавиатуры отправляются отдельно?
- [ ] Используются только существующие методы?
- [ ] Все ошибки обрабатываются?
- [ ] Токены в переменных окружения?

## 🎯 ПРИНЦИП
**Пользователь контролирует навигацию, НЕ бот!**

---

**Cursor AI: UX важнее автоматизации!** 