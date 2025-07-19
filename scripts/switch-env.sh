#!/bin/bash

# Скрипт для переключения между окружениями
# Использование: ./scripts/switch-env.sh [development|production|testing]

set -e

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Функция для вывода с цветом
print_color() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# Функция для проверки существования файла
check_env_file() {
    local env=$1
    local env_file="env.${env}"
    
    if [ ! -f "$env_file" ]; then
        print_color $RED "❌ Файл $env_file не найден!"
        print_color $YELLOW "💡 Создайте файл $env_file на основе env.example"
        exit 1
    fi
}

# Функция для переключения окружения
switch_environment() {
    local env=$1
    
    print_color $BLUE "🔄 Переключаемся на окружение: $env"
    
    # Проверяем существование файла окружения
    check_env_file $env
    
    # Копируем файл окружения
    cp "env.${env}" .env
    
    print_color $GREEN "✅ Окружение переключено на: $env"
    print_color $YELLOW "📝 Файл .env обновлен из env.${env}"
    
    # Показываем основные настройки
    print_color $BLUE "📋 Основные настройки:"
    echo "   NODE_ENV: $(grep NODE_ENV .env | cut -d'=' -f2)"
    echo "   PORT: $(grep PORT .env | cut -d'=' -f2)"
    echo "   LOG_LEVEL: $(grep LOG_LEVEL .env | cut -d'=' -f2)"
    echo "   DATABASE_URL: $(grep DATABASE_URL .env | cut -d'=' -f2 | sed 's/.*@.*@/***@***@/')"
    
    # Показываем команды для запуска
    print_color $BLUE "🚀 Команды для запуска:"
    case $env in
        "development")
            echo "   npm run dev"
            echo "   npm run dev:debug"
            echo "   npm run migrate:dev"
            ;;
        "production")
            echo "   npm run prod"
            echo "   npm run migrate"
            ;;
        "testing")
            echo "   npm run test:env"
            echo "   npm run migrate:test"
            ;;
    esac
}

# Функция для показа текущего окружения
show_current_env() {
    if [ -f ".env" ]; then
        print_color $BLUE "🎯 Текущее окружение:"
        if grep -q "NODE_ENV=" .env; then
            local current_env=$(grep NODE_ENV .env | cut -d'=' -f2)
            print_color $GREEN "   $current_env"
        else
            print_color $YELLOW "   Не определено"
        fi
    else
        print_color $RED "❌ Файл .env не найден"
    fi
}

# Функция для показа справки
show_help() {
    print_color $BLUE "🌍 Скрипт переключения окружений"
    echo ""
    echo "Использование:"
    echo "  $0 [development|production|testing]"
    echo "  $0 current                    # Показать текущее окружение"
    echo "  $0 help                       # Показать эту справку"
    echo ""
    echo "Примеры:"
    echo "  $0 development                # Переключиться на разработку"
    echo "  $0 production                 # Переключиться на продакшен"
    echo "  $0 testing                    # Переключиться на тестирование"
    echo ""
    print_color $YELLOW "💡 Файлы окружений должны существовать:"
    echo "  env.development"
    echo "  env.production"
    echo "  env.testing"
}

# Основная логика
case "${1:-}" in
    "development"|"dev")
        switch_environment "development"
        ;;
    "production"|"prod")
        switch_environment "production"
        ;;
    "testing"|"test")
        switch_environment "testing"
        ;;
    "current")
        show_current_env
        ;;
    "help"|"-h"|"--help"|"")
        show_help
        ;;
    *)
        print_color $RED "❌ Неизвестное окружение: $1"
        echo ""
        show_help
        exit 1
        ;;
esac 