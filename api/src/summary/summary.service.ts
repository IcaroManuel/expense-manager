import { Injectable } from '@nestjs/common';
import { BillingsService } from '../billings/billings.service';
import { CategoriesService } from '../categories/categories.service';
import { reais } from '../common/money';
import {
  CategoryInfo,
  CommittedPercentageStrategy,
  FilteredSumStrategy,
  GroupByCategoryStrategy,
  GroupByTypeStrategy,
  MonetaryEntry,
  SumValueStrategy,
} from '../common/patterns/strategies';
import { ExpensesService } from '../expenses/expenses.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SummaryService {
  private readonly sumStrategy = new SumValueStrategy();
  private readonly sumPaidStrategy = new FilteredSumStrategy('PAID');
  private readonly sumPendingStrategy = new FilteredSumStrategy('PENDING');
  private readonly committedStrategy = new CommittedPercentageStrategy();
  private readonly groupByTypeStrategy = new GroupByTypeStrategy();
  private readonly groupByCategoryStrategy = new GroupByCategoryStrategy();

  constructor(
    private readonly billings: BillingsService,
    private readonly expenses: ExpensesService,
    private readonly categories: CategoriesService,
    private readonly prisma: PrismaService,
  ) {}

  async forMonth(userId: string, year: number, month: number) {
    const [billings, expenses, categories] = await this.prisma.$transaction(
      (db) =>
        Promise.all([
          this.billings.listForMonth(userId, year, month, db),
          this.expenses.listForMonth(userId, year, month, db),
          this.categories.list(userId, db),
        ]),
      { isolationLevel: 'RepeatableRead' },
    );
    return this.summarize(year, month, billings, expenses, categories).wire;
  }

  async forYear(userId: string, year: number) {
    const [billings, expenses, categories] = await this.prisma.$transaction(
      (db) =>
        Promise.all([
          this.billings.listForYear(userId, year, db),
          this.expenses.listForYear(userId, year, db),
          this.categories.list(userId, db),
        ]),
      { isolationLevel: 'RepeatableRead' },
    );

    const months = Array.from({ length: 12 }, (_, offset) =>
      this.summarize(
        year,
        offset + 1,
        billings[offset],
        expenses[offset],
        categories,
      ),
    );
    const income = months.reduce((total, month) => total + month.income, 0n);
    const spending = months.reduce(
      (total, month) => total + month.spending,
      0n,
    );
    const active = months.filter((month) => month.spending > 0n);
    const bestMonth =
      active.reduce<(typeof active)[number] | null>(
        (best, month) =>
          !best || month.spending < best.spending ? month : best,
        null,
      )?.wire.month ?? null;
    const worstMonth =
      active.reduce<(typeof active)[number] | null>(
        (worst, month) =>
          !worst || month.spending > worst.spending ? month : worst,
        null,
      )?.wire.month ?? null;
    const allExpenses = expenses.flat();

    return {
      year,
      months: months.map(({ wire }) => wire),
      totals: {
        totalIncome: reais(income),
        totalExpenses: reais(spending),
        balance: reais(income - spending),
        bestMonth,
        worstMonth,
      },
      expensesByType: this.groupByTypeStrategy.calculate(allExpenses),
      expensesByCategory: this.groupByCategoryStrategy.calculate(
        allExpenses,
        categories,
        true,
      ),
      incomeByCategory: this.groupByCategoryStrategy.calculate(
        billings.flat(),
        categories,
        true,
      ),
      topExpenseMonth: worstMonth,
    };
  }

  private summarize(
    year: number,
    month: number,
    billings: MonetaryEntry[],
    expenses: MonetaryEntry[],
    categories: CategoryInfo[],
  ) {
    const income = this.sumStrategy.calculate(billings);
    const spending = this.sumStrategy.calculate(expenses);
    return {
      income,
      spending,
      wire: {
        year,
        month,
        totalIncome: reais(income),
        totalExpenses: reais(spending),
        balance: reais(income - spending),
        totalPaid: reais(this.sumPaidStrategy.calculate(expenses)),
        totalPending: reais(this.sumPendingStrategy.calculate(expenses)),
        committedPercentage: this.committedStrategy.calculate(income, spending),
        expensesByType: this.groupByTypeStrategy.calculate(expenses),
        incomeByType: this.groupByTypeStrategy.calculate(billings),
        expensesByCategory: this.groupByCategoryStrategy.calculate(
          expenses,
          categories,
        ),
        incomeByCategory: this.groupByCategoryStrategy.calculate(
          billings,
          categories,
        ),
      },
    };
  }
}
