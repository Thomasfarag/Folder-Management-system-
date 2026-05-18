const express = require('express');
const router = express.Router();
const Video = require('../models/videoModel.js');

 
router.post('/add', async (req, res) => {
    try {
        const { title, youtubeLink } = req.body;
        const newVideo = new Video({ title, youtubeLink });
        await newVideo.save();
        res.status(201).json({ message: "Video added successfully", newVideo });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Get all stored YouTube links
router.get('/all', async (req, res) => {
    try {
        const videos = await Video.find();
        res.status(200).json({message:"success",data:videos});
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete a video by ID
router.delete('/delete/:id', async (req, res) => {
    try {
        const video = await Video.findByIdAndDelete(req.params.id);
        if (!video) return res.status(404).json({ message: "Video not found" });
        res.json({ message: "Video deleted successfully" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
