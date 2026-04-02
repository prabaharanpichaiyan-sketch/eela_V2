import { Router, type IRouter } from "express";
import { eq, and, desc, inArray } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { db, ordersTable, orderItemsTable, productsTable, productIngredientsTable, stockItemsTable, customersTable, paymentsTable } from "@workspace/db";
import {
  CreateOrderBody,
  GetOrderParams,
  GetOrderResponse,
  UpdateOrderStatusParams,
  UpdateOrderStatusBody,
  UpdateOrderStatusResponse,
  ListOrdersResponse,
  GetRecentOrdersResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getOrderWithDetails(orderId: number) {
  const [order] = await db.select({
    id: ordersTable.id,
    customerId: ordersTable.customerId,
    customerName: customersTable.name,
    totalAmount: ordersTable.totalAmount,
    costAmount: ordersTable.costAmount,
    status: ordersTable.status,
    notes: ordersTable.notes,
    deliveryDate: ordersTable.deliveryDate,
    userId: ordersTable.userId,
    createdAt: ordersTable.createdAt,
  }).from(ordersTable)
    .innerJoin(customersTable, eq(ordersTable.customerId, customersTable.id))
    .where(eq(ordersTable.id, orderId));

  if (!order) return null;

  const items = await db.select({
    productId: orderItemsTable.productId,
    productName: productsTable.name,
    quantity: orderItemsTable.quantity,
    unitPrice: orderItemsTable.unitPrice,
    totalPrice: orderItemsTable.totalPrice,
  }).from(orderItemsTable)
    .innerJoin(productsTable, eq(orderItemsTable.productId, productsTable.id))
    .where(eq(orderItemsTable.orderId, orderId));

  const paymentRows = await db.select({ total: sql<number>`COALESCE(SUM(${paymentsTable.amount}), 0)` }).from(paymentsTable).where(eq(paymentsTable.orderId, orderId));
  const paidAmount = Number(paymentRows[0]?.total ?? 0);

  return {
    ...order,
    items,
    profit: order.totalAmount - order.costAmount,
    paidAmount,
    pendingAmount: order.totalAmount - paidAmount,
  };
}

router.get("/orders", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const orders = await db.select({
    id: ordersTable.id,
    customerId: ordersTable.customerId,
    customerName: customersTable.name,
    totalAmount: ordersTable.totalAmount,
    costAmount: ordersTable.costAmount,
    status: ordersTable.status,
    notes: ordersTable.notes,
    deliveryDate: ordersTable.deliveryDate,
    userId: ordersTable.userId,
    createdAt: ordersTable.createdAt,
  }).from(ordersTable)
    .innerJoin(customersTable, eq(ordersTable.customerId, customersTable.id))
    .where(eq(ordersTable.userId, req.user.id))
    .orderBy(desc(ordersTable.createdAt));

  const orderIds = orders.map(o => o.id);
  let allItems: any[] = [];
  let allPayments: any[] = [];

  if (orderIds.length > 0) {
    allItems = await db.select({
      orderId: orderItemsTable.orderId,
      productId: orderItemsTable.productId,
      productName: productsTable.name,
      quantity: orderItemsTable.quantity,
      unitPrice: orderItemsTable.unitPrice,
      totalPrice: orderItemsTable.totalPrice,
    }).from(orderItemsTable)
      .innerJoin(productsTable, eq(orderItemsTable.productId, productsTable.id))
      .where(inArray(orderItemsTable.orderId, orderIds));

    allPayments = await db.select({
      orderId: paymentsTable.orderId,
      total: sql<number>`SUM(${paymentsTable.amount})`,
    }).from(paymentsTable)
      .where(inArray(paymentsTable.orderId, orderIds))
      .groupBy(paymentsTable.orderId);
  }

  const result = orders.map(o => {
    const items = allItems.filter(i => i.orderId === o.id).map(({ orderId, ...rest }: any) => rest);
    const paidRow = allPayments.find(p => p.orderId === o.id);
    const paidAmount = Number(paidRow?.total ?? 0);
    return {
      ...o,
      items,
      profit: o.totalAmount - o.costAmount,
      paidAmount,
      pendingAmount: o.totalAmount - paidAmount,
    };
  });

  res.json(ListOrdersResponse.parse(result));
});

