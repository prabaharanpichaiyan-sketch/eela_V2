import { Router, type IRouter } from "express";
import { eq, and, gte, lte } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { db, ordersTable, expensesTable, stockItemsTable, customersTable, paymentsTable } from "@workspace/db";
import {
  GetDashboardSummaryResponse,
  GetDashboardSummaryQueryParams,
  GetSalesExpensesChartQueryParams,
  GetSalesExpensesChartResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseDate(s: string | undefined): Date | undefined {
  if (!s || !DATE_REGEX.test(s)) return undefined;
  const d = new Date(s);
  if (isNaN(d.getTime())) return undefined;
  return d;
}

function buildDateFilters(from: string | undefined, to: string | undefined, dateCol: any) {
  const filters: any[] = [];
  const fromDate = parseDate(from);
  const toDate = parseDate(to);
  if (fromDate) filters.push(gte(dateCol, fromDate));
  if (toDate) filters.push(lte(dateCol, new Date(toDate.getTime() + 86400000 - 1)));
  return filters;
}

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const qp = GetDashboardSummaryQueryParams.safeParse(req.query);
  const from = qp.success ? qp.data.from : undefined;
  const to = qp.success ? qp.data.to : undefined;

  const orderDateFilters = buildDateFilters(from, to, ordersTable.createdAt);
  const expenseDateFilters = buildDateFilters(from, to, expensesTable.date);

  const salesResult = await db.select({
    total: sql<number>`COALESCE(SUM(${ordersTable.totalAmount}), 0)`,
    totalMargin: sql<number>`COALESCE(SUM(${ordersTable.totalAmount} - ${ordersTable.costAmount}), 0)`,
  }).from(ordersTable).where(and(eq(ordersTable.userId, req.user.id), ...orderDateFilters));
  const totalSales = Number(salesResult[0]?.total ?? 0);
  const totalMargin = Number(salesResult[0]?.totalMargin ?? 0);

  const expensesResult = await db.select({ total: sql<number>`COALESCE(SUM(${expensesTable.amount}), 0)` }).from(expensesTable).where(and(eq(expensesTable.userId, req.user.id), ...expenseDateFilters));
  const totalExpenses = Number(expensesResult[0]?.total ?? 0);

  const orderCount = await db.select({ count: sql<number>`COUNT(*)` }).from(ordersTable).where(and(eq(ordersTable.userId, req.user.id), ...orderDateFilters));
  const totalOrders = Number(orderCount[0]?.count ?? 0);

  const customerCount = await db.select({ count: sql<number>`COUNT(*)` }).from(customersTable).where(eq(customersTable.userId, req.user.id));
  const totalCustomers = Number(customerCount[0]?.count ?? 0);

  const lowStockResult = await db.select({ count: sql<number>`COUNT(*)` }).from(stockItemsTable).where(
    and(
      eq(stockItemsTable.userId, req.user.id),
      lte(stockItemsTable.quantity, stockItemsTable.minThreshold)
    )
  );
  const lowStockCount = Number(lowStockResult[0]?.count ?? 0);

  const allOrders = await db.select({ id: ordersTable.id, totalAmount: ordersTable.totalAmount }).from(ordersTable).where(and(eq(ordersTable.userId, req.user.id), ...orderDateFilters));
  let pendingPayments = 0;
  for (const order of allOrders) {
    const paymentRows = await db.select({ total: sql<number>`COALESCE(SUM(${paymentsTable.amount}), 0)` }).from(paymentsTable).where(eq(paymentsTable.orderId, order.id));
    const paidAmount = Number(paymentRows[0]?.total ?? 0);
    if (paidAmount < order.totalAmount) {
      pendingPayments += (order.totalAmount - paidAmount);
    }
  }

  res.json(GetDashboardSummaryResponse.parse({
    totalSales,
    totalExpenses,
    profit: totalMargin,
    pendingPayments,
    lowStockCount,
    totalOrders,
    totalCustomers,
  }));
});

router.get("/dashboard/sales-expenses", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const queryParsed = GetSalesExpensesChartQueryParams.safeParse(req.query);
  const period = queryParsed.success ? (queryParsed.data.period || "monthly") : "monthly";
  const from = queryParsed.success ? queryParsed.data.from : undefined;
  const to = queryParsed.success ? queryParsed.data.to : undefined;

  let dateFormat: string;
  switch (period) {
    case "daily":
      dateFormat = "YYYY-MM-DD";
      break;
    case "weekly":
      dateFormat = "IYYY-\"W\"IW";
      break;
    case "monthly":
    default:
      dateFormat = "YYYY-MM";
      break;
  }

  const salesData = await db.execute(sql`
    SELECT TO_CHAR(created_at, ${sql.raw(`'${dateFormat}'`)}) as label,
           COALESCE(SUM(total_amount), 0) as sales
    FROM orders
    WHERE user_id = ${req.user.id} ${parseDate(from) ? sql`AND created_at >= ${parseDate(from)!}` : sql``} ${parseDate(to) ? sql`AND created_at <= ${new Date(parseDate(to)!.getTime() + 86400000 - 1)}` : sql``}
    GROUP BY label
    ORDER BY label
  `);

  const expenseData = await db.execute(sql`
    SELECT TO_CHAR(date::timestamp, ${sql.raw(`'${dateFormat}'`)}) as label,
           COALESCE(SUM(amount), 0) as expenses
    FROM expenses
    WHERE user_id = ${req.user.id} ${parseDate(from) ? sql`AND date::timestamp >= ${parseDate(from)!}` : sql``} ${parseDate(to) ? sql`AND date::timestamp <= ${new Date(parseDate(to)!.getTime() + 86400000 - 1)}` : sql``}
    GROUP BY label
    ORDER BY label
  `);

  const labels = new Set<string>();
  const salesMap = new Map<string, number>();
  const expenseMap = new Map<string, number>();

  for (const row of salesData.rows as any[]) {
    labels.add(row.label);
    salesMap.set(row.label, Number(row.sales));
  }
  for (const row of expenseData.rows as any[]) {
    labels.add(row.label);
    expenseMap.set(row.label, Number(row.expenses));
  }

  const sortedLabels = [...labels].sort();
  const result = sortedLabels.map(label => ({
    label,
    sales: salesMap.get(label) ?? 0,
    expenses: expenseMap.get(label) ?? 0,
  }));

  res.json(GetSalesExpensesChartResponse.parse(result));
});

export default router;
