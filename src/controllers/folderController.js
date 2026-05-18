const fs = require("fs-extra");
const Folder = require("../models/folderModel.js");
const path = require("path");
const multer = require("multer");
const upload = require("../utils/multerSettings.js");
const Video = require("../models/videoModel.js");
const DailySaying = require("../models/dailySayingsModel.js");


const baseFolder = "assets"
const getFullPath = (...paths) => path.join(baseFolder, ...paths);
const createFolder = async (req, res) => {
    const { folderName, folderType, folderPath } = req.body;

  if (!folderName || !folderType || !folderPath) {
    return res
    .status(400)
    .json({ message: "يرجى تقديم جميع البيانات المطلوبة." });
}

const fullFolderPath = getFullPath(folderPath, folderName);
  try {
    if (await fs.pathExists(fullFolderPath)) {
      return res.status(400).json({ message: "المجلد موجود بالفعل!" });
    }

    const parentFolderPath = path.dirname(fullFolderPath);
    if (!(await fs.pathExists(parentFolderPath))) {
      return res
        .status(404)
        .json({ message: "مسار المجلد الرئيسي غير موجود!" });
      }

    const newFolder = new Folder({
      folderName,
      folderType,
      folderPath: fullFolderPath,
      files: [], 
    });


    await newFolder.save();

    await fs.ensureDir(fullFolderPath);

    res.status(201).json({
      message: "تم إنشاء المجلد بنجاح!",
      // folder: newFolder,
    });
  } catch (error) {
    if (newFolder && (await Folder.exists({ _id: newFolder._id }))) {
      await Folder.findByIdAndDelete(newFolder._id);
    }

    res
      .status(500)
      .json({ message: "حدث خطأ أثناء إنشاء المجلد!", error: error.message });
    }
};




