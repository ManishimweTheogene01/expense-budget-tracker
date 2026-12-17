
import express from "express";
import { authenticate } from "../middleware/authenticate.js";
import { getMonthlyAnalytics } from "../controllers/analyticsController.js";

const router = express.Router();

router.use(authenticate);

router.get("/monthly", getMonthlyAnalytics);

export default router;
