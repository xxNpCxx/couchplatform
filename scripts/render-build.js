#!/usr/bin/env node

/**
 * Скрипт для деплоя на Render
 * Выполняется при build процессе для обеспечения стабильности
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Render Build Process Started');
console.log('='.repeat(50));

// Функция для выполнения команд с обработкой ошибок
function runCommand(command, description) {
    try {
        console.log(`📋 ${description}...`);
        const result = execSync(command, { 
            stdio: 'inherit',
            encoding: 'utf8'
        });
        console.log(`✅ ${description} completed successfully`);
        return true;
    } catch (error) {
        console.error(`❌ Error during: ${description}`);
        console.error(`Command: ${command}`);
        console.error(`Error: ${error.message}`);
        return false;
    }
}

// Функция для проверки переменных окружения Render
function checkRenderEnvironment() {
    console.log('🌐 Checking Render environment...');
    
    const renderEnvVars = [
        'RENDER',
        'RENDER_EXTERNAL_HOSTNAME',
        'RENDER_EXTERNAL_URL',
        'PORT'
    ];
    
    for (const envVar of renderEnvVars) {
        if (process.env[envVar]) {
            console.log(`✅ ${envVar}: ${process.env[envVar]}`);
        } else {
            console.log(`⚠️ ${envVar}: not set`);
        }
    }
    
    // Проверяем обязательные переменные для бота
    const requiredVars = ['TELEGRAM_BOT_TOKEN', 'DATABASE_URL'];
    const missingVars = [];
    
    for (const envVar of requiredVars) {
        if (process.env[envVar]) {
            console.log(`✅ ${envVar}: configured`);
        } else {
            console.warn(`❌ ${envVar}: missing`);
            missingVars.push(envVar);
        }
    }
    
    if (missingVars.length > 0) {
        if (process.env.RENDER) {
            console.error('❌ Missing required environment variables:', missingVars.join(', '));
            console.error('Please configure these variables in Render dashboard');
            return false;
        } else {
            console.warn('⚠️ Missing env vars for local install:', missingVars.join(', '));
            console.warn('Proceeding since this is not a Render environment.');
        }
    }
    
    return true;
}

// Основная функция build процесса
async function renderBuild() {
    console.log('🔧 Starting Render build process...\n');
    
    let buildSuccess = true;
    
    // 1. Проверка окружения Render
    if (!checkRenderEnvironment()) {
        console.error('❌ Environment check failed');
        process.exit(1);
    }
    
    // 2. Проверка версий
    console.log('\n📋 Checking Node.js and npm versions...');
    try {
        const nodeVersion = process.version;
        const npmVersion = execSync('npm --version', { encoding: 'utf8' }).trim();
        
        console.log(`✅ Node.js: ${nodeVersion}`);
        console.log(`✅ npm: ${npmVersion}`);
        
        const nodeMajor = parseInt(nodeVersion.slice(1).split('.')[0]);
        const npmMajor = parseInt(npmVersion.split('.')[0]);
        
        if (nodeMajor < 18) {
            console.error(`❌ Node.js version ${nodeVersion} is too old (required >=18.0.0)`);
            buildSuccess = false;
        }
        
        if (npmMajor < 9) {
            console.error(`❌ npm version ${npmVersion} is too old (required >=9.0.0)`);
            buildSuccess = false;
        }
    } catch (error) {
        console.error('❌ Error checking versions:', error.message);
        buildSuccess = false;
    }
    
    // 3. Проверка файлов проекта
    console.log('\n📋 Checking project files...');
    const requiredFiles = [
        'package.json',
        'src/index.js',
        'src/server.js',
        'src/database/connection.js',
        'src/database/migrate.js'
    ];
    
    for (const file of requiredFiles) {
        if (fs.existsSync(path.resolve(file))) {
            console.log(`✅ ${file} exists`);
        } else {
            console.error(`❌ ${file} missing`);
            buildSuccess = false;
        }
    }
    
    // 4. Проверка синтаксиса
    console.log('\n📋 Checking JavaScript syntax...');
    const jsFiles = [
        'src/index.js',
        'src/server.js',
        'src/database/connection.js',
        'src/database/migrate.js'
    ];
    
    for (const file of jsFiles) {
        if (fs.existsSync(path.resolve(file))) {
            try {
                execSync(`node -c ${file}`, { stdio: 'pipe' });
                console.log(`✅ ${file} syntax OK`);
            } catch (error) {
                console.error(`❌ ${file} syntax error`);
                buildSuccess = false;
            }
        }
    }
    
    // 5. Проверка зависимостей (если node_modules существует)
    if (fs.existsSync('node_modules')) {
        console.log('\n📋 Checking dependencies...');
        
        // Проверка критических уязвимостей
        try {
            const auditResult = execSync('npm audit --audit-level=high', { 
                encoding: 'utf8',
                stdio: 'pipe'
            });
            
            if (auditResult.includes('found 0 vulnerabilities')) {
                console.log('✅ No critical vulnerabilities found');
            } else {
                console.warn('⚠️ Vulnerabilities found in dependencies');
                console.log('Consider running: npm audit fix');
            }
        } catch (error) {
            console.warn('⚠️ Could not check vulnerabilities');
        }
    }
    
    // 6. Тест подключения к базе данных (если возможно)
    console.log('\n📋 Testing database connection...');
    try {
        // Простая проверка DATABASE_URL формата
        const dbUrl = process.env.DATABASE_URL;
        if (dbUrl && dbUrl.includes('postgres://')) {
            console.log('✅ DATABASE_URL format looks correct');
        } else {
            console.warn('⚠️ DATABASE_URL format may be incorrect');
        }
    } catch (error) {
        console.warn('⚠️ Could not test database connection');
    }
    
    // Итоговый результат
    console.log('\n' + '='.repeat(50));
    
    if (buildSuccess) {
        console.log('🎉 Render build process completed successfully!');
        console.log('✅ Application is ready for deployment');
        console.log('📝 Next steps:');
        console.log('   1. Render will start the application');
        console.log('   2. Database migrations will run automatically');
        console.log('   3. Webhook will be configured');
        process.exit(0);
    } else {
        console.log('❌ Render build process failed!');
        console.log('🔧 Please fix the issues above before deploying');
        process.exit(1);
    }
}

// Запуск build процесса
if (require.main === module) {
    renderBuild().catch(error => {
        console.error('💥 Critical error during build:', error);
        process.exit(1);
    });
}

module.exports = { renderBuild }; 