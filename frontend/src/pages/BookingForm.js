
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Modal,
  Row,
  Spinner,
} from 'react-bootstrap';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Clock,
  User,
  IndianRupee,
  X,
  CheckCircle,
} from 'lucide-react';

const API_URL = (
  process.env.REACT_APP_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

const initialBookingData = {
  workType: '',
  startDate: '',
  endDate: '',
  startTime: '',
  endTime: '',
  location: {
    address: '',
    city: '',
    state: '',
    pincode: '',
  },
  additionalNotes: '',
};

const getToday = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const BookingForm = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [labourers, setLabourers] = useState([]);
  const [selectedLabourer, setSelectedLabourer] = useState('');
  const [bookingData, setBookingData] = useState(initialBookingData);

  const [loading, setLoading] = useState(false);
  const [fetchingLabourers, setFetchingLabourers] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(true);

  const token = localStorage.getItem('token');

  const fetchLabourers = useCallback(async () => {
    try {
      setFetchingLabourers(true);
      setError('');

      const response = await fetch(`${API_URL}/api/users/labourers`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load labourers.');
      }

      const currentUser = JSON.parse(
        localStorage.getItem('user') || '{}'
      );

      const currentUserId = currentUser?._id || currentUser?.id;

      const list = Array.isArray(data)
        ? data
        : data.labourers || data.users || [];

      // A labourer cannot book themselves.
      const filteredLabourers = list.filter((person) => {
        const personId = person._id || person.id;
        return String(personId) !== String(currentUserId);
      });

      setLabourers(filteredLabourers);

      const params = new URLSearchParams(location.search);
      const requestedId = params.get('labourerId');

      if (
        requestedId &&
        filteredLabourers.some(
          (person) => String(person._id || person.id) === requestedId
        )
      ) {
        setSelectedLabourer(requestedId);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setFetchingLabourers(false);
    }
  }, [location.search, token]);

  useEffect(() => {
    fetchLabourers();
  }, [fetchLabourers]);

  const selectedLabourerData = useMemo(
    () =>
      labourers.find(
        (person) =>
          String(person._id || person.id) === String(selectedLabourer)
      ),
    [labourers, selectedLabourer]
  );

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    if (name.startsWith('location.')) {
      const field = name.split('.')[1];

      setBookingData((previous) => ({
        ...previous,
        location: {
          ...previous.location,
          [field]: value,
        },
      }));
    } else {
      setBookingData((previous) => ({
        ...previous,
        [name]: value,
      }));
    }
  };

  const costDetails = useMemo(() => {
    const {
      startDate,
      endDate,
      startTime,
      endTime,
    } = bookingData;

    if (!startDate || !endDate || !startTime || !endTime) {
      return { days: 0, hoursPerDay: 0, totalHours: 0, totalCost: 0 };
    }

    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);

    const days =
      Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;

    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);

    const startMinutes = startHour * 60 + startMinute;
    const endMinutes = endHour * 60 + endMinute;

    const hoursPerDay = (endMinutes - startMinutes) / 60;

    if (days <= 0 || hoursPerDay <= 0) {
      return { days: 0, hoursPerDay: 0, totalHours: 0, totalCost: 0 };
    }

    const totalHours = days * hoursPerDay;
    const hourlyRate = Number(selectedLabourerData?.hourlyRate || 0);

    return {
      days,
      hoursPerDay,
      totalHours,
      totalCost: totalHours * hourlyRate,
    };
  }, [bookingData, selectedLabourerData]);

  const closeBookingModal = () => {
    if (loading) return;

    setShowModal(false);
    navigate(-1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError('');
    setSuccess('');

    if (!token) {
      setError('Please login before creating a booking.');
      return;
    }

    if (!selectedLabourer) {
      setError('Please select a labourer.');
      return;
    }

    if (!bookingData.workType.trim()) {
      setError('Please enter the type of work.');
      return;
    }

    if (
      !bookingData.startDate ||
      !bookingData.endDate ||
      !bookingData.startTime ||
      !bookingData.endTime
    ) {
      setError('Please fill in all date and time fields.');
      return;
    }

    if (bookingData.endDate < bookingData.startDate) {
      setError('End date cannot be before start date.');
      return;
    }

    if (costDetails.hoursPerDay <= 0) {
      setError('End time must be later than start time.');
      return;
    }

    if (
      !bookingData.location.address.trim() ||
      !bookingData.location.city.trim() ||
      !bookingData.location.state.trim() ||
      !bookingData.location.pincode.trim()
    ) {
      setError('Please complete the work location details.');
      return;
    }

    try {
      setLoading(true);

      const payload = {
        workType: bookingData.workType.trim(),
        date: bookingData.startDate,
        endDate: bookingData.endDate,
        timeSlot: {
          startTime: bookingData.startTime,
          endTime: bookingData.endTime,
        },
        duration: costDetails.totalHours,
        location: bookingData.location,
        additionalNotes: bookingData.additionalNotes.trim(),
      };

      const response = await fetch(
        `${API_URL}/api/bookings/labourer/${selectedLabourer}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Booking could not be created.');
      }

      setSuccess('Booking request submitted successfully!');

      setTimeout(() => {
        setShowModal(false);
        navigate('/dashboard');
      }, 1200);
    } catch (err) {
      setError(err.message || 'Unable to create booking.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-4">
      <Modal
        show={showModal}
        onHide={closeBookingModal}
        centered
        scrollable
        size="lg"
        backdrop={loading ? 'static' : true}
        keyboard={!loading}
        contentClassName="border-0 shadow-lg rounded-4 overflow-hidden"
      >
        <Modal.Header className="px-4 py-3 border-bottom">
          <div>
            <Modal.Title className="fw-bold fs-5">
              Book a Labourer
            </Modal.Title>
            <div className="text-muted small mt-1">
              Enter the work details and select the labourer.
            </div>
          </div>

          <Button
            variant="light"
            className="rounded-circle p-2 border-0"
            onClick={closeBookingModal}
            disabled={loading}
            aria-label="Close"
          >
            <X size={19} />
          </Button>
        </Modal.Header>

        {/* Body is the scrollable area. Header and footer remain fixed. */}
        <Modal.Body
          className="px-4 py-3"
          style={{
            maxHeight: 'calc(100vh - 170px)',
            overflowY: 'auto',
            overscrollBehavior: 'contain',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          <Form id="booking-form" onSubmit={handleSubmit}>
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
              <Alert variant="success">
                <CheckCircle size={17} className="me-2" />
                {success}
              </Alert>
            )}

            {/* Labourer selection */}
            <div className="mb-4">
              <h6 className="fw-bold mb-3">
                <User size={17} className="me-2" />
                Select Labourer
              </h6>

              {fetchingLabourers ? (
                <div className="text-center py-4">
                  <Spinner animation="border" size="sm" />
                  <div className="text-muted small mt-2">
                    Loading labourers...
                  </div>
                </div>
              ) : labourers.length === 0 ? (
                <Alert variant="warning" className="mb-0">
                  No other labourers are currently available.
                </Alert>
              ) : (
                <>
                  <Form.Select
                    value={selectedLabourer}
                    onChange={(event) =>
                      setSelectedLabourer(event.target.value)
                    }
                    required
                  >
                    <option value="">Choose a labourer</option>

                    {labourers.map((person) => (
                      <option
                        key={person._id || person.id}
                        value={person._id || person.id}
                        disabled={person.isAvailable === false}
                      >
                        {person.name || 'Labourer'}
                        {person.isAvailable === false
                          ? ' (Unavailable)'
                          : ''}
                      </option>
                    ))}
                  </Form.Select>

                  {selectedLabourerData && (
                    <Card className="mt-3 border rounded-3">
                      <Card.Body className="d-flex justify-content-between align-items-center gap-3 py-3">
                        <div>
                          <div className="fw-semibold">
                            {selectedLabourerData.name}
                          </div>
                          <div className="small text-muted">
                            {selectedLabourerData.category ||
                              selectedLabourerData.skills ||
                              'Labourer'}
                          </div>
                        </div>

                        <div className="text-end">
                          <div className="fw-bold text-primary">
                            ₹{selectedLabourerData.hourlyRate || 0}/hr
                          </div>
                          <Badge
                            bg={
                              selectedLabourerData.isAvailable === false
                                ? 'secondary'
                                : 'success'
                            }
                          >
                            {selectedLabourerData.isAvailable === false
                              ? 'Unavailable'
                              : 'Available'}
                          </Badge>
                        </div>
                      </Card.Body>
                    </Card>
                  )}
                </>
              )}
            </div>

            <hr />

            {/* Work details */}
            <div className="mb-4">
              <h6 className="fw-bold mb-3">
                Work Details
              </h6>

              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold small">
                  Type of Work
                </Form.Label>
                <Form.Control
                  type="text"
                  name="workType"
                  placeholder="e.g. House construction, painting..."
                  value={bookingData.workType}
                  onChange={handleInputChange}
                  required
                />
              </Form.Group>
            </div>

            {/* Date and time */}
            <div className="mb-4">
              <h6 className="fw-bold mb-3">
                <Calendar size={17} className="me-2" />
                Date and Time
              </h6>

              <Row className="g-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">
                      Start Date
                    </Form.Label>
                    <Form.Control
                      type="date"
                      name="startDate"
                      min={getToday()}
                      value={bookingData.startDate}
                      onChange={(event) => {
                        handleInputChange(event);
                        if (
                          bookingData.endDate &&
                          event.target.value > bookingData.endDate
                        ) {
                          setBookingData((prev) => ({
                            ...prev,
                            startDate: event.target.value,
                            endDate: event.target.value,
                          }));
                        }
                      }}
                      required
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">
                      End Date
                    </Form.Label>
                    <Form.Control
                      type="date"
                      name="endDate"
                      min={bookingData.startDate || getToday()}
                      value={bookingData.endDate}
                      onChange={handleInputChange}
                      required
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">
                      <Clock size={14} className="me-1" />
                      Start Time
                    </Form.Label>
                    <Form.Control
                      type="time"
                      name="startTime"
                      value={bookingData.startTime}
                      onChange={handleInputChange}
                      required
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">
                      <Clock size={14} className="me-1" />
                      End Time
                    </Form.Label>
                    <Form.Control
                      type="time"
                      name="endTime"
                      value={bookingData.endTime}
                      onChange={handleInputChange}
                      required
                    />
                  </Form.Group>
                </Col>
              </Row>

              {costDetails.totalHours > 0 && (
                <Alert variant="light" className="border mt-3 mb-0">
                  <Row className="g-2">
                    <Col xs={6}>
                      <div className="small text-muted">Total Days</div>
                      <div className="fw-semibold">
                        {costDetails.days}
                      </div>
                    </Col>
                    <Col xs={6}>
                      <div className="small text-muted">Total Hours</div>
                      <div className="fw-semibold">
                        {costDetails.totalHours}
                      </div>
                    </Col>
                  </Row>

                  <hr className="my-2" />

                  <div className="d-flex justify-content-between align-items-center">
                    <span className="small text-muted">
                      Estimated Amount
                    </span>
                    <span className="fw-bold text-primary">
                      <IndianRupee size={15} />
                      {costDetails.totalCost.toFixed(2)}
                    </span>
                  </div>
                </Alert>
              )}
            </div>

            <hr />

            {/* Location */}
            <div className="mb-4">
              <h6 className="fw-bold mb-3">
                <MapPin size={17} className="me-2" />
                Work Location
              </h6>

              <Row className="g-3">
                <Col xs={12}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">
                      Full Address
                    </Form.Label>
                    <Form.Control
                      name="location.address"
                      placeholder="House number, street, area..."
                      value={bookingData.location.address}
                      onChange={handleInputChange}
                      required
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">
                      City
                    </Form.Label>
                    <Form.Control
                      name="location.city"
                      placeholder="City"
                      value={bookingData.location.city}
                      onChange={handleInputChange}
                      required
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">
                      State
                    </Form.Label>
                    <Form.Control
                      name="location.state"
                      placeholder="State"
                      value={bookingData.location.state}
                      onChange={handleInputChange}
                      required
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">
                      Pincode
                    </Form.Label>
                    <Form.Control
                      name="location.pincode"
                      placeholder="6-digit pincode"
                      value={bookingData.location.pincode}
                      onChange={handleInputChange}
                      maxLength={6}
                      inputMode="numeric"
                      required
                    />
                  </Form.Group>
                </Col>
              </Row>
            </div>

            {/* Additional notes */}
            <div className="mb-2">
              <Form.Group>
                <Form.Label className="fw-semibold small">
                  Additional Notes (Optional)
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  name="additionalNotes"
                  placeholder="Enter any additional instructions..."
                  value={bookingData.additionalNotes}
                  onChange={handleInputChange}
                />
              </Form.Group>
            </div>
          </Form>
        </Modal.Body>

        {/* Footer is outside the form; submit button is connected by form ID. */}
        <Modal.Footer className="px-4 py-3 bg-light border-top">
          <Button
            variant="outline-secondary"
            onClick={closeBookingModal}
            disabled={loading}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            form="booking-form"
            variant="primary"
            disabled={
              loading ||
              fetchingLabourers ||
              labourers.length === 0 ||
              !selectedLabourer
            }
          >
            {loading ? (
              <>
                <Spinner
                  animation="border"
                  size="sm"
                  className="me-2"
                />
                Submitting...
              </>
            ) : (
              'Confirm Booking'
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default BookingForm;
