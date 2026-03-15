export type TransactionType = 'expense' | 'income';

export interface Category {
  id: string;
  label: string;
  emoji: string;
  color: string;
}

export interface Transaction {
  id: number;
  name: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string; // ISO date string YYYY-MM-DD
  tag: string;
  note?: string;
}

export interface Budget {
  categoryId: string;
  limit: number;
}

export interface BudgetStatus {
  category: Category;
  limit: number;
  spent: number;
  pct: number;
  isOver: boolean;
  isWarning: boolean;
}

export interface MonthStats {
  income: number;
  expenses: number;
  balance: number;
  budgetUsedPct: number;
  totalBudget: number;
}

export interface ChartDataPoint {
  label: string;
  income: number;
  expense: number;
  net: number;
}
