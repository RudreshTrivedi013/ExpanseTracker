import { Injectable, signal, computed } from '@angular/core';
import { Transaction, Budget, BudgetStatus, MonthStats, ChartDataPoint } from '../models/transaction.model';
import { getCategoryById, BUDGET_CATEGORIES } from '../models/categories.const';

const STORAGE_KEYS = {
  transactions: 'expanse_transactions',
  budgets: 'expanse_budgets',
};

@Injectable({ providedIn: 'root' })
export class ExpenseService {
  // ── STATE ──────────────────────────────────────────────────────────────
  private _transactions = signal<Transaction[]>(this.loadTransactions());
  private _budgets       = signal<Budget[]>(this.loadBudgets());

  // ── PUBLIC SIGNALS ─────────────────────────────────────────────────────
  readonly transactions = this._transactions.asReadonly();
  readonly budgets       = this._budgets.asReadonly();

  // ── COMPUTED ───────────────────────────────────────────────────────────
  readonly thisMonthTransactions = computed(() => {
    const now = new Date();
    return this._transactions().filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    });
  });

  readonly monthStats = computed((): MonthStats => {
    const tm = this.thisMonthTransactions();
    const income   = this.sumBy(tm, 'income');
    const expenses = this.sumBy(tm, 'expense');
    const totalBudget = this._budgets().reduce((s, b) => s + b.limit, 0);
    return {
      income,
      expenses,
      balance: income - expenses,
      budgetUsedPct: totalBudget ? Math.round((expenses / totalBudget) * 100) : 0,
      totalBudget,
    };
  });

  readonly budgetStatuses = computed((): BudgetStatus[] => {
    const tm = this.thisMonthTransactions();
    return BUDGET_CATEGORIES.map(cat => {
      const budget = this._budgets().find(b => b.categoryId === cat.id);
      const limit  = budget?.limit ?? 0;
      const spent  = tm.filter(t => t.category === cat.id && t.type === 'expense')
                       .reduce((s, t) => s + t.amount, 0);
      const pct    = limit ? Math.min((spent / limit) * 100, 100) : 0;
      return {
        category: cat,
        limit,
        spent,
        pct,
        isOver:    limit > 0 && spent > limit,
        isWarning: limit > 0 && pct >= 80 && spent <= limit,
      };
    }).filter(b => b.limit > 0);
  });

  // ── CHART DATA ─────────────────────────────────────────────────────────
  getMonthlyChartData(months = 6): ChartDataPoint[] {
    const now = new Date();
    return Array.from({ length: months }, (_, i) => {
      const d  = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const txns = this._transactions().filter(t => {
        const td = new Date(t.date);
        return td.getFullYear() === d.getFullYear() && td.getMonth() === d.getMonth();
      });
      const income  = this.sumBy(txns, 'income');
      const expense = this.sumBy(txns, 'expense');
      return { label, income, expense, net: income - expense };
    });
  }

  getCategoryTotals(type: 'expense' | 'income' = 'expense') {
    const tm = this.thisMonthTransactions().filter(t => t.type === type);
    const map: Record<string, number> = {};
    tm.forEach(t => { map[t.category] = (map[t.category] ?? 0) + t.amount; });
    return Object.entries(map)
      .map(([id, total]) => ({ category: getCategoryById(id), total }))
      .sort((a, b) => b.total - a.total);
  }

  // ── CRUD ───────────────────────────────────────────────────────────────
  addTransaction(t: Omit<Transaction, 'id'>): void {
    const newT: Transaction = { ...t, id: Date.now() };
    this._transactions.update(list => [...list, newT]);
    this.persist();
  }

  updateTransaction(updated: Transaction): void {
    this._transactions.update(list =>
      list.map(t => (t.id === updated.id ? updated : t))
    );
    this.persist();
  }

  deleteTransaction(id: number): void {
    this._transactions.update(list => list.filter(t => t.id !== id));
    this.persist();
  }

  // ── BUDGETS ────────────────────────────────────────────────────────────
  saveBudgets(budgets: Budget[]): void {
    this._budgets.set(budgets);
    localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(budgets));
  }

  getBudgetLimit(categoryId: string): number {
    return this._budgets().find(b => b.categoryId === categoryId)?.limit ?? 0;
  }

  // ── EXPORT ─────────────────────────────────────────────────────────────
  exportCSV(): void {
    const headers = ['Date', 'Name', 'Category', 'Type', 'Amount', 'Tag', 'Note'];
    const rows = this._transactions()
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .map(t => [
        new Date(t.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }),
        t.name,
        getCategoryById(t.category).label,
        t.type,
        t.amount,
        t.tag ?? '',
        t.note ?? '',
      ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `expanse_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ── HELPERS ────────────────────────────────────────────────────────────
  sumBy(txns: Transaction[], type: 'income' | 'expense'): number {
    return txns.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
  }

  formatCurrency(n: number): string {
    return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  // ── STORAGE ────────────────────────────────────────────────────────────
  private persist(): void {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(this._transactions()));
  }

  private loadTransactions(): Transaction[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.transactions);
      if (stored) return JSON.parse(stored) as Transaction[];
    } catch { /* empty */ }
    return this.seedData();
  }

  private loadBudgets(): Budget[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.budgets);
      if (stored) return JSON.parse(stored) as Budget[];
    } catch { /* empty */ }
    return this.seedBudgets();
  }

  private seedBudgets(): Budget[] {
    return [
      { categoryId: 'food',          limit: 6000  },
      { categoryId: 'transport',     limit: 2000  },
      { categoryId: 'shopping',      limit: 8000  },
      { categoryId: 'health',        limit: 3000  },
      { categoryId: 'bills',         limit: 4000  },
      { categoryId: 'housing',       limit: 18000 },
      { categoryId: 'entertainment', limit: 2000  },
    ];
  }

  private seedData(): Transaction[] {
    const now  = new Date();
    const y    = now.getFullYear();
    const m    = String(now.getMonth() + 1).padStart(2, '0');
    const d    = (day: number) => `${y}-${m}-${String(day).padStart(2, '0')}`;
    const lm   = String(now.getMonth()).padStart(2, '0') || '12';
    const ly   = now.getMonth() === 0 ? y - 1 : y;
    const ld   = (day: number) => `${ly}-${lm}-${String(day).padStart(2, '0')}`;

    return [
      { id: 1,  name: 'Monthly Salary',       amount: 75000, type: 'income',  category: 'income',        date: d(1),  tag: 'work',     note: '' },
      { id: 2,  name: 'Rent Payment',         amount: 18000, type: 'expense', category: 'housing',       date: d(1),  tag: '',         note: 'Monthly rent' },
      { id: 3,  name: 'Swiggy Dinner',        amount: 580,   type: 'expense', category: 'food',          date: d(2),  tag: 'personal', note: '' },
      { id: 4,  name: 'Metro Card Recharge',  amount: 300,   type: 'expense', category: 'transport',     date: d(3),  tag: 'commute',  note: '' },
      { id: 5,  name: 'Electricity Bill',     amount: 1450,  type: 'expense', category: 'bills',         date: d(4),  tag: '',         note: '' },
      { id: 6,  name: 'Amazon Order',         amount: 3200,  type: 'expense', category: 'shopping',      date: d(5),  tag: 'personal', note: 'Electronics' },
      { id: 7,  name: 'Gym Membership',       amount: 1200,  type: 'expense', category: 'health',        date: d(6),  tag: 'fitness',  note: '' },
      { id: 8,  name: 'Netflix + Hotstar',    amount: 999,   type: 'expense', category: 'entertainment', date: d(7),  tag: '',         note: '' },
      { id: 9,  name: 'Zomato Lunch',         amount: 380,   type: 'expense', category: 'food',          date: d(8),  tag: '',         note: '' },
      { id: 10, name: 'Uber Rides',           amount: 420,   type: 'expense', category: 'transport',     date: d(9),  tag: 'commute',  note: '' },
      { id: 11, name: 'Freelance Project',    amount: 18000, type: 'income',  category: 'income',        date: d(10), tag: 'freelance',note: '' },
      { id: 12, name: 'Medicines & Checkup',  amount: 890,   type: 'expense', category: 'health',        date: d(12), tag: '',         note: '' },
      { id: 13, name: 'Online Course',        amount: 1499,  type: 'expense', category: 'education',     date: d(14), tag: 'learning', note: 'Angular course' },
      { id: 14, name: 'Grocery Shopping',     amount: 2200,  type: 'expense', category: 'food',          date: d(15), tag: '',         note: '' },
      { id: 15, name: 'Wi-Fi Bill',           amount: 799,   type: 'expense', category: 'bills',         date: d(16), tag: '',         note: '' },
      { id: 16, name: 'Salary',              amount: 72000, type: 'income',  category: 'income',        date: ld(1), tag: 'work',     note: '' },
      { id: 17, name: 'Rent',               amount: 18000, type: 'expense', category: 'housing',       date: ld(1), tag: '',         note: '' },
      { id: 18, name: 'Restaurant Outing',   amount: 1800,  type: 'expense', category: 'food',          date: ld(8), tag: 'social',   note: '' },
      { id: 19, name: 'Bus Pass',            amount: 400,   type: 'expense', category: 'transport',     date: ld(10),tag: '',         note: '' },
      { id: 20, name: 'Shopping Mall',       amount: 5500,  type: 'expense', category: 'shopping',      date: ld(15),tag: '',         note: '' },
    ];
  }
}