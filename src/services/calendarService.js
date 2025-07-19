const moment = require('moment-timezone');
const db = require('../database/connection');

class CalendarService {
    constructor() {
        this.timezone = process.env.TIMEZONE || 'Europe/Moscow';
        this.consultationDuration = parseInt(process.env.CONSULTATION_DURATION_MINUTES) || 60;
        this.tablePrefix = process.env.TABLE_PREFIX || 'consultation_';
    }

    // Получение настроек администратора
    async getAdminSettings() {
        try {
            const result = await db.query(`SELECT * FROM ${this.tablePrefix}admin_settings ORDER BY id DESC LIMIT 1`);
            return result.rows[0] || {
                working_hours_start: 9,
                working_hours_end: 18,
                consultation_duration: 60,
                timezone: this.timezone
            };
        } catch (error) {
            console.error('Error getting admin settings:', error);
            throw error;
        }
    }

    // Обновление настроек администратора
    async updateAdminSettings(settings) {
        try {
            const { working_hours_start, working_hours_end, consultation_duration, timezone } = settings;
            const result = await db.query(`
                UPDATE ${this.tablePrefix}admin_settings 
                SET working_hours_start = $1, working_hours_end = $2, 
                    consultation_duration = $3, timezone = $4, updated_at = CURRENT_TIMESTAMP
                WHERE id = (SELECT id FROM ${this.tablePrefix}admin_settings ORDER BY id DESC LIMIT 1)
                RETURNING *
            `, [working_hours_start, working_hours_end, consultation_duration, timezone]);
            
            return result.rows[0];
        } catch (error) {
            console.error('Error updating admin settings:', error);
            throw error;
        }
    }

    // Генерация временных слотов для определенной даты
    async generateSlotsForDate(date) {
        try {
            const settings = await this.getAdminSettings();
            const slots = [];
            const startHour = settings.working_hours_start;
            const endHour = settings.working_hours_end;
            const duration = settings.consultation_duration;

            const currentDate = moment.tz(date, this.timezone);
            const startTime = currentDate.clone().hour(startHour).minute(0);
            const endTime = currentDate.clone().hour(endHour).minute(0);

            while (startTime.isBefore(endTime)) {
                const slotEndTime = startTime.clone().add(duration, 'minutes');
                
                if (slotEndTime.isAfter(endTime)) break;

                slots.push({
                    date: currentDate.format('YYYY-MM-DD'),
                    start_time: startTime.format('HH:mm'),
                    end_time: slotEndTime.format('HH:mm')
                });

                startTime.add(duration, 'minutes');
            }

            return slots;
        } catch (error) {
            console.error('Error generating slots:', error);
            throw error;
        }
    }

    // Добавление доступных слотов для даты
    async addAvailableSlots(date) {
        try {
            const slots = await this.generateSlotsForDate(date);
            const insertedSlots = [];

            for (const slot of slots) {
                const result = await db.query(`
                    INSERT INTO ${this.tablePrefix}available_slots (date, start_time, end_time)
                    VALUES ($1, $2, $3)
                    ON CONFLICT (date, start_time) DO NOTHING
                    RETURNING *
                `, [slot.date, slot.start_time, slot.end_time]);

                if (result.rows[0]) {
                    insertedSlots.push(result.rows[0]);
                }
            }

            return insertedSlots;
        } catch (error) {
            console.error('Error adding available slots:', error);
            throw error;
        }
    }