const uploadFile = async (req, res) => {
  try {
    upload.single("file")(req, res, async (err) => {
      if (err) {
        return res
          .status(500)
          .json({ message: "حدث خطأ أثناء تحميل الملف", error: err.message });
      }

      const { folderId } = req.params;

      if (!folderId) {
        return res.status(400).json({ message: "معرف المجلد مطلوب" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "لم يتم تحميل أي ملف" });
      }

      const folder = await Folder.findById(folderId);

      if (!folder) {
        return res
          .status(404)
          .json({ message: "لم يتم العثور على المجلد في قاعدة البيانات!" });
      }

      // Ensure folderPath is relative to baseFolder
      const folderPath = folder.folderPath.replace(`${baseFolder}${path.sep}`, "");
      const uploadedFile = req.file;
      const originalFileName = uploadedFile.originalname;

      // Construct the correct destination path
      const destinationPath = path.join(baseFolder, folderPath);
      const filePath = path.join(destinationPath, originalFileName);

      // Ensure the destination directory exists
      if (!fs.existsSync(destinationPath)) {
        fs.mkdirSync(destinationPath, { recursive: true });
      }

      // Move the file to the correct location
      fs.renameSync(uploadedFile.path, filePath);

      const mimeToFileType = {
        "application/pdf": "pdf",
        "image/jpeg": "image",
        "image/png": "image",
        "video/mp4": "video",
        "audio/mpeg": "audio",
        "text/plain": "text",
      };
      const fileType = mimeToFileType[uploadedFile.mimetype] || "text";
      const newFile = {
        fileName: originalFileName,
        filePath: filePath,
        fileType: fileType,
      };
      folder.files.push(newFile);
      await folder.save();
      res.status(201).json({
        message: "تم تحميل الملف وحفظه بنجاح",
      });
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "حدث خطأ أثناء تحميل الملف", error: error.message });
  }
};
const deleteFolder = async (req, res) => {
  const { folderId } = req.params; 

  if (!folderId) {
    return res
      .status(400)
      .json({ message: "يرجى تقديم معرف المجلد." });
  }

  try {

    const folder = await Folder.findById(folderId);
    console.log(folder);
    

    if (!folder) {
      return res
        .status(404)
        .json({ message: "لم يتم العثور على المجلد في قاعدة البيانات!" });
    }

    if (!(await fs.pathExists(folder.folderPath))) {
      return res
        .status(404)
        .json({ message: "لم يتم العثور على المجلد في النظام!" });
    }
    await Folder.deleteOne({ _id: folderId });
    await fs.remove(folder.folderPath);

    res
      .status(200)
      .json({ message: "تم حذف المجلد ومحتوياته بنجاح!" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "حدث خطأ أثناء حذف المجلد!", error: error.message });
  }
};
const getAllFolders = async (req, res) => {
  try {
    const folders = await Folder.find();

    if (folders.length === 0) {
      return res.status(404).json({ message: "لم يتم العثور على أي مجلدات." });
    }

    res.status(200).json({
      message: "تم جلب المجلدات بنجاح!",
      folders,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "حدث خطأ أثناء جلب المجلدات!", error: error.message });
    }
};
const getFoldersAndFilesInFolder = async (req, res) => {
  try {
    const { folderPath } = req.body;

    // Validate folderPath
    if (!folderPath) {
      return res.status(400).json({ message: "يرجى تقديم مسار مجلد صالح." });
    }

    // Find the folder by its path
    const folder = await Folder.findOne({ folderPath: getFullPath(folderPath) }).populate("subfolders");
    if (!folder) {
      return res.status(404).json({ message: "لم يتم العثور على المجلد!" });
    }

    // Read the contents of the folder
    const folderContents = await fs.readdir(folder.folderPath);

    const files = [];
    const subfolders = [];

    // Iterate through folder contents
    for (const item of folderContents) {
      const itemPath = path.join(folder.folderPath, item);
      const stats = await fs.stat(itemPath);

      if (stats.isDirectory()) {
        // If it's a directory, find the corresponding subfolder
        const subfolder = await Folder.findOne({ folderPath: itemPath });
        if (subfolder) {
          subfolders.push({
            id: subfolder._id,
            path: itemPath,
            name: item,
            type: "folder",
          });
        }
      } else {
        // If it's a file, find the corresponding file in the folder
        const file = folder.files.find((f) => f.filePath === itemPath);
        if (file) {
          files.push({
            id: file._id,
            path: itemPath,
            name: item,
            type: "file",
          });
        }
      }
    }

    // Fetch YouTube links associated with the folder path
    const youtubeLinks = await Video.find({ folderPath: folder.folderPath }).select('youtubeLink').select('id');
console.log(youtubeLinks);

    // Structure the response
    const response = {
      folderId: folder._id,
      folderName: folder.folderName,
      folderPath: folder.folderPath,
      folderType: folder.folderType,
      contents: [
        ...files.map((file) => ({ ...file, type: "file" })),
        ...subfolders.map((subfolder) => ({ ...subfolder, type: "folder" })),
        ...youtubeLinks.map((link) => ({
          id: link.id,
          name: link.youtubeLink,
          type: "youtubeLink",
        })),
      ],
    };

    res.status(200).json(response);
  } catch (error) {
    console.error("Error in getFoldersAndFilesInFolder:", error);
    res.status(500).json({ message: "حدث خطأ أثناء جلب محتويات المجلد!", error: error.message });
  }
};

