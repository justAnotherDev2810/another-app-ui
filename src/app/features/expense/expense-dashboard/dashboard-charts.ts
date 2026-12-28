import type { ChartData, ChartOptions } from 'chart.js';
import type { ExpenseResponseDto } from '../../../core/models/expense.model';

const palette = ['#365965', '#31978c', '#cf9252', '#8176a9', '#759ab5', '#bc6b78'];
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const dayLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const common = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        legend: { display: false },
        tooltip: {
            backgroundColor: '#191d23',
            callbacks: { label: ({ raw }: { raw: unknown }) => money.format(Number(raw)) }
        }
    }
};

const axes = {
    x: { grid: { display: false }, ticks: { autoSkip: false, maxRotation: 55 } },
    y: {
        beginAtZero: true,
        border: { display: false },
        grid: { color: '#989daa38' },
        ticks: { maxTicksLimit: 6, format: { style: 'currency' as const, currency: 'USD', minimumFractionDigits: 0 } }
    }
};

export const barOptions: ChartOptions<'bar'> = {
    ...common,
    scales: axes,
    interaction: { mode: 'index', intersect: false }
};
export const lineOptions: ChartOptions<'line'> = {
    ...common,
    layout: { padding: { right: 12 } },
    scales: {
        y: axes.y,
        x: {
            grid: { display: false },
            ticks: { autoSkip: false, maxRotation: 0, align: 'inner' },
            // Keep both endpoints visible, even when the date count isn't divisible by the tick spacing.
            afterBuildTicks(scale) {
                const ticks = scale.ticks;
                const intervals = Math.max(1, Math.floor((scale.chart.width - 80) / 72));
                if (ticks.length <= intervals + 1) return;
                scale.ticks = Array.from({ length: intervals + 1 }, (_, index) =>
                    ticks[Math.round(index * (ticks.length - 1) / intervals)]);
            }
        }
    },
    interaction: { mode: 'index', intersect: false }
};
export const doughnutOptions: ChartOptions<'doughnut'> = { ...common, cutout: '74%' };

export function categoryCharts(rows: ExpenseResponseDto[]) {
    const totals = new Map<number, { name: string; amount: number }>();
    let total = 0;
    for (const row of rows) {
        const category = totals.get(row.categoryId) ?? { name: row.categoryName, amount: 0 };
        category.amount += row.amount;
        totals.set(row.categoryId, category);
        total += row.amount;
    }
    const categories = Array.from(totals.values())
        .sort((a, b) => b.amount - a.amount)
        .map((category, index) => ({
            ...category,
            share: total ? category.amount / total : 0,
            color: palette[index] ?? `hsl(${(index * 137.5) % 360}, 38%, 48%)`
        }));
    const top = categories.slice(0, 5);
    const bar: ChartData<'bar'> = {
        labels: top.map(category => category.name),
        datasets: [{
            data: top.map(category => category.amount),
            backgroundColor: '#57707a',
            hoverBackgroundColor: '#31978c',
            borderRadius: 6,
            maxBarThickness: 56
        }]
    };
    const doughnut: ChartData<'doughnut'> = {
        labels: categories.map(category => category.name),
        datasets: [{
            data: categories.map(category => category.amount),
            backgroundColor: categories.map(category => category.color),
            borderWidth: 0,
            spacing: 2
        }]
    };
    return { categories, bar, doughnut, total };
}

export function dailyActivity(rows: ExpenseResponseDto[], range: { start: string; end: string }): ChartData<'line'> {
    const amounts = new Map<string, number>();
    for (const row of rows) {
        amounts.set(row.expenseDate, (amounts.get(row.expenseDate) ?? 0) + row.amount);
    }
    const labels: string[] = [];
    const data: number[] = [];
    const end = new Date(range.end);
    // Step through date-only values in UTC so daylight saving changes cannot skip a day.
    for (const date = new Date(range.start); date <= end; date.setUTCDate(date.getUTCDate() + 1)) {
        labels.push(dayLabel.format(date));
        data.push(amounts.get(date.toISOString().slice(0, 10)) ?? 0);
    }
    return {
        labels,
        datasets: [{
            data,
            borderColor: '#247e75',
            backgroundColor: '#247e75',
            borderWidth: 2,
            pointRadius: data.map(amount => amount > 0 || data.length <= 31 ? 3 : 0),
            pointHoverRadius: 5,
            cubicInterpolationMode: 'monotone'
        }]
    };
}
