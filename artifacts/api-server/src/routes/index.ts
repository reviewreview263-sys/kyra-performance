import { Router, type IRouter } from "express";
import healthRouter from "./health";
import perfRouter from "./perf";
import adminRouter from "./admin";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(perfRouter);
router.use("/admin", adminRouter);

export default router;
