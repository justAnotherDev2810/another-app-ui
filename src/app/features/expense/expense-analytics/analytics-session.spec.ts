import { TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';
import { ChatResponse } from '../../../core/models/analytics.model';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { AnalyticsSession } from './analytics-session';

function setup() {
    const pending = new Subject<ChatResponse>();
    const sendTurn = vi.fn(() => pending.asObservable());
    TestBed.configureTestingModule({
        providers: [AnalyticsSession, { provide: AnalyticsService, useValue: { sendTurn } }]
    });
    return { session: TestBed.inject(AnalyticsSession), sendTurn, pending };
}

it('rejects invalid or repeated sends and discards late replies after reset', () => {
    const { session, sendTurn, pending } = setup();
    session.send('  ');
    session.send('a'.repeat(2001));
    session.send('Summarize April 2026');
    session.send('Just show food');
    expect(sendTurn).toHaveBeenCalledTimes(1);
    expect(session.pending()).toBe(true);
    session.draft.setValue('another question');
    session.reset();
    pending.error(new Error('late failure'));
    expect(session.turns()).toEqual([]);
    expect(session.draft.value).toBe('');
    expect(session.pending()).toBe(false);
});

it('retries the same request without duplicating the question or erasing a new draft', () => {
    const { session, sendTurn } = setup();
    sendTurn.mockReturnValueOnce(throwError(() => new Error('offline')));
    session.send('Summarize April 2026');
    const request = session.turns()[0].request;
    expect(session.turns()[0].failed).toBe(true);
    session.draft.setValue('Just show food');
    session.retry();
    expect(sendTurn).toHaveBeenNthCalledWith(2, request);
    expect(session.turns()).toHaveLength(1);
    expect(session.draft.value).toBe('Just show food');
});
