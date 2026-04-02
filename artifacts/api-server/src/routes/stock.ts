import { Router, type IRouter } from "express";
import { eq, and, lte } from "drizzle-orm";
import { db, stockItemsTable, expensesTable } from "@workspace/db";
import {
  CreateStockItemBody,
  GetStockItemParams,
  GetStockItemResponse,
  UpdateStockItemParams,
  UpdateStockItemBody,
  UpdateStockItemResponse,
  DeleteStockItemParams,
  ListStockItemsResponse,
  GetLowStockItemsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function calculatePricePerUnit(purchasePrice: number, quantity: number, packSize?: number | null, packCount?: number | null): number {
  const totalQuantity = packSize && packCount ? packSize * packCount : quantity;
  return totalQuantity > 0 ? purchasePrice / totalQuantity : 0;
}

router.get("/stock", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const items = await db.select().from(stockItemsTable).where(eq(stockItemsTable.userId, req.user.id)).orderBy(stockItemsTable.name);
  res.json(ListStockItemsResponse.parse(items));
});

router.post("/stock", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = CreateStockItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { packSize, packCount, ...rest } = parsed.data;
  const pricePerUnit = calculatePricePerUnit(rest.purchasePrice, rest.quantity, packSize, packCount);

  const result = await db.transaction(async (tx) => {
    const [item] = await tx.insert(stockItemsTable).values({
      ...rest,
      packSize: packSize ?? null,
      packCount: packCount ?? null,
      pricePerUnit,
      minThreshold: parsed.data.minThreshold ?? 0,
      userId: req.user.id,
    }).returning();

    if (rest.purchasePrice > 0) {
      await tx.insert(expensesTable).values({
        name: `Stock: ${rest.name}`,
        amount: rest.purchasePrice,
        date: new Date().toISOString().split("T")[0],
        category: "Ingredients",
        notes: `Auto-created from stock purchase`,
        userId: req.user.id,
      });
    }

    return item;
  });

  res.status(201).json(GetStockItemResponse.parse(result));
});

router.get("/stock/low", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const items = await db.select().from(stockItemsTable).where(
    and(
      eq(stockItemsTable.userId, req.user.id),
      lte(stockItemsTable.quantity, stockItemsTable.minThreshold)
    )
  );
  res.json(GetLowStockItemsResponse.parse(items));
});

router.get("/stock/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = GetStockItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.select().from(stockItemsTable).where(
    and(eq(stockItemsTable.id, params.data.id), eq(stockItemsTable.userId, req.user.id))
  );
  if (!item) {
    res.status(404).json({ error: "Stock item not found" });
    return;
  }
  res.json(GetStockItemResponse.parse(item));
});

router.patch("/stock/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = UpdateStockItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateStockItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(stockItemsTable).where(
    and(eq(stockItemsTable.id, params.data.id), eq(stockItemsTable.userId, req.user.id))
  );
  if (!existing) {
    res.status(404).json({ error: "Stock item not found" });
    return;
  }

  const mergedPrice = parsed.data.purchasePrice ?? existing.purchasePrice;
  const mergedQuantity = parsed.data.quantity ?? existing.quantity;
  const mergedPackSize = parsed.data.packSize ?? existing.packSize;
  const mergedPackCount = parsed.data.packCount ?? existing.packCount;
  const pricePerUnit = calculatePricePerUnit(mergedPrice, mergedQuantity, mergedPackSize, mergedPackCount);

  const [item] = await db.update(stockItemsTable).set({
    ...parsed.data,
    pricePerUnit,
  }).where(eq(stockItemsTable.id, params.data.id)).returning();

  res.json(UpdateStockItemResponse.parse(item));
});

router.delete("/stock/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = DeleteStockItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(stockItemsTable).where(
    and(eq(stockItemsTable.id, params.data.id), eq(stockItemsTable.userId, req.user.id))
  ).returning();
  if (!item) {
    res.status(404).json({ error: "Stock item not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
