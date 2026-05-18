const multer = require('multer');
const fs = require('fs');
const path = require('path');

const ensureFolderExists = (folderPath) => {
  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folderName = req.body.folderName || "dailySayings"; 
    const folderPath = path.join(__dirname, "../../assets", folderName);

    ensureFolderExists(folderPath);
    cb(null, folderPath);
  },
  filename: (req, file, cb) => {
    const customFileName = req.body.fileName || file.originalname; 
    const extension = path.extname(file.originalname); 
    const newFileName = `${customFileName}${extension}`; 
    cb(null, newFileName); 
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    console.log("Detected MIME type:", file.mimetype); // Debugging
    const allowedMimeTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "audio/mpeg",
      "audio/mp3",
      "audio/wav",
      "audio/x-wav",
      "audio/ogg",
      "text/plain", 
      "application/zpl", 
      "application/octet-stream",
    ];
    
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type: ${file.mimetype}`), false);
    }
  }
  
});

module.exports = upload;