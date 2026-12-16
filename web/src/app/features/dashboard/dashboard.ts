import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { DashboardStore } from './dashboard.store';
import { MonthSelector } from './month-selector';
import { Billings } from './billings';
import { Expenses } from './expenses';
import { SpendingChart } from './spending-chart';

@Component({
  selector: 'app-dashboard',
  imports: [MonthSelector, Billings, Expenses, SpendingChart],
  providers: [DashboardStore],
  templateUrl: './dashboard.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard implements OnInit {
  protected readonly store = inject(DashboardStore);

  ngOnInit() { void this.store.initialize(); }
}
