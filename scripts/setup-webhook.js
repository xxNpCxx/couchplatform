#!/usr/bin/env node

const https = require('https');
const config = require('../src/config/production');

/**
 * Выполнение HTTP запроса к Telegram API
 */
function makeTelegramRequest(method, params = {}) {
    return new Promise((resolve, reject) => {
        const url = `https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}/${method}`;
        const postData = JSON.stringify(params);
        
        const options = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        };
        
        const req = https.request(url, options, (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                try {
                    const response = JSON.parse(data);
                    if (response.ok) {
                        resolve(response.result);
                    } else {
                        reject(new Error(`Telegram API Error: ${response.description}`));
                    }
                } catch (error) {
                    reject(new Error(`Failed to parse response: ${error.message}`));
                }
            });
        });
        
        req.on('error', (error) => {
            reject(new Error(`Request failed: ${error.message}`));
        });
        
        req.write(postData);
        req.end();
    });
}

/**
 * Скрипт для настройки webhook в Telegram API
 */
async function setupWebhook() {
    try {
        console.log('🔧 Настройка webhook для Telegram бота...');
        
        // Проверяем обязательные переменные
        if (!config.TELEGRAM_BOT_TOKEN) {
            throw new Error('TELEGRAM_BOT_TOKEN не установлен');
        }
        
        if (!config.WEBHOOK_URL) {
            throw new Error('WEBHOOK_URL не установлен');
        }
        
        console.log(`🤖 Токен бота: ${config.TELEGRAM_BOT_TOKEN.substring(0, 10)}...`);
        console.log(`🌐 Webhook URL: ${config.WEBHOOK_URL}`);
        
        // Получаем информацию о боте
        const botInfo = await makeTelegramRequest('getMe');
        console.log(`📋 Информация о боте:`);
        console.log(`   Имя: ${botInfo.first_name}`);
        console.log(`   Username: @${botInfo.username}`);
        console.log(`   ID: ${botInfo.id}`);
        
        // Настраиваем webhook
        const webhookUrl = `${config.WEBHOOK_URL}/webhook`;
        console.log(`🔗 Настраиваем webhook: ${webhookUrl}`);
        
        const result = await makeTelegramRequest('setWebhook', {
            url: webhookUrl,
            max_connections: 100
        });
        
        if (result) {
            console.log('✅ Webhook успешно настроен!');
            
            // Проверяем настройки webhook
            const webhookInfo = await makeTelegramRequest('getWebhookInfo');
            console.log(`📊 Информация о webhook:`);
            console.log(`   URL: ${webhookInfo.url}`);
            console.log(`   Has custom certificate: ${webhookInfo.has_custom_certificate}`);
            console.log(`   Pending update count: ${webhookInfo.pending_update_count}`);
            console.log(`   Last error date: ${webhookInfo.last_error_date || 'Нет ошибок'}`);
            console.log(`   Last error message: ${webhookInfo.last_error_message || 'Нет ошибок'}`);
            console.log(`   Max connections: ${webhookInfo.max_connections}`);
            
            if (webhookInfo.pending_update_count > 0) {
                console.log(`⚠️  Есть ${webhookInfo.pending_update_count} необработанных обновлений`);
            }
            
        } else {
            throw new Error('Не удалось настроить webhook');
        }
        
        console.log('🎉 Настройка webhook завершена успешно!');
        console.log('📝 Теперь бот будет получать обновления через webhook');
        
    } catch (error) {
        console.error('❌ Ошибка настройки webhook:', error.message);
        
        console.log('\n💡 Возможные причины ошибки:');
        console.log('1. Неверный токен бота');
        console.log('2. Неверный webhook URL');
        console.log('3. Webhook URL не доступен из интернета');
        console.log('4. Webhook URL не использует HTTPS (для production)');
        console.log('5. Проблемы с сертификатом SSL');
        
        process.exit(1);
    }
}

/**
 * Удаление webhook (переключение на polling)
 */
async function deleteWebhook() {
    try {
        console.log('🗑️  Удаление webhook...');
        
        if (!config.TELEGRAM_BOT_TOKEN) {
            throw new Error('TELEGRAM_BOT_TOKEN не установлен');
        }
        
        const result = await makeTelegramRequest('deleteWebhook');
        
        if (result) {
            console.log('✅ Webhook успешно удален!');
            console.log('📝 Бот будет работать в режиме polling');
        } else {
            throw new Error('Не удалось удалить webhook');
        }
        
    } catch (error) {
        console.error('❌ Ошибка удаления webhook:', error.message);
        process.exit(1);
    }
}

/**
 * Проверка статуса webhook
 */
async function checkWebhook() {
    try {
        console.log('🔍 Проверка статуса webhook...');
        
        if (!config.TELEGRAM_BOT_TOKEN) {
            throw new Error('TELEGRAM_BOT_TOKEN не установлен');
        }
        
        const webhookInfo = await makeTelegramRequest('getWebhookInfo');
        
        console.log(`📊 Статус webhook:`);
        console.log(`   URL: ${webhookInfo.url || 'Не настроен'}`);
        console.log(`   Has custom certificate: ${webhookInfo.has_custom_certificate}`);
        console.log(`   Pending update count: ${webhookInfo.pending_update_count}`);
        console.log(`   Last error date: ${webhookInfo.last_error_date || 'Нет ошибок'}`);
        console.log(`   Last error message: ${webhookInfo.last_error_message || 'Нет ошибок'}`);
        console.log(`   Max connections: ${webhookInfo.max_connections}`);
        
        if (webhookInfo.url) {
            console.log('✅ Webhook настроен');
        } else {
            console.log('❌ Webhook не настроен');
        }
        
    } catch (error) {
        console.error('❌ Ошибка проверки webhook:', error.message);
        process.exit(1);
    }
}

// Обработка аргументов командной строки
const command = process.argv[2];

switch (command) {
    case 'setup':
    case 'set':
        setupWebhook();
        break;
    case 'delete':
    case 'del':
        deleteWebhook();
        break;
    case 'check':
    case 'status':
        checkWebhook();
        break;
    default:
        console.log('🔧 Скрипт настройки webhook для Telegram бота');
        console.log('');
        console.log('Использование:');
        console.log('  node scripts/setup-webhook.js setup   # Настроить webhook');
        console.log('  node scripts/setup-webhook.js delete  # Удалить webhook');
        console.log('  node scripts/setup-webhook.js check   # Проверить статус');
        console.log('');
        console.log('Примеры:');
        console.log('  node scripts/setup-webhook.js setup');
        console.log('  node scripts/setup-webhook.js check');
        console.log('  node scripts/setup-webhook.js delete');
        break;
} 