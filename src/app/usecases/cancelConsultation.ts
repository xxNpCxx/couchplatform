import { IConsultationsRepository } from '../../domain/repositories';

export class CancelConsultationUseCase {
    private consultations: IConsultationsRepository;

    constructor(deps: { consultations: IConsultationsRepository; }) {
        this.consultations = deps.consultations;
    }

    async execute(input: { consultationId: number; userId: number; }) {
        return this.consultations.cancel(input.consultationId, input.userId);
    }
}


