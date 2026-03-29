const mongoose = require("mongoose");

const foodItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    calories: { type: Number, default: 0 },
    protein: { type: Number, default: 0 },
    carbs: { type: Number, default: 0 },
    fat: { type: Number, default: 0 },
  },
  { _id: false },
);

const mealLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: { type: Date, default: Date.now },
    mealType: {
      type: String,
      enum: ["breakfast", "lunch", "dinner", "snack"],
      required: true,
    },
    items: [foodItemSchema],
    totalCalories: Number,
    totalProtein: Number,
    totalCarbs: Number,
    totalFat: Number,
    notes: String,
  },
  { timestamps: true },
);

mealLogSchema.index({ userId: 1, date: -1 });

mealLogSchema.pre("save", function (next) {
  this.totalCalories = this.items.reduce((sum, i) => sum + (i.calories || 0), 0);
  this.totalProtein = this.items.reduce((sum, i) => sum + (i.protein || 0), 0);
  this.totalCarbs = this.items.reduce((sum, i) => sum + (i.carbs || 0), 0);
  this.totalFat = this.items.reduce((sum, i) => sum + (i.fat || 0), 0);
  next();
});

module.exports = mongoose.model("MealLog", mealLogSchema);
