#!/usr/bin/env node

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

async function start() {
    try {
        // Загружаем env.development
        try {
            const { loadEnvironment } = require('./load-env');
            loadEnvironment();
        } catch (e) {
            // no-op
        }

        // Поднимаем localtunnel
        const localtunnel = require('localtunnel');
        const port = parseInt(process.env.PORT || '10000', 10);
        const tunnel = await localtunnel({ port });

        const url = tunnel.url;
        console.log(`🌐 Туннель запущен: ${url}`);

        // Сохраняем URL туннеля в файл
        try {
            const outPath = path.join(process.cwd(), 'tunnel-url.txt');
            fs.writeFileSync(outPath, url, 'utf8');
            console.log(`📝 Сохранен URL в ${outPath}`);
        } catch (e) {
            console.warn('⚠️ Не удалось сохранить URL туннеля в файл:', e.message);
        }

        // Настраиваем webhook, прокидывая WEBHOOK_URL в окружение скрипта
        await new Promise((resolve, reject) => {
            const child = spawn('node', ['scripts/setup-webhook.js', 'setup'], {
                stdio: 'inherit',
                env: { ...process.env, WEBHOOK_URL: url }
            });
            child.on('exit', (code) => {
                if (code === 0) return resolve();
                return reject(new Error(`setup-webhook exited with code ${code}`));
            });
        });

        console.log('✅ Webhook настроен на туннель');
        console.log('🛑 Не закрывайте процесс: он держит туннель открытым');

        // Держим процесс живым, пока туннель активен
        tunnel.on('close', () => {
            console.log('🛑 Туннель закрыт');
            process.exit(0);
        });
    } catch (error) {
        console.error('❌ Ошибка запуска туннеля:', error);
        process.exit(1);
    }
}

start();


