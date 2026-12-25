
const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const Booking = require('../models/booking');
const User = require('../models/user');
const nodemailer = require('nodemailer');

const router = express.Router();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const allowedRoles = ['employer', 'labourer', 'admin'];

const populateBooking = query =>
  query
    .populate('employer', 'name email phone role profilePhoto profileImage')
    .populate('labourer', 'name email phone role category profilePhoto profileImage');

// ========================================
// CREATE BOOKING
// Employer, Labourer and Admin
// ========================================

router.post(
  '/labourer/:id',
  auth,
  [
    body('date').isISO8601().withMessage('Invalid start date'),
    body('endDate').isISO8601().withMessage('Invalid end date'),
    body('timeSlot.startTime').notEmpty(),
    body('timeSlot.endTime').notEmpty(),
    body('location.address').notEmpty(),
    body('duration').isFloat({ gt: 0 })
  ],
  async (req, res) => {
    let reservedLabourer = null;
    let bookingSaved = false;

    try {
      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
          message: 'You are not authorized to create bookings.'
        });
      }

      const errors = validationResult(req);

      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array()
        });
      }

      const {
        date,
        endDate,
        timeSlot,
        location,
        workType,
        additionalNotes
      } = req.body;

      // Prevent booking yourself.
      if (String(req.user._id) === String(req.params.id)) {
        return res.status(400).json({
          message: 'You cannot book yourself.'
        });
      }

      if (new Date(endDate) < new Date(date)) {
        return res.status(400).json({
          message: 'End date cannot be earlier than start date.'
        });
      }

      if (
        new Date(date) <
        new Date(new Date().setHours(0, 0, 0, 0))
      ) {
        return res.status(400).json({
          message: 'Start date cannot be in the past.'
        });
      }

      // Validate working hours.
      const [sh, sm] = timeSlot.startTime.split(':').map(Number);
      const [eh, em] = timeSlot.endTime.split(':').map(Number);

      const startMinutes = sh * 60 + sm;
      const endMinutes = eh * 60 + em;

      const hoursPerDay = (endMinutes - startMinutes) / 60;

      if (
        !Number.isFinite(hoursPerDay) ||
        hoursPerDay <= 0 ||
        sh < 0 || sh > 23 ||
        eh < 0 || eh > 23 ||
        sm < 0 || sm > 59 ||
        em < 0 || em > 59
      ) {
        return res.status(400).json({
          message: 'Please provide a valid time slot.'
        });
      }

      // Calculate inclusive booking days.
      const start = new Date(date);
      const end = new Date(endDate);

      const days = Math.round(
        (
          Date.UTC(
            end.getUTCFullYear(),
            end.getUTCMonth(),
            end.getUTCDate()
          ) -
          Date.UTC(
            start.getUTCFullYear(),
            start.getUTCMonth(),
            start.getUTCDate()
          )
        ) / 86400000
      ) + 1;

      const calculatedDuration = days * hoursPerDay;

      // Reserve only an available labourer.
      reservedLabourer = await User.findOneAndUpdate(
        {
          _id: req.params.id,
          role: 'labourer',
          isAvailable: true
        },
        {
          $set: { isAvailable: false }
        },
        {
          new: true
        }
      );

      if (!reservedLabourer) {
        return res.status(409).json({
          message: 'This labourer is unavailable. Please choose another.'
        });
      }

      const totalAmount =
        Number(reservedLabourer.hourlyRate || 0) * calculatedDuration;

      // The employer field stores the booking creator.
      // This also supports a labourer booking another labourer.
      const booking = new Booking({
        employer: req.user._id,
        labourer: reservedLabourer._id,
        date,
        endDate,
        timeSlot,
        location,
        duration: calculatedDuration,
        description: additionalNotes || workType || 'Work booking',
        totalAmount
      });

      try {
        await booking.save();
        bookingSaved = true;
      } catch (saveError) {
        await User.findByIdAndUpdate(reservedLabourer._id, {
          $set: { isAvailable: true }
        });

        reservedLabourer = null;
        throw saveError;
      }

      const populatedBooking = await populateBooking(
        Booking.findById(booking._id)
      );

      // Send notification email.
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: reservedLabourer.email,
          subject: 'New Work Booking - LabourConnect',
          text: `
Hello ${reservedLabourer.name},

You have received a new booking through LabourConnect.

BOOKED BY
Name: ${req.user.name || 'User'}
Role: ${req.user.role}

WORK DETAILS
Work: ${workType || 'Not specified'}
Start Date: ${new Date(date).toLocaleDateString('en-IN')}
End Date: ${new Date(endDate).toLocaleDateString('en-IN')}
Start Time: ${timeSlot.startTime}
End Time: ${timeSlot.endTime}
Duration: ${calculatedDuration} hours
Estimated Amount: ₹${totalAmount}

LOCATION
${location.address}
${location.city || ''}
${location.state || ''}
${location.pincode || ''}

Additional Notes: ${additionalNotes || 'None'}

Please log in to LabourConnect to manage your booking.

Team LabourConnect
          `
        });
      } catch (emailError) {
        console.error('Booking email failed:', emailError);
      }

      return res.status(201).json({
        message: 'Booking created successfully.',
        booking: populatedBooking
      });

    } catch (error) {
      console.error('Booking creation error:', error);

      // Restore availability only if booking was not saved.
      if (reservedLabourer && !bookingSaved) {
        await User.findByIdAndUpdate(reservedLabourer._id, {
          $set: { isAvailable: true }
        });
      }

      return res.status(500).json({
        message: 'Unable to create booking.'
      });
    }
  }
);

