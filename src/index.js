// Загружаем переменные окружения
require('dotenv').config();
require('../scripts/load-env');

const TelegramBot = require('node-telegram-bot-api');
const config = require('./config/production');
const logger = require('./utils/logger');
const MessageHandler = require('./handlers/messageHandler');
const CallbackHandler = require('./handlers/callbackHandler');
const db = require('./database/connection');
const { createTables } = require('./database/migrate');
const WebhookServer = require('./server');
const InstanceChecker = require('../scripts/check-instance');

class ConsultationBot {
    constructor() {
        this.bot = null;
        this.messageHandler = null;
        this.callbackHandler = null;
        this.webhookServer = null;
        this.instanceChecker = null;
        this.isRunning = false;
    }

    // Инициализация бота
    async init() {
        try {
            // Валидируем конфигурацию
            config.validate();
            
            logger.info('Начинаем инициализацию бота');

            // Проверяем, не запущен ли уже экземпляр бота
            logger.info('Проверка экземпляра бота');
            this.instanceChecker = new InstanceChecker();
            this.instanceChecker.checkAndLock();

            // Проверяем и создаем таблицы базы данных
            logger.info('Проверка базы данных');
            await this.checkAndCreateTables();

            // Создаем экземпляр бота для webhook
            this.bot = new TelegramBot(config.TELEGRAM_BOT_TOKEN, {
                parse_mode: 'HTML',
                request: {
                    timeout: 30000,
                    keepAlive: true,
                    keepAliveMsecs: 1000
                }
            });

            // Инициализируем обработчики
            this.messageHandler = new MessageHandler(this.bot);
            this.callbackHandler = new CallbackHandler(this.bot, this.messageHandler);

            logger.success('Telegram бот инициализирован');

            // Настраиваем обработчики событий
            this.setupEventHandlers();

            // Запускаем HTTP сервер с webhook
            await this.startWebhookServer();

            this.isRunning = true;
            logger.success('Бот запущен и готов к работе через webhook');

        } catch (error) {
            logger.error('Ошибка инициализации бота', { error: error.message, stack: error.stack });
            throw error;
        }
    }

