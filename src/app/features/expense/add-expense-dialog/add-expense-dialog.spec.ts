import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { AddExpenseDialog, AddExpenseDialogData } from './add-expense-dialog';
import { ExpenseService } from '../../../core/services/expense.service.ts';
import { NotificationService } from '../../../core/services/notification.service';

describe('AddExpenseDialog', () => {
  const category = { id: 1, name: 'Food' };
  const expenseService = { createExpense: vi.fn(), updateExpense: vi.fn() };

  beforeEach(() => {
    expenseService.createExpense.mockReset().mockReturnValue(of({}));
    expenseService.updateExpense.mockReset().mockReturnValue(of({}));
    TestBed.configureTestingModule({
      imports: [AddExpenseDialog],
      providers: [
        { provide: ExpenseService, useValue: expenseService },
        { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
      ],
    });
  });

  function openDialog(data: AddExpenseDialogData) {
    TestBed.overrideProvider(MAT_DIALOG_DATA, { useValue: data });
    const fixture = TestBed.createComponent(AddExpenseDialog);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('sends user ID 1 when creating an expense', () => {
    const dialog = openDialog({ categories: [category] });
    dialog.expenseForm.patchValue({ categoryId: category.id, amount: 1 });

    dialog.onSubmit();

    expect(expenseService.createExpense).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 1 }),
    );
  });

  it('keeps the existing user ID when editing an expense', () => {
    const expenseToEdit = {
      id: 5,
      userId: 12,
      categoryId: category.id,
      categoryName: category.name,
      amount: 1,
      expenseDate: '2026-12-28',
    };
    const dialog = openDialog({ categories: [category], expenseToEdit });

    dialog.onSubmit();

    expect(expenseService.updateExpense).toHaveBeenCalledWith(
      expenseToEdit.id,
      expect.objectContaining({ userId: expenseToEdit.userId }),
    );
  });
});
