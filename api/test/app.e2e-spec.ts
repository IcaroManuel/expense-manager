import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomBytes } from 'node:crypto';
import request, { type Test as HttpTest } from 'supertest';
import { AuthService } from '../src/auth/auth.service';
import { configureHttp } from '../src/http';
import { PrismaService } from '../src/prisma/prisma.service';
import { isolatedDb } from './isolated-db';

jest.mock('pg', () => {
  const pg = jest.requireActual<typeof import('pg')>('pg');
  class EmbeddedPool extends pg.Pool {
    constructor(config?: import('pg').PoolConfig) {
      // The embedded socket shares a PostgreSQL session between its clients.
      super({ ...config, max: 1 });
    }
  }
  return { ...pg, Pool: EmbeddedPool };
});

jest.setTimeout(60_000);

describe('API do Dividão', () => {
  let app: INestApplication;
  let database: Awaited<ReturnType<typeof isolatedDb>>;
  let prisma: PrismaService;
  let auth: AuthService;
  let token: string;
  let otherToken: string;
  let userId: string;
  let income: string;
  let spending: string;
  const previousDatabaseUrl = process.env.DATABASE_URL;
  const previousJwtSecret = process.env.JWT_SECRET;
  const password = 'Senha-de-teste-24';
  const billings = '/api/billings';
  const expenses = '/api/expenses';
  const categories = '/api/categories';
  const summary = '/api/summary';
  const authPath = '/api/auth';

  const http = () => request(app.getHttpServer());
  const asUser = (test: HttpTest, credential = token) =>
    test.set('Authorization', 'Bearer ' + credential);
  const month = (path: string, year: number, month: number) =>
    path + '?year=' + year + '&month=' + month;
  const expense = (year: number, month: number, fields = {}) =>
    asUser(http().post(expenses)).send({
      categoryId: spending,
      value: 12.34,
      date: `${year}-${String(month).padStart(2, '0')}-15`,
      year,
      month,
      ...fields,
    });
  const billing = (year: number, month: number, fields = {}) =>
    asUser(http().post(billings)).send({
      categoryId: income,
      value: 100.25,
      year,
      month,
      ...fields,
    });
  const read = async (path: string, year: number, period: number) =>
    (await asUser(http().get(month(path, year, period))).expect(200)).body as {
      id: string;
      value: number;
      date: string | null;
      status: string;
      recurrenceGroupId: string | null;
      created_at: string;
    }[];

  beforeAll(async () => {
    database = await isolatedDb();
    process.env.DATABASE_URL = database.url;
    process.env.JWT_SECRET = randomBytes(32).toString('hex');
    const { AppModule } =
      jest.requireActual<typeof import('../src/app.module')>(
        '../src/app.module',
      );
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureHttp(app);
    await app.init();
    prisma = app.get(PrismaService);
    auth = app.get(AuthService);

    const owner = await auth.registerUser(
      'owner@example.test',
      'Pessoa',
      password,
    );
    const other = await auth.registerUser(
      'other@example.test',
      'Outra pessoa',
      password,
    );
    userId = owner.id;
    token = auth.signToken(owner);
    otherToken = auth.signToken(other);
    income = (
      await asUser(http().post(categories))
        .send({ name: 'Salário', type: 'INCOME' })
        .expect(201)
    ).body.id;
    spending = (
      await asUser(http().post(categories))
        .send({ name: 'Moradia', type: 'EXPENSE' })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    try {
      if (app) await app.close();
    } finally {
      if (database) await database.close();
      if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previousDatabaseUrl;
      if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = previousJwtSecret;
    }
  });

  it('atende a rota pública e exige autenticação nas rotas financeiras', async () => {
    await http().get('/').expect(200, { message: 'Dividão API' });
    await http().get(categories).expect(401);
  });

  it('valida credenciais, autentica por cookie e limpa a sessão no logout', async () => {
    await http()
      .post(authPath + '/register')
      .send({ email: 'inválido', name: 'Pessoa', password })
      .expect(400);
    await http()
      .post(authPath + '/register')
      .send({ email: ' OWNER@example.test ', name: 'Pessoa', password })
      .expect(409);
    await http()
      .post(authPath + '/login')
      .send({ email: 10, password })
      .expect(400);
    await http()
      .post(authPath + '/login')
      .send({ email: 'owner@example.test', password: 'incorreta' })
      .expect(401);
    const browser = request.agent(app.getHttpServer());
    await browser
      .post(authPath + '/login')
      .send({ email: ' OWNER@EXAMPLE.TEST ', password })
      .expect(200);
    await browser.get(authPath + '/me').expect(200, {
      id: userId,
      email: 'owner@example.test',
      name: 'Pessoa',
      picture: null,
    });
    await browser.post(authPath + '/logout').expect(200);
    await browser.get(authPath + '/me').expect(401);
  });

  it('aceita o link de primeiro acesso uma vez e emite uma sessão normal', async () => {
    const email = 'legacy-auth@example.test';
    const legacy = await prisma.user.create({
      data: { email, name: 'Legado' },
    });
    const link = await auth.issueFirstAccess(email);
    await asUser(http().get(categories), link).expect(401);
    await http()
      .post(authPath + '/set-initial-password')
      .send({ token: link, password })
      .expect(200)
      .expect(({ body }) =>
        expect(body).toMatchObject({
          id: legacy.id,
          token: expect.any(String),
        }),
      );
    await http()
      .post(authPath + '/set-initial-password')
      .send({ token: link, password })
      .expect(401);
    await http()
      .post(authPath + '/login')
      .send({ email, password })
      .expect(200);
  });

  it('normaliza nomes de categorias e preserva as restrições de tipo e vínculo', async () => {
    await asUser(http().post(categories))
      .send({ name: ' Moradia ', type: 'EXPENSE' })
      .expect(400);
    await asUser(http().post(categories))
      .send({ name: '  ', type: 'EXPENSE' })
      .expect(400);
    await asUser(http().post(categories))
      .send({ name: 'Inválida', type: 'INVALID' })
      .expect(400);
    const cat = (
      await asUser(http().post(categories))
        .send({ name: '  Transporte  ', type: 'EXPENSE' })
        .expect(201)
    ).body;
    expect(cat.name).toBe('Transporte');
    await asUser(http().patch(categories + '/' + cat.id))
      .send({ name: ' Moradia ' })
      .expect(400);
    await expense(2030, 1, { categoryId: cat.id }).expect(201);
    await asUser(http().patch(categories + '/' + cat.id))
      .send({ type: 'INCOME' })
      .expect(400);
    await asUser(http().delete(categories + '/' + cat.id)).expect(400);
  });

  it('valida a categoria pela conta e pelo tipo esperado', async () => {
    const foreign = (
      await asUser(http().post(categories), otherToken)
        .send({ name: 'Privada', type: 'INCOME' })
        .expect(201)
    ).body.id;
    await billing(2030, 1, { categoryId: foreign }).expect(400);
    await billing(2030, 1, { categoryId: spending }).expect(400);
    await expense(2030, 1, { categoryId: income }).expect(400);
    await asUser(http().get(categories), otherToken)
      .expect(200)
      .expect(({ body }) =>
        expect(body).not.toEqual(
          expect.arrayContaining([expect.objectContaining({ id: income })]),
        ),
      );
  });

  it('mantém o cifrão nas entradas e permite editar o ícone das saídas com lançamentos', async () => {
    const { body: incoming } = await asUser(http().post(categories))
      .send({ name: 'Receita de teste', type: 'INCOME', icon: 'Gift' })
      .expect(201);
    expect(incoming.icon).toBe('DollarSign');

    await prisma.category.update({
      where: { id: incoming.id },
      data: { icon: 'Gift' },
    });
    const { body: catalog } = await asUser(http().get(categories)).expect(200);
    expect(catalog).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: incoming.id, icon: 'DollarSign' }),
      ]),
    );
    const { body: reeditedIncome } = await asUser(
      http().patch(categories + '/' + incoming.id),
    )
      .send({ icon: 'CreditCard' })
      .expect(200);
    expect(reeditedIncome.icon).toBe('DollarSign');

    const { body: outgoing } = await asUser(http().post(categories))
      .send({
        name: 'Esporte de teste',
        type: 'EXPENSE',
        icon: 'Dumbbell',
        color: '#8B5CF6',
      })
      .expect(201);
    expect(outgoing.icon).toBe('Dumbbell');
    await expense(2036, 1, { categoryId: outgoing.id }).expect(201);
    const { body: updated } = await asUser(
      http().patch(categories + '/' + outgoing.id),
    )
      .send({ icon: 'Bus' })
      .expect(200);
    expect(updated).toMatchObject({
      name: outgoing.name,
      icon: 'Bus',
      color: '#8B5CF6',
    });
  });

  it('usa a cor atual da categoria nos lançamentos e nos resumos do período', async () => {
    await asUser(http().post(categories))
      .send({ name: 'Cor inválida', type: 'EXPENSE', color: '#abc' })
      .expect(400);
    const { body: expenseCategory } = await asUser(http().post(categories))
      .send({ name: 'Cursos', type: 'EXPENSE', color: '#8b5cf6' })
      .expect(201);
    expect(expenseCategory.color).toBe('#8B5CF6');
    const { body: incomeCategory } = await asUser(http().post(categories))
      .send({ name: 'Bônus', type: 'INCOME' })
      .expect(201);
    expect(incomeCategory.color).toBe('#3B82F6');

    const { body: created } = await expense(2035, 1, {
      categoryId: expenseCategory.id,
      color: '#FFFFFF',
      endYear: 2035,
      endMonth: 2,
    }).expect(201);
    expect(created).toMatchObject({ color: '#8B5CF6', status: 'PENDING' });
    await billing(2035, 1, { categoryId: incomeCategory.id }).expect(201);

    const expenseCategoryPath = categories + '/' + expenseCategory.id;
    await asUser(http().patch(expenseCategoryPath), otherToken)
      .send({ color: '#000000' })
      .expect(404);
    await asUser(http().patch(expenseCategoryPath))
      .send({ color: null })
      .expect(400);
    await asUser(http().patch(expenseCategoryPath))
      .send({ color: '#ec4899' })
      .expect(200);
    await asUser(http().patch(categories + '/' + incomeCategory.id))
      .send({ color: '#14B8A6' })
      .expect(200);

    const expenseBucket = {
      categoryId: expenseCategory.id,
      categoryName: 'Cursos',
      color: '#EC4899',
      value: 12.34,
    };
    const incomeBucket = {
      categoryId: incomeCategory.id,
      categoryName: 'Bônus',
      color: '#14B8A6',
      value: 100.25,
    };
    expect(await read(expenses, 2035, 1)).toEqual([
      expect.objectContaining({
        id: created.id,
        color: '#EC4899',
        value: 12.34,
      }),
    ]);
    const monthly = await asUser(http().get(month(summary, 2035, 1))).expect(
      200,
    );
    expect(monthly.body).toMatchObject({
      totalExpenses: 12.34,
      totalIncome: 100.25,
      expensesByCategory: [expenseBucket],
      incomeByCategory: [incomeBucket],
    });
    const annual = await asUser(
      http().get(summary + '/annual?year=2035'),
    ).expect(200);
    expect(annual.body).toMatchObject({
      expensesByCategory: [{ ...expenseBucket, value: 24.68 }],
      incomeByCategory: [incomeBucket],
    });
  });

  it.each([0, -1.01, 10.005, 100000000, 'texto', null])(
    'rejeita o valor monetário inválido %p',
    async (value) => {
      await billing(2030, 1, { value }).expect(400);
      await expense(2030, 1, { value }).expect(400);
    },
  );

  it.each([
    { month: 13 },
    { year: undefined },
    { date: undefined },
    { date: null },
    { date: '' },
    { date: '2030-02-30' },
    { date: 'inválida' },
    { status: 'INVALID' },
    { endMonth: 1 },
    { endYear: 2030, endMonth: 13 },
  ])('rejeita dados inválidos de despesa %p', async (payload) => {
    await expense(2030, 1, payload).expect(400);
  });

  it('retorna erro de cliente para consultas e escopos inválidos', async () => {
    await asUser(http().get(month(summary, 2030, 13))).expect(400);
    await asUser(http().get(summary + '/annual?year=0')).expect(400);
    const item = (await expense(2030, 2).expect(201)).body;
    await asUser(
      http().delete(
        month(expenses + '/' + item.id, 2030, 2) + '&scope=unknown',
      ),
    ).expect(400);
    expect(await read(expenses, 2030, 2)).toEqual([
      expect.objectContaining({ id: item.id }),
    ]);
  });

  it('protege a exclusão e a edição quando a referência não corresponde à fatura', async () => {
    const entry = (await billing(2030, 3).expect(201)).body;
    const exit = (await expense(2030, 3).expect(201)).body;
    await asUser(
      http().delete(month(billings + '/' + entry.id, 2030, 4)),
    ).expect(404);
    await asUser(
      http().delete(month(expenses + '/' + exit.id, 2030, 4)),
    ).expect(404);
    await asUser(http().patch(month(expenses + '/' + exit.id, 2030, 4)))
      .send({ value: 1 })
      .expect(404);
    expect(await read(billings, 2030, 3)).toEqual([
      expect.objectContaining({ id: entry.id }),
    ]);
    expect(await read(expenses, 2030, 3)).toEqual([
      expect.objectContaining({ id: exit.id }),
    ]);
  });

  it('converte a entrada entre avulsa e recorrente, com exceções mensais', async () => {
    const entry = (await billing(2030, 5).expect(201)).body;
    await asUser(http().patch(month(billings + '/' + entry.id, 2030, 5)))
      .send({ recurring: true })
      .expect(200);
    expect(await read(billings, 2030, 4)).toEqual([]);
    expect(await read(billings, 2030, 6)).toEqual([
      expect.objectContaining({ id: entry.id }),
    ]);
    await asUser(
      http().delete(month(billings + '/' + entry.id, 2030, 6)),
    ).expect(204);
    expect(await read(billings, 2030, 6)).toEqual([]);
    await asUser(http().patch(month(billings + '/' + entry.id, 2030, 7)))
      .send({ recurring: false })
      .expect(200);
    expect(await read(billings, 2030, 7)).toEqual([
      expect.objectContaining({ id: entry.id }),
    ]);
    expect(await read(billings, 2030, 8)).toEqual([]);
  });

  it('cadastra a saída e todas as parcelas como pendentes, mesmo com status pago no pedido', async () => {
    const { body } = await expense(2034, 1, {
      status: 'PAID',
      endYear: 2034,
      endMonth: 2,
    }).expect(201);
    expect(body.status).toBe('PENDING');
    expect(await read(expenses, 2034, 1)).toEqual([
      expect.objectContaining({ id: body.id, status: 'PENDING' }),
    ]);
    expect(await read(expenses, 2034, 2)).toEqual([
      expect.objectContaining({
        recurrenceGroupId: body.recurrenceGroupId,
        status: 'PENDING',
      }),
    ]);
  });

  it('reabre a despesa paga sem liberar a edição do valor na mesma operação', async () => {
    const item = (await expense(2030, 8).expect(201)).body;
    const path = month(expenses + '/' + item.id, 2030, 8);
    await asUser(http().patch(path)).send({ status: 'PAID' }).expect(200);
    await asUser(http().patch(path))
      .send({ status: 'PENDING', value: 1 })
      .expect(400);
    await asUser(http().patch(path)).send({ status: 'PENDING' }).expect(200);
    expect(await read(expenses, 2030, 8)).toEqual([
      expect.objectContaining({ status: 'PENDING', value: 12.34 }),
    ]);
  });

  it('move uma despesa avulsa para o mês da nova data e mantém os metadados de criação', async () => {
    const item = (await expense(2030, 9, { date: '2030-09-15' }).expect(201))
      .body;
    await asUser(http().patch(month(expenses + '/' + item.id, 2030, 9)))
      .send({ date: '2030-10-09' })
      .expect(200);
    expect(await read(expenses, 2030, 9)).toEqual([]);
    expect(await read(expenses, 2030, 10)).toEqual([
      expect.objectContaining({ id: item.id, created_at: item.created_at }),
    ]);
  });

  it('preserva o vencimento de despesas novas e permite editar despesas legadas sem data', async () => {
    const item = (await expense(2030, 11).expect(201)).body;
    expect(item.dueDateRequired).toBe(true);
    await asUser(http().patch(month(expenses + '/' + item.id, 2030, 11)))
      .send({ date: null })
      .expect(400);

    const legacy = await prisma.expense.create({
      data: {
        userId,
        categoryId: spending,
        status: 'PENDING',
        value: '50.25',
        year: 2030,
        month: 12,
        createdAt: new Date('2026-12-15T12:00:00Z'),
      },
    });
    await asUser(http().patch(month(expenses + '/' + legacy.id, 2030, 12)))
      .send({ value: 51.25, date: null })
      .expect(200)
      .expect(({ body }) =>
        expect(body).toMatchObject({
          date: null,
          dueDateRequired: false,
          value: 51.25,
        }),
      );
  });

  it('expande e encurta a série sem recriar uma ocorrência excluída ou remover uma parcela paga', async () => {
    const item = (
      await expense(2031, 1, {
        date: '2031-01-31',
        endYear: 2031,
        endMonth: 3,
      }).expect(201)
    ).body;
    const [february] = await read(expenses, 2031, 2);
    expect(february.date).toBe('2031-02-28T00:00:00.000Z');
    await asUser(
      http().delete(month(expenses + '/' + february.id, 2031, 2)),
    ).expect(204);
    const path = month(expenses + '/' + item.id, 2031, 1);
    await asUser(http().patch(path))
      .send({ endYear: 2031, endMonth: 4 })
      .expect(200);
    expect(await read(expenses, 2031, 2)).toEqual([]);
    const [april] = await read(expenses, 2031, 4);
    expect(april.recurrenceGroupId).toBe(item.recurrenceGroupId);
    expect(april.date).toBe('2031-04-30T00:00:00.000Z');
    const aprilPath = month(expenses + '/' + april.id, 2031, 4);
    await asUser(http().patch(aprilPath)).send({ status: 'PAID' }).expect(200);
    await asUser(http().patch(path))
      .send({ endYear: 2031, endMonth: 3 })
      .expect(400);
    await asUser(http().patch(aprilPath))
      .send({ status: 'PENDING' })
      .expect(200);
    await asUser(http().patch(path))
      .send({ endYear: 2031, endMonth: 3 })
      .expect(200);
    expect(await read(expenses, 2031, 4)).toEqual([]);
  });

  it('edita uma ocorrência de uma despesa legada e mantém as demais parcelas', async () => {
    const legacy = await prisma.expense.create({
      data: {
        userId,
        categoryId: spending,
        status: 'PENDING',
        value: '50.25',
        recurring: true,
        startYear: 2032,
        startMonth: 1,
        endYear: 2032,
        endMonth: 3,
      },
    });
    await asUser(http().patch(month(expenses + '/' + legacy.id, 2032, 2)))
      .send({ status: 'PAID' })
      .expect(200);
    const february = await read(expenses, 2032, 2);
    expect(february).toEqual([
      expect.objectContaining({ status: 'PAID', recurrenceGroupId: legacy.id }),
    ]);
    expect(await read(expenses, 2032, 3)).toEqual([
      expect.objectContaining({ id: legacy.id, status: 'PENDING' }),
    ]);
    await asUser(
      http().delete(month(expenses + '/' + february[0].id, 2032, 2)),
    ).expect(204);
    expect(await read(expenses, 2032, 2)).toEqual([]);
  });

  it('soma os centavos e conserva a exceção de uma entrada recorrente no resumo anual', async () => {
    const recurring = (
      await billing(2033, 11, { recurring: true, value: 0.1 }).expect(201)
    ).body;
    await billing(2033, 12, { value: 0.2 }).expect(201);
    const expenseId = (await expense(2033, 12, { value: 0.31 }).expect(201))
      .body.id;
    await asUser(http().patch(month(expenses + '/' + expenseId, 2033, 12)))
      .send({ status: 'PAID' })
      .expect(200);
    await asUser(
      http().delete(month(billings + '/' + recurring.id, 2033, 12)),
    ).expect(204);
    await asUser(http().get(summary + '/annual?year=2033'))
      .expect(200)
      .expect(({ body }) => {
        expect(body.months).toHaveLength(12);
        expect(body.totals).toMatchObject({
          totalIncome: 0.3,
          totalExpenses: 0.31,
          balance: -0.01,
          worstMonth: 12,
        });
        expect(body.months[11]).toMatchObject({
          totalIncome: 0.2,
          totalPaid: 0.31,
          totalPending: 0,
          balance: -0.11,
        });
      });
  });
});
