# 🤖 Telegram Bot для записи на консультации

Интерактивный Telegram бот для управления записями на консультации с удобным календарем и панелью администратора.

*Last updated: $(date)*

## ✨ Возможности

### Для клиентов:
- 📅 Интерактивный календарь для выбора даты
- 🕐 Выбор удобного времени из доступных слотов
- 📋 Просмотр своих записей
- ❌ Отмена записей
- 📝 Добавление комментариев к записи

### Для администратора:
- 🔧 Панель управления календарем
- 👥 Просмотр всех записей
- ⚙️ Настройка рабочих часов и длительности консультаций
- 📊 Статистика записей
- 🔔 Уведомления о новых записях

## 🚀 Быстрый старт

### 1. Создание Telegram бота

1. Найди [@BotFather](https://t.me/botfather) в Telegram
2. Отправь команду `/newbot`
3. Следуй инструкциям для создания бота
4. Сохрани полученный токен

### 2. Настройка базы данных

Бот использует PostgreSQL. Ты можешь:
- Использовать локальную базу данных
- Создать базу на Render (рекомендуется)
- Использовать любую другую PostgreSQL базу

### 3. Установка зависимостей

```bash
npm install
```

### 4. Настройка переменных окружения

#### Для разработки:
```bash
# Копируем файл окружения для разработки
cp env.development .env

# Или используем скрипт переключения
./scripts/switch-env.sh development

# Отредактируйте .env файл с вашими настройками
nano .env
```

#### Для продакшена:
```bash
# Копируем файл окружения для продакшена
cp env.production .env

# Или используем скрипт переключения
./scripts/switch-env.sh production

# Отредактируйте .env файл с вашими настройками
nano .env
```

#### Для тестирования:
```bash
# Копируем файл окружения для тестирования
cp env.testing .env

# Или используем скрипт переключения
./scripts/switch-env.sh testing

# Отредактируйте .env файл с вашими настройками
nano .env
```

#### Основные переменные для заполнения:

```env
# Telegram Bot Configuration
TELEGRAM_BOT_TOKEN=your_bot_token_here
ADMIN_USER_ID=your_telegram_user_id

# Database Configuration (PostgreSQL)
DATABASE_URL=postgresql://username:password@host:port/database_name

# Timezone
TIMEZONE=Europe/Moscow

# Bot Settings
CONSULTATION_DURATION_MINUTES=60
WORKING_HOURS_START=9
WORKING_HOURS_END=18

# Database Table Prefix (для изоляции таблиц на одном сервере)
TABLE_PREFIX=consultation_
```

### 5. Создание таблиц базы данных

```bash
npm run migrate
```

### 6. Запуск бота

#### Для разработки:
```bash
# Обычный режим разработки
npm run dev

# Режим отладки с подробными логами
npm run dev:debug

# Миграции для разработки
npm run migrate:dev
```

#### Для продакшена:
```bash
# Запуск в продакшене
npm run prod

# Миграции для продакшена
npm run migrate
```

#### Для тестирования:
```bash
# Запуск в тестовом окружении
npm run test:env

# Миграции для тестов
npm run migrate:test
```

#### Переключение окружений:
```bash
# Показать текущее окружение
./scripts/switch-env.sh current

# Переключиться на разработку
./scripts/switch-env.sh development

# Переключиться на продакшен
./scripts/switch-env.sh production

# Переключиться на тестирование
./scripts/switch-env.sh testing
```

#### Управление webhook:
```bash
# Настроить webhook
npm run webhook:setup

# Проверить статус webhook
npm run webhook:check

# Удалить webhook
npm run webhook:delete
```

## 🌐 Деплой на Render

### Автоматический деплой:

1. Создай аккаунт на [Render](https://render.com)
2. Подключи свой GitHub репозиторий
3. Создай новый Web Service
4. Выбери репозиторий с ботом
5. Настрой переменные окружения в Render Dashboard
6. Деплой произойдет автоматически

### ⚠️ Важно: Настройка Webhook

После деплоя **обязательно** настройте webhook:

1. Добавьте переменную в Render:
   ```
   WEBHOOK_URL=https://your-app.onrender.com
   ```

2. Настройте webhook через Telegram API:
   ```
   https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook?url=https://your-app.onrender.com/webhook
   ```

📖 Подробная инструкция: [QUICK_FIX.md](./QUICK_FIX.md)

### Webhook Mode:

Бот работает в режиме webhook для стабильной работы:
- **Webhook URL**: `https://your-app.onrender.com/webhook`
- **Health Check**: `https://your-app.onrender.com/health`
- **Метод**: POST для webhook, GET для health check

### Health Check:

Бот автоматически предоставляет health check endpoint:
- **URL**: `https://your-app.onrender.com/health`
- **Метод**: GET
- **Статус 200**: Сервис работает нормально
- **Статус 503**: Проблемы с сервисом

Health check проверяет:
- ✅ Подключение к базе данных
- ✅ Статус Telegram бота
- ✅ Настройку webhook
- ✅ Время работы сервиса
- ✅ Использование памяти

### Ручной деплой:

1. Создай PostgreSQL базу данных на Render
2. Создай Web Service
3. Укажи:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Добавь переменные окружения

## 📋 Структура проекта

```
src/
├── database/
│   ├── connection.js      # Подключение к базе данных
│   └── migrate.js         # Миграции базы данных
├── handlers/
│   ├── messageHandler.js  # Обработка сообщений
│   └── callbackHandler.js # Обработка callback запросов
├── services/
│   └── calendarService.js # Логика работы с календарем
├── utils/
│   └── calendarKeyboard.js # Генерация клавиатур
├── server.js              # HTTP сервер для health check
└── index.js               # Основной файл бота
```

## 🌐 HTTP Endpoints

### Webhook
- **POST** `/webhook` - Endpoint для получения обновлений от Telegram

### Health Check
- **GET** `/health` - Проверка состояния сервиса
- **GET** `/` - Информация о сервисе

### Пример ответа health check:
```json
{
  "status": "healthy",
  "checks": {
    "database": true,
    "bot": true,
    "timestamp": "2024-01-01T12:00:00.000Z"
  },
  "uptime": 3600,
  "memory": {
    "rss": 12345678,
    "heapTotal": 9876543,
    "heapUsed": 5432109
  },
  "environment": "production"
}
```

## 🗄️ Структура базы данных

### Таблицы (с префиксом TABLE_PREFIX):

1. **{prefix}available_slots** - доступные временные слоты
2. **{prefix}consultations** - записи на консультации
3. **{prefix}admin_settings** - настройки администратора

### Префикс таблиц:
- По умолчанию: `consultation_`
- Настраивается через переменную `TABLE_PREFIX`
- Позволяет изолировать таблицы на одном сервере БД

## 🔧 Команды бота

### Для пользователей:
- `/start` - начало работы с ботом
- `/help` - справка по использованию

### Для администратора:
- `/admin` - доступ к панели управления

## ⚙️ Настройки администратора

### Рабочие часы:
- Формат: `9-18` (начало-конец)
- Диапазон: 0-23 часа

### Длительность консультации:
- Диапазон: 15-480 минут
- По умолчанию: 60 минут

### Часовой пояс:
- По умолчанию: `Europe/Moscow`
- Изменяется через переменную окружения `TIMEZONE`

## 🔒 Безопасность

- ✅ Валидация всех входных данных
- ✅ Защита от SQL инъекций
- ✅ Проверка прав администратора
- ✅ Безопасное хранение конфиденциальных данных
- ✅ Обработка ошибок без утечки информации

## 📊 Мониторинг

Бот автоматически логирует:
- Все запросы к базе данных
- Ошибки и исключения
- Статистику использования
- Состояние соединений

## 🛠️ Разработка

### Добавление новых функций:

1. Создай обработчик в `handlers/`
2. Добавь логику в `services/`
3. Обнови клавиатуры в `utils/`
4. Протестируй функционал

### Тестирование:

```bash
# Запуск в режиме разработки
npm run dev

# Проверка синтаксиса
node -c src/index.js

# Тестирование базы данных
npm run test-db
```

## 📦 Версионность

Проект следует [Semantic Versioning](https://semver.org/lang/ru/) (SemVer).

### Текущая версия: 1.1.0

### Команды для версионности:

```bash
# Обновление patch версии (1.1.0 → 1.1.1)
npm run version:patch

# Обновление minor версии (1.1.0 → 1.2.0)
npm run version:minor

# Обновление major версии (1.1.0 → 2.0.0)
npm run version:major

# Полный релиз (тест + обновление версии + пуш тегов)
npm run release
```

### Файлы версионности:
- `package.json` - основная версия
- `src/server.js` - версия в API
- `CHANGELOG.md` - история изменений
- `VERSIONING.md` - правила версионности

Подробные правила версионности смотрите в [VERSIONING.md](VERSIONING.md).

## 🔍 Диагностика проблем

### Проверка базы данных:
```bash
npm run test-db
```

### Основные команды для диагностики:
```bash
npm run migrate    # Создание таблиц
npm run init-db    # Инициализация с тестовыми данными
npm run test-db    # Тестирование подключения
```

### Частые проблемы:

1. **"Ошибка при загрузке временных слотов"**
   - Проверь подключение к базе данных: `npm run test-db`
   - Убедись, что таблицы созданы: `npm run migrate`
   - Проверь переменную `TABLE_PREFIX`

2. **"Таблицы базы данных не найдены"**
   - Запусти миграцию: `npm run migrate`
   - Проверь правильность `DATABASE_URL`
   - Убедись в правах доступа пользователя БД

3. **"Ошибка подключения к базе данных"**
   - Проверь доступность сервера БД
   - Убедись в правильности `DATABASE_URL`
   - Проверь сетевые настройки

## 📞 Поддержка

При возникновении проблем:

1. Запусти диагностику: `npm run test-db`
2. Проверь логи в консоли
3. Убедись в правильности переменных окружения
4. Проверь подключение к базе данных
5. Обратись к администратору

## 📄 Лицензия

MIT License - используй свободно для своих проектов!

## 🤝 Вклад в проект

Приветствуются:
- 🐛 Исправление багов
- ✨ Новые функции
- 📝 Улучшение документации
- 🎨 Улучшение UI/UX

---

**Создано с ❤️ для удобного управления записями на консультации**