import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import complaintRouter from "./complaints";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(complaintRouter);

export default router;
