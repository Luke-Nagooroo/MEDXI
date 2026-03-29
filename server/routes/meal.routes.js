const express = require("express");
const router = express.Router();
const mealController = require("../controllers/meal.controller");
const { authenticate } = require("../middleware/auth.middleware");

router.use(authenticate);

router.post("/", mealController.createMeal);
router.get("/", mealController.getMeals);
router.get("/summary", mealController.getDailySummary);
router.get("/weekly", mealController.getWeeklySummary);
router.get("/user/:userId", mealController.getMeals);
router.delete("/:id", mealController.deleteMeal);

module.exports = router;
