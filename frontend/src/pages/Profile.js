
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Phone, MapPin, Calendar, ShieldCheck, Edit3, ArrowLeft, Save, X, Briefcase } from 'lucide-react';
import './Profile.css';
import default_profile from '../assets/images/Default_profile.jpg';

const API_BASE_URL = (
  process.env.REACT_APP_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

const Profile = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: ''
  });

  const fetchUserProfile = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(
        `${API_BASE_URL}/api/users/profile`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
        return;
      }

      if (!response.ok) {
        throw new Error('Unable to fetch profile information.');
      }

      const data = await response.json();
      const userData = data.user || data;

      setUser(userData);

      setFormData({
        name: userData.name || '',
        email: userData.email || '',
        phone: userData.phone || '',
        address: userData.address || ''
      });

    } catch (err) {
      console.error('Error fetching profile:', err);
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchUserProfile();
  }, [fetchUserProfile]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData(previous => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError('');
      setMessage('');

      const token = localStorage.getItem('token');

      const response = await fetch(
        `${API_BASE_URL}/api/users/profile`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formData)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update profile.');
      }

      const updatedUser = data.user || data;

      setUser(previous => ({
        ...previous,
        ...updatedUser
      }));

      setFormData({
        name: updatedUser.name ?? formData.name,
        email: updatedUser.email ?? formData.email,
        phone: updatedUser.phone ?? formData.phone,
        address: updatedUser.address ?? formData.address
      });

      setEditing(false);
      setMessage('Your profile has been updated successfully.');

    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };



  const handleBack = () => {
    if (user?.role?.toLowerCase() === 'admin') {
      navigate('/admin-dashboard');
    } else {
      navigate('/dashboard');
    }
  };

  const handleCancel = () => {
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      address: user?.address || ''
    });

    setEditing(false);
    setError('');
  };

  const getRoleLabel = (role) => {
    const roles = {
      admin: 'Administrator',
      labourer: 'Labourer',
      employer: 'Employer'
    };

    return roles[role?.toLowerCase()] || 'User';
  };

  const getInitials = (name) => {
    if (!name) return 'U';

    return name
      .trim()
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('');
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-loading">
          <div className="profile-spinner"></div>
          <h3>Loading your profile...</h3>
          <p>Please wait a moment.</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="profile-page">
        <div className="profile-error-card">
          <User size={42} />
          <h2>Profile unavailable</h2>
          <p>{error || 'We could not load your profile.'}</p>
          <button onClick={() => navigate('/login')} className="profile-primary-btn">
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">

      <div className="profile-wrapper">

        {/* Top navigation */}
        <div className="profile-topbar">
          <button className="profile-back-btn" onClick={handleBack}>
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>

         
        </div>

        {/* Profile heading */}
        <div className="profile-heading">
          <div>
            <span className="profile-eyebrow">ACCOUNT SETTINGS</span>
            <h1>My Profile</h1>
            <p>Manage your personal information and account details.</p>
          </div>
        </div>

        {message && (
          <div className="profile-alert profile-success">
            {message}
            <button onClick={() => setMessage('')} aria-label="Dismiss">
              ×
            </button>
          </div>
        )}

        {error && (
          <div className="profile-alert profile-error">
            {error}
            <button onClick={() => setError('')} aria-label="Dismiss">
              ×
            </button>
          </div>
        )}

        {/* Main profile layout */}
        <div className="profile-layout">

          {/* Left profile card */}
          <aside className="profile-sidebar">
            <div className="profile-avatar-section">

              <div className="profile-avatar">
                {user.profilePhoto ? (
                  <img
                    src={user.profilePhoto}
                    alt={user.name || 'Profile'}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = default_profile;
                    }}
                  />
                ) : (
                  <div className="profile-initials">
                    {getInitials(user.name)}
                  </div>
                )}
              </div>

              <h2>{user.name || 'User'}</h2>
              <p className="profile-email">{user.email || 'No email provided'}</p>

              <span className={`profile-role ${user.role?.toLowerCase() || 'user'}`}>
                <ShieldCheck size={15} />
                {getRoleLabel(user.role)}
              </span>

            </div>

            <div className="profile-sidebar-divider"></div>

            <div className="profile-member-info">
              <div className="member-info-icon">
                <Calendar size={18} />
              </div>
              <div>
                <span>Member Since</span>
                <strong>
                  {user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })
                    : 'Not available'}
                </strong>
              </div>
            </div>

            <div className="profile-member-info">
              <div className="member-info-icon">
                <Briefcase size={18} />
              </div>
              <div>
                <span>Account Type</span>
                <strong>{getRoleLabel(user.role)}</strong>
              </div>
            </div>
          </aside>

          {/* Right profile details */}
          <main className="profile-main-card">

            <div className="profile-card-heading">
              <div>
                <h2>Personal Information</h2>
                <p>Your personal details and contact information.</p>
              </div>

              {!editing && (
                <button
                  className="profile-edit-btn"
                  onClick={() => {
                    setEditing(true);
                    setMessage('');
                    setError('');
                  }}
                >
                  <Edit3 size={16} />
                  Edit Profile
                </button>
              )}
            </div>

            {!editing ? (

              /* View mode */
              <div className="profile-details-grid">

                <div className="profile-detail-item">
                  <div className="detail-icon">
                    <User size={19} />
                  </div>
                  <div>
                    <span>Full Name</span>
                    <strong>{user.name || 'Not provided'}</strong>
                  </div>
                </div>

                <div className="profile-detail-item">
                  <div className="detail-icon">
                    <Mail size={19} />
                  </div>
                  <div>
                    <span>Email Address</span>
                    <strong>{user.email || 'Not provided'}</strong>
                  </div>
                </div>

                <div className="profile-detail-item">
                  <div className="detail-icon">
                    <Phone size={19} />
                  </div>
                  <div>
                    <span>Phone Number</span>
                    <strong>{user.phone || 'Not provided'}</strong>
                  </div>
                </div>

                <div className="profile-detail-item profile-address-item">
                  <div className="detail-icon">
                    <MapPin size={19} />
                  </div>
                  <div>
                    <span>Address</span>
                    <strong>{user.address || 'Not provided'}</strong>
                  </div>
                </div>

              </div>

            ) : (

              /* Edit mode */
              <form onSubmit={handleSubmit} className="profile-form">

                <div className="profile-form-grid">

                  <div className="profile-form-group">
                    <label htmlFor="name">Full Name</label>
                    <div className="profile-input-wrapper">
                      <User size={18} />
                      <input
                        type="text"
                        id="name"
                        name="name"
                        placeholder="Enter your full name"
                        value={formData.name}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                  </div>

                  <div className="profile-form-group">
                    <label htmlFor="email">Email Address</label>
                    <div className="profile-input-wrapper">
                      <Mail size={18} />
                      <input
                        type="email"
                        id="email"
                        name="email"
                        placeholder="Enter your email"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                      />
                    </div>
                  </div>

                  <div className="profile-form-group">
                    <label htmlFor="phone">Phone Number</label>
                    <div className="profile-input-wrapper">
                      <Phone size={18} />
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        placeholder="Enter your phone number"
                        value={formData.phone}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="profile-form-group profile-full-width">
                    <label htmlFor="address">Address</label>
                    <div className="profile-input-wrapper profile-textarea-wrapper">
                      <MapPin size={18} />
                      <textarea
                        id="address"
                        name="address"
                        placeholder="Enter your complete address"
                        value={formData.address}
                        onChange={handleInputChange}
                        rows="4"
                      />
                    </div>
                  </div>

                </div>

                <div className="profile-form-actions">
                  <button
                    type="submit"
                    className="profile-primary-btn"
                    disabled={saving}
                  >
                    <Save size={17} />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>

                  <button
                    type="button"
                    className="profile-cancel-btn"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    <X size={17} />
                    Cancel
                  </button>
                </div>

              </form>
            )}

          </main>
        </div>

        <div className="profile-footer">
          <ShieldCheck size={16} />
          Your account information is securely managed.
        </div>

      </div>
    </div>
  );
};

export default Profile;
