import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExpenseService } from '../../core/services/expense.service';
import { ToastService } from '../../core/services/toast.service';
import { InrPipe } from '../../shared/pipes/inr.pipe';
import { BUDGET_CATEGORIES } from '../../core/models/categories.const';
import { Budget } from '../../core/models/transaction.model';

@Component({
  selector: 'app-budget',
  standalone: true,
  imports: [CommonModule, FormsModule, InrPipe],
  template: `
    <div class="budget-page fade-up">
      <div class="page-header">
        <div>
          <h1 class="page-title">Budget Limits</h1>
          <p class="page-subtitle">Set monthly spending limits per category</p>
        </div>
        <button class="btn btn-primary" (click)="save()">Save Budgets</button>
      </div>

      <div class="budget-layout">
        <!-- Settings panel -->
        <div class="panel">
          <div class="panel__header">
            <span class="panel__header-title">Monthly Limits</span>
            <span style="font-size:12px;color:var(--muted)">Leave blank for no limit</span>
          </div>
          <div class="panel__body">
            @for (cat of categories; track cat.id) {
              <div class="budget-row">
                <div class="budget-cat">
                  <div class="cat-icon" [style.background]="cat.color + '22'">{{ cat.emoji }}</div>
                  <span class="budget-cat-label">{{ cat.label }}</span>
                </div>
                <div class="budget-input-wrap">
                  <span class="budget-prefix">₹</span>
                  <input type="number" class="budget-input"
                         [ngModel]="getLimit(cat.id)"
                         (ngModelChange)="setLimit(cat.id, $event)"
                         placeholder="No limit" min="0" />
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Status overview -->
        <div class="panel">
          <div class="panel__header">
            <span class="panel__header-title">Current Month Status</span>
          </div>
          <div class="panel__body">
            @if (expenseService.budgetStatuses().length === 0) {
              <div class="empty-state">
                <div class="emoji">💡</div>
                <p>Set limits to track progress</p>
              </div>
            } @else {
              @for (b of expenseService.budgetStatuses(); track b.category.id) {
                <div class="status-item">
                  <div class="status-header">
                    <span>{{ b.category.emoji }} {{ b.category.label }}</span>
                    <span class="status-badge"
                          [class.over]="b.isOver"
                          [class.warn]="b.isWarning"
                          [class.ok]="!b.isOver && !b.isWarning">
                      {{ b.isOver ? '🔴 Over budget' : b.isWarning ? '🟡 Near limit' : '🟢 On track' }}
                    </span>
                  </div>
                  <div class="status-nums">
                    <span [class.text-red]="b.isOver">{{ b.spent | inr }} spent</span>
                    <span style="color:var(--muted)"> of {{ b.limit | inr }} ({{ b.pct | number:'1.0-0' }}%)</span>
                  </div>
                  <div class="prog-track" style="margin-top:8px">
                    <div class="prog-fill"
                         [style.width.%]="b.pct"
                         [style.background]="b.isOver ? 'var(--red)' : b.isWarning ? 'var(--yellow)' : b.category.color">
                    </div>
                  </div>
                </div>
              }
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header { display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px; }
    .page-title  { font-size:28px; }
    .page-subtitle { color:var(--muted);font-size:13px;margin-top:4px; }

    .budget-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; max-width: 900px; }

    .budget-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 14px 0; border-bottom: 1px solid var(--border);
      gap: 16px;
      &:last-child { border-bottom: none; }
    }
    .budget-cat { display: flex; align-items: center; gap: 12px; }
    .budget-cat-label { font-size: 13px; }
    .budget-input-wrap { display: flex; align-items: center; gap: 0; position: relative; }
    .budget-prefix {
      position: absolute; left: 12px; color: var(--muted); font-size: 13px; z-index: 1; pointer-events: none;
    }
    .budget-input {
      width: 130px; padding-left: 28px !important;
      text-align: right;
    }

    .status-item { margin-bottom: 18px; &:last-child { margin-bottom: 0; } }
    .status-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; font-size: 13px; }
    .status-badge {
      font-size: 11px; padding: 3px 9px; border-radius: 20px;
      &.over { background: var(--accent2-dim); color: var(--red); }
      &.warn { background: var(--accent3-dim); color: var(--yellow); }
      &.ok   { background: rgba(0,200,150,0.1); color: var(--green); }
    }
    .status-nums { font-size: 12px; color: var(--text-secondary); }
    .prog-track { height: 5px; background: var(--border); border-radius: 3px; overflow: hidden; }
    .prog-fill  { height: 100%; border-radius: 3px; transition: width .6s cubic-bezier(.4,0,.2,1); }
  `]
})
export class BudgetComponent implements OnInit {
  expenseService = inject(ExpenseService);
  toastService   = inject(ToastService);

  categories = BUDGET_CATEGORIES;
  limits: Record<string, number | null> = {};

  ngOnInit() {
    this.categories.forEach(cat => {
      const l = this.expenseService.getBudgetLimit(cat.id);
      this.limits[cat.id] = l || null;
    });
  }

  getLimit(catId: string): number | null { return this.limits[catId] ?? null; }
  setLimit(catId: string, val: number)   { this.limits[catId] = val > 0 ? val : null; }

  save() {
    const budgets: Budget[] = this.categories
      .filter(cat => (this.limits[cat.id] ?? 0) > 0)
      .map(cat => ({ categoryId: cat.id, limit: Number(this.limits[cat.id]) }));
    this.expenseService.saveBudgets(budgets);
    this.toastService.success('Budgets saved ✓');
  }
}