const deleteFileById = async (req, res) => {
  const { fileId } = req.params; 

  if (!fileId) {
    return res.status(400).json({ message: "يرجى تقديم معرف الملف." });
  }

  try {
    const folder = await Folder.findOne({ "files._id": fileId });

    if (!folder) {
      return res.status(404).json({ message: "لم يتم العثور على الملف في أي مجلد!" });
    }

    const fileIndex = folder.files.findIndex(
      (file) => file._id.toString() === fileId
    );

    if (fileIndex === -1) {
      return res.status(404).json({ message: "لم يتم العثور على الملف في المجلد!" });
    }

    const filePath = folder.files[fileIndex].filePath;

    folder.files.splice(fileIndex, 1);
    await folder.save(); 

    await fs.remove(filePath);

    res.status(200).json({
      message: "تم حذف الملف بنجاح!",
      fileId,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "حدث خطأ أثناء حذف الملف", error: error.message });
    }
};
const addYoutubeLinkToFolder = async (req, res) => {
  try {
    const { youtubeLink, folderPath } = req.body;

    // Validate input
    if (!folderPath || !youtubeLink) {
      return res.status(400).json({
        message: "يرجى تقديم كل من مسار المجلد ورابط اليوتيوب.",
      });
    }
    const fullFolderPath = (getFullPath(folderPath));
    await fs.mkdir(fullFolderPath, { recursive: true });

    const newVideo = await Video.create({
      youtubeLink,
      folderPath: fullFolderPath,
    });

    // Define the path for the JSON file to store YouTube links
    const jsonFilePath = path.join(fullFolderPath, "youtubeLinks.json");

    // Read existing data from the JSON file (if it exists)
    let existingData = [];
    try {
      const fileContent = await fs.readFile(jsonFilePath, "utf8");
      existingData = JSON.parse(fileContent);
    } catch (error) {
      // If the file doesn't exist, ignore the error
      if (error.code !== "ENOENT") throw error;
    }

    // Add the new video link to the existing data
    existingData.push({
      id: newVideo._id,
      youtubeLink: newVideo.youtubeLink,
    });

    // Write the updated data back to the JSON file
    await fs.writeFile(jsonFilePath, JSON.stringify(existingData, null, 2));

    // Respond with success
    res.status(201).json({
      message: "تمت العملية بنجاح",
      video: newVideo, // Optionally include the created video object in the response
    });
  } catch (error) {
    console.error("حدث خطأ أثناء حفظ رابط اليوتيوب:", error);
    res.status(500).json({
      message: "حدث خطأ أثناء حفظ رابط اليوتيوب!",
      error: error.message,
    });
  }
};
const getAllLinksInFile = async (req, res) => {
  const { folderPath } = req.body;

  // Validate input
  if (!folderPath) {
    return res.status(400).json({ message: "يرجى تقديم مسار المجلد." });
  }

  try {
    // Construct the full folder path relative to the baseFolder
    const fullFolderPath = getFullPath(folderPath);

    // Fetch YouTube links from the database (Video model)
    const dbLinks = await Video.find({ folderPath: fullFolderPath }).select("youtubeLink _id");

    // Fetch YouTube links from the filesystem (youtubeLinks.json)
    const jsonFilePath = path.join(fullFolderPath, "youtubeLinks.json");
    let fileLinks = [];

    if (fs.existsSync(jsonFilePath)) {
      const fileContent = fs.readFileSync(jsonFilePath, { encoding: "utf-8" });
      fileLinks = JSON.parse(fileContent);
    }

    // Create a map of YouTube links to their IDs from the database
    const dbLinkMap = new Map(dbLinks.map((link) => [link.youtubeLink, link._id.toString()]));

    // Create a map of YouTube links to their IDs from the filesystem
    const fileLinkMap = new Map(fileLinks.map((link) => [link.youtubeLink, link.id]));

    // Find links that exist in both the database and the filesystem
    const commonLinks = [];
    for (const [link, id] of dbLinkMap) {
      if (fileLinkMap.has(link)) {
        commonLinks.push({
          id: id, // Use the ID from the database (or filesystem if preferred)
          youtubeLink: link,
        });
      }
    }

    // Check if any common links were found
    if (commonLinks.length === 0) {
      return res.status(404).json({ message: "⚠️ لم يتم العثور على روابط يوتيوب مشتركة." });
    }

    // Respond with the common links and their IDs
    res.status(200).json({
      message: "تمت العملية بنجاح",
      data: commonLinks,
      folderPath: fullFolderPath,
    });
  } catch (error) {
    console.error("حدث خطأ أثناء جلب روابط اليوتيوب:", error);
    res.status(500).json({
      message: "حدث خطأ أثناء جلب روابط اليوتيوب!",
      error: error.message,
    });
  }
};
const deleteYoutubeLinkById = async (req, res) => {
  try {
    const { videoId } = req.params;

    // Check if videoId is provided
    if (!videoId) {
      return res.status(400).json({ message: "يرجى تقديم معرف الفيديو." });
    }

    // Find and delete the video from the database
    const video = await Video.findByIdAndDelete(videoId);
    if (!video) {
      return res.status(404).json({ message: "لم يتم العثور على الفيديو في قاعدة البيانات!" });
    }

    // Get the folder path from the video object
    const folderPath = video.folderPath;
    if (!folderPath) {
      return res.status(400).json({ message: "مسار الفيديو غير موجود!" });
    }

    // Construct the full path to the JSON file
    const jsonFilePath = path.join(folderPath, "youtubeLinks.json");
    console.log("JSON File Path:", jsonFilePath); // Debugging: Log the file path

    // Check if the JSON file exists
    const fileExists = fs.existsSync(jsonFilePath);
    console.log("File Exists:", fileExists); // Debugging: Log file existence

    if (!fileExists) {
      return res.status(404).json({ message: "ملف youtubeLinks.json غير موجود!" });
    }

    // Read and parse the JSON file
    let linksData;
    try {
      const fileContent = fs.readFileSync(jsonFilePath, "utf-8");
      console.log("File Content:", fileContent); // Debugging: Log file content
      linksData = JSON.parse(fileContent);
    } catch (error) {
      console.error("Error reading or parsing JSON file:", error); // Debugging: Log parsing errors
      return res.status(500).json({ message: "خطأ في قراءة أو تحليل ملف youtubeLinks.json!" });
    }

    // Ensure linksData is an array
    if (!Array.isArray(linksData)) {
      console.error("Links data is not an array:", linksData); // Debugging: Log if data is invalid
      return res.status(500).json({ message: "بيانات الروابط غير صالحة!" });
    }

    // Filter out the deleted video link
    const updatedLinks = linksData.filter((link) => link.id !== videoId);

    // Write the updated data back to the JSON file
    try {
      fs.writeFileSync(jsonFilePath, JSON.stringify(updatedLinks, null, 2));
      console.log("File updated successfully."); // Debugging: Log success
    } catch (error) {
      console.error("Error writing to JSON file:", error); // Debugging: Log write errors
      return res.status(500).json({ message: "حدث خطأ أثناء تحديث ملف youtubeLinks.json!" });
    }

    // Return success response
    res.status(200).json({
      message: "تم حذف رابط اليوتيوب بنجاح!",
      videoId,
    });
  } catch (error) {
    console.error("Error in deleteYoutubeLinkById:", error); // Debugging: Log general errors
    res.status(500).json({ message: "حدث خطأ أثناء حذف رابط اليوتيوب!", error: error.message });
  }
};


