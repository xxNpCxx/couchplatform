# 🚀 ДЕПЛОЙ НА RENDER

## ✅ **Автоматическая проверка при деплое**

При деплое на Render автоматически выполняются следующие проверки:

### **🔧 Build Process (автоматически):**

```bash
# 1. Render выполняет build command
npm install

# 2. Автоматически запускается preinstall
npm run preinstall  # → node scripts/render-build.js

# 3. Устанавливаются зависимости
# (npm install продолжается)

# 4. Автоматически запускается postinstall  
npm run postinstall # → npm run migrate
```

---

## 📋 **Что проверяется автоматически:**

### **1. Окружение Render:**
- ✅ **RENDER** - переменная окружения Render
- ✅ **RENDER_EXTERNAL_HOSTNAME** - внешний хост
- ✅ **RENDER_EXTERNAL_URL** - внешний URL
- ✅ **PORT** - порт приложения

### **2. Переменные окружения бота:**
- ✅ **TELEGRAM_BOT_TOKEN** - токен Telegram бота
- ✅ **DATABASE_URL** - строка подключения к PostgreSQL

### **3. Системные требования:**
- ✅ **Node.js версия** (требуется >=18.0.0)
- ✅ **npm версия** (требуется >=9.0.0)

### **4. Файлы проекта:**
- ✅ **package.json** - конфигурация проекта
- ✅ **src/index.js** - главный файл приложения
- ✅ **src/server.js** - HTTP сервер
- ✅ **src/database/connection.js** - подключение к БД
- ✅ **src/database/migrate.js** - миграции

### **5. Качество кода:**
- ✅ **Синтаксис JavaScript** файлов
- ✅ **Критические уязвимости** в зависимостях
- ✅ **Формат DATABASE_URL**

---

## 🎯 **Настройка Render:**

### **1. Создание сервиса:**
1. Зайдите в [Render Dashboard](https://dashboard.render.com)
2. Нажмите "New +" → "Web Service"
3. Подключите GitHub репозиторий
4. Выберите репозиторий `couchplatform`

### **2. Настройка Build & Deploy:**

#### **Build Command:**
```bash
npm install
```

#### **Start Command:**
```bash
npm start
```

#### **Environment:**
- **Node.js Version:** 18.x или выше

### **3. Переменные окружения:**

#### **Обязательные переменные:**
```
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
DATABASE_URL=postgres://username:password@host:port/database
```

#### **Дополнительные переменные (опционально):**
```
NODE_ENV=production
PORT=10000
```

---

## 📊 **Логи деплоя:**

### **Успешный деплой:**
```
🚀 Render Build Process Started
==================================================

🌐 Checking Render environment...
✅ RENDER: true
✅ RENDER_EXTERNAL_HOSTNAME: couchplatform.onrender.com
✅ RENDER_EXTERNAL_URL: https://couchplatform.onrender.com
✅ PORT: 10000
✅ TELEGRAM_BOT_TOKEN: configured
✅ DATABASE_URL: configured

📋 Checking Node.js and npm versions...
✅ Node.js: v18.12.1
✅ npm: 9.1.3

📋 Checking project files...
✅ package.json exists
✅ src/index.js exists
✅ src/server.js exists
✅ src/database/connection.js exists
✅ src/database/migrate.js exists

📋 Checking JavaScript syntax...
✅ src/index.js syntax OK
✅ src/server.js syntax OK
✅ src/database/connection.js syntax OK
✅ src/database/migrate.js syntax OK

📋 Checking dependencies...
✅ No critical vulnerabilities found

📋 Testing database connection...
✅ DATABASE_URL format looks correct

==================================================
🎉 Render build process completed successfully!
✅ Application is ready for deployment
📝 Next steps:
   1. Render will start the application
   2. Database migrations will run automatically
   3. Webhook will be configured
```

### **Ошибка деплоя:**
```
❌ Missing required environment variables: TELEGRAM_BOT_TOKEN, DATABASE_URL
Please configure these variables in Render dashboard
```

---

## 🔧 **Ручные команды:**

### **Локальная проверка (имитация Render):**
```bash
npm run render-build
```

### **Полная настройка:**
```bash
npm run setup
```

### **Проверка webhook:**
```bash
npm run webhook:check
```

---

## ⚠️ **Решение проблем:**

### **1. Ошибка "Missing environment variables":**
- Перейдите в Render Dashboard → Environment
- Добавьте `TELEGRAM_BOT_TOKEN` и `DATABASE_URL`
- Перезапустите деплой

### **2. Ошибка "Database connection failed":**
- Проверьте формат `DATABASE_URL`
- Убедитесь, что база данных доступна
- Проверьте права доступа

### **3. Ошибка "Node.js version too old":**
- В Render Dashboard → Environment
- Установите `NODE_VERSION=18` или выше

### **4. Ошибка "Syntax error":**
- Проверьте код локально: `npm run lint`
- Исправьте синтаксические ошибки
- Запушьте исправления

### **5. Ошибка "Vulnerabilities found":**
- Локально выполните: `npm run audit:fix`
- Запушьте обновленные зависимости

---

## 🎯 **Рекомендации:**

### **Перед деплоем:**
1. **Локальная проверка:** `npm run pre-check`
2. **Тестирование:** `npm test`
3. **Проверка уязвимостей:** `npm run audit:fix`
4. **Обновление зависимостей:** `npm run deps:update`

### **После деплоя:**
1. **Проверка статуса:** Render Dashboard
2. **Проверка логов:** Render Logs
3. **Тест webhook:** `npm run webhook:check`
4. **Тест бота:** Отправьте `/start` в Telegram

### **Мониторинг:**
- Регулярно проверяйте логи Render
- Мониторьте статус базы данных
- Проверяйте webhook статус
- Следите за ошибками в Telegram

---

## 📝 **Автоматизация:**

### **GitHub Actions (опционально):**
Можно добавить автоматическую проверку перед push:

```yaml
name: Pre-deploy Check
on: [push]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm install
      - run: npm run pre-check
      - run: npm test
```

---

## 🎉 **Результат:**

После успешного деплоя:
- ✅ Бот автоматически запустится
- ✅ База данных будет настроена
- ✅ Webhook будет сконфигурирован
- ✅ Бот будет готов к работе

**URL бота:** `https://couchplatform.onrender.com`
**Webhook:** `https://couchplatform.onrender.com/webhook`

Все проверки выполняются автоматически при каждом деплое! 🚀 