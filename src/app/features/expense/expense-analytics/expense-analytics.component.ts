import { afterRenderEffect, Component, ElementRef, inject, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedMaterialModule } from '../../../shared/shared-material.module';
import { AnalyticsSession } from './analytics-session';

@Component({
    selector: 'app-expense-analytics',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, SharedMaterialModule],
    templateUrl: './expense-analytics.component.html'
})
export class ExpenseAnalyticsComponent {
    readonly chat = inject(AnalyticsSession);
    readonly prompts = ['Summarize April 2026', 'Show April categories'];
    private readonly transcript = viewChild.required<ElementRef<HTMLElement>>('transcript');
    private followLatest = true;

    constructor() {
        afterRenderEffect(() => {
            const turnCount = this.chat.turns().length;
            const panel = this.transcript().nativeElement;
            if (!turnCount) this.followLatest = true;
            if (this.followLatest) panel.scrollTop = panel.scrollHeight;
        });
    }

    onScroll(panel: HTMLElement): void {
        this.followLatest = panel.scrollHeight - panel.scrollTop - panel.clientHeight < 48;
    }

    onKey(event: KeyboardEvent): void {
        if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
        event.preventDefault();
        this.chat.send();
    }
}
