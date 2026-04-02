import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { db, paymentsTable, ordersTable, customersTable } from "@workspace/db";
import {
  CreatePaymentBody,
  ListPaymentsQueryParams,
  ListPaymentsResponse,
  GetDuePaymentsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/payments", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const queryParsed = ListPaymentsQueryParams.safeParse(req.query);

  const payments = await db.select({
    id: paymentsTable.id,
    orderId: paymentsTable.orderId,
    customerName: customersTable.name,
    amount: paymentsTable.amount,
    paymentDate: paymentsTable.paymentDate,
    paymentMethod: paymentsTable.paymentMethod,
    notes: paymentsTable.notes,
    userId: paymentsTable.userId,
    createdAt: paymentsTable.createdAt,
  }).from(paymentsTable)
    .innerJoin(ordersTable, eq(paymentsTable.orderId, ordersTable.id))
    .innerJoin(customersTable, eq(ordersTable.customerId, customersTable.id))
    .where(eq(paymentsTable.userId, req.user.id))
    .orderBy(paymentsTable.paymentDate);

  res.json(ListPaymentsResponse.parse(payments));
});

router.post("/payments", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = CreatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db.select().from(ordersTable).where(
    and(eq(ordersTable.id, parsed.data.orderId), eq(ordersTable.userId, req.user.id))
  );
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const [payment] = await db.insert(paymentsTable).values({
    ...parsed.data,
    userId: req.user.id,
  }).returning();

  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, order.customerId));

  res.status(201).json({
    ...payment,
    customerName: customer?.name ?? null,
  });
});

router.get("/payments/due", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const orders = await db.select({
    orderId: ordersTable.id,
    customerName: customersTable.name,
    totalAmount: ordersTable.totalAmount,
    orderDate: ordersTable.createdAt,
  }).from(ordersTable)
    .innerJoin(customersTable, eq(ordersTable.customerId, customersTable.id))
    .where(eq(ordersTable.userId, req.user.id));

  const result = [];
  for (const order of orders) {
    const paymentRows = await db.select({ total: sql<number>`COALESCE(SUM(${paymentsTable.amount}), 0)` }).from(paymentsTable).where(eq(paymentsTable.orderId, order.orderId));
    const paidAmount = Number(paymentRows[0]?.total ?? 0);
    const pendingAmount = order.totalAmount - paidAmount;
    if (pendingAmount > 0) {
      result.push({
        orderId: order.orderId,
        customerName: order.customerName,
        totalAmount: order.totalAmount,
        paidAmount,
        pendingAmount,
        orderDate: order.orderDate,
      });
    }
  }

  res.json(GetDuePaymentsResponse.parse(result));
});

export default router;
