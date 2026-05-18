const mongoose = require("mongoose");
const Folder = require("./folderModel.js"); 

const videoSchema = new mongoose.Schema(
  {
    youtubeLink: {
      type: String,
      required: true, 
      unique: false,
    },
    folderPath: {
      type: String,  
      required: true,
    },
  },
  { timestamps: true }
);

videoSchema.pre("findOne", async function(next) {
  const video = await this.populate("folder");
  if (video && video.folder) {
    video.folderPath = video.folder.folderPath;
  }
  next();
});

const Video = mongoose.model("Video", videoSchema);
module.exports = Video;
