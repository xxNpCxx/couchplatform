const config = require('../config/production');

class Logger {
    constructor() {
        this.level = config.LOG_LEVEL;
        this.isProduction = config.NODE_ENV === 'production';
    }

    _log(level, message, data = null) {
        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            level,
            message,
            ...(data && { data })
        };

        if (this.isProduction) {
            // В production используем JSON формат
            console.log(JSON.stringify(logEntry));
        } else {
            // В development используем читаемый формат
            const emoji = this._getEmoji(level);
            console.log(`${emoji} [${timestamp}] ${level.toUpperCase()}: ${message}`);
            if (data) {
                console.log('   Data:', JSON.stringify(data, null, 2));
            }
        }
    }

    _getEmoji(level) {
        const emojis = {
            error: '❌',
            warn: '⚠️',
            info: 'ℹ️',
            debug: '🔍',
            success: '✅'
        };
        return emojis[level] || '📝';
    }

    error(message, data = null) {
        this._log('error', message, data);
    }

    warn(message, data = null) {
        this._log('warn', message, data);
    }

    info(message, data = null) {
        this._log('info', message, data);
    }

    debug(message, data = null) {
        if (this.level === 'debug') {
            this._log('debug', message, data);
        }
    }

    success(message, data = null) {
        this._log('success', message, data);
    }

    // Специальные методы для бота
    bot(message, data = null) {
        this.info(`🤖 ${message}`, data);
    }

    webhook(message, data = null) {
        this.info(`🌐 ${message}`, data);
    }

    database(message, data = null) {
        this.info(`🗄️ ${message}`, data);
    }

    health(message, data = null) {
        this.info(`💚 ${message}`, data);
    }
}

module.exports = new Logger(); 