// ========================================
// GET CURRENT USER BOOKINGS
// ========================================

router.get('/my-bookings', auth, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    let query = {};

    if (req.user.role === 'employer') {
      query.employer = req.user._id;
    } else if (req.user.role === 'labourer') {
      // Labourers can see bookings they created
      // as well as bookings they received.
      query = {
        $or: [
          { employer: req.user._id },
          { labourer: req.user._id }
        ]
      };
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Access denied.'
      });
    }

    if (status) {
      query.status = String(status).toLowerCase();
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));

    const bookings = await populateBooking(
      Booking.find(query)
        .sort({ createdAt: -1 })
        .limit(pageSize)
        .skip((pageNumber - 1) * pageSize)
    );

    const total = await Booking.countDocuments(query);

    return res.json({
      bookings,
      totalPages: Math.ceil(total / pageSize),
      currentPage: pageNumber,
      total
    });

  } catch (error) {
    console.error('Fetch bookings error:', error);

    return res.status(500).json({
      message: 'Server error.'
    });
  }
});

// ========================================
// GET BOOKING BY ID
// ========================================

router.get('/:id', auth, async (req, res) => {
  try {
    const booking = await populateBooking(
      Booking.findById(req.params.id)
    );

    if (!booking) {
      return res.status(404).json({
        message: 'Booking not found.'
      });
    }

    const userId = String(req.user._id);
    const creatorId = String(
      booking.employer?._id || booking.employer || ''
    );
    const labourerId = String(
      booking.labourer?._id || booking.labourer || ''
    );

    if (
      userId !== creatorId &&
      userId !== labourerId &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        message: 'Access denied.'
      });
    }

    return res.json(booking);

  } catch (error) {
    console.error('Fetch booking error:', error);

    return res.status(500).json({
      message: 'Server error.'
    });
  }
});

// ========================================
// UPDATE BOOKING STATUS
// ========================================

router.patch('/:id/status', auth, async (req, res) => {
  try {
    const newStatus = String(req.body.status || '').toLowerCase();

    const allowedStatuses = [
      'accepted',
      'rejected',
      'cancelled',
      'completed'
    ];

    if (!allowedStatuses.includes(newStatus)) {
      return res.status(400).json({
        message: 'Invalid booking status.'
      });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        message: 'Booking not found.'
      });
    }

    const userId = String(req.user._id);
    const creatorId = String(booking.employer);
    const labourerId = String(booking.labourer);

    const isAdmin = req.user.role === 'admin';
    const isCreator = userId === creatorId;
    const isBookedLabourer = userId === labourerId;

    if (!isAdmin && !isCreator && !isBookedLabourer) {
      return res.status(403).json({
        message: 'Access denied.'
      });
    }

    const currentStatus = String(booking.status || '').toLowerCase();

    // Closed bookings cannot be changed again.
    if (
      ['completed', 'rejected', 'cancelled'].includes(currentStatus)
    ) {
      return res.status(400).json({
        message: 'This booking is already closed.'
      });
    }

    // Only the assigned labourer can accept or reject.
    if (['accepted', 'rejected'].includes(newStatus)) {
      if (!isAdmin && !isBookedLabourer) {
        return res.status(403).json({
          message: 'Only the booked labourer can accept or reject this request.'
        });
      }

      if (currentStatus !== 'pending') {
        return res.status(400).json({
          message: 'Only pending bookings can be accepted or rejected.'
        });
      }
    }

    // Only the booking creator can cancel.
    if (newStatus === 'cancelled') {
      if (!isAdmin && !isCreator) {
        return res.status(403).json({
          message: 'Only the booking creator can cancel this booking.'
        });
      }

      if (currentStatus !== 'pending') {
        return res.status(400).json({
          message: 'Only pending bookings can be cancelled.'
        });
      }
    }

    // Only the booking creator can mark accepted bookings completed.
    if (newStatus === 'completed') {
      if (!isAdmin && !isCreator) {
        return res.status(403).json({
          message: 'Only the booking creator can complete this booking.'
        });
      }

      if (!['accepted', 'confirmed'].includes(currentStatus)) {
        return res.status(400).json({
          message: 'Only accepted bookings can be marked as completed.'
        });
      }
    }

    booking.status = newStatus;
    await booking.save();

    // Restore the booked labourer's availability when the booking closes.
    if (
      ['completed', 'rejected', 'cancelled'].includes(newStatus)
    ) {
      await User.findByIdAndUpdate(booking.labourer, {
        $set: { isAvailable: true }
      });
    }

    const updatedBooking = await populateBooking(
      Booking.findById(booking._id)
    );

    return res.json({
      message: 'Booking status updated successfully.',
      booking: updatedBooking
    });

  } catch (error) {
    console.error('Update booking status error:', error);

    return res.status(500).json({
      message: 'Server error.'
    });
  }
});

module.exports = router;
