
import express from "express";
import { authenticate } from "../middleware/authenticate.js";

const router = express.Router();

// Protected route: return the authenticated user's information
router.get("/me", authenticate, (req, res) => {
  res.json({
    success: true,
    message: "Authenticated successfully.",
    data: {
      id: req.user.id,
      email: req.user.email,
      role: "user",
    },
  });
});

export default router;
