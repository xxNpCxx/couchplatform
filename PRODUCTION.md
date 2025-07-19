# 🚀 Production Deployment Guide

## 📋 Требования

- Node.js 18+
- PostgreSQL 12+
- Docker (опционально)
- HTTPS сертификат (для webhook)

## 🔧 Подготовка к Production

### 1. Переменные окружения

Создайте файл `.env` с production настройками:

```bash
# Скопируйте пример
cp env.example .env

# Заполните обязательные переменные
TELEGRAM_BOT_TOKEN=your_bot_token
DATABASE_URL=postgresql://user:pass@host:port/db
ADMIN_USER_ID=your_telegram_id

# Production настройки
NODE_ENV=production
PORT=10000
LOG_LEVEL=info

# Безопасность
SESSION_SECRET=your_very_secure_secret
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Webhook URL (должен быть HTTPS)
WEBHOOK_URL=https://your-domain.com
```

### 2. База данных

```sql
-- Создайте базу данных
CREATE DATABASE consultation_bot;

-- Создайте пользователя
CREATE USER bot_user WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE consultation_bot TO bot_user;
```

### 3. Настройка Telegram Bot

1. Получите токен у @BotFather
2. Настройте webhook URL: `https://your-domain.com/webhook`
3. Установите команды бота:
   ```
   start - Начать работу с ботом
   help - Получить справку
   admin - Панель администратора
   ```

## 🐳 Docker Deployment

### Быстрый запуск

```bash
# Сборка и запуск
docker-compose up -d

# Просмотр логов
docker-compose logs -f bot

# Остановка
docker-compose down
```

### Production с Docker

```bash
# Сборка production образа
docker build -t consultation-bot:latest .

# Запуск с переменными окружения
docker run -d \
  --name consultation-bot \
  -p 10000:10000 \
  --env-file .env \
  --restart unless-stopped \
  consultation-bot:latest
```

## 🌐 Nginx Configuration

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://localhost:10000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 🔒 Security Checklist

- [ ] HTTPS настроен
- [ ] Переменные окружения защищены
- [ ] База данных доступна только локально
- [ ] Firewall настроен
- [ ] Логи ротируются
- [ ] Мониторинг настроен
- [ ] Бэкапы настроены

## 📊 Monitoring

### Health Check

```bash
# Проверка состояния
curl https://your-domain.com/health

# Ожидаемый ответ
{
  "status": "healthy",
  "checks": {
    "server": true,
    "bot": true
  },
  "uptime": 123.45,
  "memory": {...},
  "environment": "production"
}
```

### Логи

```bash
# Просмотр логов
docker-compose logs -f bot

# Или если запущено без Docker
tail -f logs/app.log
```

### Метрики

```bash
# Проверка использования памяти
curl https://your-domain.com/health | jq '.memory'

# Проверка uptime
curl https://your-domain.com/health | jq '.uptime'
```

## 🔄 Deployment Process

### 1. Подготовка

```bash
# Обновление кода
git pull origin main

# Установка зависимостей
npm ci --only=production

# Проверка конфигурации
npm run test
```

### 2. Миграции

```bash
# Запуск миграций
npm run migrate

# Проверка базы данных
npm run test-db
```

### 3. Деплой

```bash
# С Docker
docker-compose down
docker-compose build --no-cache
docker-compose up -d

# Без Docker
pm2 restart consultation-bot
```

### 4. Проверка

```bash
# Проверка health check
curl https://your-domain.com/health

# Проверка webhook
curl -X POST https://your-domain.com/webhook \
  -H "Content-Type: application/json" \
  -d '{"test": true}'
```

## 🚨 Troubleshooting

### Проблемы с webhook

```bash
# Проверка логов
docker-compose logs bot | grep webhook

# Проверка доступности
curl -I https://your-domain.com/webhook
```

### Проблемы с базой данных

```bash
# Проверка подключения
npm run test-db

# Проверка логов БД
docker-compose logs postgres
```

### Проблемы с памятью

```bash
# Мониторинг памяти
docker stats consultation-bot

# Проверка логов
docker-compose logs bot | grep memory
```

## 📈 Performance Optimization

### Настройки PostgreSQL

```sql
-- Увеличьте shared_buffers
ALTER SYSTEM SET shared_buffers = '256MB';

-- Настройте work_mem
ALTER SYSTEM SET work_mem = '4MB';

-- Включите логирование медленных запросов
ALTER SYSTEM SET log_min_duration_statement = 1000;
```

### Настройки Node.js

```bash
# Увеличьте лимиты памяти
NODE_OPTIONS="--max-old-space-size=2048"

# Настройте количество воркеров
NODE_ENV=production
```

## 🔄 Backup Strategy

### База данных

```bash
# Создание бэкапа
pg_dump consultation_bot > backup_$(date +%Y%m%d_%H%M%S).sql

# Восстановление
psql consultation_bot < backup_20231201_120000.sql
```

### Автоматические бэкапы

```bash
# Добавьте в crontab
0 2 * * * pg_dump consultation_bot > /backups/backup_$(date +\%Y\%m\%d).sql
```

## 📞 Support

При возникновении проблем:

1. Проверьте логи: `docker-compose logs bot`
2. Проверьте health check: `curl https://your-domain.com/health`
3. Проверьте базу данных: `npm run test-db`
4. Создайте issue с логами и описанием проблемы 