#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Загружает переменные окружения из соответствующего файла
 */
function loadEnvironment() {
    const env = process.env.NODE_ENV || 'development';
    const envFile = path.join(process.cwd(), `env.${env}`);
    
    console.log(`🌍 Загружаем переменные окружения для: ${env}`);
    
    if (fs.existsSync(envFile)) {
        console.log(`📁 Найден файл: env.${env}`);
        
        const envContent = fs.readFileSync(envFile, 'utf8');
        const lines = envContent.split('\n');
        
        lines.forEach(line => {
            // Пропускаем комментарии и пустые строки
            if (line.trim() && !line.trim().startsWith('#')) {
                const [key, ...valueParts] = line.split('=');
                if (key && valueParts.length > 0) {
                    const value = valueParts.join('=').trim();
                    // Убираем кавычки если есть
                    const cleanValue = value.replace(/^["']|["']$/g, '');
                    
                    if (!process.env[key]) {
                        process.env[key] = cleanValue;
                        console.log(`✅ ${key}=${cleanValue.replace(/./g, '*')}`);
                    } else {
                        console.log(`⚠️  ${key} уже установлена, пропускаем`);
                    }
                }
            }
        });
        
        console.log(`✅ Переменные окружения загружены из env.${env}`);
    } else {
        console.log(`⚠️  Файл env.${env} не найден, используем системные переменные`);
    }
    
    // Проверяем обязательные переменные
    const requiredVars = ['TELEGRAM_BOT_TOKEN', 'DATABASE_URL'];
    const missing = requiredVars.filter(key => !process.env[key]);
    
    if (missing.length > 0) {
        if (process.env.DRY_RUN === '1' || process.env.DRY_RUN === 'true') {
            console.warn(`⚠️ Отсутствуют обязательные переменные (DRY_RUN): ${missing.join(', ')}`);
        } else {
            console.error(`❌ Отсутствуют обязательные переменные: ${missing.join(', ')}`);
            console.error(`💡 Создайте файл env.${env} или установите переменные окружения`);
            process.exit(1);
        }
    }
    
    console.log(`🎯 Окружение: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 База данных: ${process.env.DATABASE_URL ? 'Настроена' : 'Не настроена'}`);
    console.log(`🤖 Telegram Bot: ${process.env.TELEGRAM_BOT_TOKEN ? 'Настроен' : 'Не настроен'}`);
}

// Экспортируем функцию для использования в других модулях
module.exports = { loadEnvironment };

// Если скрипт запущен напрямую
if (require.main === module) {
    loadEnvironment();
} 