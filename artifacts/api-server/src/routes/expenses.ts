import { Router, type IRouter } from "express";
import { eq, and, gte, lte } from "drizzle-orm";
import { db, expensesTable } from "@workspace/db";
import {
  CreateExpenseBody,
  ListExpensesQueryParams,
  ListExpensesResponse,
  UpdateExpenseParams,
  UpdateExpenseBody,
  UpdateExpenseResponse,
  DeleteExpenseParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/expenses", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const queryParsed = ListExpensesQueryParams.safeParse(req.query);
  const filters = queryParsed.success ? queryParsed.data : {};

  const conditions = [eq(expensesTable.userId, req.user.id)];
  if (filters.startDate) {
    conditions.push(gte(expensesTable.date, filters.startDate));
  }
  if (filters.endDate) {
    conditions.push(lte(expensesTable.date, filters.endDate));
  }
  if (filters.category) {
    conditions.push(eq(expensesTable.category, filters.category));
  }

  const items = await db.select().from(expensesTable).where(and(...conditions)).orderBy(expensesTable.date);
  res.json(ListExpensesResponse.parse(items));
});

router.post("/expenses", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = CreateExpenseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [expense] = await db.insert(expensesTable).values({
    ...parsed.data,
    userId: req.user.id,
  }).returning();

  res.status(201).json(UpdateExpenseResponse.parse(expense));
});

router.patch("/expenses/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = UpdateExpenseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateExpenseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [expense] = await db.update(expensesTable).set(parsed.data).where(
    and(eq(expensesTable.id, params.data.id), eq(expensesTable.userId, req.user.id))
  ).returning();
  if (!expense) {
    res.status(404).json({ error: "Expense not found" });
    return;
  }
  res.json(UpdateExpenseResponse.parse(expense));
});

router.delete("/expenses/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = DeleteExpenseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [expense] = await db.delete(expensesTable).where(
    and(eq(expensesTable.id, params.data.id), eq(expensesTable.userId, req.user.id))
  ).returning();
  if (!expense) {
    res.status(404).json({ error: "Expense not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
