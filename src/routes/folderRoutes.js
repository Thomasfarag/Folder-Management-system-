const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const {
  createFolder,
  deleteFolder,
  getAllFolders,
  uploadFile,
  deleteFileById,
  addYoutubeLinkToFolder,
  getAllLinksInFile,
  deleteYoutubeLinkById,
  getFoldersAndFilesInFolder,
  searchFilesAndFolders
  // getImageByPath,
} = require("../controllers/folderController.js");

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folderName = req.body.folderName || "default"; 
    const folderPath = path.join(__dirname, "../../assets", folderName);

    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true }); 
    }
    cb(null, folderPath);
  },
  filename: (req, file, cb) => {
  
    cb(null, Date.now() + path.extname(file.originalname)); 
  },
});

const upload = multer({ storage });

// Routes
router.get("/all", getAllFolders);
router.post("/create", createFolder);
router.delete("/delete/:folderId", deleteFolder);
router.get("/files/", getFoldersAndFilesInFolder);
router.delete('/deleteFile/:fileId', deleteFileById);
router.post('/add-youtube-link/', addYoutubeLinkToFolder);
router.get('/getLinks/', getAllLinksInFile);
router.delete('/link/:videoId', deleteYoutubeLinkById);
router.get("/search", searchFilesAndFolders);
router.post('/upload/:folderId',uploadFile);
module.exports = router;