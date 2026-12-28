import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_ENDPOINTS } from '../constants/api-endpoints.constants';
import { ExpenseService } from './expense.service.ts';
import { NotificationService } from './notification.service';

describe('ExpenseService', () => {
  let service: ExpenseService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: NotificationService, useValue: { error: vi.fn() } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ExpenseService);
    http.expectOne(API_ENDPOINTS.CATEGORIES.BASE).flush([]);
  });

  afterEach(() => http.verify());

  it('updates an expense with PATCH', () => {
    const payload = { userId: 1, categoryId: 1, amount: 4, expenseDate: '2026-12-28' };

    service.updateExpense(6, payload).subscribe();

    const request = http.expectOne({ method: 'PATCH', url: API_ENDPOINTS.EXPENSES.UPDATE(6) });
    expect(request.request.body).toEqual(payload);
    request.flush({ id: 6, ...payload });
  });
});
