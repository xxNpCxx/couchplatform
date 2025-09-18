export type IsoDate = string; // YYYY-MM-DD
export type TimeHHmm = string; // HH:mm

export interface Slot {
  id: number;
  date: IsoDate;
  start_time: TimeHHmm;
  end_time: TimeHHmm;
  is_available: boolean;
  created_at?: string;
  updated_at?: string;
}

export type ConsultationStatus = 'confirmed' | 'cancelled';

export interface Consultation {
  id: number;
  slot_id: number;
  user_id: number;
  user_name: string;
  user_phone: string;
  username?: string | null;
  status: ConsultationStatus;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AdminSettings {
  id: number;
  working_hours_start: number; // 0..23
  working_hours_end: number;   // 0..23
  consultation_duration: number; // minutes
  timezone: string; // IANA tz
  created_at?: string;
  updated_at?: string;
}

export interface UserStateWaitingContact {
  type: 'waiting_contact';
  slotId: number;
  contactProcessed?: boolean;
  userName?: string;
  userPhone?: string;
  notes?: string;
}

export interface UserStateWaitingName { type: 'waiting_name'; }
export interface UserStateWaitingPhone { type: 'waiting_phone'; }
export interface UserStateWaitingNotes { type: 'waiting_notes'; }
export interface UserStateAdminWorkingHours { type: 'admin_working_hours'; }
export interface UserStateAdminDuration { type: 'admin_duration'; }

export type UserState =
  | UserStateWaitingContact
  | UserStateWaitingName
  | UserStateWaitingPhone
  | UserStateWaitingNotes
  | UserStateAdminWorkingHours
  | UserStateAdminDuration;


