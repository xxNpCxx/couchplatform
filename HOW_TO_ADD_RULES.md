# 📝 Как добавить правила в Cursor AI

## 🎯 Способ 1: Через настройки Cursor AI

### 1. Открой настройки Cursor AI
- Нажми `Cmd/Ctrl + ,` или
- Перейди в `Cursor → Preferences` (macOS) или `File → Preferences` (Windows/Linux)

### 2. Найдите раздел "AI"
- В левом меню найдите "AI" или "AI Settings"
- Или найдите "Custom Instructions" / "System Prompt"

### 3. Добавьте правила
Скопируйте содержимое файла `CURSOR_AI_RULES_SHORT.md` и вставьте в поле "Custom Instructions" или "System Prompt".

### 4. Сохраните настройки
Нажмите "Save" или "Apply"

## 🎯 Способ 2: Через Command Palette

### 1. Открой Command Palette
- Нажми `Cmd/Ctrl + Shift + P`

### 2. Найдите команду
Введите: "Cursor: Open Settings" или "Preferences: Open Settings"

### 3. Следуйте шагам из Способа 1

## 🎯 Способ 3: Через файл конфигурации

### 1. Найдите файл настроек
Обычно находится в:
- **macOS**: `~/Library/Application Support/Cursor/User/settings.json`
- **Windows**: `%APPDATA%\Cursor\User\settings.json`
- **Linux**: `~/.config/Cursor/User/settings.json`

### 2. Добавьте настройки
```json
{
  "cursor.customInstructions": "🤖 Правила для Telegram Bot Development\n\n🚨 КРИТИЧЕСКИ ВАЖНО\nTelegram боты - это НЕ веб-приложения! Не применяй стандартные веб-практики безопасности.\n\n✅ Telegram сам обеспечивает:\n- Аутентификацию пользователей\n- CSRF защиту\n- XSS защиту\n- Rate limiting\n- Управление сессиями\n\n🚫 НЕ используй для Telegram ботов:\n- SESSION_SECRET - не нужен\n- JWT токены - Telegram ID уже идентификатор\n- CSRF токены - нет веб-форм\n- Пароли пользователей - Telegram управляет аутентификацией\n- Веб-сессии - Telegram управляет сессиями\n\n🔧 Обязательные правила:\n1. НЕ смешивай inline и reply клавиатуры\n2. Используй только существующие методы API\n3. Всегда обрабатывай ошибки\n4. Используй параметризованные SQL запросы\n5. Используй переменные окружения для токенов\n\nПомни: Telegram сам обеспечивает безопасность - не дублируй!"
}
```

## 🎯 Способ 4: Через Workspace Settings

### 1. Создайте файл `.vscode/settings.json` в корне проекта
```json
{
  "cursor.customInstructions": "🤖 Правила для Telegram Bot Development\n\n🚨 КРИТИЧЕСКИ ВАЖНО\nTelegram боты - это НЕ веб-приложения!\n\n✅ Telegram сам обеспечивает безопасность\n🚫 НЕ используй SESSION_SECRET, JWT, CSRF токены\n🔧 Обязательно: отдельные клавиатуры, try-catch, параметризованные SQL"
}
```

## 📋 Что добавить в правила

### Краткая версия (рекомендуется):
Скопируйте содержимое файла `CURSOR_AI_RULES_SHORT.md`

### Полная версия:
Скопируйте содержимое файла `CURSOR_AI_RULES.md`

## ✅ Проверка работы

### 1. Создайте новый файл
Создайте файл `test-bot.js` и попросите Cursor AI написать код для Telegram бота

### 2. Проверьте, что правила работают
Cursor AI должен:
- НЕ предлагать SESSION_SECRET
- НЕ смешивать клавиатуры
- Использовать try-catch блоки
- Использовать переменные окружения

### 3. Пример тестового запроса
```
Напиши код для Telegram бота с админ-панелью и базой данных
```

## 🔄 Обновление правил

### Если нужно обновить правила:
1. Откройте настройки Cursor AI
2. Найдите раздел с правилами
3. Замените старые правила новыми
4. Сохраните настройки

## 🎯 Альтернативные способы

### Для конкретного проекта:
Создайте файл `.cursorrules` в корне проекта:
```
🤖 Правила для Telegram Bot Development

🚨 КРИТИЧЕСКИ ВАЖНО
Telegram боты - это НЕ веб-приложения!

✅ Telegram сам обеспечивает безопасность
🚫 НЕ используй SESSION_SECRET, JWT, CSRF токены
🔧 Обязательно: отдельные клавиатуры, try-catch, параметризованные SQL
```

### Для конкретной папки:
Создайте файл `.cursorrules` в папке с Telegram ботом

## 📚 Полезные ссылки

- [Cursor AI Documentation](https://cursor.sh/docs)
- [Cursor AI Settings](https://cursor.sh/docs/settings)
- [Custom Instructions](https://cursor.sh/docs/custom-instructions)

---

**После добавления правил Cursor AI будет автоматически следовать лучшим практикам для Telegram ботов!** 🚀 