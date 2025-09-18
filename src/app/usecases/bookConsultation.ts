import { IConsultationsRepository, ISlotsRepository, ISettingsRepository } from '../../domain/repositories';

export class BookConsultationUseCase {
    private consultations: IConsultationsRepository;
    private slots: ISlotsRepository;
    private settings: ISettingsRepository;

    constructor(deps: { consultations: IConsultationsRepository; slots: ISlotsRepository; settings: ISettingsRepository; }) {
        this.consultations = deps.consultations;
        this.slots = deps.slots;
        this.settings = deps.settings;
    }

    async execute(input: { slotId: number; userId: number; userName: string; userPhone: string; notes?: string; username?: string | null; }) {
        const slot = await this.slots.getById(input.slotId);
        const isSlotFound = !!slot;
        if (!isSlotFound) {
            throw new Error('Slot not found');
        }

        const hasBooking = await this.consultations.hasConfirmedForSlot(input.slotId);
        const isAvailable = slot!.is_available && !hasBooking;
        if (!isAvailable) {
            throw new Error('Slot is not available');
        }

        return this.consultations.create({
            slot_id: input.slotId,
            user_id: input.userId,
            user_name: input.userName,
            user_phone: input.userPhone,
            notes: input.notes,
            username: input.username
        });
    }
}


