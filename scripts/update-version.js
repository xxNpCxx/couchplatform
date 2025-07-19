const fs = require('fs');
const path = require('path');

// Читаем версию из package.json
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const newVersion = packageJson.version;

console.log(`🔄 Обновление версии до ${newVersion}...`);

// Файлы для обновления версии
const filesToUpdate = [
    {
        path: 'src/server.js',
        pattern: /version: ['"]\d+\.\d+\.\d+['"]/g,
        replacement: `version: '${newVersion}'`
    },
    {
        path: 'README.md',
        pattern: /version: ['"]\d+\.\d+\.\d+['"]/g,
        replacement: `version: '${newVersion}'`
    }
];

// Обновляем файлы
filesToUpdate.forEach(file => {
    try {
        if (fs.existsSync(file.path)) {
            let content = fs.readFileSync(file.path, 'utf8');
            
            if (content.match(file.pattern)) {
                content = content.replace(file.pattern, file.replacement);
                fs.writeFileSync(file.path, content, 'utf8');
                console.log(`✅ Обновлен ${file.path}`);
            } else {
                console.log(`⚠️ Паттерн не найден в ${file.path}`);
            }
        } else {
            console.log(`⚠️ Файл не найден: ${file.path}`);
        }
    } catch (error) {
        console.error(`❌ Ошибка обновления ${file.path}:`, error.message);
    }
});

// Обновляем CHANGELOG.md
try {
    const changelogPath = 'CHANGELOG.md';
    if (fs.existsSync(changelogPath)) {
        let changelog = fs.readFileSync(changelogPath, 'utf8');
        
        // Проверяем, есть ли уже секция для этой версии
        const versionSection = `## [${newVersion}]`;
        if (!changelog.includes(versionSection)) {
            // Добавляем новую секцию в начало (после заголовка)
            const headerEnd = changelog.indexOf('## [');
            if (headerEnd !== -1) {
                const newSection = `## [${newVersion}] - ${new Date().toISOString().split('T')[0]}

### Добавлено
- 

### Изменено
- 

### Исправлено
- 

`;
                changelog = changelog.slice(0, headerEnd) + newSection + changelog.slice(headerEnd);
                fs.writeFileSync(changelogPath, changelog, 'utf8');
                console.log(`✅ Обновлен ${changelogPath}`);
            }
        } else {
            console.log(`ℹ️ Секция для версии ${newVersion} уже существует в ${changelogPath}`);
        }
    }
} catch (error) {
    console.error(`❌ Ошибка обновления CHANGELOG.md:`, error.message);
}

console.log(`🎉 Версия ${newVersion} успешно обновлена во всех файлах!`);

// Выводим инструкции для релиза
console.log('\n📋 Следующие шаги для релиза:');
console.log('1. Проверьте изменения: git diff');
console.log('2. Добавьте файлы: git add .');
console.log('3. Создайте коммит: git commit -m "chore: bump version to ' + newVersion + '"');
console.log('4. Создайте тег: git tag -a v' + newVersion + ' -m "Release version ' + newVersion + '"');
console.log('5. Отправьте изменения: git push origin main --tags');
console.log('6. Создайте релиз на GitHub с описанием из CHANGELOG.md'); 