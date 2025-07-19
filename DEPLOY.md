# 🚀 Инструкция по деплою на Render

Пошаговое руководство по развертыванию Telegram бота на Render.

## 📋 Предварительные требования

1. **Telegram бот** - созданный через @BotFather
2. **GitHub аккаунт** - для хранения кода
3. **Render аккаунт** - для хостинга

## 🔧 Шаг 1: Создание Telegram бота

1. Открой Telegram и найди [@BotFather](https://t.me/botfather)
2. Отправь команду `/newbot`
3. Введи имя бота (например: "Мой бот консультаций")
4. Введи username бота (например: "my_consultation_bot")
5. Сохрани полученный токен - он понадобится позже

## 🌐 Шаг 2: Создание базы данных на Render

1. Зайди на [Render Dashboard](https://dashboard.render.com)
2. Нажми "New +" → "PostgreSQL"
3. Заполни форму:
   - **Name**: `consultation-db`
   - **Database**: `consultation_bot`
   - **User**: `consultation_user`
   - **Region**: выбери ближайший к тебе
4. Нажми "Create Database"
5. Дождись создания базы (займет 1-2 минуты)
6. Скопируй **Internal Database URL** - он понадобится позже

## 📦 Шаг 3: Создание Web Service

1. В Render Dashboard нажми "New +" → "Web Service"
2. Подключи свой GitHub репозиторий
3. Выбери репозиторий с ботом
4. Заполни настройки:
   - **Name**: `consultation-bot`
   - **Environment**: `Node`
   - **Region**: тот же, что и у базы данных
   - **Branch**: `main` (или твоя основная ветка)
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

## ⚙️ Шаг 4: Настройка переменных окружения

В настройках Web Service перейди в раздел "Environment" и добавь переменные:

### Обязательные переменные:

```env
TELEGRAM_BOT_TOKEN=1234567890:ABCdefGHIjklMNOpqrsTUVwxyz
ADMIN_USER_ID=123456789
DATABASE_URL=postgresql://consultation_user:password@host:port/consultation_bot
```

### Опциональные переменные:

```env
TIMEZONE=Europe/Moscow
CONSULTATION_DURATION_MINUTES=60
WORKING_HOURS_START=9
WORKING_HOURS_END=18
TABLE_PREFIX=consultation_
NODE_ENV=production
```

### Как получить ADMIN_USER_ID:

1. Найди [@userinfobot](https://t.me/userinfobot) в Telegram
2. Отправь ему любое сообщение
3. Он ответит твоим ID - скопируй его

## 🗄️ Шаг 5: Инициализация базы данных

После создания Web Service:

1. Перейди в "Logs" в настройках сервиса
2. Найди команду для подключения к базе данных
3. Выполни миграцию:

```bash
# Подключись к базе данных
psql "postgresql://consultation_user:password@host:port/consultation_bot"

# Выполни SQL команды для создания таблиц
\i src/database/migrate.sql
```

Или используй автоматическую инициализацию:

1. В настройках Web Service добавь переменную:
   ```env
   INIT_DB=true
   ```

2. Бот автоматически создаст таблицы при первом запуске

## 🚀 Шаг 6: Запуск бота

1. В Render Dashboard нажми "Deploy" для Web Service
2. Дождись завершения деплоя (займет 2-3 минуты)
3. Проверь логи - должны быть сообщения об успешном запуске

## ✅ Шаг 7: Тестирование

1. Открой своего бота в Telegram
2. Отправь команду `/start`
3. Проверь работу календаря и записи
4. Попробуй админские функции с командой `/admin`

## 🔍 Проверка работоспособности

### Логи бота:
- Перейди в "Logs" в настройках Web Service
- Должны быть сообщения:
  ```
  ✅ Database connection established
  ✅ Telegram бот инициализирован
  🚀 Бот запущен и готов к работе
  ```

### Проверка базы данных:
- В Render Dashboard перейди в настройки PostgreSQL
- Должны быть созданы таблицы:
  - `available_slots`
  - `consultations`
  - `admin_settings`

## 🛠️ Устранение неполадок

### Бот не отвечает:
1. Проверь логи в Render
2. Убедись, что токен бота правильный
3. Проверь переменные окружения

### Ошибки базы данных:
1. Проверь DATABASE_URL
2. Убедись, что база данных создана
3. Проверь, что таблицы созданы

### Проблемы с деплоем:
1. Проверь build логи
2. Убедись, что все зависимости установлены
3. Проверь синтаксис кода

## 📊 Мониторинг

### В Render Dashboard:
- **Logs** - логи приложения
- **Metrics** - использование ресурсов
- **Events** - история деплоев

### В Telegram:
- Бот автоматически логирует все действия
- Администратор получает уведомления о новых записях

## 🔄 Обновления

Для обновления бота:
1. Запушь изменения в GitHub
2. Render автоматически пересоберет и перезапустит сервис
3. Проверь логи на наличие ошибок

## 💰 Стоимость

- **Free план**: бесплатно (с ограничениями)
- **Paid план**: от $7/месяц (для продакшена)

## 🆘 Поддержка

При проблемах:
1. Проверь [документацию Render](https://render.com/docs)
2. Посмотри логи в Dashboard
3. Обратись в поддержку Render

---

**🎉 Поздравляю! Твой бот успешно развернут на Render!** 