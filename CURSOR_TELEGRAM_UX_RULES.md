# 🎯 Cursor AI - UX Правила для Telegram ботов

## 🚨 КРИТИЧЕСКИ ВАЖНО: Webhook режим

### ❌ НЕ ДЕЛАЙ - Дублирование обработки
```javascript
// ❌ НЕПРАВИЛЬНО - Дублирование в webhook режиме
// В setupEventHandlers() - event handlers
this.bot.on('message', async (msg) => {
    await this.messageHandler.handleTextMessage(msg);
});

// В handleUpdate() - webhook обработка
if (update.message) {
    await this.messageHandler.handleTextMessage(update.message);
}
// Результат: сообщение обрабатывается ДВАЖДЫ!
```

### ✅ ПРАВИЛЬНО - Одна обработка
```javascript
// ✅ ПРАВИЛЬНО - Только webhook обработка
// В setupEventHandlers() - только process events
setupEventHandlers() {
    this.bot.on('error', (error) => {
        console.error('Bot error:', error);
    });
    // НЕ добавляем обработчики сообщений!
}

// В handleUpdate() - единственная обработка
async handleUpdate(update) {
    if (update.message) {
        await this.messageHandler.handleTextMessage(update.message);
    }
}
```

### 📏 Правила для webhook режима:
- **ТОЛЬКО handleUpdate()** обрабатывает сообщения
- **НЕ используй event handlers** для сообщений в webhook режиме
- **Event handlers** только для process events (SIGINT, SIGTERM, error)
- **Одна обработка** = одно сообщение

### 🚨 КРИТИЧЕСКИ ВАЖНО: Telegram API требования

#### ❌ НЕ ДЕЛАЙ - Пустой текст
```javascript
// ❌ НЕПРАВИЛЬНО - Telegram API ошибка 400
await bot.sendMessage(chatId, '', {
    reply_markup: { keyboard: [...] }
});

await bot.sendMessage(chatId, ' ', {
    reply_markup: { keyboard: [...] }
});

await bot.sendMessage(chatId, '   ', {
    reply_markup: { keyboard: [...] }
});
```

#### ✅ ПРАВИЛЬНО - Валидный текст
```javascript
// ✅ ПРАВИЛЬНО - Текст не пустой
await bot.sendMessage(chatId, 'Меню:', {
    reply_markup: { keyboard: [...] }
});

await bot.sendMessage(chatId, 'Выберите действие:', {
    reply_markup: { keyboard: [...] }
});

await bot.sendMessage(chatId, 'Используй кнопки ниже:', {
    reply_markup: { keyboard: [...] }
});
```

#### 📏 Правила для текста сообщений:
- **Текст ОБЯЗАТЕЛЬНО** должен быть не пустым
- **НЕ используй** только пробелы как текст
- **Минимум 1 символ** (буква, цифра, эмодзи)
- **Осмысленный текст** для лучшего UX
- **Проверяй** длину текста перед отправкой

## 🚨 КРИТИЧЕСКИ ВАЖНО: Навигация и UX

### ❌ НЕ ДЕЛАЙ - Бесконтрольный вызов меню
```javascript
// ❌ НЕПРАВИЛЬНО - Меню появляется везде
async showUserBookings(chatId, userId) {
    const bookings = await getBookings(userId);
    await bot.sendMessage(chatId, bookingsText);
    await showMainMenu(chatId); // ❌ НЕ НУЖНО!
}

async showInfo(chatId) {
    await bot.sendMessage(chatId, infoText);
    await showMainMenu(chatId); // ❌ НЕ НУЖНО!
}

async handleError(chatId) {
    await bot.sendMessage(chatId, '❌ Ошибка');
    await showMainMenu(chatId); // ❌ НЕ НУЖНО!
}
```

