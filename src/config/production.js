module.exports = {
    // Production settings
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: process.env.PORT || 10000,
    LOG_LEVEL: process.env.LOG_LEVEL || 'info',
    
    // Security settings
    SESSION_SECRET: process.env.SESSION_SECRET || 'default-secret-change-in-production',
    RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000, // 15 minutes
    RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
    
    // Database settings
    DATABASE_URL: process.env.DATABASE_URL,
    TABLE_PREFIX: process.env.TABLE_PREFIX || 'consultation_',
    
    // Bot settings
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    ADMIN_USER_ID: process.env.ADMIN_USER_ID,
    TIMEZONE: process.env.TIMEZONE || 'Europe/Moscow',
    
    // Webhook settings
    WEBHOOK_URL: process.env.WEBHOOK_URL,
    
    // Monitoring
    ENABLE_METRICS: process.env.ENABLE_METRICS === 'true',
    METRICS_PORT: parseInt(process.env.METRICS_PORT) || 9090,
    
    // Performance
    DB_POOL_SIZE: parseInt(process.env.DB_POOL_SIZE) || 10,
    DB_IDLE_TIMEOUT: parseInt(process.env.DB_IDLE_TIMEOUT) || 30000,
    DB_CONNECTION_TIMEOUT: parseInt(process.env.DB_CONNECTION_TIMEOUT) || 2000,
    
    // Validation
    validate() {
        const required = ['TELEGRAM_BOT_TOKEN', 'DATABASE_URL'];
        const missing = required.filter(key => !this[key]);
        
        if (missing.length > 0) {
            throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
        }
        
        return true;
    }
}; 