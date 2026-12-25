import React, { useEffect, useState } from 'react';
import { Modal, Button, Badge } from 'react-bootstrap';
import {
  Mail, Phone, MapPin, Calendar, Briefcase, Clock,
  ShieldCheck, Star, IndianRupee, MessageSquare, X, Trash2
} from 'lucide-react';
import './UserDetailsModal.css';

const NOT_PROVIDED = 'Not provided';

const value = v => (v === undefined || v === null || v === '' ? NOT_PROVIDED : v);

const formatDateTime = v =>
  v && !Number.isNaN(new Date(v).getTime())
    ? new Date(v).toLocaleString('en-IN')
    : 'Not available';

const getInitials = name =>
  name.split(/\s+/).filter(Boolean).map(part => part[0]).join('').slice(0, 2).toUpperCase() || '?';

const UserDetailsModal = ({ user, onClose, onDelete, canDelete = false }) => {
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => setPhotoFailed(false), [user?._id]);

  if (!user) return null;

  const name = user.name || 'Unknown User';
  const role = (user.role || 'user').toLowerCase();
  const isLabourer = role === 'labourer';
  const location = [user.location?.city, user.location?.state, user.location?.pincode]
    .filter(Boolean)
    .join(', ');
  const skills = Array.isArray(user.skills) ? user.skills : [];
  const languages = Array.isArray(user.languages) ? user.languages : [];

  const details = [
    { icon: Mail, label: 'Email', value: value(user.email) },
    { icon: Phone, label: 'Phone', value: value(user.phone) },
    { icon: MapPin, label: 'Address', value: value(user.address || location) },
    { icon: ShieldCheck, label: 'Account Role', value: role },
    ...(isLabourer
      ? [
          { icon: Briefcase, label: 'Category', value: value(user.category) },
          { icon: Clock, label: 'Experience', value: user.experience != null ? `${user.experience} years` : NOT_PROVIDED },
          { icon: IndianRupee, label: 'Hourly Rate', value: user.hourlyRate != null ? `₹${user.hourlyRate}` : NOT_PROVIDED },
          { icon: Star, label: 'Rating', value: `${user.rating ?? 0} / 5` },
          { icon: MessageSquare, label: 'Reviews', value: user.totalReviews ?? 0 }
        ]
      : [])
  ];

  return (
    <Modal show centered onHide={onClose} size="lg" dialogClassName="user-details-dialog">
      <div className="ud-modal">
        <button type="button" className="ud-close" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>

        <div className="ud-header">
          {user.profilePhoto && !photoFailed ? (
            <img
              src={user.profilePhoto}
              alt={name}
              className="ud-avatar"
              onError={() => setPhotoFailed(true)}
            />
          ) : (
            <div className="ud-avatar ud-initials">{getInitials(name)}</div>
          )}

          <h4>{name}</h4>
          <p>{user.category || 'Labour Connect Member'}</p>
          <Badge className={`ud-role ${role}`}>{role}</Badge>
        </div>

        <div className="ud-body">
          <h6 className="ud-section-title">Personal Information</h6>
          <div className="ud-grid">
            {details.map(({ icon: Icon, label, value: item }) => (
              <div className="ud-info" key={label}>
                <span className="ud-icon"><Icon size={18} /></span>
                <div>
                  <small>{label}</small>
                  <strong>{item}</strong>
                </div>
              </div>
            ))}
          </div>

          {isLabourer && (user.description || skills.length > 0 || languages.length > 0) && (
            <>
              <h6 className="ud-section-title ud-section-gap">Skills & About</h6>

              {user.description && <p className="ud-about">{user.description}</p>}

              {skills.length > 0 && (
                <div className="ud-tags">
                  {skills.map((skill, index) => (
                    <span className="ud-tag" key={`${skill}-${index}`}>{skill}</span>
                  ))}
                </div>
              )}

              {languages.length > 0 && (
                <p className="ud-languages">
                  <small>Languages</small>
                  <strong>{languages.join(', ')}</strong>
                </p>
              )}
            </>
          )}

          <h6 className="ud-section-title ud-section-gap">Account Information</h6>
          <div className="ud-grid">
            <div className="ud-meta">
              <Calendar size={17} />
              <div><small>Joined</small><strong>{formatDateTime(user.createdAt)}</strong></div>
            </div>
            <div className="ud-meta">
              <Calendar size={17} />
              <div><small>Last Updated</small><strong>{formatDateTime(user.updatedAt)}</strong></div>
            </div>
          </div>

          {user.isAvailable !== undefined && (
            <div className="ud-availability">
              <span>Work Availability</span>
              <Badge bg={user.isAvailable ? 'success' : 'secondary'}>
                {user.isAvailable ? 'Available' : 'Busy'}
              </Badge>
            </div>
          )}

          <div className="ud-footer">
            {onDelete && (
              <Button
                variant="outline-danger"
                className="ud-delete"
                disabled={!canDelete}
                title={canDelete ? undefined : 'You can’t delete your own account'}
                onClick={() => onDelete(user)}
              >
                <Trash2 size={15} className="me-2" />Delete User
              </Button>
            )}

            <Button variant="light" onClick={onClose}>Close</Button>

            {user.phone && (
              <Button href={`tel:${user.phone}`}>
                <Phone size={15} className="me-2" />Call User
              </Button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default UserDetailsModal;
