import { Injectable } from '@angular/core';
import { Observable, of, delay } from 'rxjs';
import { ChatRequest, ChatResponse, ExpenseSummary } from '../models/analytics.model';

const april: ExpenseSummary = {
    id: 'result_april',
    period: { start: '2026-04-01', end: '2026-04-30' },
    categoryId: null,
    currency: 'USD',
    count: 4,
    total: 120,
    average: 30,
    categories: [
        { id: 1, name: 'Food', count: 2, amount: 75, share: 0.625 },
        { id: 2, name: 'Transport', count: 2, amount: 45, share: 0.375 }
    ]
};

// Local demo. The HTTP implementation will use the same turn contract.
@Injectable()
export class AnalyticsService {
    private aprilConversation: string | null = null;

    sendTurn(request: ChatRequest): Observable<ChatResponse> {
        const conversationId = request.conversationId ?? crypto.randomUUID();
        const question = request.message.toLowerCase().replace(/[?.!]+$/, '').trim();
        const reply: ChatResponse = {
            requestId: request.requestId,
            conversationId,
            type: 'TEXT',
            message: 'Try “Summarize April 2026”, “Show April categories” or “Summarize May 2026”.',
            result: null,
            comparison: null,
            attachments: []
        };

        if (['summarize april 2026', 'show april categories', 'where did my money go in april 2026'].includes(question)) {
            this.aprilConversation = conversationId;
            reply.type = 'SUMMARY';
            reply.message = 'Food was your largest category. Try “Just show food” to narrow the results.';
            reply.result = april;
        } else if (question === 'just show food' || question === 'show food for april 2026') {
            if (question === 'just show food' && this.aprilConversation !== conversationId) {
                reply.type = 'CLARIFICATION';
                reply.message = 'Which period? Try “Show food for April 2026”.';
            } else {
                this.aprilConversation = conversationId;
                reply.type = 'SUMMARY';
                reply.message = 'Here are your food expenses for April.';
                reply.result = {
                    ...april, id: 'result_food', categoryId: 1, count: 2, total: 75, average: 37.5,
                    categories: [{ ...april.categories[0], share: 1 }]
                };
            }
        } else if (question === 'summarize may 2026') {
            this.aprilConversation = null;
            reply.type = 'EMPTY';
            reply.message = 'No expenses recorded for this period.';
            reply.result = {
                ...april, id: 'result_may', period: { start: '2026-05-01', end: '2026-05-31' },
                count: 0, total: 0, average: null, categories: []
            };
        }
        return of(reply).pipe(delay(500));
    }
}