    // Получение доступных слотов для месяца
    async getAvailableSlotsForMonth(year, month) {
        try {
            const startDate = moment.tz(`${year}-${month.toString().padStart(2, '0')}-01`, this.timezone);
            const endDate = startDate.clone().endOf('month');

            const result = await db.query(`
                SELECT 
                    s.id, s.date, s.start_time, s.end_time, s.is_available,
                    CASE WHEN c.id IS NOT NULL THEN false ELSE s.is_available END as is_booked
                FROM ${this.tablePrefix}available_slots s
                LEFT JOIN ${this.tablePrefix}consultations c ON s.id = c.slot_id AND c.status = 'confirmed'
                WHERE s.date >= $1 AND s.date <= $2
                ORDER BY s.date, s.start_time
            `, [startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD')]);

            return result.rows;
        } catch (error) {
            console.error('Error getting available slots for month:', error);
            throw error;
        }
    }

    // Получение доступных слотов для конкретной даты
    async getAvailableSlotsForDate(date) {
        try {
            console.log(`🔍 Поиск доступных слотов для даты: ${date} (префикс таблиц: ${this.tablePrefix})`);
            
            const result = await db.query(`
                SELECT 
                    s.id, s.date, s.start_time, s.end_time, s.is_available,
                    CASE WHEN c.id IS NOT NULL THEN false ELSE s.is_available END as is_booked
                FROM ${this.tablePrefix}available_slots s
                LEFT JOIN ${this.tablePrefix}consultations c ON s.id = c.slot_id AND c.status = 'confirmed'
                WHERE s.date = $1 AND s.is_available = true
                ORDER BY s.start_time
            `, [date]);

            console.log(`📊 Найдено слотов: ${result.rows.length}`);
            
            // Возвращаем только доступные (не забронированные) слоты
            const availableSlots = result.rows.filter(slot => slot.is_booked !== false);
            console.log(`✅ Доступных слотов: ${availableSlots.length}`);
            
            return availableSlots;
        } catch (error) {
            console.error('❌ Error getting available slots for date:', error);
            throw error;
        }
    }

    // Бронирование слота
    async bookSlot(slotId, userId, userName, userPhone, notes = '') {
        try {
            const client = await db.getClient();
            
            try {
                await client.query('BEGIN');

                // Проверяем, что слот доступен
                const slotCheck = await client.query(`
                    SELECT s.*, CASE WHEN c.id IS NOT NULL THEN false ELSE s.is_available END as is_booked
                    FROM ${this.tablePrefix}available_slots s
                    LEFT JOIN ${this.tablePrefix}consultations c ON s.id = c.slot_id AND c.status = 'confirmed'
                    WHERE s.id = $1
                `, [slotId]);

                if (!slotCheck.rows[0] || !slotCheck.rows[0].is_booked) {
                    throw new Error('Slot is not available');
                }

                // Создаем запись на консультацию
                const consultation = await client.query(`
                    INSERT INTO ${this.tablePrefix}consultations (slot_id, user_id, user_name, user_phone, notes)
                    VALUES ($1, $2, $3, $4, $5)
                    RETURNING *
                `, [slotId, userId, userName, userPhone, notes]);

                await client.query('COMMIT');
                return consultation.rows[0];
            } catch (error) {
                await client.query('ROLLBACK');
                throw error;
            } finally {
                client.release();
            }
        } catch (error) {
            console.error('Error booking slot:', error);
            throw error;
        }
    }

    // Отмена бронирования
    async cancelBooking(consultationId, userId) {
        try {
            const result = await db.query(`
                UPDATE ${this.tablePrefix}consultations 
                SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
                WHERE id = $1 AND user_id = $2
                RETURNING *
            `, [consultationId, userId]);

            return result.rows[0];
        } catch (error) {
            console.error('Error cancelling booking:', error);
            throw error;
        }
    }

    // Получение записей пользователя
    async getUserBookings(userId) {
        try {
            const result = await db.query(`
                SELECT 
                    c.id, c.user_name, c.user_phone, c.status, c.notes, c.created_at,
                    s.date, s.start_time, s.end_time
                FROM ${this.tablePrefix}consultations c
                JOIN ${this.tablePrefix}available_slots s ON c.slot_id = s.id
                WHERE c.user_id = $1 AND c.status = 'confirmed'
                ORDER BY s.date, s.start_time
            `, [userId]);

            return result.rows;
        } catch (error) {
            console.error('Error getting user bookings:', error);
            throw error;
        }
    }

    // Получение всех записей (для администратора)
    async getAllBookings() {
        try {
            const result = await db.query(`
                SELECT 
                    c.id, c.user_id, c.user_name, c.user_phone, c.status, c.notes, c.created_at,
                    s.date, s.start_time, s.end_time
                FROM ${this.tablePrefix}consultations c
                JOIN ${this.tablePrefix}available_slots s ON c.slot_id = s.id
                ORDER BY s.date DESC, s.start_time DESC
            `);

            return result.rows;
        } catch (error) {
            console.error('Error getting all bookings:', error);
            throw error;
        }
    }

    // Удаление слота (для администратора)
    async removeSlot(slotId) {
        try {
            const result = await db.query(`
                UPDATE ${this.tablePrefix}available_slots 
                SET is_available = false, updated_at = CURRENT_TIMESTAMP
                WHERE id = $1
                RETURNING *
            `, [slotId]);

            return result.rows[0];
        } catch (error) {
            console.error('Error removing slot:', error);
            throw error;
        }
    }

    // Получение слота по ID
    async getSlotById(slotId) {
        try {
            const result = await db.query(`
                SELECT * FROM ${this.tablePrefix}available_slots WHERE id = $1
            `, [slotId]);

            return result.rows[0];
        } catch (error) {
            console.error('Error getting slot by ID:', error);
            throw error;
        }
    }

    // Получение ближайшего свободного дня
    async getNextAvailableDay(startDate = null) {
        try {
            const start = startDate ? moment.tz(startDate, this.timezone) : moment.tz(this.timezone);
            const endDate = start.clone().add(30, 'days'); // Ищем в течение 30 дней
            
            console.log(`🔍 Поиск ближайшего свободного дня с ${start.format('YYYY-MM-DD')}`);
            
            // Получаем все доступные слоты в диапазоне дат
            const result = await db.query(`
                SELECT DISTINCT s.date, s.start_time, s.end_time
                FROM ${this.tablePrefix}available_slots s
                LEFT JOIN ${this.tablePrefix}consultations c ON s.id = c.slot_id AND c.status = 'confirmed'
                WHERE s.date >= $1 AND s.date <= $2 
                AND s.is_available = true
                AND c.id IS NULL
                ORDER BY s.date, s.start_time
                LIMIT 1
            `, [start.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD')]);
            
            if (result.rows.length > 0) {
                const nextDay = result.rows[0];
                console.log(`✅ Найден ближайший свободный день: ${nextDay.date}`);
                return nextDay.date;
            }
            
            console.log('❌ Свободных дней не найдено');
            return null;
        } catch (error) {
            console.error('❌ Error getting next available day:', error);
            return null;
        }
    }

    // Получение количества доступных слотов для даты
    async getAvailableSlotsCount(date) {
        try {
            const result = await db.query(`
                SELECT COUNT(*) as count
                FROM ${this.tablePrefix}available_slots s
                LEFT JOIN ${this.tablePrefix}consultations c ON s.id = c.slot_id AND c.status = 'confirmed'
                WHERE s.date = $1 AND s.is_available = true AND c.id IS NULL
            `, [date]);
            
            return parseInt(result.rows[0].count);
        } catch (error) {
            console.error('Error getting available slots count:', error);
            return 0;
        }
    }
}

module.exports = new CalendarService(); 