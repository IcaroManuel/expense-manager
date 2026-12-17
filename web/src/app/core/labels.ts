export const MONTHS_PT = [
  "Janeiro","Fevereiro","Março","Abril","Maio","Junho",
  "Julho","Agosto","Setembro","Outubro","Novembro","Dezembro",
] as const;

export const MONTH_SHORT_PT = [
  "Jan","Fev","Mar","Abr","Mai","Jun",
  "Jul","Ago","Set","Out","Nov","Dez",
] as const;

export const CATEGORY_TYPE_LABEL: Record<string, string> = {
  INCOME: "Entrada",
  EXPENSE: "Saída",
};

export const INCOME_TYPE_LABEL: Record<string, string> = {
  SALARY: "Salário",
  AWARD: "Prêmios",
  FOOD: "Alimentação",
  TRANSPORT: "Transporte",
  OTHER: "Outros",
};

export const EXPENSE_STATUS_LABEL: Record<string, string> = {
  PAID: "Paga",
  PENDING: "Pendente",
};
