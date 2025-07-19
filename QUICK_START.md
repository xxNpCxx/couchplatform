# 🚀 Быстрый старт

## 📋 Что нужно сделать за 5 минут

### 1. Настройка окружения
```bash
# Для разработки
./scripts/switch-env.sh development

# Для продакшена  
./scripts/switch-env.sh production

# Для тестирования
./scripts/switch-env.sh testing
```

### 2. Заполнение переменных
```bash
# Открываем файл для редактирования
nano .env
```

**Обязательные переменные:**
- `TELEGRAM_BOT_TOKEN` - токен вашего бота
- `ADMIN_USER_ID` - ваш Telegram ID
- `DATABASE_URL` - строка подключения к PostgreSQL

### 3. Установка зависимостей
```bash
npm install
```

### 4. Создание базы данных
```bash
# Для разработки
npm run migrate:dev

# Для продакшена
npm run migrate

# Для тестирования
npm run migrate:test
```

### 5. Запуск бота
```bash
# Для разработки
npm run dev

# Для продакшена
npm run prod

# Для тестирования
npm run test:env
```

## 🎯 Проверка работы

### Health Check
```bash
# Проверяем статус сервиса
curl http://localhost:3000/health
```

### Telegram Bot
1. Найдите вашего бота в Telegram
2. Отправьте `/start`
3. Должно появиться меню

## 🔧 Полезные команды

### Переключение окружений
```bash
./scripts/switch-env.sh current    # Показать текущее окружение
./scripts/switch-env.sh development # Переключиться на разработку
./scripts/switch-env.sh production  # Переключиться на продакшен
./scripts/switch-env.sh testing     # Переключиться на тестирование
```

### Тестирование базы данных
```bash
npm run test-db:dev    # Тест БД для разработки
npm run test-db        # Тест БД для продакшена
npm run test-db:test   # Тест БД для тестирования
```

### Отладка
```bash
npm run dev:debug      # Запуск с подробными логами
npm run lint           # Проверка синтаксиса
```

## 🚨 Если что-то не работает

### Проверьте переменные окружения
```bash
node scripts/load-env.js
```

### Проверьте подключение к БД
```bash
npm run test-db
```

### Проверьте логи
```bash
# В режиме разработки логи выводятся в консоль
npm run dev

# В продакшене логи в JSON формате
npm run prod
```

## 📞 Поддержка

- 📖 Подробная документация: `README.md`
- 🌍 Управление окружениями: `ENVIRONMENTS.md`
- 🚀 Production деплой: `PRODUCTION.md` 