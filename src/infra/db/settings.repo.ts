import { ISettingsRepository } from '../../domain/repositories';
import { AdminSettings } from '../../domain/entities';
import { PgClient } from './pgClient';

export class SettingsRepository implements ISettingsRepository {
    private client: PgClient;
    private tablePrefix: string;

    constructor(client: PgClient, tablePrefix: string) {
        this.client = client;
        this.tablePrefix = tablePrefix;
    }

    async getLatest(): Promise<AdminSettings> {
        const res = await this.client.query<AdminSettings>(
            `SELECT * FROM ${this.tablePrefix}admin_settings ORDER BY id DESC LIMIT 1`
        );
        return res.rows[0] || {
            id: 0,
            working_hours_start: 9,
            working_hours_end: 18,
            consultation_duration: 60,
            timezone: 'Europe/Moscow'
        };
    }

    async update(input: Pick<AdminSettings, 'working_hours_start' | 'working_hours_end' | 'consultation_duration' | 'timezone'>): Promise<AdminSettings> {
        const res = await this.client.query<AdminSettings>(
            `UPDATE ${this.tablePrefix}admin_settings
             SET working_hours_start = $1, working_hours_end = $2, consultation_duration = $3, timezone = $4, updated_at = CURRENT_TIMESTAMP
             WHERE id = (SELECT id FROM ${this.tablePrefix}admin_settings ORDER BY id DESC LIMIT 1)
             RETURNING *`,
            [input.working_hours_start, input.working_hours_end, input.consultation_duration, input.timezone]
        );
        return res.rows[0];
    }
}


