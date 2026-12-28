import { CurrencyPipe, DecimalPipe, NgClass, PercentPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BaseChartDirective, provideCharts } from 'ng2-charts';
import {
    ArcElement, BarController, BarElement, CategoryScale, DoughnutController,
    Legend, LinearScale, LineController, LineElement, PointElement, Tooltip
} from 'chart.js';
import { ExpenseResponseDto } from '../../../core/models/expense.model';
import { ExpenseService } from '../../../core/services/expense.service.ts';
import { SharedMaterialModule } from '../../../shared/shared-material.module';
import { dashboardRange, Period, periods } from './dashboard-period';
import { barOptions, categoryCharts, dailyActivity, doughnutOptions, lineOptions } from './dashboard-charts';

@Component({
    selector: 'app-expense-dashboard',
    standalone: true,
    imports: [SharedMaterialModule, CurrencyPipe, DecimalPipe, NgClass, PercentPipe, BaseChartDirective],
    providers: [provideCharts({
        registerables: [
            BarController, BarElement, DoughnutController, ArcElement, LineController,
            LineElement, PointElement, CategoryScale, LinearScale, Legend, Tooltip
        ]
    })],
    templateUrl: './expense-dashboard.component.html'
})
export class ExpenseDashboardComponent {
    readonly periods = periods;
    readonly period = signal<Period>('Last 30 days');
    readonly expenses = signal<ExpenseResponseDto[] | null>(null);
    readonly failed = signal(false);

    readonly barOptions = barOptions;
    readonly doughnutOptions = doughnutOptions;
    readonly lineOptions = lineOptions;
    readonly range = computed(() => dashboardRange(this.period()));
    readonly filteredExpenses = computed(() => {
        const { start, end } = this.range();
        return (this.expenses() ?? []).filter(({ expenseDate }) => expenseDate >= start && expenseDate <= end);
    });
    readonly breakdown = computed(() => categoryCharts(this.filteredExpenses()));
    readonly activity = computed(() => dailyActivity(this.filteredExpenses(), this.range()));
    readonly cards = computed(() => {
        const rows = this.filteredExpenses();
        const total = this.breakdown().total;
        const average = rows.length ? total / rows.length : 0;
        return [
            { label: 'Total Expenses', icon: 'account_balance_wallet', value: total, currency: true },
            { label: 'Average Expense', icon: 'payments', value: average, currency: true },
            { label: 'Total Transactions', icon: 'receipt_long', value: rows.length, currency: false }
        ];
    });

    constructor() {
        inject(ExpenseService).getAllExpenses().pipe(takeUntilDestroyed()).subscribe({
            next: rows => this.expenses.set(rows),
            error: () => this.failed.set(true)
        });
    }
}
