const MealLog = require("../models/MealLog.model");
const { awardXP } = require("./gamification.controller");

const createMeal = async (req, res) => {
  try {
    const { mealType, items, notes } = req.body;

    if (!mealType || !items || items.length === 0) {
      return res.status(400).json({ message: "Meal type and at least one item are required" });
    }

    const meal = await MealLog.create({
      userId: req.user._id,
      mealType,
      items,
      notes,
    });

    await awardXP(req.user._id, "log_meal");

    res.status(201).json({ data: meal });
  } catch (error) {
    console.error("Error creating meal:", error);
    res.status(500).json({ message: "Server error" });
  }
};

const getMeals = async (req, res) => {
  try {
    const userId = req.params.userId || req.user._id;
    const { startDate, endDate } = req.query;

    const query = { userId };
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    } else {
      // Default: today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      query.date = { $gte: today, $lt: tomorrow };
    }

    const meals = await MealLog.find(query).sort({ date: -1 });
    res.json({ data: meals });
  } catch (error) {
    console.error("Error getting meals:", error);
    res.status(500).json({ message: "Server error" });
  }
};

const getDailySummary = async (req, res) => {
  try {
    const userId = req.user._id;
    const dateParam = req.query.date ? new Date(req.query.date) : new Date();
    const dayStart = new Date(dateParam.getFullYear(), dateParam.getMonth(), dateParam.getDate());
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const meals = await MealLog.find({
      userId,
      date: { $gte: dayStart, $lt: dayEnd },
    });

    const summary = {
      totalCalories: meals.reduce((s, m) => s + (m.totalCalories || 0), 0),
      totalProtein: meals.reduce((s, m) => s + (m.totalProtein || 0), 0),
      totalCarbs: meals.reduce((s, m) => s + (m.totalCarbs || 0), 0),
      totalFat: meals.reduce((s, m) => s + (m.totalFat || 0), 0),
      mealsLogged: {
        breakfast: meals.some((m) => m.mealType === "breakfast"),
        lunch: meals.some((m) => m.mealType === "lunch"),
        dinner: meals.some((m) => m.mealType === "dinner"),
        snack: meals.some((m) => m.mealType === "snack"),
      },
      mealCount: meals.length,
    };

    res.json({ data: summary });
  } catch (error) {
    console.error("Error getting daily summary:", error);
    res.status(500).json({ message: "Server error" });
  }
};

const getWeeklySummary = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);
    weekAgo.setHours(0, 0, 0, 0);

    const meals = await MealLog.find({
      userId,
      date: { $gte: weekAgo },
    });

    const dailyTotals = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekAgo);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().split("T")[0];
      dailyTotals[key] = { calories: 0, protein: 0, carbs: 0, fat: 0, meals: 0 };
    }

    for (const meal of meals) {
      const key = meal.date.toISOString().split("T")[0];
      if (dailyTotals[key]) {
        dailyTotals[key].calories += meal.totalCalories || 0;
        dailyTotals[key].protein += meal.totalProtein || 0;
        dailyTotals[key].carbs += meal.totalCarbs || 0;
        dailyTotals[key].fat += meal.totalFat || 0;
        dailyTotals[key].meals += 1;
      }
    }

    const data = Object.entries(dailyTotals).map(([date, totals]) => ({
      date,
      ...totals,
    }));

    res.json({ data });
  } catch (error) {
    console.error("Error getting weekly summary:", error);
    res.status(500).json({ message: "Server error" });
  }
};

const deleteMeal = async (req, res) => {
  try {
    const meal = await MealLog.findById(req.params.id);
    if (!meal) return res.status(404).json({ message: "Meal not found" });
    if (meal.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    await meal.deleteOne();
    res.json({ message: "Meal deleted" });
  } catch (error) {
    console.error("Error deleting meal:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { createMeal, getMeals, getDailySummary, getWeeklySummary, deleteMeal };
