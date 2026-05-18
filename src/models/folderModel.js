const mongoose = require("mongoose");

const folderSchema = new mongoose.Schema({
  folderName: {
    type: String,
    required: true,
  },
  folderPath: {
    type: String,
    required: true,
  },
  folderType: {
    type: String,
    enum: ["folder", "pdf", "image", "video", "audio"],
    required: true,
  },
  files: [
    {
      fileName: {
        type: String,
        required: true,
      },
      filePath: {
        type: String,
        required: true,
      },
      fileType: {
        type: String,
        enum: ["folder", "pdf", "image", "video", "audio", "youtube", "text"],
        required: true,
      },
    },
  ],
  subfolders: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Folder",
    },
  ],
}, { timestamps: true });

const Folder = mongoose.model("Folder", folderSchema);
module.exports = Folder;