### ✅ ПРАВИЛЬНО - Контролируемая навигация
```javascript
// ✅ ПРАВИЛЬНО - Меню только когда нужно
async showUserBookings(chatId, userId) {
    const bookings = await getBookings(userId);
    await bot.sendMessage(chatId, bookingsText);
    // НЕ показываем меню - пользователь сам решит
}

async showInfo(chatId) {
    await bot.sendMessage(chatId, infoText);
    // НЕ показываем меню - пользователь сам решит
}

// ✅ ПРАВИЛЬНО - Меню только после завершения процесса
async handleBookingCompletion(chatId) {
    await bot.sendMessage(chatId, '✅ Запись создана!');
    await showMainMenu(chatId); // ✅ НУЖНО - процесс завершен
}

async handleBookingCancellation(chatId) {
    await bot.sendMessage(chatId, '✅ Запись отменена!');
    await showMainMenu(chatId); // ✅ НУЖНО - процесс завершен
}
```

## 🚨 КРИТИЧЕСКИ ВАЖНО: Callback Data

### ❌ НЕ ДЕЛАЙ - Слишком длинный callback_data
```javascript
// ❌ НЕПРАВИЛЬНО - callback_data превышает 64 байта
callback_data: `back_to_slots_${fullDateObject}` // Может быть очень длинным
callback_data: `confirm_booking_${veryLongString}` // Может превысить лимит
callback_data: `slot_${complexObject}` // Объект может быть большим
```

### ✅ ПРАВИЛЬНО - Короткий callback_data
```javascript
// ✅ ПРАВИЛЬНО - callback_data в пределах 64 байт
callback_data: `back_to_slots_${slotId}` // slotId - это число
callback_data: `confirm_booking_${slotId}` // slotId - это число
callback_data: `slot_${slotId}` // slotId - это число
```

### 📏 Правила для callback_data:
- **Максимум 64 байта** (ограничение Telegram)
- **Используй только ID** (числа, короткие строки)
- **НЕ передавай объекты** или длинные данные
- **НЕ передавай полные даты** в callback_data

## 🎯 ПРАВИЛА НАВИГАЦИИ

### 1. **Автоматический возврат в меню ТОЛЬКО после:**
- ✅ Завершения записи
- ✅ Отмены записи  
- ✅ Завершения важного процесса
- ✅ Явного запроса пользователя (кнопка "🏠 Главное меню")

### 2. **НЕ показывай меню автоматически после:**
- ❌ Просмотра информации
- ❌ Просмотра записей
- ❌ Выбора даты/времени
- ❌ Ошибок (кроме критических)
- ❌ Просмотра календаря

### 3. **Пользователь должен сам решать:**
- Когда вернуться в меню
- Какую информацию посмотреть дальше
- Какой процесс продолжить

## 🔄 ПАТТЕРНЫ НАВИГАЦИИ

### Паттерн 1: Информационные экраны
```javascript
// ✅ Показываем информацию, НЕ возвращаемся в меню
async showUserBookings(chatId, userId) {
    const bookings = await getBookings(userId);
    if (bookings.length === 0) {
        await bot.sendMessage(chatId, '📋 У вас пока нет записей.');
        return; // НЕ показываем меню
    }
    
    await bot.sendMessage(chatId, bookingsText);
    // Пользователь сам решит, что делать дальше
}
```

### Паттерн 2: Процессные экраны
```javascript
// ✅ После завершения процесса - возвращаемся в меню
async handleBookingCompletion(chatId) {
    await bot.sendMessage(chatId, '✅ Запись успешно создана!');
    await showMainMenu(chatId); // Процесс завершен
}
```

### Паттерн 3: Ошибки
```javascript
// ✅ Ошибки - НЕ показываем меню автоматически
async handleError(chatId, error) {
    await bot.sendMessage(chatId, '❌ Произошла ошибка');
    // НЕ показываем меню - пользователь сам решит
}

// ✅ Критические ошибки - можно показать меню
async handleCriticalError(chatId, error) {
    await bot.sendMessage(chatId, '🚨 Критическая ошибка системы');
    await showMainMenu(chatId); // Только для критических ошибок
}
```

