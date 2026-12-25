
const express = require('express');
const { body, validationResult } = require('express-validator');
const mongoose = require('mongoose');

const { auth } = require('../middleware/auth');
const Review = require('../models/review');
const Booking = require('../models/booking');
const User = require('../models/user');

const router = express.Router();

// ==========================
// Helper: Update Labourer Rating
// ==========================

async function updateLabourerRating(labourerId) {
  try {
    const result = await Review.aggregate([
      {
        $match: {
          labourer: new mongoose.Types.ObjectId(
            labourerId.toString()
          )
        }
      },
      {
        $group: {
          _id: '$labourer',
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 }
        }
      }
    ]);

    if (result.length === 0) {
      await User.findByIdAndUpdate(labourerId, {
        $set: {
          rating: 0,
          totalReviews: 0
        }
      });

      return;
    }

    const averageRating =
      Math.round(result[0].averageRating * 10) / 10;

    await User.findByIdAndUpdate(labourerId, {
      $set: {
        rating: averageRating,
        totalReviews: result[0].totalReviews
      }
    });

  } catch (error) {
    console.error('Error updating labourer rating:', error);
    throw error;
  }
}

// ==========================
// Create Review
// ==========================

router.post(
  '/',
  auth,
  [
    body('booking')
      .isMongoId()
      .withMessage('Invalid booking ID'),

    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be between 1 and 5'),

    body('comment')
      .optional({ values: 'falsy' })
      .isString()
      .isLength({ max: 500 })
      .withMessage('Comment cannot exceed 500 characters')
      .trim()
  ],
  async (req, res) => {
    try {
     

      const errors = validationResult(req);

      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array()
        });
      }

      const { booking, rating, comment } = req.body;

      // Find completed booking belonging to this employer.
      const bookingDoc = await Booking.findOne({
        _id: booking,
        employer: req.user._id,
        status: 'completed'
      });

      if (!bookingDoc) {
        return res.status(404).json({
          message: 'Booking not found or booking is not completed.'
        });
      }

      // Check whether a review already exists.
      const existingReview = await Review.findOne({
        booking
      });

      if (existingReview) {
        return res.status(409).json({
          message: 'You have already reviewed this booking.'
        });
      }

      // Create review.
      const review = new Review({
        booking,
        employer: req.user._id,
        labourer: bookingDoc.labourer,
        rating: Number(rating),
        comment: comment ? comment.trim() : ''
      });

      await review.save();

      // Recalculate labourer's rating.
      await updateLabourerRating(bookingDoc.labourer);

      const populatedReview = await Review.findById(review._id)
        .populate('employer', 'name')
        .populate('labourer', 'name rating totalReviews');

      return res.status(201).json({
        message: 'Review submitted successfully.',
        review: populatedReview
      });

    } catch (error) {
      console.error('Create review error:', error);

      // Handle duplicate key error from unique booking index.
      if (error.code === 11000) {
        return res.status(409).json({
          message: 'A review already exists for this booking.'
        });
      }

      return res.status(500).json({
        message: 'Unable to submit review.'
      });
    }
  }
);

// ==========================
// Get Reviews For Labourer
// ==========================

router.get('/labourer/:id', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid labourer ID.'
      });
    }

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, parseInt(limit, 10) || 10)
    );

    const query = {
      labourer: req.params.id
    };

    const reviews = await Review.find(query)
      .populate('employer', 'name')
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize);

    const total = await Review.countDocuments(query);

    return res.json({
      reviews,
      totalPages: Math.ceil(total / pageSize),
      currentPage: pageNumber,
      total
    });

  } catch (error) {
    console.error('Fetch reviews error:', error);

    return res.status(500).json({
      message: 'Unable to fetch reviews.'
    });
  }
});

module.exports = router;
