const express = require("express");
const router = express.Router();
const {
  addDailySaying,
  getAllDailySayings,
  getAllDailySayingsPublishedTodayOrPreviously,
  deleteDailySaying
} = require("../controllers/dailySayingController.js");
const upload = require("../utils/multerSettings.js");

router.post("/add", upload.single("image"), addDailySaying);
router.get("/", getAllDailySayings);
router.get("/recently", getAllDailySayingsPublishedTodayOrPreviously);
router.delete("/:id", deleteDailySaying);

module.exports = router;
