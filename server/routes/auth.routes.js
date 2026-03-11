const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/auth.middleware");

// Public routes
router.post("/register", authController.register);
router.post("/login", authController.login);
router.get("/google", authController.getGoogleAuthUrl);
router.get("/google/callback", authController.handleGoogleCallback);
router.post("/refresh", authController.refreshAccessToken);
router.get("/verify-email/:token", authController.verifyEmail);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password/:token", authController.resetPassword);

// Protected routes
router.post("/logout", authenticate, authController.logout);
router.post("/set-password", authenticate, authController.setPassword);
router.patch("/preferences", authenticate, authController.updatePreferences);
router.get("/me", authenticate, authController.getCurrentUser);
router.get("/providers", authenticate, authController.getProviders);

module.exports = router;
