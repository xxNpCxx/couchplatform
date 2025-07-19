const express = require('express');
const db = require('./database/connection');

class HealthServer {
    constructor(botInstance) {
        this.app = express();
        this.bot = botInstance;
        this.port = process.env.PORT || 3000;
        this.isRunning = false;
    }

    // Инициализация сервера
    init() {
        // Middleware для логирования запросов
        this.app.use((req, res, next) => {
            console.log(`🌐 HTTP ${req.method} ${req.path} - ${new Date().toISOString()}`);
            next();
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
                timestamp: new Date().toISOString(),
                endpoints: {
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

        // Определяем общий статус
        const isHealthy = checks.database && checks.bot;

        return {
            status: isHealthy ? 'healthy' : 'unhealthy',
            checks: checks,
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            environment: process.env.NODE_ENV || 'development'
        };
    }

    // Запуск сервера
    start() {
        return new Promise((resolve, reject) => {
            try {
                this.server = this.app.listen(this.port, () => {
                    this.isRunning = true;
                    console.log(`🌐 HTTP сервер запущен на порту ${this.port}`);
                    console.log(`🔗 Health check: http://localhost:${this.port}/health`);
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

module.exports = HealthServer; 