const searchFilesAndFolders = async (req, res) => {
  try {
    const { name } = req.body; 

    if (!name) {
      return res.status(400).json({ message: "يرجى تقديم مصطلح بحث." });
    }

    const assetsPath = path.join(__dirname, "../../assets"); 


    const searchFolderDatabase = async (searchTerm) => {
      const folders = await Folder.find({
        $or: [
          { folderName: { $regex: searchTerm, $options: "i" } }, 
          { "files.fileName": { $regex: searchTerm, $options: "i" } }, 
        ],
      });

      const results = [];

      folders.forEach((folder) => {
        if (folder.folderName.toLowerCase().includes(searchTerm.toLowerCase())) {
          results.push({
            name: folder.folderName,
            path: folder.folderPath,
            type: "folder",
            folderId: folder._id, 
          });
        }

        folder.files.forEach((file) => {
          if (file.fileName.toLowerCase().includes(searchTerm.toLowerCase())) {
            results.push({
              name: file.fileName,
              path: file.filePath,
              type: file.fileType, 
              fileId: file._id, 
              folderId: folder._id, 
            });
          }
        });
      });

      return results;
    };

    const searchDailySayingDatabase = async (searchTerm) => {
      const sayings = await DailySaying.find({
        image: { $regex: searchTerm, $options: "i" }
      });

      return sayings.map((saying) => ({
        text: saying.text,
        path: saying.image, 
        type: "daily-saying",
        sayingId: saying._id, 
      }));
    };

    const [ folderResults, dailySayingResults] =
      await Promise.all([
        searchFolderDatabase(name),
        searchDailySayingDatabase(name), 
      ]);

    const combinedResults = [
      ...folderResults,
      ...dailySayingResults,
    ];

    if (combinedResults.length === 0) {
      return res.status(404).json({ message: "لم يتم العثور على ملفات أو مجلدات مطابقة." });
    }

    res.status(200).json({
      message: "تم البحث بنجاح!",
      results: combinedResults,
    });
  } catch (error) {
    res.status(500).json({ message: "حدث خطأ أثناء البحث عن الملفات والمجلدات!", error: error.message });
  }
};
module.exports = {
  uploadFile,
  createFolder,
  deleteFolder,
  getAllFolders,
  getFoldersAndFilesInFolder,
  deleteFileById,
  addYoutubeLinkToFolder,
  getAllLinksInFile,
  deleteYoutubeLinkById,
  searchFilesAndFolders
};
