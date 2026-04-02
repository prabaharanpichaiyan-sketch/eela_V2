import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, categoriesTable } from "@workspace/db";

const DEFAULT_CATEGORIES = ["Ingredients", "Packaging", "Transport", "Utilities", "Other"];

const router: IRouter = Router();

router.get("/categories", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  let items = await db.select().from(categoriesTable).where(eq(categoriesTable.userId, req.user.id)).orderBy(categoriesTable.id);
  if (items.length === 0) {
    const inserted = await db.insert(categoriesTable).values(
      DEFAULT_CATEGORIES.map(name => ({ name, userId: req.user.id }))
    ).returning();
    items = inserted;
  }
  res.json(items);
});

router.post("/categories", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const { name } = req.body;
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    res.status(400).json({ error: "Name is required" });
    return;
  }
  const [category] = await db.insert(categoriesTable).values({
    name: name.trim(),
    userId: req.user.id,
  }).returning();
  res.status(201).json(category);
});

router.patch("/categories/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const { name } = req.body;
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    res.status(400).json({ error: "Name is required" });
    return;
  }
  const [category] = await db.update(categoriesTable).set({ name: name.trim() }).where(
    and(eq(categoriesTable.id, id), eq(categoriesTable.userId, req.user.id))
  ).returning();
  if (!category) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  res.json(category);
});

router.delete("/categories/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [category] = await db.delete(categoriesTable).where(
    and(eq(categoriesTable.id, id), eq(categoriesTable.userId, req.user.id))
  ).returning();
  if (!category) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
