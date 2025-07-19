require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const MessageHandler = require('./handlers/messageHandler');
const CallbackHandler = require('./handlers/callbackHandler');
const db = require('./database/connection');
const { createTables } = require('./database/migrate');
const HealthServer = require('./server');

class ConsultationBot {
    constructor() {
        this.bot = null;
        this.messageHandler = null;
        this.callbackHandler = null;
        this.healthServer = null;
        this.isRunning = false;
    }

    // Инициализация бота
    async init() {
        try {
            // Проверяем наличие токена
            if (!process.env.TELEGRAM_BOT_TOKEN) {
                throw new Error('TELEGRAM_BOT_TOKEN не установлен в переменных окружения');
            }

            // Проверяем и создаем таблицы базы данных
            console.log('🗄️ Проверка базы данных...');
            await this.checkAndCreateTables();

            // Создаем экземпляр бота
            this.bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, {
                polling: true,
                parse_mode: 'HTML'
            });

            // Инициализируем обработчики
            this.messageHandler = new MessageHandler(this.bot);
            this.callbackHandler = new CallbackHandler(this.bot, this.messageHandler);

            console.log('✅ Telegram бот инициализирован');

            // Настраиваем обработчики событий
            this.setupEventHandlers();

            // Запускаем HTTP сервер для health check
            await this.startHealthServer();

            this.isRunning = true;
            console.log('🚀 Бот запущен и готов к работе');

        } catch (error) {
            console.error('❌ Ошибка инициализации бота:', error);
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

        // Обработка polling ошибок
        this.bot.on('polling_error', (error) => {
            console.error('Polling error:', error);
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

    // Запуск HTTP сервера для health check
    async startHealthServer() {
        try {
            this.healthServer = new HealthServer(this);
            this.healthServer.init();
            await this.healthServer.start();
            console.log('✅ HTTP сервер для health check запущен');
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
            // Останавливаем HTTP сервер
            if (this.healthServer) {
                await this.healthServer.stop();
                console.log('✅ HTTP сервер остановлен');
            }

            // Останавливаем polling
            if (this.bot) {
                await this.bot.stopPolling();
                console.log('✅ Polling остановлен');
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