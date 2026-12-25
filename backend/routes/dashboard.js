
const express = require('express');
const router = express.Router();

const { auth } = require('../middleware/auth');
const Booking = require('../models/booking');
const Review = require('../models/review');

// ========================================
// GET DASHBOARD DATA
// ========================================

router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const userIdString = String(userId);
    const role = req.user.role;

    // ========================================
    // 1. BUILD BOOKING QUERY
    // ========================================

    let query = {};

    if (role === 'employer') {
      // Employer sees bookings created by them.
      query.employer = userId;

    } else if (role === 'labourer') {
      // Labourer sees:
      // A. Bookings created by them.
      // B. Requests received by them.
      query = {
        $or: [
          { employer: userId },
          { labourer: userId }
        ]
      };

    } else if (role === 'admin') {
      // Admin sees all bookings.
      query = {};

    } else {
      return res.status(403).json({
        message: 'Access denied.'
      });
    }

    // ========================================
    // 2. FETCH ALL MATCHING BOOKINGS
    // ========================================

    const allBookings = await Booking.find(query)
      .populate(
        'employer',
        'name email phone role profilePhoto profileImage'
      )
      .populate(
        'labourer',
        'name email phone role category profilePhoto profileImage isAvailable description rating totalReviews totalJobs experience hourlyRate location skills languages'
      )
      .sort({ createdAt: -1 });

    // ========================================
    // 3. FETCH REVIEW INFORMATION
    // ========================================

    let reviewedBookingIds = new Set();

    if (role === 'employer') {
      const reviews = await Review.find({
        employer: userId
      }).select('booking');

      reviewedBookingIds = new Set(
        reviews.map(review => String(review.booking))
      );
    }

    // ========================================
    // 4. HELPER FOR BOOKING STATUS
    // ========================================

    const getStatus = booking =>
      String(booking.status || '').toLowerCase();

    // ========================================
    // 5. CALCULATE STATISTICS
    // ========================================

    const pendingBookings = allBookings.filter(
      booking => getStatus(booking) === 'pending'
    ).length;

    const acceptedBookings = allBookings.filter(
      booking =>
        ['accepted', 'confirmed'].includes(getStatus(booking))
    ).length;

    const activeBookings = allBookings.filter(
      booking =>
        ['pending', 'accepted', 'confirmed'].includes(getStatus(booking))
    ).length;

    const completedBookingList = allBookings.filter(
      booking => getStatus(booking) === 'completed'
    );

    const rejectedBookings = allBookings.filter(
      booking => getStatus(booking) === 'rejected'
    ).length;

    const totalEarnings = completedBookingList.reduce(
      (sum, booking) =>
        sum + Number(booking.totalAmount || 0),
      0
    );

    const stats = {
      totalBookings: allBookings.length,
      pendingBookings,
      acceptedBookings,
      activeBookings,
      completedBookings: completedBookingList.length,
      rejectedBookings,
      totalEarnings
    };

    // ========================================
    // 6. PREPARE RECENT BOOKINGS
    // ========================================

    const recentBookings = allBookings
      .slice(0, 50)
      .map(booking => {
        const bookingId = String(booking._id);

        const creatorId = String(
          booking.employer?._id ||
          booking.employer ||
          ''
        );

        const assignedLabourerId = String(
          booking.labourer?._id ||
          booking.labourer ||
          ''
        );

        // Check whether the logged-in user created this booking.
        const createdByMe = creatorId === userIdString;

        // Determine booking type.
        let bookingType = 'created';

        if (role === 'labourer') {
          bookingType = createdByMe
            ? 'sent'
            : 'received';
        }

        // Identify the other participant.
        let clientName = 'Unknown';

        if (role === 'labourer') {
          clientName = createdByMe
            ? booking.labourer?.name || 'Unknown Labourer'
            : booking.employer?.name || 'Unknown User';

        } else if (role === 'employer') {
          clientName =
            booking.labourer?.name || 'Unknown Labourer';

        } else if (role === 'admin') {
          clientName =
            booking.employer?.name || 'Unknown User';
        }

        return {
          _id: booking._id,
          id: booking._id,

          // Both participants.
          employer: booking.employer,
          labourer: booking.labourer,

          // Booking identification.
          createdByMe,
          bookingType,

          // Other participant's name.
          clientName,

          // Work information.
          workType:
            booking.workType ||
            booking.description ||
            booking.labourer?.category ||
            'General Work',

          description: booking.description,

          // Schedule.
          date: booking.date,
          endDate: booking.endDate,
          timeSlot: booking.timeSlot,
          duration: booking.duration,

          // Location.
          location: booking.location,

          // Status.
          status: booking.status,

          // Amount.
          totalAmount: booking.totalAmount,
          amount: booking.totalAmount,

          // Review information.
          hasReview:
            role === 'employer'
              ? reviewedBookingIds.has(bookingId)
              : false
        };
      });

    // ========================================
    // 7. SEND RESPONSE
    // ========================================

    return res.status(200).json({
      role,
      ...stats,
      recentBookings
    });

  } catch (error) {
    console.error('Dashboard Error:', error);

    return res.status(500).json({
      message: 'Server error while fetching dashboard data.'
    });
  }
});

module.exports = router;
