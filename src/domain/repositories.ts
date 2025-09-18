import { AdminSettings, Consultation, Slot, IsoDate } from './entities';

export interface ISlotsRepository {
  getById(slotId: number): Promise<Slot | null>;
  getForDate(date: IsoDate): Promise<Slot[]>;
  getForMonth(year: number, month: number): Promise<Slot[]>;
  addForDate(date: IsoDate, slots: Array<Pick<Slot, 'date' | 'start_time' | 'end_time'>>): Promise<Slot[]>;
  remove(slotId: number): Promise<Slot | null>;
  markUnavailable(slotId: number): Promise<Slot | null>;
  getFutureSlots(): Promise<Slot[]>;
}

export interface IConsultationsRepository {
  create(input: {
    slot_id: number;
    user_id: number;
    user_name: string;
    user_phone: string;
    notes?: string;
    username?: string | null;
  }): Promise<Consultation>;
  cancel(consultationId: number, userId: number): Promise<Consultation | null>;
  getUserBookings(userId: number): Promise<(Consultation & Slot)[]>;
  getById(bookingId: number): Promise<(Consultation & Slot) | null>;
  getAllBookings(): Promise<(Consultation & Slot)[]>;
  hasConfirmedForSlot(slotId: number): Promise<boolean>;
}

export interface ISettingsRepository {
  getLatest(): Promise<AdminSettings>;
  update(input: Pick<AdminSettings, 'working_hours_start' | 'working_hours_end' | 'consultation_duration' | 'timezone'>): Promise<AdminSettings>;
}


