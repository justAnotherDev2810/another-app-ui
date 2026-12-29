export interface ChatRequest {
    requestId: string;
    conversationId: string | null;
    message: string;
}

export interface ExpenseSummary {
    id: string;
    period: { start: string; end: string };
    categoryId: number | null;
    currency: string;
    count: number;
    total: number;
    average: number | null;
    categories: { id: number; name: string; count: number; amount: number; share: number | null }[];
}

export interface ChatResponse {
    requestId: string;
    conversationId: string;
    type: 'SUMMARY' | 'EMPTY' | 'TEXT' | 'CLARIFICATION';
    message: string;
    result: ExpenseSummary | null;
    comparison: ExpenseSummary | null;
    attachments: [];
}
