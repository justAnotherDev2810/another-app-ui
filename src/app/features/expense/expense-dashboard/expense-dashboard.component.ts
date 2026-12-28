import { CurrencyPipe, DatePipe, DecimalPipe, NgClass, PercentPipe } from '@angular/common';
import { afterNextRender, Component, computed, inject, Injector, linkedSignal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BaseChartDirective, provideCharts } from 'ng2-charts';
import {
    ArcElement, BarController, BarElement, CategoryScale, DoughnutController,
    Legend, LinearScale, LineController, LineElement, PointElement, Tooltip
} from 'chart.js';
import { ExpenseResponseDto } from '../../../core/models/expense.model';
import { ExpenseService } from '../../../core/services/expense.service.ts';
import { SharedMaterialModule } from '../../../shared/shared-material.module';
import { dashboardRange, Period, periods, previousRange } from './dashboard-period';
import { barOptions, categoryCharts, dailyActivity, doughnutOptions, lineOptions } from './dashboard-charts';

@Component({
    selector: 'app-expense-dashboard',
    standalone: true,
    imports: [SharedMaterialModule, CurrencyPipe, DatePipe, DecimalPipe, NgClass, PercentPipe, BaseChartDirective],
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
    readonly ranges = computed(() => {
        const today = new Date();
        return { current: dashboardRange(this.period(), today), previous: previousRange(this.period(), today) };
    });

    private expensesIn({ start, end }: { start: string; end: string }) {
        return (this.expenses() ?? []).filter(({ expenseDate }) => expenseDate >= start && expenseDate <= end);
    }

    readonly filteredExpenses = computed(() => this.expensesIn(this.ranges().current));
    readonly breakdown = computed(() => categoryCharts(this.filteredExpenses()));
    readonly activity = computed(() => dailyActivity(this.filteredExpenses(), this.ranges().current));
    private readonly injector = inject(Injector);
    readonly activityZoom = linkedSignal({ source: this.period, computation: () => 1 });
    readonly maxZoom = computed(() => {
        const days = this.activity().datasets[0].data.length;
        return days > 90 ? 16 : days > 7 ? 4 : 2;
    });

    zoomActivity(viewport: HTMLElement, factor: number): void {
        const maxScroll = viewport.scrollWidth - viewport.clientWidth;
        const position = maxScroll > 0 ? viewport.scrollLeft / maxScroll : 1;
        this.activityZoom.update(zoom => Math.min(this.maxZoom(), Math.max(1, zoom * factor)));
        afterNextRender(() => {
            viewport.scrollLeft = position * (viewport.scrollWidth - viewport.clientWidth);
        }, { injector: this.injector });
    }

    readonly cards = computed(() => {
        const rows = this.filteredExpenses();
        const total = this.breakdown().total;
        const average = rows.length ? total / rows.length : 0;
        const prior = this.expensesIn(this.ranges().previous);
        const priorTotal = prior.reduce((sum, row) => sum + row.amount, 0);
        const priorAverage = prior.length ? priorTotal / prior.length : 0;
        return [
            { label: 'Total Expenses', icon: 'account_balance_wallet', value: total, previous: priorTotal, currency: true },
            {
                label: 'Average Expense', icon: 'payments', value: average, previous: priorAverage, currency: true,
                unavailable: !prior.length ? 'No prior average' : !rows.length ? 'No current average' : null
            },
            { label: 'Total Transactions', icon: 'receipt_long', value: rows.length, previous: prior.length, currency: false }
        ].map(card => {
            const ratio = card.previous ? (card.value - card.previous) / card.previous : 0;
            const change = Math.round(ratio * 1000) / 1000;
            return {
                ...card,
                change,
                magnitude: Math.abs(change),
                fromZero: !card.previous && card.value > 0
            };
        });
    });

    constructor() {
        inject(ExpenseService).getAllExpenses().pipe(takeUntilDestroyed()).subscribe({
            next: rows => this.expenses.set(rows),
            error: () => this.failed.set(true)
        });
    }
}
