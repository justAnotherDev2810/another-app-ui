import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ExpenseService } from '../../../core/services/expense.service.ts';
import { ExpenseDashboardComponent } from './expense-dashboard.component';
import { dashboardRange } from './dashboard-period';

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
    const values = () => Array.from(element.querySelectorAll('dd'), cell => cell.textContent?.trim());
    await fixture.whenStable();
    expect(values()).toEqual(['$3.50', '$1.75', '2']);

    fixture.componentInstance.period.set('Last month');
    await fixture.whenStable();
    expect(values()).toEqual(['$0.00', '$0.00', '0']);
    expect(element.textContent).toContain('No expenses recorded');
    expect(getAllExpenses).toHaveBeenCalledTimes(1);
});
