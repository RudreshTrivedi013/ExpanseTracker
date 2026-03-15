import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExpenseService } from '../../core/services/expense.service';
import { ToastService } from '../../core/services/toast.service';
import { TransactionModalComponent } from '../../shared/components/transaction-modal.component';
import { InrPipe } from '../../shared/pipes/inr.pipe';
import { Transaction } from '../../core/models/transaction.model';
import { getCategoryById, CATEGORIES } from '../../core/models/categories.const';

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [CommonModule, FormsModule, TransactionModalComponent, InrPipe],
  template: `
    <div class="transactions fade-up">
      <div class="page-header">
        <div>
          <h1 class="page-title">Transactions</h1>
          <p class="page-subtitle">{{ filtered().length }} records</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-ghost" (click)="expenseService.exportCSV(); toastService.success('CSV exported ✓')">
            ↓ Export CSV
          </button>
          <button class="btn btn-primary" (click)="openAddModal()">+ Add Transaction</button>
        </div>
      </div>

      <!-- Filters bar -->
      <div class="filter-bar">
        <input class="search-input"
          [ngModel]="search()" (ngModelChange)="search.set($event)"
          placeholder="🔍 Search transactions..."/>

        <select [ngModel]="filterType()" (ngModelChange)="filterType.set($event)" class="filter-select">
          <option value="all">All types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>

        <select [ngModel]="filterCategory()" (ngModelChange)="filterCategory.set($event)" class="filter-select">
          <option value="all">All categories</option>
          @for (cat of categories; track cat.id) {
            <option [value]="cat.id">{{ cat.emoji }} {{ cat.label }}</option>
          }
        </select>

        <select [ngModel]="sortBy()" (ngModelChange)="sortBy.set($event)" class="filter-select">
          <option value="date-desc">Newest first</option>
          <option value="date-asc">Oldest first</option>
          <option value="amount-desc">Highest amount</option>
          <option value="amount-asc">Lowest amount</option>
        </select>
      </div>

      <!-- Category chips -->
      <div class="cat-chips">
        <button class="cat-chip" [class.active]="filterCategory() === 'all'" (click)="filterCategory.set('all')">All</button>
        @for (cat of categories; track cat.id) {
          <button class="cat-chip" [class.active]="filterCategory() === cat.id" (click)="filterCategory.set(cat.id)">
            {{ cat.emoji }} {{ cat.label }}
          </button>
        }
      </div>

      <!-- Table -->
      <div class="panel">
        <div class="txn-table">
          <div class="txn-table__header">
            <span>Transaction</span>
            <span>Category</span>
            <span>Date</span>
            <span>Type</span>
            <span style="text-align:right">Amount</span>
            <span></span>
          </div>

          @if (filtered().length === 0) {
            <div class="empty-state">
              <div class="emoji">🔍</div>
              <p>No transactions found</p>
              <small>Try adjusting your filters</small>
            </div>
          } @else {
            @for (t of filtered(); track t.id) {
              <div class="txn-table__row">
                <div class="txn-main">
                  <div class="cat-icon" [style.background]="getCat(t.category).color + '22'">{{ getCat(t.category).emoji }}</div>
                  <div>
                    <div class="txn-name">{{ t.name }}</div>
                    @if (t.tag) { <div class="txn-tag">#{{ t.tag }}</div> }
                    @if (t.note) { <div class="txn-note">{{ t.note }}</div> }
                  </div>
                </div>
                <span class="txn-cat-label">{{ getCat(t.category).label }}</span>
                <span class="txn-date">{{ t.date | date:'d MMM, yy' }}</span>
                <span class="badge" [class.badge-expense]="t.type==='expense'" [class.badge-income]="t.type==='income'">
                  {{ t.type }}
                </span>
                <span class="txn-amount" [class.income]="t.type==='income'" [class.expense]="t.type==='expense'" style="text-align:right">
                  {{ t.type === 'income' ? '+' : '−' }} {{ t.amount | inr }}
                </span>
                <div class="txn-actions">
                  <button class="btn btn-icon" (click)="openEditModal(t)" title="Edit">✏️</button>
                  <button class="btn btn-icon danger" (click)="deleteTransaction(t)" title="Delete">🗑️</button>
                </div>
              </div>
            }
          }
        </div>
      </div>
    </div>

    <app-transaction-modal
      [isOpen]="modalOpen()"
      [editingTransaction]="editingTransaction()"
      (close)="closeModal()"
      (saved)="closeModal()">
    </app-transaction-modal>
  `,
  styles: [`
    .page-header { display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px; }
    .page-title { font-size:28px; }
    .page-subtitle { color:var(--muted);font-size:13px;margin-top:4px; }
    .header-actions { display:flex;gap:10px; }

    .filter-bar {
      display: flex; gap: 12px; margin-bottom: 14px; flex-wrap: wrap;
    }
    .search-input { flex: 1; min-width: 200px; }
    .filter-select { width: 160px; }

    .cat-chips {
      display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 20px;
    }
    .cat-chip {
      padding: 5px 14px; border-radius: 20px; font-size: 12px; cursor: pointer;
      border: 1px solid var(--border); color: var(--muted);
      background: transparent; font-family: var(--font-mono);
      transition: var(--transition);
      &:hover, &.active { border-color: var(--accent); color: var(--accent); background: var(--accent-dim); }
    }

    .txn-table__header {
      display: grid;
      grid-template-columns: 2fr 1.2fr 1fr 0.9fr 1fr 80px;
      padding: 12px 18px;
      font-size: 11px; color: var(--muted);
      text-transform: uppercase; letter-spacing: .8px;
      border-bottom: 1px solid var(--border);
    }
    .txn-table__row {
      display: grid;
      grid-template-columns: 2fr 1.2fr 1fr 0.9fr 1fr 80px;
      align-items: center;
      padding: 12px 18px; border-radius: 0;
      border-bottom: 1px solid rgba(255,255,255,0.03);
      transition: var(--transition);
      &:last-child { border-bottom: none; }
      &:hover { background: rgba(255,255,255,0.025); }
    }

    .txn-main { display: flex; align-items: center; gap: 12px; }
    .txn-name { font-size: 13px; font-weight: 500; }
    .txn-tag  { font-size: 11px; color: var(--accent4); margin-top: 2px; }
    .txn-note { font-size: 11px; color: var(--muted); margin-top: 1px; }
    .txn-cat-label { font-size: 12px; color: var(--text-secondary); }
    .txn-date { font-size: 12px; color: var(--muted); }
    .txn-amount {
      font-family: var(--font-display); font-size: 14px; font-weight: 700;
      &.income  { color: var(--green); }
      &.expense { color: var(--red); }
    }
    .txn-actions { display: flex; gap: 4px; justify-content: flex-end; }
  `]
})
export class TransactionsComponent {
  expenseService = inject(ExpenseService);
  toastService   = inject(ToastService);

