export const periods = ['Last 7 days', 'Last 30 days', 'This month', 'Last month', 'This year'] as const;
export type Period = typeof periods[number];

function localDate(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

export function dashboardRange(period: Period, today = new Date()) {
    const year = today.getFullYear();
    const month = today.getMonth();
    let start = new Date(year, month, 1);
    let end = today;

    switch (period) {
        case 'Last 7 days':
        case 'Last 30 days':
            const days = period === 'Last 7 days' ? 7 : 30;
            start = new Date(year, month, today.getDate() - days + 1);
            break;
        case 'Last month':
            start = new Date(year, month - 1, 1);
            end = new Date(year, month, 0);
            break;
        case 'This year':
            start = new Date(year, 0, 1);
            break;
    }
    return { start: localDate(start), end: localDate(end) };
}
