import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ExpenseService } from '../../../core/services/expense.service.ts';
import { ExpenseDashboardComponent } from './expense-dashboard.component';
import { dashboardRange, previousRange } from './dashboard-period';

it('updates all three cards for a new period without fetching again', async () => {
    const today = dashboardRange('Last 30 days').end;
    const getAllExpenses = vi.fn(() => of([
        { expenseDate: today, amount: 1 },
        { expenseDate: today, amount: 2.5 }
    ]));
    TestBed.configureTestingModule({
        imports: [ExpenseDashboardComponent],
        providers: [{ provide: ExpenseService, useValue: { getAllExpenses } }]
    });
    const fixture = TestBed.createComponent(ExpenseDashboardComponent);
    const element: HTMLElement = fixture.nativeElement;
    const values = () => Array.from(element.querySelectorAll('dt + dd'), cell => cell.textContent?.trim());
    await fixture.whenStable();
    expect(values()).toEqual(['$3.50', '$1.75', '2']);
    expect(element.textContent).toContain('Up from $0.00');
    expect(element.textContent).toContain('No prior average');

    fixture.componentInstance.period.set('Last month');
    await fixture.whenStable();
    expect(values()).toEqual(['$0.00', '$0.00', '0']);
    expect(element.textContent).toContain('No expenses recorded');
    expect(getAllExpenses).toHaveBeenCalledTimes(1);
});

it('compares rolling periods and clamps calendar dates at month boundaries', () => {
    const march = new Date(2024, 2, 31);
    expect(previousRange('This month', march)).toEqual({ start: '2024-02-01', end: '2024-02-29' });
    expect(previousRange('Last month', march)).toEqual({ start: '2024-01-01', end: '2024-01-31' });
    expect(previousRange('This year', new Date(2024, 1, 29))).toEqual({ start: '2023-01-01', end: '2023-02-28' });
    expect(previousRange('Last 7 days', march)).toEqual({ start: '2024-03-18', end: '2024-03-24' });
    expect(previousRange('Last 30 days', march)).toEqual({ start: '2024-02-01', end: '2024-03-01' });
});

it('calculates total, average and count changes from the previous period', () => {
    const current = dashboardRange('Last 30 days');
    const prior = previousRange('Last 30 days');
    const getAllExpenses = () => of([
        { expenseDate: current.start, amount: 15 },
        { expenseDate: current.end, amount: 15 },
        { expenseDate: prior.end, amount: 20 }
    ]);
    TestBed.configureTestingModule({
        providers: [{ provide: ExpenseService, useValue: { getAllExpenses } }]
    });
    const dashboard = TestBed.createComponent(ExpenseDashboardComponent).componentInstance;
    expect(dashboard.cards().map(card => card.change)).toEqual([0.5, -0.25, 1]);
});