router.post("/orders", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let totalAmount = 0;
  let costAmount = 0;
  const orderItems: Array<{ productId: number; quantity: number; unitPrice: number; totalPrice: number }> = [];

  for (const item of parsed.data.items) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
    if (!product) {
      res.status(400).json({ error: `Product ${item.productId} not found` });
      return;
    }

    const unitPrice = product.sellingPrice;
    const itemTotal = unitPrice * item.quantity;
    totalAmount += itemTotal;

    const ingredients = await db.select({
      stockItemId: productIngredientsTable.stockItemId,
      quantityNeeded: productIngredientsTable.quantityNeeded,
      costPerUnit: stockItemsTable.pricePerUnit,
    }).from(productIngredientsTable)
      .innerJoin(stockItemsTable, eq(productIngredientsTable.stockItemId, stockItemsTable.id))
      .where(eq(productIngredientsTable.productId, item.productId));

    let itemCost = 0;
    for (const ing of ingredients) {
      const totalNeeded = ing.quantityNeeded * item.quantity;
      itemCost += totalNeeded * ing.costPerUnit;

      await db.update(stockItemsTable).set({
        quantity: sql`${stockItemsTable.quantity} - ${totalNeeded}`,
      }).where(eq(stockItemsTable.id, ing.stockItemId));
    }
    costAmount += itemCost;

    orderItems.push({
      productId: item.productId,
      quantity: item.quantity,
      unitPrice,
      totalPrice: itemTotal,
    });
  }

  const [order] = await db.insert(ordersTable).values({
    customerId: parsed.data.customerId,
    totalAmount,
    costAmount,
    notes: parsed.data.notes ?? null,
    deliveryDate: parsed.data.deliveryDate ?? null,
    userId: req.user.id,
  }).returning();

  await db.insert(orderItemsTable).values(
    orderItems.map(item => ({
      orderId: order.id,
      ...item,
    }))
  );

  const result = await getOrderWithDetails(order.id);
  res.status(201).json(GetOrderResponse.parse(result));
});

router.get("/orders/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const result = await getOrderWithDetails(params.data.id);
  if (!result || result.userId !== req.user.id) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(GetOrderResponse.parse(result));
});

router.patch("/orders/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = UpdateOrderStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [order] = await db.update(ordersTable).set({ status: parsed.data.status }).where(
    and(eq(ordersTable.id, params.data.id), eq(ordersTable.userId, req.user.id))
  ).returning();
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  const result = await getOrderWithDetails(order.id);
  res.json(UpdateOrderStatusResponse.parse(result));
});

router.get("/dashboard/recent-orders", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const orders = await db.select({
    id: ordersTable.id,
    customerId: ordersTable.customerId,
    customerName: customersTable.name,
    totalAmount: ordersTable.totalAmount,
    costAmount: ordersTable.costAmount,
    status: ordersTable.status,
    notes: ordersTable.notes,
    deliveryDate: ordersTable.deliveryDate,
    userId: ordersTable.userId,
    createdAt: ordersTable.createdAt,
  }).from(ordersTable)
    .innerJoin(customersTable, eq(ordersTable.customerId, customersTable.id))
    .where(eq(ordersTable.userId, req.user.id))
    .orderBy(desc(ordersTable.createdAt))
    .limit(5);

  const orderIds = orders.map(o => o.id);
  let allItems: any[] = [];
  let allPayments: any[] = [];

  if (orderIds.length > 0) {
    allItems = await db.select({
      orderId: orderItemsTable.orderId,
      productId: orderItemsTable.productId,
      productName: productsTable.name,
      quantity: orderItemsTable.quantity,
      unitPrice: orderItemsTable.unitPrice,
      totalPrice: orderItemsTable.totalPrice,
    }).from(orderItemsTable)
      .innerJoin(productsTable, eq(orderItemsTable.productId, productsTable.id))
      .where(inArray(orderItemsTable.orderId, orderIds));

    allPayments = await db.select({
      orderId: paymentsTable.orderId,
      total: sql<number>`SUM(${paymentsTable.amount})`,
    }).from(paymentsTable)
      .where(inArray(paymentsTable.orderId, orderIds))
      .groupBy(paymentsTable.orderId);
  }

  const result = orders.map(o => {
    const items = allItems.filter(i => i.orderId === o.id).map(({ orderId, ...rest }: any) => rest);
    const paidRow = allPayments.find(p => p.orderId === o.id);
    const paidAmount = Number(paidRow?.total ?? 0);
    return {
      ...o,
      items,
      profit: o.totalAmount - o.costAmount,
      paidAmount,
      pendingAmount: o.totalAmount - paidAmount,
    };
  });

  res.json(GetRecentOrdersResponse.parse(result));
});

export default router;
