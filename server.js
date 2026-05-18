const express = require('express');
const mongoose = require('mongoose');
const folderRoutes = require('./src/routes/folderRoutes.js');
const videoRoutes = require('./src/routes/videoRoutes.js');
const dailySayingRoutes = require('./src/routes/dailySayingRoutes.js')
const cors = require('cors');
const path = require("path");
const app = express();
const fs = require("fs-extra");

const port = 4000;


app.use(express.json());
app.use(cors());

mongoose.connect('mongodb://localhost:27017/folderManager', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((error) => {
    console.error('Error connecting to MongoDB:', error);
  });

app.use('/api/videos', videoRoutes);
app.use('/api/v1/folders', folderRoutes);
app.use("/api/daily-sayings", dailySayingRoutes);
app.get("/api/v1/folders/media/*", (req, res) => {
  const filePath = req.params[0]; 
  const imagePath = path.join(__dirname, "/assets/", filePath); 

  if (!fs.existsSync(imagePath)) {
      return res.status(404).json({ message: "الملف غير موجود." });
  }

  res.sendFile(imagePath);
});
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
