
import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Badge,
  Modal,
  Alert
} from 'react-bootstrap';

import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  MapPin,
  Star,
  Briefcase,
  Wallet,
  Phone,
  X,
  User,
  Languages,
  ShieldCheck
} from 'lucide-react';

import default_profile from '../assets/images/Default_profile.jpg';

const API = (process.env.REACT_APP_API_URL || 'http://localhost:5000')
  .replace(/\/+$/, '');

const headers = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const categories = [
  'Construction Labour',
  'General Helper',
  'Factory Worker',
  'Factory labourer',
  'Loader/Unloader',
  'Cleaning Staff',
  'Painter',
  'Electrician Helper',
  'Plumber Helper',
  'Gardening',
  'Carpenter',
  'Welder',
  'Mason',
  'Tile Fitter',
  'Scaffolder',
  'Security Guard',
  'Warehouse labourer',
  'Driver',
  'Housekeeping',
  'Cook',
  'Other'
];

const LabourerList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const categoryFromURL =
    new URLSearchParams(location.search).get('category') || '';

  const [labourers, setLabourers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState({
    category: categoryFromURL,
    location: '',
    minRating: 0,
    maxRate: 1000,
    availability: 'all'
  });

  const perPage = 6;

  // Fetch Labourers
  useEffect(() => {
    const fetchLabourers = async () => {
      try {
        const res = await fetch(`${API}/api/users/labourers`, {
          headers: headers()
        });

        if (!res.ok) {
          throw new Error(`Unable to fetch labourers (${res.status})`);
        }

        const data = await res.json();

        const list = Array.isArray(data)
          ? data
          : data.labourers || [];

        setLabourers(
          list.map(x => ({
            ...x,
            id: x._id
          }))
        );

      } catch (err) {
        setError(err.message || 'Failed to load labourers.');
      } finally {
        setLoading(false);
      }
    };

    fetchLabourers();
  }, []);

  // Update Category From URL
  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      category: categoryFromURL
    }));

    setPage(1);
  }, [categoryFromURL]);

  // Change Filters
  const changeFilter = e => {
    const { name, value } = e.target;

    setFilters(prev => ({
      ...prev,
      [name]: ['minRating', 'maxRate'].includes(name)
        ? Number(value)
        : value
    }));

    setPage(1);
  };

  // Clear Filters
  const clearFilters = () => {
    setFilters({
      category: '',
      location: '',
      minRating: 0,
      maxRate: 1000,
      availability: 'all'
    });

    setPage(1);
  };

  // Filter Labourers
  const filtered = labourers.filter(x => {
    const city = (x.location?.city || '').toLowerCase();
    const state = (x.location?.state || '').toLowerCase();
    const search = filters.location.trim().toLowerCase();

    return (
      (!filters.category ||
        x.category?.toLowerCase() === filters.category.toLowerCase()) &&

      (!search ||
        city.includes(search) ||
        state.includes(search)) &&

      Number(x.rating || 0) >= filters.minRating &&

      Number(x.hourlyRate || 0) <= filters.maxRate &&

      (
        filters.availability === 'all' ||
        (
          filters.availability === 'available' &&
          x.isAvailable
        ) ||
        (
          filters.availability === 'unavailable' &&
          !x.isAvailable
        )
      )
    );
  });

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / perPage)
  );

  const paginated = filtered.slice(
    (page - 1) * perPage,
    page * perPage
  );

  // Book Labourer
  const bookLabourer = item => {
    if (!user) {
      return navigate('/login');
    }

    navigate(
      `/book-labourer?labourerId=${item._id || item.id}`
    );
  };

  // View Details
  const viewDetails = item => {
    setSelected(item);
    setShowModal(true);
  };

  // Close Modal
  const closeModal = () => {
    setShowModal(false);
  };

  // Loading
  if (loading) {
    return (
      <Container className="py-5 text-center">
        <div className="spinner-border text-primary" />
        <p className="text-muted mt-2">
          Loading labourers...
        </p>
      </Container>
    );
  }

  return (
    <Container className="py-4">

      {/* Error Message */}
      {error && (
        <Alert
          variant="danger"
          dismissible
          onClose={() => setError('')}
        >
          {error}
        </Alert>
      )}

      {/* Filters */}
      <Card className="border-0 shadow-sm mb-4">
        <Card.Body>

          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold mb-0">
              Find Labourers
            </h5>

            <Button
              variant="link"
              onClick={clearFilters}
              className="text-decoration-none"
            >
              Clear All
            </Button>
          </div>

          <Row>

            <Col md={3} className="mb-3">
              <Form.Label>Category</Form.Label>

              <Form.Select
                name="category"
                value={filters.category}
                onChange={changeFilter}
              >
                <option value="">All Categories</option>

                {[
                  ...new Set([
                    ...categories,
                    ...labourers.map(x => x.category).filter(Boolean)
                  ])
                ].map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Form.Select>
            </Col>

            <Col md={3} className="mb-3">
              <Form.Label>Location</Form.Label>

              <Form.Control
                name="location"
                value={filters.location}
                onChange={changeFilter}
                placeholder="City or State"
              />
            </Col>

            <Col md={2} className="mb-3">
              <Form.Label>Min Rating</Form.Label>

              <Form.Select
                name="minRating"
                value={filters.minRating}
                onChange={changeFilter}
              >
                <option value={0}>Any Rating</option>
                <option value={3}>3+ Stars</option>
                <option value={4}>4+ Stars</option>
                <option value={4.5}>4.5+ Stars</option>
              </Form.Select>
            </Col>

            <Col md={2} className="mb-3">
              <Form.Label>
                Max Rate: ₹{filters.maxRate}
              </Form.Label>

              <Form.Range
                name="maxRate"
                min={50}
                max={1000}
                value={filters.maxRate}
                onChange={changeFilter}
              />
            </Col>

            <Col md={2} className="mb-3">
              <Form.Label>Availability</Form.Label>

              <Form.Select
                name="availability"
                value={filters.availability}
                onChange={changeFilter}
              >
                <option value="all">All</option>
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
              </Form.Select>
            </Col>

          </Row>
        </Card.Body>
      </Card>

      {/* Labourer Heading */}
      <div className="d-flex justify-content-between align-items-center mb-3">

        <h5 className="fw-bold mb-0">
          Labourers
        </h5>

        <Badge bg="primary" className="px-3 py-2">
          {filtered.length} Found
        </Badge>

      </div>

      {/* Labourer Cards */}
      <Row>

        {paginated.length === 0 ? (

          <Col>
            <Card className="text-center py-5 border-0 shadow-sm">
              <Card.Body>

                <h5>No labourers found</h5>

                <p className="text-muted">
                  Try changing your filters.
                </p>

                <Button onClick={clearFilters}>
                  Clear Filters
                </Button>

              </Card.Body>
            </Card>
          </Col>

        ) : (

          paginated.map(item => (

            <Col md={6} lg={4} className="mb-4" key={item.id}>

              <Card className="h-100 shadow-sm border-0">

                <Card.Body>

                  <div className="d-flex align-items-center mb-3">

                    <img
                      src={item.profilePhoto || default_profile}
                      alt={item.name || 'Labourer'}
                      onError={e => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = default_profile;
                      }}
                      className="rounded-circle me-3"
                      style={{
                        width: 60,
                        height: 60,
                        objectFit: 'cover'
                      }}
                    />

                    <div className="flex-grow-1">

                      <h6 className="fw-bold mb-1">
                        {item.name || 'Unnamed Labourer'}
                      </h6>

                      <small className="text-muted">
                        {item.category || 'Category not specified'}
                      </small>

                      <div>
                        <Badge bg="warning" text="dark">
                          ★ {item.rating ?? 0}
                        </Badge>
                      </div>

                    </div>

                    <Badge bg={item.isAvailable ? 'success' : 'secondary'}>
                      {item.isAvailable ? 'Available' : 'Busy'}
                    </Badge>

                  </div>

                  <p className="text-muted small mb-2">
                    📍 {item.location?.city || 'Unknown'}
                    {item.location?.state
                      ? `, ${item.location.state}`
                      : ''}
                  </p>

                  <p className="text-muted small mb-3">
                    💼 {item.experience ?? 0} years experience
                  </p>

                  {/* Skills */}
                  <div className="mb-3">

                    <small className="text-muted">
                      Skills
                    </small>

                    <div className="d-flex flex-wrap gap-1 mt-1">

                      {(item.skills || []).slice(0, 3).map((s, i) => (
                        <Badge
                          bg="light"
                          text="dark"
                          key={`${s}-${i}`}
                        >
                          {s}
                        </Badge>
                      ))}

                      {item.skills?.length > 3 && (
                        <Badge bg="secondary">
                          +{item.skills.length - 3}
                        </Badge>
                      )}

                      {!item.skills?.length && (
                        <small className="text-muted">
                          Not specified
                        </small>
                      )}

                    </div>
                  </div>

                  {/* Price and Actions */}
                  <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">

                    <strong className="text-primary">
                      ₹{item.hourlyRate ?? 0}/hr
                    </strong>

                    <div>

                      <Button
                        size="sm"
                        variant="outline-primary"
                        className="me-2"
                        onClick={() => viewDetails(item)}
                      >
                        View Details
                      </Button>

                      <Button
                        size="sm"
                        disabled={!item.isAvailable}
                        onClick={() => bookLabourer(item)}
                      >
                        {item.isAvailable
                          ? 'Book Now'
                          : 'Unavailable'}
                      </Button>

                    </div>
                  </div>

                </Card.Body>
              </Card>

            </Col>

          ))

        )}

      </Row>

      {/* Pagination */}
      {totalPages > 1 && (

        <div className="d-flex justify-content-center align-items-center gap-3 mt-3">

          <Button
            variant="outline-primary"
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
          >
            Previous
          </Button>

          <span>
            Page {page} of {totalPages}
          </span>

          <Button
            variant="outline-primary"
            disabled={page === totalPages}
            onClick={() => setPage(p => p + 1)}
          >
            Next
          </Button>

        </div>

      )}

      {/* =========================================
          MODERN LABOURER PROFILE MODAL
      ========================================= */}

      <Modal
        show={showModal}
        onHide={closeModal}
        centered
        size="lg"
        scrollable
        contentClassName="border-0 shadow-lg"
      >

        {selected && (

          <>

            {/* Profile Header */}
            <div
              style={{
                background: 'linear-gradient(135deg, #172554, #2563eb)',
                color: 'white',
                padding: '28px 30px'
              }}
            >

              <div className="d-flex justify-content-between align-items-start">

                <div className="d-flex align-items-center gap-3">

                  <img
                    src={selected.profilePhoto || default_profile}
                    alt={selected.name || 'Labourer'}
                    onError={e => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = default_profile;
                    }}
                    style={{
                      width: 95,
                      height: 95,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '4px solid white',
                      boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
                    }}
                  />

                  <div>

                    <small
                      style={{
                        opacity: 0.8,
                        letterSpacing: 1
                      }}
                    >
                      LABOURER PROFILE
                    </small>

                    <h3 className="fw-bold mt-1 mb-1">
                      {selected.name || 'Labourer'}
                    </h3>

                    <div style={{ opacity: 0.85 }}>
                      {selected.category || 'General Labourer'}
                    </div>

                    <Badge
                      bg={selected.isAvailable ? 'success' : 'secondary'}
                      className="mt-2 px-3 py-2"
                    >
                      {selected.isAvailable
                        ? '● Available for Work'
                        : '● Currently Busy'}
                    </Badge>

                  </div>

                </div>

                <button
                  onClick={closeModal}
                  aria-label="Close"
                  className="btn btn-sm"
                  style={{
                    color: 'white',
                    background: 'rgba(255,255,255,0.15)',
                    borderRadius: '50%',
                    width: 34,
                    height: 34,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <X size={19} />
                </button>

              </div>
            </div>

            {/* Modal Body */}
            <Modal.Body
              style={{
                background: '#f8fafc',
                padding: 24
              }}
            >

              {/* Statistics Cards */}
              <Row className="g-3 mb-4">

                <Col xs={4}>
                  <Card className="border-0 shadow-sm h-100 text-center">
                    <Card.Body className="py-3 px-2">

                      <Wallet
                        size={23}
                        className="text-primary mb-2"
                      />

                      <h5 className="fw-bold text-primary mb-0">
                        ₹{selected.hourlyRate ?? 0}
                      </h5>

                      <small className="text-muted">
                        Per Hour
                      </small>

                    </Card.Body>
                  </Card>
                </Col>

                <Col xs={4}>
                  <Card className="border-0 shadow-sm h-100 text-center">
                    <Card.Body className="py-3 px-2">

                      <Briefcase
                        size={23}
                        className="text-primary mb-2"
                      />

                      <h5 className="fw-bold mb-0">
                        {selected.experience ?? 0}
                      </h5>

                      <small className="text-muted">
                        Years Experience
                      </small>

                    </Card.Body>
                  </Card>
                </Col>

                <Col xs={4}>
                  <Card className="border-0 shadow-sm h-100 text-center">
                    <Card.Body className="py-3 px-2">

                      <Star
                        size={23}
                        className="text-warning mb-2"
                      />

                      <h5 className="fw-bold mb-0">
                        {selected.rating ?? 0}/5
                      </h5>

                      <small className="text-muted">
                        {selected.totalReviews ?? 0} Reviews
                      </small>

                    </Card.Body>
                  </Card>
                </Col>

              </Row>

              {/* Personal Information */}
              <Card className="border-0 shadow-sm mb-3">

                <Card.Body className="p-4">

                  <div className="d-flex align-items-center gap-2 mb-1">

                    <User size={20} className="text-primary" />

                    <h5 className="fw-bold mb-0">
                      Personal Information
                    </h5>

                  </div>

                  <p className="text-muted small mb-4">
                    Basic details and contact information.
                  </p>

                  <Row className="g-4">

                    <Col sm={6}>

                      <small className="text-muted">
                        Full Name
                      </small>

                      <div className="fw-semibold mt-1">
                        {selected.name || 'Not provided'}
                      </div>

                    </Col>

                    <Col sm={6}>

                      <small className="text-muted">
                        Phone Number
                      </small>

                      <div className="fw-semibold mt-1">
                        <Phone
                          size={15}
                          className="text-primary me-1"
                        />

                        {selected.phone || 'Not provided'}
                      </div>

                    </Col>

                    <Col sm={6}>

                      <small className="text-muted">
                        Work Category
                      </small>

                      <div className="fw-semibold mt-1">
                        {selected.category || 'Not specified'}
                      </div>

                    </Col>

                    <Col sm={6}>

                      <small className="text-muted">
                        Location
                      </small>

                      <div className="fw-semibold mt-1">

                        <MapPin
                          size={16}
                          className="text-primary me-1"
                        />

                        {[
                          selected.location?.city,
                          selected.location?.state
                        ].filter(Boolean).join(', ') || 'Not provided'}

                      </div>

                    </Col>

                  </Row>

                </Card.Body>
              </Card>

              {/* Skills */}
              <Card className="border-0 shadow-sm mb-3">

                <Card.Body className="p-4">

                  <div className="d-flex align-items-center gap-2 mb-3">

                    <ShieldCheck
                      size={20}
                      className="text-primary"
                    />

                    <h5 className="fw-bold mb-0">
                      Skills & Expertise
                    </h5>

                  </div>

                  <div className="d-flex flex-wrap gap-2">

                    {selected.skills?.length ? (

                      selected.skills.map((skill, i) => (

                        <span
                          key={`${skill}-${i}`}
                          className="px-3 py-2 rounded-pill"
                          style={{
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            fontSize: 13,
                            fontWeight: 500
                          }}
                        >
                          {skill}
                        </span>

                      ))

                    ) : (

                      <span className="text-muted small">
                        No skills listed.
                      </span>

                    )}

                  </div>

                </Card.Body>
              </Card>

              {/* Languages */}
              <Card className="border-0 shadow-sm mb-3">

                <Card.Body className="p-4">

                  <div className="d-flex align-items-center gap-2 mb-2">

                    <Languages
                      size={20}
                      className="text-primary"
                    />

                    <h5 className="fw-bold mb-0">
                      Languages
                    </h5>

                  </div>

                  <p className="text-muted mb-0">

                    {Array.isArray(selected.languages)
                      ? selected.languages.join(', ') || 'Not specified'
                      : selected.languages || 'Not specified'}

                  </p>

                </Card.Body>
              </Card>

              {/* About */}
              <Card className="border-0 shadow-sm">

                <Card.Body className="p-4">

                  <h5 className="fw-bold mb-2">
                    About
                  </h5>

                  <p
                    className="text-muted mb-0"
                    style={{ lineHeight: 1.7 }}
                  >
                    {selected.description ||
                      'No additional information provided by this labourer.'}
                  </p>

                </Card.Body>
              </Card>

            </Modal.Body>

            {/* Modal Footer */}
            <Modal.Footer
              className="border-0 px-4 py-3"
              style={{ background: 'white' }}
            >

              <Button
                variant="light"
                className="px-4 border"
                onClick={closeModal}
              >
                Close
              </Button>

              <Button
                variant="primary"
                className="px-4 fw-semibold"
                disabled={!selected.isAvailable}
                onClick={() => bookLabourer(selected)}
              >
                {selected.isAvailable
                  ? 'Book Labourer →'
                  : 'Currently Unavailable'}
              </Button>

            </Modal.Footer>

          </>

        )}

      </Modal>

    </Container>
  );
};

export default LabourerList;
