
import React, { useState } from 'react';
import {
  Form,
  Button,
  Alert,
  Row,
  Col
} from 'react-bootstrap';

import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, UserPlus } from 'lucide-react';

/* Password field - keep outside Register component */
const PasswordField = ({
  label,
  name,
  value,
  onChange,
  visible,
  toggle,
  placeholder
}) => (
  <Form.Group className="mb-3">
    <Form.Label>{label} *</Form.Label>

    <div className="password-input-wrapper">
      <Form.Control
        type={visible ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete="new-password"
        required
      />

      <button
        type="button"
        className="password-toggle"
        onClick={toggle}
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  </Form.Group>
);

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'employer',
    phone: '',
    address: '',
    category: '',
    hourlyRate: '',
    location: {
      city: '',
      state: '',
      pincode: ''
    }
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const categories = [
    'Construction Labour',
    'General Helper',
    'Factory Worker',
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
    'Warehouse Worker',
    'Driver',
    'Housekeeping',
    'Cook',
    'Other'
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name.startsWith('location.')) {
      const field = name.split('.')[1];

      setFormData(prev => ({
        ...prev,
        location: {
          ...prev.location,
          [field]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const validateForm = () => {
    const {
      name,
      email,
      password,
      confirmPassword,
      role,
      category
    } = formData;

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please fill in all required fields.');
      return false;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return false;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      return false;
    }

    if (role === 'labourer' && !category) {
      setError('Please select a work category.');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) return;

    setLoading(true);

    try {
      const registrationData = {
        ...formData,
        location: { ...formData.location }
      };

      const result = await register(registrationData);

      if (result.success) {
        navigate('/dashboard');
      } else {
        setError(result.error || 'Registration failed.');
      }
    } catch (err) {
      console.error('Registration error:', err);
      setError('Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container register-container">

        {/* Header */}
        <div className="auth-heading">
          <div className="auth-icon">
            <UserPlus size={25} />
          </div>

          <h2>Create Account</h2>
          <p>Join Labour Connect and get started</p>
        </div>

        {/* Error */}
        {error && (
          <Alert variant="danger" className="auth-alert">
            {error}
          </Alert>
        )}

        <Form onSubmit={handleSubmit} className="auth-form">

          {/* Basic Information */}
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Full Name *</Form.Label>
                <Form.Control
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Email Address *</Form.Label>
                <Form.Control
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </Form.Group>
            </Col>
          </Row>

          {/* Passwords */}
          <Row>
            <Col md={6}>
              <PasswordField
                label="Password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                visible={showPassword}
                toggle={() => setShowPassword(prev => !prev)}
                placeholder="At least 6 characters"
              />
            </Col>

            <Col md={6}>
              <PasswordField
                label="Confirm Password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                visible={showConfirmPassword}
                toggle={() => setShowConfirmPassword(prev => !prev)}
                placeholder="Re-enter password"
              />
            </Col>
          </Row>

          {/* Account Type */}
          <Form.Group className="mb-3">
            <Form.Label>I want to *</Form.Label>

            <div className="role-options">
              <Form.Check
                type="radio"
                id="employer"
                name="role"
                value="employer"
                label="Hire workers"
                checked={formData.role === 'employer'}
                onChange={handleChange}
              />

              <Form.Check
                type="radio"
                id="labourer"
                name="role"
                value="labourer"
                label="Find work"
                checked={formData.role === 'labourer'}
                onChange={handleChange}
              />
            </div>
          </Form.Group>

          {/* Labourer Details */}
          {formData.role === 'labourer' && (
            <Row>
              <Col md={7}>
                <Form.Group className="mb-3">
                  <Form.Label>Work Category *</Form.Label>

                  <Form.Select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select work category</option>

                    {categories.map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col md={5}>
                <Form.Group className="mb-3">
                  <Form.Label>Hourly Rate (₹)</Form.Label>

                  <Form.Control
                    type="number"
                    name="hourlyRate"
                    value={formData.hourlyRate}
                    onChange={handleChange}
                    placeholder="Expected rate"
                    min="0"
                  />
                </Form.Group>
              </Col>
            </Row>
          )}

          {/* Contact Information */}
          <div className="auth-section-label">
            Contact Information
          </div>

          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Phone Number</Form.Label>

                <Form.Control
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  autoComplete="tel"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Address</Form.Label>

                <Form.Control
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Enter your address"
                  autoComplete="street-address"
                />
              </Form.Group>
            </Col>
          </Row>

          {/* Location */}
          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>City</Form.Label>

                <Form.Control
                  type="text"
                  name="location.city"
                  value={formData.location.city}
                  onChange={handleChange}
                  placeholder="City"
                  autoComplete="address-level2"
                />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>State</Form.Label>

                <Form.Control
                  type="text"
                  name="location.state"
                  value={formData.location.state}
                  onChange={handleChange}
                  placeholder="State"
                  autoComplete="address-level1"
                />
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Pincode</Form.Label>

                <Form.Control
                  type="text"
                  name="location.pincode"
                  value={formData.location.pincode}
                  onChange={handleChange}
                  placeholder="Pincode"
                  autoComplete="postal-code"
                />
              </Form.Group>
            </Col>
          </Row>

          {/* Submit */}
          <Button
            type="submit"
            className="auth-btn"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </Button>

        </Form>

        {/* Footer */}
        <div className="auth-footer">
          Already have an account?{' '}
          <Link to="/login">Sign In</Link>
        </div>

      </div>
    </div>
  );
};

export default Register;
