const fs = require('fs');
const path = require('path');

class InstanceChecker {
    constructor() {
        this.lockFile = path.join(__dirname, '../bot-instance.lock');
        this.pid = process.pid;
    }

    // Проверяем, не запущен ли уже экземпляр бота
    isInstanceRunning() {
        try {
            if (fs.existsSync(this.lockFile)) {
                const lockData = JSON.parse(fs.readFileSync(this.lockFile, 'utf8'));
                const now = Date.now();
                
                // Если файл блокировки старше 5 минут, считаем что процесс умер
                if (now - lockData.timestamp > 5 * 60 * 1000) {
                    console.log('⚠️ Найден старый файл блокировки, удаляем...');
                    this.removeLockFile();
                    return false;
                }
                
                // Проверяем, существует ли процесс
                try {
                    process.kill(lockData.pid, 0); // Проверяем существование процесса
                    console.log(`⚠️ Обнаружен запущенный экземпляр бота (PID: ${lockData.pid})`);
                    return true;
                } catch (error) {
                    // Процесс не существует, удаляем файл блокировки
                    console.log('⚠️ Процесс не существует, удаляем файл блокировки...');
                    this.removeLockFile();
                    return false;
                }
            }
            return false;
        } catch (error) {
            console.error('❌ Ошибка проверки экземпляра:', error);
            return false;
        }
    }

    // Создаем файл блокировки
    createLockFile() {
        try {
            const lockData = {
                pid: this.pid,
                timestamp: Date.now(),
                startTime: new Date().toISOString()
            };
            
            fs.writeFileSync(this.lockFile, JSON.stringify(lockData, null, 2));
            console.log(`✅ Файл блокировки создан (PID: ${this.pid})`);
            
            // Устанавливаем обработчик для удаления файла при завершении
            process.on('exit', () => this.removeLockFile());
            process.on('SIGINT', () => this.removeLockFile());
            process.on('SIGTERM', () => this.removeLockFile());
            
        } catch (error) {
            console.error('❌ Ошибка создания файла блокировки:', error);
        }
    }

    // Удаляем файл блокировки
    removeLockFile() {
        try {
            if (fs.existsSync(this.lockFile)) {
                fs.unlinkSync(this.lockFile);
                console.log('✅ Файл блокировки удален');
            }
        } catch (error) {
            console.error('❌ Ошибка удаления файла блокировки:', error);
        }
    }

    // Основная функция проверки
    checkAndLock() {
        if (this.isInstanceRunning()) {
            console.error('❌ Бот уже запущен! Завершаем работу...');
            process.exit(1);
        }
        
        this.createLockFile();
        console.log('✅ Проверка экземпляра пройдена, запускаем бота...');
    }
}

// Экспортируем для использования в основном файле
module.exports = InstanceChecker;

// Если скрипт запущен напрямую
if (require.main === module) {
    const checker = new InstanceChecker();
    checker.checkAndLock();
} 