import { ISlotsRepository } from '../../domain/repositories';
import { Slot, IsoDate } from '../../domain/entities';
import { PgClient } from './pgClient';

function pad2(n: number): string { return n < 10 ? `0${n}` : `${n}`; }
function toIsoDate(d: Date): IsoDate { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }

export class SlotsRepository implements ISlotsRepository {
    private client: PgClient;
    private tablePrefix: string;

    constructor(client: PgClient, tablePrefix: string) {
        this.client = client;
        this.tablePrefix = tablePrefix;
    }

    async getById(slotId: number): Promise<Slot | null> {
        const res = await this.client.query<Slot>(`SELECT * FROM ${this.tablePrefix}available_slots WHERE id = $1`, [slotId]);
        return res.rows[0] || null;
    }

    async getForDate(date: IsoDate): Promise<Slot[]> {
        const res = await this.client.query<Slot>(
            `SELECT * FROM ${this.tablePrefix}available_slots WHERE date = $1 AND is_available = true ORDER BY start_time`,
            [date]
        );
        return res.rows;
    }

    async getForMonth(year: number, month: number): Promise<Slot[]> {
        const start = toIsoDate(new Date(year, month - 1, 1));
        const end = toIsoDate(new Date(year, month, 0));
        const res = await this.client.query<Slot>(
            `SELECT * FROM ${this.tablePrefix}available_slots WHERE date >= $1 AND date <= $2 ORDER BY date, start_time`,
            [start, end]
        );
        return res.rows;
    }

    async addForDate(date: IsoDate, slots: Array<Pick<Slot, 'date' | 'start_time' | 'end_time'>>): Promise<Slot[]> {
        const inserted: Slot[] = [];
        for (const slot of slots) {
            const res = await this.client.query<Slot>(
                `INSERT INTO ${this.tablePrefix}available_slots (date, start_time, end_time) VALUES ($1, $2, $3)
                 ON CONFLICT (date, start_time) DO NOTHING RETURNING *`,
                [slot.date, slot.start_time, slot.end_time]
            );
            if (res.rows[0]) inserted.push(res.rows[0]);
        }
        return inserted;
    }

    async remove(slotId: number): Promise<Slot | null> {
        const res = await this.client.query<Slot>(
            `DELETE FROM ${this.tablePrefix}available_slots WHERE id = $1 RETURNING *`,
            [slotId]
        );
        return res.rows[0] || null;
    }

    async markUnavailable(slotId: number): Promise<Slot | null> {
        const res = await this.client.query<Slot>(
            `UPDATE ${this.tablePrefix}available_slots SET is_available = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *`,
            [slotId]
        );
        return res.rows[0] || null;
    }

    async getFutureSlots(): Promise<Slot[]> {
        const res = await this.client.query<Slot>(
            `SELECT * FROM ${this.tablePrefix}available_slots WHERE date >= CURRENT_DATE ORDER BY date, start_time`
        );
        return res.rows;
    }
}


