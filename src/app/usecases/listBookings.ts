import { IConsultationsRepository } from '../../domain/repositories';

export class ListBookingsUseCase {
    private consultations: IConsultationsRepository;

    constructor(deps: { consultations: IConsultationsRepository; }) {
        this.consultations = deps.consultations;
    }

    async forUser(userId: number) {
        return this.consultations.getUserBookings(userId);
    }

    async all() {
        return this.consultations.getAllBookings();
    }
}


