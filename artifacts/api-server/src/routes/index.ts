import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import stockRouter from "./stock";
import expensesRouter from "./expenses";
import productsRouter from "./products";
import customersRouter from "./customers";
import ordersRouter from "./orders";
import paymentsRouter from "./payments";
import dashboardRouter from "./dashboard";
import categoriesRouter from "./categories";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(stockRouter);
router.use(expensesRouter);
router.use(productsRouter);
router.use(customersRouter);
router.use(ordersRouter);
router.use(paymentsRouter);
router.use(dashboardRouter);
router.use(categoriesRouter);
router.use(storageRouter);

export default router;
