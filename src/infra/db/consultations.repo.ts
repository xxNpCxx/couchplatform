import { IConsultationsRepository } from '../../domain/repositories';
import { Consultation, Slot } from '../../domain/entities';
import { PgClient } from './pgClient';

export class ConsultationsRepository implements IConsultationsRepository {
    private client: PgClient;
    private tablePrefix: string;

    constructor(client: PgClient, tablePrefix: string) {
        this.client = client;
        this.tablePrefix = tablePrefix;
    }

    async create(input: { slot_id: number; user_id: number; user_name: string; user_phone: string; notes?: string; username?: string | null; }): Promise<Consultation> {
        const res = await this.client.query<Consultation>(
            `INSERT INTO ${this.tablePrefix}consultations (slot_id, user_id, user_name, user_phone, notes, username)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [input.slot_id, input.user_id, input.user_name, input.user_phone, input.notes || '', input.username || null]
        );
        return res.rows[0];
    }

    async cancel(consultationId: number, userId: number): Promise<Consultation | null> {
        const res = await this.client.query<Consultation>(
            `UPDATE ${this.tablePrefix}consultations SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
             WHERE id = $1 AND user_id = $2 RETURNING *`,
            [consultationId, userId]
        );
        return res.rows[0] || null;
    }

    async getUserBookings(userId: number): Promise<(Consultation & Slot)[]> {
        const res = await this.client.query<Consultation & Slot>(
            `SELECT c.*, s.date, s.start_time, s.end_time
             FROM ${this.tablePrefix}consultations c
             JOIN ${this.tablePrefix}available_slots s ON c.slot_id = s.id
             WHERE c.user_id = $1 AND c.status = 'confirmed'
             ORDER BY s.date, s.start_time`,
            [userId]
        );
        return res.rows;
    }

    async getById(bookingId: number): Promise<(Consultation & Slot) | null> {
        const res = await this.client.query<Consultation & Slot>(
            `SELECT c.*, s.date, s.start_time, s.end_time
             FROM ${this.tablePrefix}consultations c
             JOIN ${this.tablePrefix}available_slots s ON c.slot_id = s.id
             WHERE c.id = $1`,
            [bookingId]
        );
        return res.rows[0] || null;
    }

    async getAllBookings(): Promise<(Consultation & Slot)[]> {
        const res = await this.client.query<Consultation & Slot>(
            `SELECT c.*, s.date, s.start_time, s.end_time
             FROM ${this.tablePrefix}consultations c
             JOIN ${this.tablePrefix}available_slots s ON c.slot_id = s.id
             ORDER BY s.date DESC, s.start_time DESC`
        );
        return res.rows;
    }

    async hasConfirmedForSlot(slotId: number): Promise<boolean> {
        const res = await this.client.query<{ count: string }>(
            `SELECT COUNT(*)::text as count FROM ${this.tablePrefix}consultations WHERE slot_id = $1 AND status = 'confirmed'`,
            [slotId]
        );
        return parseInt(res.rows[0]?.count || '0', 10) > 0;
    }
}


