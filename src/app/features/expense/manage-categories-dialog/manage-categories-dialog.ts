import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { SharedMaterialModule } from '../../../shared/shared-material.module';
import { Category } from '../../../core/models/expense.model';
import { NotificationService } from '../../../core/services/notification.service';
import { ExpenseService } from '../../../core/services/expense.service.ts';

@Component({
  selector: 'app-manage-categories-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, SharedMaterialModule],
  templateUrl: './manage-categories-dialog.html'
})
export class ManageCategoriesDialogComponent implements OnInit {
  readonly expenseService = inject(ExpenseService);
  private readonly notification = inject(NotificationService);
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<ManageCategoriesDialogComponent>);

  editingCategoryId: number | null = null;
  deletingCategoryId: number | null = null;
  submitting = false;

  editForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]]
  });

  ngOnInit(): void {
    // Categories are accessed via this.expenseService.categories()
  }

  startEdit(cat: Category): void {
    this.editingCategoryId = cat.id;
    this.deletingCategoryId = null;
    this.editForm.patchValue({ name: cat.name });
  }

  cancelEdit(): void {
    this.editingCategoryId = null;
    this.editForm.reset();
  }

  saveEdit(catId: number): void {
    if (this.editForm.invalid || this.submitting) return;

    this.submitting = true;
    const newName = this.editForm.value.name.trim();

    this.expenseService.updateCategory(catId, newName).subscribe({
      next: () => {
        this.submitting = false;
        this.editingCategoryId = null;
        this.notification.success('Category updated successfully.');
        this.expenseService.loadCategories(); // Refresh global category signal/state
      },
      error: (err) => {
        this.submitting = false;
        // TASK 3: Surface exact 400/409 name collision error message
        const msg = err?.error?.message || err?.error || 'Failed to update category name.';
        this.notification.error(msg);
      }
    });
  }

  confirmDelete(catId: number): void {
    this.deletingCategoryId = catId;
    this.editingCategoryId = null;
  }

  cancelDelete(): void {
    this.deletingCategoryId = null;
  }

  executeDelete(catId: number): void {
    this.submitting = true;

    this.expenseService.deleteCategory(catId).subscribe({
      next: () => {
        this.submitting = false;
        this.deletingCategoryId = null;
        this.notification.success('Category deleted successfully.');
        this.expenseService.loadCategories(); // Refetch categories so filter dropdowns update
      },
      error: (err) => {
        this.submitting = false;
        // TASK 4: Surface exact 409 "Category has expenses attached" message via snackbar
        const msg = err?.error?.message || err?.error || 'Category cannot be deleted.';
        this.notification.error(msg);
      }
    });
  }
}