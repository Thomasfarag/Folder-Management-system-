const DailySaying = require("../models/dailySayingsModel.js");
const fs = require("fs");
const path = require("path");

const dailySayingsFolder = path.join(__dirname, "../../assets/dailySayings");
if (!fs.existsSync(dailySayingsFolder)) {
  fs.mkdirSync(dailySayingsFolder, { recursive: true });
}

const addDailySaying = async (req, res) => {
  try {
    const { text, publishDate } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "من فضلك ادخل الصوره" });
    }

    if (!text) {
      return res.status(400).json({ message: "من فضلك ادخل القول" });
    }

    // Convert absolute path to relative path (starting from assets/)
    const imagePath = path.relative(path.join(__dirname, "../../assets"), req.file.path).replace(/\\/g, "/");

    const newSaying = new DailySaying({
      text,
      image: imagePath, // Store only the relative path
      publishDate: publishDate || new Date().toISOString().split("T")[0], 
    });

    await newSaying.save();
    res.status(201).json({ message: "تمت اضافة القول بنجاح", data: newSaying });
  } catch (error) {
    console.error("Error adding daily saying:", error);
    res.status(500).json({ message: "خطا في اضافه القول", error: error.message });
  }
};

  const getAllDailySayings = async (req, res) => {
    try {
      const sayings = await DailySaying.find().sort({ createdAt: -1 }); 
      res.status(200).json({ message: "تم تجميع كل الاقوال اليوميه", data: sayings });
    } catch (error) {
      res.status(500).json({ message: "خطا!", error: error.message });
    }
  };
  
  const getAllDailySayingsPublishedTodayOrPreviously = async (req, res) => {
    try {
      const today = new Date().toISOString().split("T")[0]; 
  
      const sayings = await DailySaying.find({ publishDate: { $lte: today } }).sort({
        publishDate: -1,
      }); 
  
      res.status(200).json({
        message: "تم تجميع الاقوال اليوميه المؤخره",
        data: sayings,
      });
    } catch (error) {
      console.error("Error retrieving daily sayings:", error);
      res.status(500).json({ message: "خطا", error: error.message });
    }
  };
  const deleteDailySaying = async (req, res) => {
    try {
      const { id } = req.params;
  

      const saying = await DailySaying.findById(id);
      if (!saying) {
        return res.status(404).json({ message: "هذا القول غير موجود" });
      }
  
      if (saying.image) {
        fs.unlink(saying.image, (err) => {
          if (err) {
            console.error("خطا في مسح القول", err);
          }
        });
      }
  
      await DailySaying.findByIdAndDelete(id);
  
      res.status(200).json({ message: "تم حذف القول بنجاح" });
    } catch (error) {
      console.error("Error deleting daily saying:", error);
      res.status(500).json({ message: "خطا", error: error.message });
    }
  };
  
  
  module.exports = {
    addDailySaying,
    getAllDailySayings,
    getAllDailySayingsPublishedTodayOrPreviously,
    deleteDailySaying
  };