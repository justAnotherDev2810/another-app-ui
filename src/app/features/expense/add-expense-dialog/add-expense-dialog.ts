import { Component, inject, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { SharedMaterialModule } from '../../../shared/shared-material.module';
import { Category, ExpenseRequestDto, ExpenseResponseDto } from '../../../core/models/expense.model';
import { NotificationService } from '../../../core/services/notification.service';
import { ExpenseService } from '../../../core/services/expense.service.ts';

const DEFAULT_EXPENSE_USER_ID = 1;

export interface AddExpenseDialogData {
  categories: Category[];
  expenseToEdit?: ExpenseResponseDto;
}

@Component({
  selector: 'app-add-expense-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, SharedMaterialModule],
  templateUrl: './add-expense-dialog.html'
})
export class AddExpenseDialog {
  private readonly fb = inject(FormBuilder);
  private readonly expenseService = inject(ExpenseService);
  private readonly notification = inject(NotificationService);
  private readonly dialogRef = inject(MatDialogRef<AddExpenseDialog>);

  constructor(@Inject(MAT_DIALOG_DATA) public data: AddExpenseDialogData) { }

  today = new Date();
  submitting = false;
  isEditMode = false;

  expenseForm: FormGroup = this.fb.group({
    categoryId: ['', Validators.required],
    amount: ['', [Validators.required, Validators.min(0.01)]],
    expenseDate: [new Date(), Validators.required],
    description: ['']
  });

  ngOnInit(): void {
    if (this.data.expenseToEdit) {
      this.isEditMode = true;
      const exp = this.data.expenseToEdit;

      this.expenseForm.patchValue({
        categoryId: exp.categoryId,
        amount: exp.amount,
        expenseDate: new Date(exp.expenseDate),
        description: exp.description || ''
      });
    }
  }

  onSubmit(): void {
    if (this.expenseForm.invalid || this.submitting) {
      return;
    }

    this.submitting = true;
    const formVal = this.expenseForm.value;

    const formattedDate = formVal.expenseDate instanceof Date
      ? formVal.expenseDate.toISOString().split('T')[0]
      : new Date(formVal.expenseDate).toISOString().split('T')[0];

    const payload: ExpenseRequestDto = {
      userId: this.data.expenseToEdit?.userId ?? DEFAULT_EXPENSE_USER_ID,
      categoryId: formVal.categoryId,
      amount: Number(formVal.amount),
      expenseDate: formattedDate,
      description: formVal.description?.trim() || undefined
    };

    if (this.isEditMode && this.data.expenseToEdit) {
      this.expenseService.updateExpense(this.data.expenseToEdit.id, payload).subscribe({
        next: () => {
          this.submitting = false;
          this.notification.success('Expense updated successfully.');
          this.dialogRef.close(true);
        },
        error: (err) => {
          this.submitting = false;
          const msg = err?.error?.message || 'Failed to update expense. Please try again.';
          this.notification.error(msg);
        }
      });
    } else {
      this.expenseService.createExpense(payload).subscribe({
        next: () => {
          this.submitting = false;
          this.notification.success('Expense recorded successfully.');
          this.dialogRef.close(true);
        },
        error: (err) => {
          this.submitting = false;
          const msg = err?.error?.message || 'Failed to create expense. Please try again.';
          this.notification.error(msg);
        }
      });
    }
  }
}