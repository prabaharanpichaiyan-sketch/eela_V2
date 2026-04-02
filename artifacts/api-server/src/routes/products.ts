import { Router, type IRouter } from "express";
import { eq, and, inArray } from "drizzle-orm";
import { db, productsTable, productIngredientsTable, stockItemsTable } from "@workspace/db";
import {
  CreateProductBody,
  GetProductParams,
  GetProductResponse,
  UpdateProductParams,
  UpdateProductBody,
  UpdateProductResponse,
  DeleteProductParams,
  ListProductsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getProductWithIngredients(productId: number) {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
  if (!product) return null;

  const ingredients = await db.select({
    stockItemId: productIngredientsTable.stockItemId,
    quantityNeeded: productIngredientsTable.quantityNeeded,
    stockItemName: stockItemsTable.name,
    unit: stockItemsTable.unit,
    costPerUnit: stockItemsTable.pricePerUnit,
  }).from(productIngredientsTable)
    .innerJoin(stockItemsTable, eq(productIngredientsTable.stockItemId, stockItemsTable.id))
    .where(eq(productIngredientsTable.productId, productId));

  const costPrice = ingredients.reduce((sum, ing) => sum + (ing.quantityNeeded * ing.costPerUnit), 0);

  return {
    ...product,
    costPrice,
    ingredients,
  };
}

router.get("/products", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const products = await db.select().from(productsTable).where(eq(productsTable.userId, req.user.id)).orderBy(productsTable.name);

  const productIds = products.map(p => p.id);
  let allIngredients: any[] = [];
  if (productIds.length > 0) {
    allIngredients = await db.select({
      productId: productIngredientsTable.productId,
      stockItemId: productIngredientsTable.stockItemId,
      quantityNeeded: productIngredientsTable.quantityNeeded,
      stockItemName: stockItemsTable.name,
      unit: stockItemsTable.unit,
      costPerUnit: stockItemsTable.pricePerUnit,
    }).from(productIngredientsTable)
      .innerJoin(stockItemsTable, eq(productIngredientsTable.stockItemId, stockItemsTable.id))
      .where(inArray(productIngredientsTable.productId, productIds));
  }

  const result = products.map(p => {
    const ings = allIngredients.filter(i => i.productId === p.id);
    const costPrice = ings.reduce((sum: number, i: any) => sum + (i.quantityNeeded * i.costPerUnit), 0);
    return {
      ...p,
      costPrice,
      ingredients: ings.map(({ productId, ...rest }: any) => rest),
    };
  });

  res.json(ListProductsResponse.parse(result));
});

router.post("/products", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { ingredients, ...productData } = parsed.data;

  const [product] = await db.insert(productsTable).values({
    ...productData,
    userId: req.user.id,
  }).returning();

  if (ingredients && ingredients.length > 0) {
    await db.insert(productIngredientsTable).values(
      ingredients.map(ing => ({
        productId: product.id,
        stockItemId: ing.stockItemId,
        quantityNeeded: ing.quantityNeeded,
      }))
    );
  }

  const result = await getProductWithIngredients(product.id);
  res.status(201).json(GetProductResponse.parse(result));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const result = await getProductWithIngredients(params.data.id);
  if (!result) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(GetProductResponse.parse(result));
});

router.patch("/products/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { ingredients, ...productData } = parsed.data;

  const updateData: any = {};
  if (productData.name !== undefined) updateData.name = productData.name;
  if (productData.imageUrl !== undefined) updateData.imageUrl = productData.imageUrl;
  if (productData.sellingPrice !== undefined) updateData.sellingPrice = productData.sellingPrice;

  if (Object.keys(updateData).length > 0) {
    const [updated] = await db.update(productsTable).set(updateData).where(
      and(eq(productsTable.id, params.data.id), eq(productsTable.userId, req.user.id))
    ).returning();
    if (!updated) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
  }

  if (ingredients) {
    await db.delete(productIngredientsTable).where(eq(productIngredientsTable.productId, params.data.id));
    if (ingredients.length > 0) {
      await db.insert(productIngredientsTable).values(
        ingredients.map(ing => ({
          productId: params.data.id,
          stockItemId: ing.stockItemId,
          quantityNeeded: ing.quantityNeeded,
        }))
      );
    }
  }

  const result = await getProductWithIngredients(params.data.id);
  res.json(UpdateProductResponse.parse(result));
});

router.delete("/products/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [product] = await db.delete(productsTable).where(
    and(eq(productsTable.id, params.data.id), eq(productsTable.userId, req.user.id))
  ).returning();
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
