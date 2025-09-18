const moment = require('moment-timezone');
const db = require('../database/connection');

class ReminderService {
    constructor(bot) {
        this.bot = bot;
        this.interval = null;
        this.timezone = process.env.TIMEZONE || 'Europe/Moscow';
        this.tablePrefix = process.env.TABLE_PREFIX || 'consultation_';
        this.scanIntervalMs = 60 * 1000; // каждую минуту
    }

    start() {
        if (this.interval) return;
        this.interval = setInterval(() => this.scanAndNotify().catch(() => {}), this.scanIntervalMs);
    }

    stop() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    }

    async scanAndNotify() {
        const nowTz = moment.tz(this.timezone);
        const targetFrom = nowTz.clone().add(14, 'minutes'); // окно [t+14, t+16] для устойчивости
        const targetTo = nowTz.clone().add(16, 'minutes');

        // Ищем консультации со статусом confirmed, без отправленного напоминания, попадающие в окно
        const query = `
            SELECT c.id, c.user_id, c.user_name, c.user_phone, c.status, c.username,
                   s.date, s.start_time, s.end_time
            FROM ${this.tablePrefix}consultations c
            JOIN ${this.tablePrefix}available_slots s ON c.slot_id = s.id
            WHERE c.status = 'confirmed'
              AND COALESCE(c.reminder_15_sent, false) = false
              AND (
                (s.date || ' ' || s.start_time)::timestamp AT TIME ZONE 'UTC' BETWEEN $1 AND $2
              )
        `;

        // Преобразуем границы окна в UTC, потому что база по умолчанию хранит timestamp без TZ
        const fromUtc = targetFrom.clone().utc().format('YYYY-MM-DD HH:mm:ss');
        const toUtc = targetTo.clone().utc().format('YYYY-MM-DD HH:mm:ss');

        const res = await db.query(query, [fromUtc, toUtc]);
        if (!res.rows.length) return;

        const adminId = process.env.ADMIN_USER_ID;
        const reminderText = 'Через 15 минут созвон. Проверьте заряд на устройстве. Подготовьте тетрадь. Мы скоро начнем!';

        for (const row of res.rows) {
            const bookingDate = moment.tz(row.date, this.timezone).format('DD.MM.YYYY');
            const timeText = `${row.start_time} - ${row.end_time}`;

            // Отправляем клиенту
            try {
                await this.bot.sendMessage(row.user_id, reminderText);
            } catch (error) {
                // продолжаем, даже если не удалось отправить клиенту
            }

            // Отправляем админу
            if (adminId) {
                const username = row.username ? `@${row.username}` : 'Без username';
                const adminMsg = `⏰ Напоминание (15 минут до созвона)

📅 Дата: ${bookingDate}
🕐 Время: ${timeText}
👤 ${row.user_name} (${username}) 📱 ${row.user_phone}`;
                try {
                    await this.bot.sendMessage(adminId, adminMsg);
                } catch (_) {}
            }

            // Помечаем как отправленное
            await db.query(
                `UPDATE ${this.tablePrefix}consultations SET reminder_15_sent = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
                [row.id]
            );
        }
    }
}

module.exports = ReminderService;