    // Проверка и создание таблиц базы данных
    async checkAndCreateTables() {
        try {
            const tablePrefix = process.env.TABLE_PREFIX || 'consultation_';
            
            console.log(`🗄️ Проверка подключения к базе данных...`);
            console.log(`📋 Используемый префикс таблиц: ${tablePrefix}`);
            
            // Проверяем подключение к базе данных
            await db.query('SELECT 1');
            console.log('✅ Подключение к базе данных успешно');
            
            // Проверяем существование таблиц
            const checkResult = await db.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = $1
                ) as exists
            `, [`${tablePrefix}admin_settings`]);

            if (!checkResult.rows[0].exists) {
                console.log('📋 Таблицы не найдены, создаем...');
                await createTables();
                console.log('✅ Таблицы созданы успешно');
            } else {
                console.log('✅ Таблицы уже существуют');
            }
        } catch (error) {
            console.error('❌ Ошибка проверки/создания таблиц:', error);
            throw error;
        }
    }

    // Настройка обработчиков событий
    setupEventHandlers() {
        // Обработка команды /start
        this.bot.onText(/\/start/, async (msg) => {
            try {
                await this.messageHandler.handleStart(msg);
            } catch (error) {
                console.error('Error handling /start command:', error);
                await this.bot.sendMessage(msg.chat.id, '❌ Произошла ошибка. Попробуй снова.');
            }
        });

        // Обработка команды /admin
        this.bot.onText(/\/admin/, async (msg) => {
            try {
                await this.messageHandler.handleAdmin(msg);
            } catch (error) {
                console.error('Error handling /admin command:', error);
                await this.bot.sendMessage(msg.chat.id, '❌ Произошла ошибка. Попробуй снова.');
            }
        });

        // Обработка команды /help
        this.bot.onText(/\/help/, async (msg) => {
            try {
                await this.messageHandler.handleHelp(msg);
            } catch (error) {
                console.error('Error handling /help command:', error);
                await this.bot.sendMessage(msg.chat.id, '❌ Произошла ошибка. Попробуй снова.');
            }
        });

        // Обработка текстовых сообщений
        this.bot.on('message', async (msg) => {
            // Пропускаем команды (они обрабатываются отдельно)
            if (msg.text && msg.text.startsWith('/')) {
                return;
            }

            // Обрабатываем только текстовые сообщения
            if (msg.text) {
                try {
                    await this.messageHandler.handleTextMessage(msg);
                } catch (error) {
                    console.error('Error handling text message:', error);
                    await this.bot.sendMessage(msg.chat.id, '❌ Произошла ошибка. Попробуй снова.');
                }
            }
        });

        // Обработка callback запросов (нажатия на inline кнопки)
        this.bot.on('callback_query', async (callbackQuery) => {
            try {
                await this.callbackHandler.handleCallback(callbackQuery);
            } catch (error) {
                console.error('Error handling callback query:', error);
                await this.bot.sendMessage(callbackQuery.message.chat.id, '❌ Произошла ошибка. Попробуй снова.');
            }
        });

        // Обработка ошибок бота
        this.bot.on('error', (error) => {
            console.error('Bot error:', error);
        });

        // Обработка webhook ошибок
        this.bot.on('webhook_error', (error) => {
            console.error('❌ Webhook error:', error);
        });

        // Обработка завершения работы
        process.on('SIGINT', async () => {
            console.log('\n🛑 Получен сигнал завершения работы...');
            await this.shutdown();
        });

        process.on('SIGTERM', async () => {
            console.log('\n🛑 Получен сигнал завершения работы...');
            await this.shutdown();
        });

        // Обработка необработанных ошибок
        process.on('uncaughtException', (error) => {
            console.error('Uncaught Exception:', error);
            this.shutdown();
        });

        process.on('unhandledRejection', (reason, promise) => {
            console.error('Unhandled Rejection at:', promise, 'reason:', reason);
            this.shutdown();
        });
    }

    // Запуск HTTP сервера с webhook
    async startWebhookServer() {
        try {
            this.webhookServer = new WebhookServer(this);
            this.webhookServer.init();
            await this.webhookServer.start();
            console.log('✅ HTTP сервер с webhook запущен');
        } catch (error) {
            console.error('❌ Ошибка запуска HTTP сервера:', error);
            // Не прерываем работу бота, если HTTP сервер не запустился
        }
    }

    // Завершение работы бота
    async shutdown() {
        if (!this.isRunning) return;

        console.log('🔄 Завершение работы бота...');
        this.isRunning = false;

        try {
            // Удаляем файл блокировки
            if (this.instanceChecker) {
                this.instanceChecker.removeLockFile();
                console.log('✅ Файл блокировки удален');
            }

            // Webhook удаляется автоматически при остановке сервера
            console.log('✅ Webhook endpoint остановлен');

            // Останавливаем HTTP сервер
            if (this.webhookServer) {
                await this.webhookServer.stop();
                console.log('✅ HTTP сервер остановлен');
            }

            // Закрываем соединение с базой данных
            await db.close();
            console.log('✅ Соединение с базой данных закрыто');

            console.log('✅ Бот успешно завершил работу');
            process.exit(0);

        } catch (error) {
            console.error('❌ Ошибка при завершении работы:', error);
            process.exit(1);
        }
    }

    // Получение информации о боте
    async getBotInfo() {
        try {
            const me = await this.bot.getMe();
            console.log('🤖 Информация о боте:');
            console.log(`   Имя: ${me.first_name}`);
            console.log(`   Username: @${me.username}`);
            console.log(`   ID: ${me.id}`);
            return me;
        } catch (error) {
            console.error('❌ Ошибка получения информации о боте:', error);
            throw error;
        }
    }

    // Обработка webhook обновлений
    async handleUpdate(update) {
        try {
            // Логируем полученное обновление
            console.log('📨 Получено webhook обновление:', JSON.stringify(update, null, 2));
            
            // Проверяем тип обновления и обрабатываем соответствующим образом
            if (update.message) {
                // Обрабатываем сообщение
                const msg = update.message;
                
                // Проверяем команды
                if (msg.text && msg.text.startsWith('/')) {
                    if (msg.text === '/start') {
                        await this.messageHandler.handleStart(msg);
                    } else if (msg.text === '/admin') {
                        await this.messageHandler.handleAdmin(msg);
                    } else if (msg.text === '/help') {
                        await this.messageHandler.handleHelp(msg);
                    }
                } else if (msg.text) {
                    // Обрабатываем текстовые сообщения
                    await this.messageHandler.handleTextMessage(msg);
                }
            } else if (update.callback_query) {
                // Обрабатываем callback запросы
                await this.callbackHandler.handleCallback(update.callback_query);
            } else {
                console.log('⚠️ Неизвестный тип обновления:', update);
            }
        } catch (error) {
            console.error('❌ Ошибка обработки webhook обновления:', error);
            throw error;
        }
    }

    // Проверка состояния бота
    isBotRunning() {
        return this.isRunning;
    }
}

// Создание и запуск бота
async function main() {
    try {
        console.log('🚀 Запуск бота для записи на консультации...');
        
        // Проверяем переменные окружения
        const requiredEnvVars = ['TELEGRAM_BOT_TOKEN', 'DATABASE_URL'];
        const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
        
        if (missingVars.length > 0) {
            throw new Error(`Отсутствуют обязательные переменные окружения: ${missingVars.join(', ')}`);
        }

        // Создаем экземпляр бота
        const bot = new ConsultationBot();
        
        // Инициализируем бота
        await bot.init();
        
        // Получаем информацию о боте
        await bot.getBotInfo();
        
        console.log('🎉 Бот успешно запущен!');
        console.log('📝 Используй /start для начала работы');
        console.log('🔧 Используй /admin для доступа к панели управления');
        console.log('❓ Используй /help для получения справки');

    } catch (error) {
        console.error('💥 Критическая ошибка при запуске бота:', error);
        process.exit(1);
    }
}

// Запускаем бота только если файл запущен напрямую
if (require.main === module) {
    main();
}

module.exports = ConsultationBot; 