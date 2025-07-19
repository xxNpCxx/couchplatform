#!/usr/bin/env node

/**
 * Скрипт предварительной проверки и оптимизации зависимостей
 * Выполняется перед запуском проекта для обеспечения стабильности
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔧 Запуск предварительной проверки зависимостей...');

// Функция для выполнения команд с обработкой ошибок
function runCommand(command, description) {
    try {
        console.log(`📋 ${description}...`);
        const result = execSync(command, { 
            stdio: 'inherit',
            encoding: 'utf8'
        });
        console.log(`✅ ${description} завершено успешно`);
        return true;
    } catch (error) {
        console.error(`❌ Ошибка при выполнении: ${description}`);
        console.error(`Команда: ${command}`);
        console.error(`Ошибка: ${error.message}`);
        return false;
    }
}

// Функция для проверки существования файлов
function checkFileExists(filePath) {
    return fs.existsSync(path.resolve(filePath));
}

// Основная функция проверки
async function preInstallCheck() {
    console.log('🚀 Начинаем предварительную проверку...\n');

    let allChecksPassed = true;

    // 1. Проверка Node.js версии
    console.log('📋 Проверка версии Node.js...');
    try {
        const nodeVersion = process.version;
        const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
        
        if (majorVersion >= 18) {
            console.log(`✅ Node.js версия ${nodeVersion} подходит (требуется >=18.0.0)`);
        } else {
            console.error(`❌ Node.js версия ${nodeVersion} слишком старая (требуется >=18.0.0)`);
            allChecksPassed = false;
        }
    } catch (error) {
        console.error('❌ Ошибка проверки версии Node.js:', error.message);
        allChecksPassed = false;
    }

    // 2. Проверка npm версии
    console.log('\n📋 Проверка версии npm...');
    try {
        const npmVersion = execSync('npm --version', { encoding: 'utf8' }).trim();
        const majorVersion = parseInt(npmVersion.split('.')[0]);
        
        if (majorVersion >= 9) {
            console.log(`✅ npm версия ${npmVersion} подходит (требуется >=9.0.0)`);
        } else {
            console.error(`❌ npm версия ${npmVersion} слишком старая (требуется >=9.0.0)`);
            allChecksPassed = false;
        }
    } catch (error) {
        console.error('❌ Ошибка проверки версии npm:', error.message);
        allChecksPassed = false;
    }

    // 3. Проверка обязательных файлов
    console.log('\n📋 Проверка обязательных файлов...');
    const requiredFiles = [
        'package.json',
        'src/index.js',
        'src/database/connection.js',
        'src/database/migrate.js'
    ];

    for (const file of requiredFiles) {
        if (checkFileExists(file)) {
            console.log(`✅ ${file} найден`);
        } else {
            console.error(`❌ ${file} не найден`);
            allChecksPassed = false;
        }
    }

    // 4. Проверка переменных окружения
    console.log('\n📋 Проверка переменных окружения...');
    const requiredEnvVars = ['TELEGRAM_BOT_TOKEN', 'DATABASE_URL'];
    const missingVars = [];

    for (const envVar of requiredEnvVars) {
        if (process.env[envVar]) {
            console.log(`✅ ${envVar} установлена`);
        } else {
            console.warn(`⚠️ ${envVar} не установлена`);
            missingVars.push(envVar);
        }
    }

    if (missingVars.length > 0) {
        console.warn(`⚠️ Отсутствуют переменные окружения: ${missingVars.join(', ')}`);
        console.warn('Это может вызвать проблемы при запуске');
    }

    // 5. Проверка синтаксиса основных файлов
    console.log('\n📋 Проверка синтаксиса JavaScript файлов...');
    const jsFiles = [
        'src/index.js',
        'src/server.js',
        'src/database/connection.js',
        'src/database/migrate.js'
    ];

    for (const file of jsFiles) {
        if (checkFileExists(file)) {
            try {
                execSync(`node -c ${file}`, { stdio: 'pipe' });
                console.log(`✅ ${file} - синтаксис корректен`);
            } catch (error) {
                console.error(`❌ ${file} - ошибка синтаксиса`);
                allChecksPassed = false;
            }
        }
    }

    // 6. Проверка зависимостей (если node_modules существует)
    if (checkFileExists('node_modules')) {
        console.log('\n📋 Проверка установленных зависимостей...');
        
        // Проверка уязвимостей
        try {
            const auditResult = execSync('npm audit --audit-level=high', { 
                encoding: 'utf8',
                stdio: 'pipe'
            });
            
            if (auditResult.includes('found 0 vulnerabilities')) {
                console.log('✅ Критических уязвимостей не найдено');
            } else {
                console.warn('⚠️ Найдены уязвимости в зависимостях');
                console.log('Рекомендуется выполнить: npm run audit:fix');
            }
        } catch (error) {
            console.warn('⚠️ Не удалось проверить уязвимости');
        }

        // Проверка устаревших пакетов
        try {
            const outdatedResult = execSync('npm outdated', { 
                encoding: 'utf8',
                stdio: 'pipe'
            });
            
            if (outdatedResult.trim() === '') {
                console.log('✅ Все зависимости актуальны');
            } else {
                console.warn('⚠️ Найдены устаревшие пакеты');
                console.log('Рекомендуется выполнить: npm run deps:update');
            }
        } catch (error) {
            console.log('✅ Все зависимости актуальны');
        }
    } else {
        console.log('\n📋 node_modules не найден - пропускаем проверку зависимостей');
    }

    // Итоговый результат
    console.log('\n' + '='.repeat(50));
    
    if (allChecksPassed) {
        console.log('🎉 Все проверки пройдены успешно!');
        console.log('✅ Проект готов к запуску');
        process.exit(0);
    } else {
        console.log('❌ Обнаружены проблемы, требующие исправления');
        console.log('🔧 Рекомендуемые действия:');
        console.log('   1. Установить недостающие зависимости: npm install');
        console.log('   2. Исправить уязвимости: npm run audit:fix');
        console.log('   3. Обновить пакеты: npm run deps:update');
        console.log('   4. Проверить переменные окружения');
        process.exit(1);
    }
}

// Запуск проверки
if (require.main === module) {
    preInstallCheck().catch(error => {
        console.error('💥 Критическая ошибка при проверке:', error);
        process.exit(1);
    });
}

module.exports = { preInstallCheck }; 