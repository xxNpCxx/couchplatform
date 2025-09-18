const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const config = require('./config/production');
const rateLimit = require('express-rate-limit');
const logger = require('./utils/logger');

class WebhookServer {
    constructor(botInstance) {
        this.app = express();
        this.bot = botInstance;
        this.port = config.PORT;
        this.isRunning = false;
        this.webhookPath = '/webhook';
    }

    // Инициализация сервера
    init() {
        // Доверяем заголовкам прокси (нужно для корректной работы rate-limit с X-Forwarded-For)
        this.app.set('trust proxy', true);

        // Security middleware
        this.app.use(helmet({
            contentSecurityPolicy: false, // Отключаем для Telegram webhook
            crossOriginEmbedderPolicy: false
        }));
        
        // Compression middleware
        this.app.use(compression());
        
        // Middleware для парсинга JSON
        this.app.use(express.json({ limit: '10mb' }));
        this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

        // Rate limiting для webhook
        const limiter = rateLimit({
            windowMs: (parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000),
            max: (parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100),
            standardHeaders: true,
            legacyHeaders: false
        });
        this.app.use(this.webhookPath, limiter);

        // Middleware для логирования запросов
        this.app.use((req, res, next) => {
            logger.webhook(`${req.method} ${req.path}`, {
                ip: req.ip,
                userAgent: req.get('User-Agent')
            });
            next();
        });

        // Webhook endpoint для Telegram
        this.app.post(this.webhookPath, async (req, res) => {
            try {
                logger.webhook('Получен webhook от Telegram', { body: req.body });
                await this.bot.handleUpdate(req.body);
                res.status(200).json({ ok: true });
            } catch (error) {
                logger.error('Ошибка обработки webhook', { error: error.message, stack: error.stack });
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
                logger.error('Health check error', { error: error.message, stack: error.stack });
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
                environment: config.NODE_ENV,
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
            logger.error('HTTP Server Error', { 
                error: error.message, 
                stack: error.stack,
                path: req.path,
                method: req.method
            });
            res.status(500).json({
                error: 'Internal server error',
                timestamp: new Date().toISOString()
            });
        });
    }

    // Получение статуса здоровья сервиса
    async getHealthStatus() {
        const checks = {
            server: true,
            bot: false,
            timestamp: new Date().toISOString()
        };

        // Проверка бота
        if (this.bot && this.bot.isBotRunning && this.bot.isBotRunning()) {
            checks.bot = true;
        } else {
            checks.bot = false;
        }

        // Определяем общий статус
        const isHealthy = checks.server && checks.bot;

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
                    logger.success(`HTTP сервер запущен на порту ${this.port}`);
                    logger.info(`Health check: http://localhost:${this.port}/health`);
                    logger.info(`Webhook: http://localhost:${this.port}${this.webhookPath}`);
                    
                    resolve();
                });

                this.server.on('error', (error) => {
                    logger.error('HTTP Server error', { error: error.message, stack: error.stack });
                    reject(error);
                });

            } catch (error) {
                logger.error('Failed to start HTTP server', { error: error.message, stack: error.stack });
                reject(error);
            }
        });
    }

    // Остановка сервера
    stop() {
        return new Promise((resolve) => {
            if (this.server && this.isRunning) {
                this.server.close(() => {
                    this.isRunning = false;
                    logger.success('HTTP сервер остановлен');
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