## 📱 UX ПРИНЦИПЫ

### 1. **Контроль пользователя**
- Пользователь должен контролировать навигацию
- Не навязывай возврат в меню
- Давай возможность продолжить процесс

### 2. **Контекстная навигация**
- Кнопки "Назад" должны возвращать к предыдущему экрану
- Кнопка "🏠 Главное меню" - явный запрос пользователя
- Кнопка "Отмена" - прерывание процесса

### 3. **Логическая последовательность**
- Завершение процесса → возврат в меню
- Просмотр информации → остаться в контексте
- Ошибка → дать возможность повторить

## 🚨 ЧАСТЫЕ ОШИБКИ UX

### ❌ Ошибка 1: Меню после каждого действия
```javascript
// ❌ НЕПРАВИЛЬНО
await showCalendar(chatId);
await showMainMenu(chatId); // Лишнее!
```

### ❌ Ошибка 2: Меню после ошибок
```javascript
// ❌ НЕПРАВИЛЬНО
await bot.sendMessage(chatId, '❌ Ошибка');
await showMainMenu(chatId); // Лишнее!
```

### ❌ Ошибка 3: Меню после информации
```javascript
// ❌ НЕПРАВИЛЬНО
await bot.sendMessage(chatId, infoText);
await showMainMenu(chatId); // Лишнее!
```

### ❌ Ошибка 4: Слишком длинный callback_data
```javascript
// ❌ НЕПРАВИЛЬНО
callback_data: `back_to_slots_${fullDateObject}` // BUTTON_DATA_INVALID
```

## ✅ ПРАВИЛЬНЫЕ ПАТТЕРНЫ

### ✅ Паттерн 1: Просмотр информации
```javascript
async showInfo(chatId) {
    await bot.sendMessage(chatId, infoText);
    // НЕ показываем меню - пользователь сам решит
}
```

### ✅ Паттерн 2: Завершение процесса
```javascript
async completeBooking(chatId) {
    await bot.sendMessage(chatId, '✅ Готово!');
    await showMainMenu(chatId); // Процесс завершен
}
```

### ✅ Паттерн 3: Обработка ошибок
```javascript
async handleError(chatId) {
    await bot.sendMessage(chatId, '❌ Ошибка');
    // НЕ показываем меню - даем возможность повторить
}
```

### ✅ Паттерн 4: Короткий callback_data
```javascript
// ✅ ПРАВИЛЬНО
callback_data: `back_to_slots_${slotId}` // slotId - число
callback_data: `confirm_booking_${slotId}` // slotId - число
```

## 📋 ЧЕК-ЛИСТ UX

### Перед добавлением автоматического меню:
- [ ] Это завершение важного процесса?
- [ ] Пользователь явно запросил возврат в меню?
- [ ] Это критическая ошибка системы?
- [ ] Пользователь не может продолжить без меню?

### Перед созданием callback_data:
- [ ] callback_data не превышает 64 байта?
- [ ] Используются только ID (числа)?
- [ ] НЕ передаются объекты или длинные данные?
- [ ] НЕ передаются полные даты?

### Если ответ "НЕТ" на все вопросы:
- ❌ НЕ показывай меню автоматически
- ✅ Оставь пользователя в текущем контексте
- ✅ Дай возможность продолжить процесс

## 🎯 ИТОГОВЫЕ ПРАВИЛА

1. **Меню только после завершения процесса**
2. **Пользователь контролирует навигацию**
3. **Контекстная навигация важнее автоматической**
4. **Ошибки не должны прерывать пользовательский опыт**
5. **Информация должна быть доступна без возврата в меню**
6. **callback_data максимум 64 байта**
7. **Используй только ID в callback_data**

---

**Cursor AI: Помни - UX важнее автоматизации! Пользователь должен контролировать навигацию!** 