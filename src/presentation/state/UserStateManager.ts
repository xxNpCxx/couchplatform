import { UserState } from '../../domain/entities';

export class UserStateManager {
    private states: Map<number, UserState> = new Map();
    private processedCallbackIds: Set<string> = new Set();
    private ttlMs: number;

    constructor(ttlMs = 30 * 60 * 1000) { // 30 минут по умолчанию
        this.ttlMs = ttlMs;
        setInterval(() => this.cleanup(), Math.max(60_000, Math.floor(this.ttlMs / 2)));
    }

    set(userId: number, state: UserState) {
        this.states.set(userId, state);
        // TTL механизм можно расширить хранением timestamp в состоянии
    }

    get(userId: number): UserState | undefined {
        return this.states.get(userId);
    }

    clear(userId: number) {
        this.states.delete(userId);
    }

    markCallbackProcessed(callbackId: string) {
        this.processedCallbackIds.add(callbackId);
        setTimeout(() => this.processedCallbackIds.delete(callbackId), this.ttlMs);
    }

    isCallbackProcessed(callbackId: string): boolean {
        return this.processedCallbackIds.has(callbackId);
    }

    private cleanup() {
        // Простейшая очистка: ограничим размеры коллекций
        if (this.states.size > 5000) {
            this.states.clear();
        }
        if (this.processedCallbackIds.size > 10000) {
            this.processedCallbackIds.clear();
        }
    }
}


