# 🌍 Управление окружениями

## 📋 Обзор

Проект поддерживает три окружения:
- **Development** - для разработки и отладки
- **Production** - для продакшена
- **Testing** - для тестирования

## 🚀 Быстрый старт

### Development (разработка)
```bash
# Копируем файл окружения
cp env.development .env

# Заполняем переменные
nano .env

# Запускаем в режиме разработки
npm run dev
```

### Production (продакшен)
```bash
# Копируем файл окружения
cp env.production .env

# Заполняем переменные
nano .env

# Запускаем в продакшене
npm run prod
```

### Testing (тестирование)
```bash
# Копируем файл окружения
cp env.testing .env

# Заполняем переменные
nano .env

# Запускаем тесты
npm run test:test
```

## 📁 Структура файлов

```
├── env.development    # Окружение разработки
├── env.production     # Окружение продакшена
├── env.testing        # Окружение тестирования
├── .env               # Текущее окружение (не в git)
└── env.example        # Пример файла
```

## ⚙️ Настройка окружений

### Development (env.development)
```bash
# Основные настройки
NODE_ENV=development
PORT=3000
LOG_LEVEL=debug

# База данных (локальная)
DATABASE_URL=postgresql://localhost:5432/consultation_bot_dev
TABLE_PREFIX=dev_consultation_

# Telegram Bot (тестовый)
TELEGRAM_BOT_TOKEN=your_dev_bot_token
WEBHOOK_URL=http://localhost:3000

# Безопасность (менее строгая)
RATE_LIMIT_MAX_REQUESTS=1000
```

### Production (env.production)
```bash
# Основные настройки
NODE_ENV=production
PORT=10000
LOG_LEVEL=info

# База данных (продакшен)
DATABASE_URL=postgresql://user:pass@host:port/db
TABLE_PREFIX=consultation_

# Telegram Bot (продакшен)
TELEGRAM_BOT_TOKEN=your_prod_bot_token
WEBHOOK_URL=https://your-domain.com

# Безопасность (строгая)
RATE_LIMIT_MAX_REQUESTS=100
```

### Testing (env.testing)
```bash
# Основные настройки
NODE_ENV=test
PORT=3001
LOG_LEVEL=error

# База данных (тестовая)
DATABASE_URL=postgresql://localhost:5432/consultation_bot_test
TABLE_PREFIX=test_consultation_

# Telegram Bot (тестовый)
TELEGRAM_BOT_TOKEN=your_test_bot_token
WEBHOOK_URL=http://localhost:3001

# Безопасность (минимальная)
RATE_LIMIT_MAX_REQUESTS=100
```

## 🔧 Команды для разных окружений

### Development
```bash
# Запуск в режиме разработки
npm run dev

# Запуск с отладкой
npm run dev:debug

# Миграции для разработки
npm run migrate:dev

# Инициализация БД для разработки
npm run init-db:dev

# Тесты для разработки
npm run test:dev
```

### Production
```bash
# Запуск в продакшене
npm run prod

# Миграции для продакшена
npm run migrate

# Инициализация БД для продакшена
npm run init-db

# Тесты для продакшена
npm run test
```

### Testing
```bash
# Запуск в тестовом окружении
npm run test:env

# Миграции для тестов
npm run migrate:test

# Инициализация БД для тестов
npm run init-db:test

# Тесты для тестового окружения
npm run test:test
```

## 🔄 Переключение окружений

### Автоматическое переключение
```bash
# Устанавливаем переменную окружения
export NODE_ENV=development
npm run dev

# Или напрямую
NODE_ENV=production npm run prod
```

### Ручное переключение
```bash
# Копируем нужный файл
cp env.development .env
npm run dev

# Или для продакшена
cp env.production .env
npm run prod
```

## 🗄️ База данных для разных окружений

### Development
```sql
-- Создаем базу для разработки
CREATE DATABASE consultation_bot_dev;
CREATE USER dev_user WITH PASSWORD 'dev_password';
GRANT ALL PRIVILEGES ON DATABASE consultation_bot_dev TO dev_user;
```

### Production
```sql
-- Создаем базу для продакшена
CREATE DATABASE consultation_bot;
CREATE USER prod_user WITH PASSWORD 'secure_production_password';
GRANT ALL PRIVILEGES ON DATABASE consultation_bot TO prod_user;
```

### Testing
```sql
-- Создаем базу для тестов
CREATE DATABASE consultation_bot_test;
CREATE USER test_user WITH PASSWORD 'test_password';
GRANT ALL PRIVILEGES ON DATABASE consultation_bot_test TO test_user;
```

## 🤖 Telegram Bot для разных окружений

### Development Bot
1. Создайте бота через @BotFather
2. Получите токен
3. Настройте webhook: `http://localhost:3000/webhook`
4. Добавьте токен в `env.development`

### Production Bot
1. Создайте отдельного бота для продакшена
2. Получите токен
3. Настройте webhook: `https://your-domain.com/webhook`
4. Добавьте токен в `env.production`

### Testing Bot
1. Создайте бота для тестов
2. Получите токен
3. Настройте webhook: `http://localhost:3001/webhook`
4. Добавьте токен в `env.testing`

## 🔒 Безопасность

### Development
- Менее строгие настройки безопасности
- Подробное логирование
- Быстрые таймауты
- Локальные URL

### Production
- Строгие настройки безопасности
- Минимальное логирование
- Оптимизированные таймауты
- HTTPS URL

### Testing
- Минимальные настройки безопасности
- Только ошибки в логах
- Быстрые таймауты
- Локальные URL

## 📊 Мониторинг

### Development
```bash
# Подробные логи
npm run dev:debug

# Проверка БД
npm run test-db:dev

# Health check
curl http://localhost:3000/health
```

### Production
```bash
# Логи в JSON формате
npm run prod

# Проверка БД
npm run test-db

# Health check
curl https://your-domain.com/health
```

### Testing
```bash
# Минимальные логи
npm run test:env

# Проверка БД
npm run test-db:test

# Health check
curl http://localhost:3001/health
```

## 🚨 Troubleshooting

### Проблемы с переменными окружения
```bash
# Проверяем загрузку переменных
node scripts/load-env.js

# Проверяем обязательные переменные
echo $TELEGRAM_BOT_TOKEN
echo $DATABASE_URL
```

### Проблемы с базой данных
```bash
# Проверяем подключение
npm run test-db:dev
npm run test-db:test
npm run test-db
```

### Проблемы с портами
```bash
# Проверяем занятые порты
lsof -i :3000
lsof -i :3001
lsof -i :10000
```

## 📝 Рекомендации

1. **Никогда не коммитьте** файлы `.env` в git
2. **Используйте разные боты** для разных окружений
3. **Используйте разные базы данных** для изоляции
4. **Регулярно обновляйте** секретные ключи
5. **Мониторьте логи** в production
6. **Тестируйте изменения** в development перед продакшеном 