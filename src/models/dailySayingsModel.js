const mongoose = require("mongoose");

const dailySayingSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
    },
    image: {
      type: String,
      required: true,
    },
    publishDate: {
      type: String, 
      required: true,
      default: () => new Date().toISOString().split("T")[0], 
    },
  },
  { timestamps: true }
);

const DailySaying = mongoose.model("DailySaying", dailySayingSchema);
module.exports = DailySaying;