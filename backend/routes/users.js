
const express = require('express');
const multer = require('multer');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { auth } = require('../middleware/auth');
const User = require('../models/user');

const router = express.Router();

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || '1234567890!@?%%';

// Multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    cb(
      null,
      Date.now() +
        '-' +
        Math.round(Math.random() * 1e9) +
        path.extname(file.originalname)
    );
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Admin middleware
const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      message: 'Access denied: Admins only'
    });
  }

  next();
};

// ==========================
// Profile (Protected)
// ==========================

router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.json(user);
  } catch (error) {
    console.error('Fetch profile error:', error);

    res.status(500).json({
      message: 'Server error'
    });
  }
});

router.put('/profile', auth, async (req, res) => {
  try {
    const updates = req.body;

    // Prevent users from changing protected fields.
    delete updates.password;
    delete updates.role;
    delete updates.isAvailable;
    delete updates.rating;
    delete updates.totalReviews;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.json({
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    console.error('Update profile error:', error);

    res.status(500).json({
      message: 'Server error'
    });
  }
});

// ==========================
// Upload Profile Photo
// ==========================

router.post(
  '/upload-photo',
  auth,
  upload.single('photo'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: 'No file uploaded'
        });
      }

      const photoUrl = `/uploads/${req.file.filename}`;

      await User.findByIdAndUpdate(req.user._id, {
        $set: { profilePhoto: photoUrl }
      });

      res.json({
        message: 'Photo uploaded successfully',
        photoUrl
      });
    } catch (error) {
      console.error('Photo upload error:', error);

      res.status(500).json({
        message: 'Server error'
      });
    }
  }
);

// ==========================
// Labourer Search / Listing
// ==========================

router.get('/labourers', async (req, res) => {
  try {
    const { category, city } = req.query;

    // Include BOTH available and unavailable labourers.
    const query = {
      role: 'labourer'
    };

    if (category) {
      query.category = category;
    }

    if (city) {
      query['location.city'] = new RegExp(city, 'i');
    }

    const labourers = await User.find(query)
      .select('-password')
      .sort({ rating: -1, createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      labourers,
      total
    });
  } catch (error) {
    console.error('Labourer listing error:', error);

    res.status(500).json({
      message: 'Server error'
    });
  }
});

// ==========================
// Get Labourer by ID
// ==========================

router.get('/labourer/:id', async (req, res) => {
  try {
    const labourer = await User.findOne({
      _id: req.params.id,
      role: 'labourer'
    }).select('-password');

    if (!labourer) {
      return res.status(404).json({
        message: 'Labourer not found'
      });
    }

    res.json(labourer);
  } catch (error) {
    console.error('Fetch labourer error:', error);

    res.status(500).json({
      message: 'Server error'
    });
  }
});

// ==========================
// Admin: List All Users
// ==========================

router.get('/all-users', auth, isAdmin, async (req, res) => {
  try {
    const users = await User.find().select('-password');

    res.json(users);
  } catch (error) {
    console.error('Fetch all users error:', error);

    res.status(500).json({
      message: 'Server error'
    });
  }
});

module.exports = router;
