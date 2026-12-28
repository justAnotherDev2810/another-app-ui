import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints.constants';
import { NotificationService } from '../../../core/services/notification.service';
import { ExpenseTransactionsComponent } from './expense-transactions.component';

it('shows both pages when ten expenses arrive after the initial render', async () => {
    TestBed.configureTestingModule({
        imports: [ExpenseTransactionsComponent],
        providers: [
            provideHttpClient(),
            provideHttpClientTesting(),
            { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn() } }
        ]
    });
    const fixture = TestBed.createComponent(ExpenseTransactionsComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(API_ENDPOINTS.CATEGORIES.BASE).flush([]);
    http.expectOne(API_ENDPOINTS.EXPENSES.TOTAL).flush({ total: 10, count: 10 });
    http.expectOne(API_ENDPOINTS.EXPENSES.BASE).flush(
        Array.from({ length: 10 }, (_, index) => ({ id: index + 1, amount: 1 }))
    );
    await fixture.whenStable();

    const table: HTMLElement = fixture.nativeElement;
    const visibleIds = () => Array.from(table.querySelectorAll('button[aria-label^="Edit expense"]'),
        button => button.getAttribute('aria-label'));
    expect(visibleIds()).toEqual([1, 2, 3, 4, 5].map(id => 'Edit expense ' + id));
    const next = table.querySelector<HTMLButtonElement>('button[aria-label="Next page"]')!;
    expect(table.querySelector('mat-paginator')?.textContent).toContain('1 – 5 of 10');
    next.click();
    await fixture.whenStable();
    expect(visibleIds()).toEqual([6, 7, 8, 9, 10].map(id => 'Edit expense ' + id));
    expect(table.querySelector('mat-paginator')?.textContent).toContain('6 – 10 of 10');
    http.verify();
});
