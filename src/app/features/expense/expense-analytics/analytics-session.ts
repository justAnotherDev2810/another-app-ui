import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { ChatRequest, ChatResponse } from '../../../core/models/analytics.model';
import { AnalyticsService } from '../../../core/services/analytics.service';

interface Turn {
    request: ChatRequest;
    response?: ChatResponse;
    failed?: boolean;
}

@Injectable()
export class AnalyticsSession {
    private readonly api = inject(AnalyticsService);
    private readonly destroyRef = inject(DestroyRef);
    private active?: Subscription;
    private conversationId: string | null = null;
    readonly draft = new FormControl('', { nonNullable: true });
    readonly turns = signal<Turn[]>([]);
    readonly pending = computed(() => {
        const last = this.turns().at(-1);
        return !!last && !last.response && !last.failed;
    });

    send(prompt?: string): void {
        const message = (prompt ?? this.draft.value).trim();
        if (this.pending() || !message || message.length > 2000) return;
        const request = { requestId: crypto.randomUUID(), conversationId: this.conversationId, message };
        this.turns.update(turns => [...turns, { request }]);
        if (!prompt) this.draft.reset();
        this.submit(request);
    }

    retry(): void {
        const last = this.turns().at(-1);
        if (!last?.failed) return;
        this.replaceLast({ request: last.request });
        this.submit(last.request);
    }

    reset(): void {
        this.active?.unsubscribe();
        this.conversationId = null;
        this.turns.set([]);
        this.draft.reset();
    }

    private submit(request: ChatRequest): void {
        this.active = this.api.sendTurn(request).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: response => {
                if (response.requestId !== request.requestId ||
                    (request.conversationId && response.conversationId !== request.conversationId)) {
                    this.replaceLast({ request, failed: true });
                    return;
                }
                this.conversationId = response.conversationId;
                this.replaceLast({ request, response });
            },
            error: () => this.replaceLast({ request, failed: true })
        });
    }

    private replaceLast(turn: Turn): void {
        this.turns.update(turns => [...turns.slice(0, -1), turn]);
    }
}
