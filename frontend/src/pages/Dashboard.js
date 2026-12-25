
import React, { useState, useEffect, useCallback } from 'react';
import {
  Container, Row, Col, Card, Button, Table, Badge,
  Form, Modal, Alert, Dropdown, Spinner
} from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Phone, Mail, Star, Briefcase, Clock,
  Languages, RefreshCw, CheckCircle, XCircle
} from 'lucide-react';
import default_profile from '../assets/images/Default_profile.jpg';
import './DashboardDetails.css';

const API_URL = (
  process.env.REACT_APP_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

const getHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('token')}`
});

const money = value =>
  `₹${Number(value || 0).toLocaleString('en-IN')}`;

const formatDate = value => {
  if (!value) return 'N/A';

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? 'N/A'
    : date.toLocaleDateString('en-IN');
};

const statusText = status =>
  String(status || '').toLowerCase();

const getStatusBadge = status => {
  const value = statusText(status);

  const variants = {
    pending: 'warning',
    accepted: 'success',
    confirmed: 'success',
    completed: 'primary',
    rejected: 'danger',
    cancelled: 'secondary'
  };

  return (
    <Badge bg={variants[value] || 'secondary'}>
      {value.charAt(0).toUpperCase() + value.slice(1)}
    </Badge>
  );
};

function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'admin';
  const isEmployer = user?.role === 'employer';
  const isLabourer = user?.role === 'labourer';

  // Admin uses the same booking dashboard as an employer.
  const isBookingUser = isAdmin || isEmployer;

  const canManageBookings = isBookingUser;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('all');

  const [stats, setStats] = useState({
    totalBookings: 0,
    pendingBookings: 0,
    acceptedBookings: 0,
    activeBookings: 0,
    completedBookings: 0,
    rejectedBookings: 0,
    totalEarnings: 0
  });

  const [selectedPerson, setSelectedPerson] = useState(null);
  const [selectedPersonType, setSelectedPersonType] = useState('');
  const [showPersonModal, setShowPersonModal] = useState(false);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [pendingAction, setPendingAction] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);

  // ========================================
  // BOOKING OWNERSHIP
  // ========================================

  const isBookingCreator = useCallback((booking) => {
    if (typeof booking?.createdByMe === 'boolean') {
      return booking.createdByMe;
    }

    const creatorId = String(
      booking?.employer?._id ||
      booking?.employer ||
      ''
    );

    const currentUserId = String(
      user?._id || user?.id || ''
    );

    return Boolean(
      currentUserId && creatorId === currentUserId
    );
  }, [user]);

  const isBookingReceived = booking =>
    isLabourer && !isBookingCreator(booking);

  const getOtherPerson = booking => {
    if (isLabourer) {
      return isBookingCreator(booking)
        ? booking.labourer
        : booking.employer;
    }

    // Employer and Admin both see the booked labourer.
    return booking.labourer;
  };

  const getOtherPersonName = booking =>
    getOtherPerson(booking)?.name || 'Unknown';

  // ========================================
  // FETCH DASHBOARD DATA
  // ========================================

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await fetch(
        `${API_URL}/api/dashboard`,
        {
          headers: getHeaders()
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to load dashboard.'
        );
      }

      const fetchedBookings = Array.isArray(data.recentBookings)
        ? data.recentBookings
        : [];

      // The normal admin dashboard should show bookings created
      // by the admin, just like the employer dashboard.
      // Keep all bookings for labourers because they need both
      // received requests and bookings they created.
      const visibleBookings = isAdmin
        ? fetchedBookings.filter(booking => isBookingCreator(booking))
        : fetchedBookings;

      setBookings(visibleBookings);

      setStats({
        totalBookings: Number(data.totalBookings || 0),
        pendingBookings: Number(data.pendingBookings || 0),
        acceptedBookings: Number(data.acceptedBookings || 0),
        activeBookings: Number(data.activeBookings || 0),
        completedBookings: Number(data.completedBookings || 0),
        rejectedBookings: Number(data.rejectedBookings || 0),
        totalEarnings: Number(data.totalEarnings || 0)
      });

    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, isBookingCreator]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // ========================================
  // UPDATE BOOKING STATUS
  // ========================================

  const updateBookingStatus = async (booking, status) => {
    try {
      setActionSubmitting(true);
      setError('');
      setSuccess('');

      const response = await fetch(
        `${API_URL}/api/bookings/${booking._id}/status`,
        {
          method: 'PATCH',
          headers: {
            ...getHeaders(),
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to update booking.'
        );
      }

      setShowConfirmModal(false);
      setSelectedBooking(null);
      setPendingAction('');

      if (status === 'completed') {
        setSuccess('Booking marked as completed successfully.');

        await fetchDashboardData();

        // The person who created the booking can review
        // the labourer they hired.
        if (
          (isBookingUser || isLabourer) &&
          isBookingCreator(booking)
        ) {
          navigate(`/review/${booking._id}`);
        }
      } else {
        setSuccess(`Booking ${status} successfully.`);
        await fetchDashboardData();
      }

    } catch (err) {
      setError(err.message || 'Unable to update booking.');
    } finally {
      setActionSubmitting(false);
    }
  };

  const openConfirmation = (booking, action) => {
    setSelectedBooking(booking);
    setPendingAction(action);
    setShowConfirmModal(true);
  };

  const confirmAction = () => {
    if (!selectedBooking || !pendingAction || actionSubmitting) {
      return;
    }

    updateBookingStatus(selectedBooking, pendingAction);
  };

  // ========================================
  // PERSON DETAILS
  // ========================================

  const viewPerson = (person, type) => {
    setSelectedPerson(person || null);
    setSelectedPersonType(type);
    setShowPersonModal(true);
  };

  const viewBookingPerson = booking => {
    const person = getOtherPerson(booking);

    const type = isLabourer
      ? (isBookingCreator(booking) ? 'Labourer' : 'Booking Creator')
      : 'Labourer';

    viewPerson(person, type);
  };

  // ========================================
  // FILTERS AND HELPERS
  // ========================================

  const filteredBookings = bookings.filter(booking => {
    if (filter === 'all') return true;
    return statusText(booking.status) === filter;
  });

  const receivedBookings = filteredBookings.filter(
    booking => isBookingReceived(booking)
  );

  const sentBookings = filteredBookings.filter(
    booking => isLabourer && isBookingCreator(booking)
  );

  const getWorkName = booking =>
    booking.workType ||
    booking.description ||
    booking.labourer?.category ||
    'General Work';

  const getLocation = location => {
    if (typeof location === 'string') return location;
    return location?.address || 'N/A';
  };

  // ========================================
  // ACTION DROPDOWN
  // ========================================

  const getActionButtons = booking => {
    const status = statusText(booking.status);
    const createdByMe = isBookingCreator(booking);
    const receivedByMe = isBookingReceived(booking);
    const otherPerson = getOtherPerson(booking);

    return (
      <Dropdown
        align="end"
        autoClose="outside"
        className="booking-actions-dropdown"
      >
        <Dropdown.Toggle
          size="sm"
          variant="outline-primary"
          className="booking-actions-toggle"
        >
          Actions
        </Dropdown.Toggle>

        <Dropdown.Menu
          renderOnMount
          popperConfig={{
            strategy: 'fixed',
            modifiers: [
              {
                name: 'preventOverflow',
                options: {
                  boundary: 'viewport',
                  rootBoundary: 'viewport',
                  padding: 8,
                  altAxis: true
                }
              },
              {
                name: 'flip',
                options: {
                  boundary: 'viewport',
                  rootBoundary: 'viewport',
                  padding: 8,
                  fallbackPlacements: [
                    'top-end',
                    'bottom-end',
                    'top-start',
                    'bottom-start'
                  ]
                }
              }
            ]
          }}
        >
          <Dropdown.Item onClick={() => viewBookingPerson(booking)}>
            <Briefcase size={15} className="me-2" />
            View {
              isLabourer
                ? (createdByMe ? 'Labourer' : 'Booking Creator')
                : 'Labourer'
            } Details
          </Dropdown.Item>

          {/* RECEIVED REQUEST: LABOURER CAN ACCEPT OR REJECT */}

          {isLabourer && receivedByMe && status === 'pending' && (
            <>
              <Dropdown.Divider />

              <Dropdown.Item
                onClick={() => openConfirmation(booking, 'accepted')}
              >
                <CheckCircle size={15} className="me-2" />
                Accept Request
              </Dropdown.Item>

              <Dropdown.Item
                className="text-danger"
                onClick={() => openConfirmation(booking, 'rejected')}
              >
                <XCircle size={15} className="me-2" />
                Reject Request
              </Dropdown.Item>
            </>
          )}

          {/* BOOKING CREATOR CAN CANCEL PENDING BOOKING */}

          {createdByMe && status === 'pending' && (
            <>
              <Dropdown.Divider />

              <Dropdown.Item
                className="text-danger"
                onClick={() => openConfirmation(booking, 'cancelled')}
              >
                Cancel Booking
              </Dropdown.Item>
            </>
          )}

          {/* BOOKING CREATOR CAN MARK BOOKING COMPLETED */}

          {createdByMe &&
            ['accepted', 'confirmed'].includes(status) && (
              <>
                <Dropdown.Divider />

                <Dropdown.Item
                  onClick={() => openConfirmation(booking, 'completed')}
                >
                  <CheckCircle size={15} className="me-2" />
                  Mark as Completed
                </Dropdown.Item>
              </>
            )}

          {/* REVIEW OPTION FOR BOOKING CREATOR */}

          {(isBookingUser || isLabourer) &&
            createdByMe &&
            status === 'completed' && (
              <>
                <Dropdown.Divider />

                {booking.hasReview ? (
                  <Dropdown.Item disabled>
                    <Star size={15} className="me-2" />
                    Review Submitted
                  </Dropdown.Item>
                ) : (
                  <Dropdown.Item
                    onClick={() =>
                      navigate(`/review/${booking._id}`)
                    }
                  >
                    <Star size={15} className="me-2" />
                    Write Review
                  </Dropdown.Item>
                )}
              </>
            )}

          {otherPerson?.phone && (
            <Dropdown.Item href={`tel:${otherPerson.phone}`}>
              <Phone size={15} className="me-2" />
              Call {otherPerson.name || 'Person'}
            </Dropdown.Item>
          )}
        </Dropdown.Menu>
      </Dropdown>
    );
  };

  // ========================================
  // STATISTICS
  // ========================================

  const statCards = canManageBookings
    ? [
        {
          title: 'Total Bookings',
          value: stats.totalBookings,
          color: 'primary'
        },
        {
          title: 'Pending',
          value: stats.pendingBookings,
          color: 'warning'
        },
        {
          title: 'Active',
          value: stats.activeBookings,
          color: 'success'
        },
        {
          title: 'Completed',
          value: stats.completedBookings,
          color: 'info'
        },
        {
          title: 'Total Spent',
          value: money(stats.totalEarnings),
          color: 'dark'
        }
      ]
    : [
        {
          title: 'Total Bookings',
          value: stats.totalBookings,
          color: 'primary'
        },
        {
          title: 'Pending',
          value: stats.pendingBookings,
          color: 'warning'
        },
        {
          title: 'Accepted',
          value: stats.acceptedBookings,
          color: 'success'
        },
        {
          title: 'Completed',
          value: stats.completedBookings,
          color: 'info'
        }
      ];

  // ========================================
  // BOOKINGS TABLE
  // ========================================

  const renderBookingsTable = (list, sectionType = '') => {
    if (loading) {
      return (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="text-muted mt-2 mb-0">
            Loading bookings...
          </p>
        </div>
      );
    }

    if (list.length === 0) {
      return (
        <div className="text-center py-5">
          <Briefcase size={38} className="text-muted mb-3" />

          <h6>No bookings found</h6>

          <p className="text-muted mb-0">
            {sectionType === 'received'
              ? 'Requests from other people will appear here.'
              : sectionType === 'sent'
                ? 'Bookings you create will appear here.'
                : 'Your bookings will appear here.'}
          </p>
        </div>
      );
    }

    return (
      <div className="table-responsive booking-table-responsive">
        <Table hover className="align-middle mb-0 booking-table">
          <thead>
            <tr>
              {isLabourer ? (
                <th>
                  {sectionType === 'received' ? 'Employer' : 'Labourer'}
                </th>
              ) : (
                <th>Labourer</th>
              )}

              {isLabourer && <th>Booking Type</th>}

              <th>Work</th>
              <th>Date</th>
              <th>Location</th>
              <th>Amount</th>
              <th>Status</th>
              <th className="text-center">Actions</th>
            </tr>
          </thead>

          <tbody>
            {list.map(booking => (
              <tr key={booking._id}>
                <td className="fw-semibold">
                  {getOtherPersonName(booking)}
                </td>

                {isLabourer && (
                  <td>
                    <Badge
                      bg={isBookingCreator(booking) ? 'info' : 'primary'}
                      className="booking-type-badge"
                    >
                      {isBookingCreator(booking)
                        ? 'Booking Sent'
                        : 'Request Received'}
                    </Badge>
                  </td>
                )}

                <td>{getWorkName(booking)}</td>

                <td>{formatDate(booking.date)}</td>

                <td>
                  <span className="text-muted">
                    <MapPin size={14} className="me-1" />
                    {getLocation(booking.location)}
                  </span>
                </td>

                <td>{money(booking.totalAmount)}</td>

                <td>{getStatusBadge(booking.status)}</td>

                <td className="text-center booking-action-cell">
                  {getActionButtons(booking)}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    );
  };

  // ========================================
  // ROLE VALIDATION
  // ========================================

  if (!isAdmin && !isEmployer && !isLabourer) {
    return (
      <Container className="py-5">
        <Alert variant="warning">
          Dashboard is not available for this account.
        </Alert>
      </Container>
    );
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <Container fluid className="py-4 dashboard-container">

      {/* HEADER */}

      <div className="d-flex justify-content-center align-items-center mb-4 position-relative dashboard-heading">
        <div className="text-center">
          <h2 className="fw-bold mb-1">
            Dashboard
          </h2>

          <p className="text-muted mb-0">
            Welcome, {user?.name || 'User'}
          </p>
        </div>

        <Button
          variant="outline-primary"
          className="position-absolute end-0 dashboard-refresh"
          onClick={fetchDashboardData}
          disabled={loading}
        >
          <RefreshCw size={16} className="me-2" />
          Refresh
        </Button>
      </div>

      {/* ALERTS */}

      {error && (
        <Alert
          variant="danger"
          dismissible
          onClose={() => setError('')}
        >
          {error}
        </Alert>
      )}

      {success && (
        <Alert
          variant="success"
          dismissible
          onClose={() => setSuccess('')}
        >
          {success}
        </Alert>
      )}

      {/* STATISTICS */}

      <Row className="g-3 mb-4">
        {statCards.map((item, index) => (
          <Col
            key={index}
            xs={12}
            sm={6}
            lg={canManageBookings ? 2 : 3}
          >
            <Card className="h-100 shadow-sm border-0">
              <Card.Body>
                <div className="text-muted small mb-2">
                  {item.title}
                </div>

                <h3 className={`fw-bold text-${item.color} mb-0`}>
                  {item.value}
                </h3>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      {/* FILTER */}

      <div className="d-flex justify-content-end mb-3">
        <Form.Select
          size="sm"
          value={filter}
          onChange={event => setFilter(event.target.value)}
          style={{ maxWidth: '180px' }}
        >
          <option value="all">All Bookings</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </Form.Select>
      </div>

      {/* LABOURER: TWO SEPARATE SECTIONS */}

      {isLabourer ? (
        <>
          <Card className="shadow-sm border-0 mb-4 booking-section-card">
            <Card.Header className="bg-white py-3">
              <div className="d-flex flex-column align-items-center text-center gap-2">
                <div>
                  <h5 className="fw-bold mb-1">
                    <Briefcase size={19} className="me-2 text-primary" />
                    Booking Requests Received
                  </h5>

                  <small className="text-muted">
                    Requests from employers and other labourers.
                  </small>
                </div>
              </div>
            </Card.Header>

            <Card.Body>
              {renderBookingsTable(receivedBookings, 'received')}
            </Card.Body>
          </Card>

          <Card className="shadow-sm border-0 mb-4 booking-section-card">
            <Card.Header className="bg-white py-3">
              <div className="d-flex flex-column align-items-center text-center gap-2">
                <div>
                  <h5 className="fw-bold mb-1">
                    <Briefcase size={19} className="me-2 text-info" />
                    My Bookings
                  </h5>

                  <small className="text-muted">
                    Bookings you have created to hire other labourers.
                  </small>
                </div>
              </div>
            </Card.Header>

            <Card.Body>
              {renderBookingsTable(sentBookings, 'sent')}
            </Card.Body>
          </Card>
        </>
      ) : (
        <Card className="shadow-sm border-0 booking-section-card">
          <Card.Header className="bg-white py-3 text-center">
            <h5 className="mb-0 fw-bold">
              My Bookings
            </h5>
          </Card.Header>

          <Card.Body>
            {renderBookingsTable(filteredBookings)}
          </Card.Body>
        </Card>
      )}

      {/* PERSON DETAILS MODAL */}

      <Modal
        show={showPersonModal}
        onHide={() => setShowPersonModal(false)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            {selectedPersonType || 'Person'} Details
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {selectedPerson ? (
            <>
              <div className="text-center mb-4">
                <img
                  src={
                    selectedPerson.profilePhoto ||
                    selectedPerson.profileImage ||
                    default_profile
                  }
                  alt="Profile"
                  onError={event => {
                    event.currentTarget.src = default_profile;
                  }}
                  style={{
                    width: 100,
                    height: 100,
                    objectFit: 'cover',
                    borderRadius: '50%'
                  }}
                />

                <h5 className="mt-3 mb-1">
                  {selectedPerson.name || 'N/A'}
                </h5>

                <p className="text-muted mb-0">
                  {selectedPerson.category || selectedPerson.role || ''}
                </p>
              </div>

              <p>
                <Mail size={16} className="me-2" />
                {selectedPerson.email || 'N/A'}
              </p>

              <p>
                <Phone size={16} className="me-2" />
                {selectedPerson.phone || 'N/A'}
              </p>

              <p>
                <MapPin size={16} className="me-2" />
                {typeof selectedPerson.location === 'string'
                  ? selectedPerson.location
                  : selectedPerson.location?.address || 'N/A'}
              </p>

              {selectedPerson.rating !== undefined && (
                <p>
                  <Star size={16} className="me-2 text-warning" />
                  {Number(selectedPerson.rating || 0).toFixed(1)}
                  {' '}({selectedPerson.totalReviews || 0} reviews)
                </p>
              )}

              {selectedPerson.experience && (
                <p>
                  <Briefcase size={16} className="me-2" />
                  {selectedPerson.experience}
                </p>
              )}

              {selectedPerson.hourlyRate && (
                <p>
                  <Clock size={16} className="me-2" />
                  {money(selectedPerson.hourlyRate)} / hour
                </p>
              )}

              {selectedPerson.description && (
                <p className="text-muted">
                  {selectedPerson.description}
                </p>
              )}

              {selectedPerson.skills?.length > 0 && (
                <p>
                  <Briefcase size={16} className="me-2" />
                  {selectedPerson.skills.join(', ')}
                </p>
              )}

              {selectedPerson.languages?.length > 0 && (
                <p>
                  <Languages size={16} className="me-2" />
                  {selectedPerson.languages.join(', ')}
                </p>
              )}
            </>
          ) : (
            <Alert variant="info">
              Person details are unavailable.
            </Alert>
          )}
        </Modal.Body>

        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowPersonModal(false)}
          >
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* CONFIRMATION MODAL */}

      <Modal
        show={showConfirmModal}
        onHide={() => !actionSubmitting && setShowConfirmModal(false)}
        centered
      >
        <Modal.Header closeButton={!actionSubmitting}>
          <Modal.Title>
            Confirm Action
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          Are you sure you want to{' '}
          <strong>
            {pendingAction === 'completed'
              ? 'mark this booking as completed'
              : pendingAction}
          </strong>
          ?
        </Modal.Body>

        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowConfirmModal(false)}
            disabled={actionSubmitting}
          >
            No
          </Button>

          <Button
            variant={
              ['rejected', 'cancelled'].includes(pendingAction)
                ? 'danger'
                : 'primary'
            }
            onClick={confirmAction}
            disabled={actionSubmitting}
          >
            {actionSubmitting ? 'Please wait...' : 'Yes, Confirm'}
          </Button>
        </Modal.Footer>
      </Modal>

    </Container>
  );
}

export default Dashboard;
