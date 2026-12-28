import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-expense-analytics',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="bg-panel rounded-2xl border border-line/80 p-8 text-center text-ink text-sm shadow-sm">
      <h3 class="text-base font-bold text-ink mb-1">Detailed Financial Reports</h3>
      <p class="text-xs text-ink">Category breakdown breakdowns and historical spending trends will be rendered here.</p>
    </div>
  `
})
export class ExpenseAnalyticsComponent { }