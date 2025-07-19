const express = require('express');
const db = require('./database/connection');

class WebhookServer {
    constructor(botInstance) {
        this.app = express();
        this.bot = botInstance;
        this.port = process.env.PORT || 3000;
        this.isRunning = false;
        this.webhookPath = '/webhook';
    }

    // Инициализация сервера
    init() {
        // Middleware для парсинга JSON
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));

        // Middleware для логирования запросов
        this.app.use((req, res, next) => {
            console.log(`🌐 HTTP ${req.method} ${req.path} - ${new Date().toISOString()}`);
            next();
        });

        // Webhook endpoint для Telegram
        this.app.post(this.webhookPath, async (req, res) => {
            try {
                console.log('📨 Получен webhook от Telegram');
                await this.bot.handleUpdate(req.body);
                res.status(200).json({ ok: true });
            } catch (error) {
                console.error('❌ Ошибка обработки webhook:', error);
                res.status(500).json({ error: 'Webhook processing failed' });
            }
        });

        // Health check endpoint для Render
        this.app.get('/health', async (req, res) => {
            try {
                const healthStatus = await this.getHealthStatus();
                
                if (healthStatus.status === 'healthy') {
                    res.status(200).json(healthStatus);
                } else {
                    res.status(503).json(healthStatus);
                }
            } catch (error) {
                console.error('❌ Health check error:', error);
                res.status(503).json({
                    status: 'unhealthy',
                    timestamp: new Date().toISOString(),
                    error: 'Health check failed',
                    details: error.message
                });
            }
        });

        // Root endpoint
        this.app.get('/', (req, res) => {
            res.json({
                message: 'Consultation Bot API',
                version: '1.1.0',
                status: 'running',
                mode: 'webhook',
                timestamp: new Date().toISOString(),
                endpoints: {
                    webhook: this.webhookPath,
                    health: '/health',
                    root: '/'
                }
            });
        });

        // 404 handler
        this.app.use('*', (req, res) => {
            res.status(404).json({
                error: 'Endpoint not found',
                path: req.originalUrl,
                timestamp: new Date().toISOString()
            });
        });

        // Error handler
        this.app.use((error, req, res, next) => {
            console.error('❌ HTTP Server Error:', error);
            res.status(500).json({
                error: 'Internal server error',
                timestamp: new Date().toISOString()
            });
        });
    }

    // Получение статуса здоровья сервиса
    async getHealthStatus() {
        const checks = {
            database: false,
            bot: false,
            webhook: false,
            timestamp: new Date().toISOString()
        };

        // Проверка базы данных
        try {
            await db.query('SELECT 1 as health_check');
            checks.database = true;
        } catch (error) {
            console.error('❌ Database health check failed:', error);
            checks.database = false;
        }

        // Проверка бота
        if (this.bot && this.bot.isBotRunning && this.bot.isBotRunning()) {
            checks.bot = true;
        } else {
            checks.bot = false;
        }

        // Проверка webhook
        try {
            const webhookInfo = await this.bot.getWebhookInfo();
            checks.webhook = webhookInfo.url && webhookInfo.url.length > 0;
        } catch (error) {
            console.error('❌ Webhook health check failed:', error);
            checks.webhook = false;
        }

        // Определяем общий статус
        const isHealthy = checks.database && checks.bot && checks.webhook;

        return {
            status: isHealthy ? 'healthy' : 'unhealthy',
            checks: checks,
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            environment: process.env.NODE_ENV || 'development',
            mode: 'webhook'
        };
    }

    // Запуск сервера
    async start() {
        return new Promise((resolve, reject) => {
            try {
                this.server = this.app.listen(this.port, async () => {
                    this.isRunning = true;
                    console.log(`🌐 HTTP сервер запущен на порту ${this.port}`);
                    console.log(`🔗 Health check: http://localhost:${this.port}/health`);
                    console.log(`🔗 Webhook: http://localhost:${this.port}${this.webhookPath}`);
                    
                    // Настраиваем webhook
                    await this.setupWebhook();
                    
                    resolve();
                });

                this.server.on('error', (error) => {
                    console.error('❌ HTTP Server error:', error);
                    reject(error);
                });

            } catch (error) {
                console.error('❌ Failed to start HTTP server:', error);
                reject(error);
            }
        });
    }

    // Настройка webhook
    async setupWebhook() {
        try {
            const webhookUrl = `${process.env.WEBHOOK_URL || `https://${process.env.RENDER_EXTERNAL_HOSTNAME || 'localhost'}`}${this.webhookPath}`;
            
            console.log(`🔗 Настройка webhook: ${webhookUrl}`);
            
            // Удаляем старый webhook если есть
            await this.bot.deleteWebhook();
            
            // Устанавливаем новый webhook
            const result = await this.bot.setWebhook(webhookUrl, {
                max_connections: 40,
                allowed_updates: ['message', 'callback_query']
            });
            
            if (result) {
                console.log('✅ Webhook успешно настроен');
                
                // Получаем информацию о webhook
                const webhookInfo = await this.bot.getWebhookInfo();
                console.log('📋 Webhook info:', {
                    url: webhookInfo.url,
                    has_custom_certificate: webhookInfo.has_custom_certificate,
                    pending_update_count: webhookInfo.pending_update_count,
                    max_connections: webhookInfo.max_connections,
                    last_error_date: webhookInfo.last_error_date,
                    last_error_message: webhookInfo.last_error_message
                });
            } else {
                console.error('❌ Не удалось настроить webhook');
            }
            
        } catch (error) {
            console.error('❌ Ошибка настройки webhook:', error);
            // Не прерываем работу сервера, если webhook не настроился
        }
    }

    // Остановка сервера
    stop() {
        return new Promise((resolve) => {
            if (this.server && this.isRunning) {
                this.server.close(() => {
                    this.isRunning = false;
                    console.log('✅ HTTP сервер остановлен');
                    resolve();
                });
            } else {
                resolve();
            }
        });
    }

    // Получение статуса сервера
    isServerRunning() {
        return this.isRunning;
    }
}

module.exports = WebhookServer; 