  // FIX: These must be signals so computed() can track them as reactive dependencies.
  // Plain class properties are invisible to Angular's signal graph — changes via
  // [(ngModel)] would never trigger recomputation of filtered().
  search         = signal('');
  filterType     = signal('all');
  filterCategory = signal('all');
  sortBy         = signal('date-desc');

  modalOpen          = signal(false);
  editingTransaction = signal<Transaction | null>(null);

  categories = CATEGORIES;
  getCat = getCategoryById;

  filtered = computed(() => {
    let list = [...this.expenseService.transactions()];
    const s = this.search().toLowerCase();
    if (s) list = list.filter(t => t.name.toLowerCase().includes(s) || (t.tag ?? '').toLowerCase().includes(s));
    if (this.filterType() !== 'all') list = list.filter(t => t.type === this.filterType());
    if (this.filterCategory() !== 'all') list = list.filter(t => t.category === this.filterCategory());
    switch (this.sortBy()) {
      case 'date-desc':   return list.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      case 'date-asc':    return list.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      case 'amount-desc': return list.sort((a,b) => b.amount - a.amount);
      case 'amount-asc':  return list.sort((a,b) => a.amount - b.amount);
      default:            return list;
    }
  });

  openAddModal()                { this.editingTransaction.set(null); this.modalOpen.set(true); }
  openEditModal(t: Transaction) { this.editingTransaction.set(t);    this.modalOpen.set(true); }
  closeModal()                  { this.modalOpen.set(false); this.editingTransaction.set(null); }

  deleteTransaction(t: Transaction) {
    if (!confirm(`Delete "${t.name}"?`)) return;
    this.expenseService.deleteTransaction(t.id);
    this.toastService.success('Transaction deleted');
  }
}