
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal, Button, Spinner } from 'react-bootstrap';
import UserDetailsModal from './UserDetailsModal';
import './AdminDashboard.css';

/* =========================================
   CONFIGURATION & HELPERS
========================================= */

const API_URL = (
  process.env.REACT_APP_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

const INITIAL_STATS = {
  totalUsers: 0,
  totalLabourers: 0,
  totalEmployers: 0,
  totalBookings: 0,
  pendingBookings: 0,
  completedBookings: 0,
  totalReviews: 0
};

const STAT_CARDS = [
  ['totalUsers', 'Total Users'],
  ['totalLabourers', 'Labourers'],
  ['totalEmployers', 'Employers'],
  ['totalBookings', 'Total Bookings'],
  ['pendingBookings', 'Pending Bookings'],
  ['completedBookings', 'Completed Bookings'],
  ['totalReviews', 'Reviews']
];

const PAGE_SIZES = [5, 10, 20, 50];

const BOOKING_STATUSES = [
  ['pending', 'Pending'],
  ['accepted', 'Accepted'],
  ['confirmed', 'Confirmed'],
  ['in_progress', 'In Progress'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled']
];

const apiRequest = async (endpoint, { headers, ...options } = {}) => {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Your session has expired. Please log in again.');
  }

  const response = await fetch(`${API_URL}/api/admin${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...headers
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
};

const getSession = () => {
  try {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');

    return token && user?.role?.toLowerCase() === 'admin'
      ? user
      : null;
  } catch {
    return null;
  }
};

const formatDate = date => {
  if (!date) return 'N/A';

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? 'N/A'
    : parsed.toLocaleDateString('en-IN');
};

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';

const statusLabel = (status = '') =>
  status ? status.replace(/_/g, ' ') : 'Unknown';

/* =========================================
   CUSTOM HOOKS
========================================= */

const useDebounce = (value, delay = 350) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};

const usePagedList = (endpoint, listKey, filters, enabled) => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [nonce, setNonce] = useState(0);

  const [state, setState] = useState({
    items: [],
    total: 0,
    totalPages: 1,
    loading: true,
    error: ''
  });

  const filterKey = JSON.stringify(filters);

  useEffect(() => {
    if (!enabled) return undefined;

    const controller = new AbortController();

    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit)
    });

    Object.entries(JSON.parse(filterKey)).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });

    setState(current => ({
      ...current,
      loading: true,
      error: ''
    }));

    apiRequest(`${endpoint}?${params}`, {
      signal: controller.signal
    })
      .then(data => {
        const items = Array.isArray(data[listKey])
          ? data[listKey]
          : [];

        if (items.length === 0 && page > 1) {
          setPage(current => Math.max(1, current - 1));
          return;
        }

        setState({
          items,
          total: Number(data.total) || 0,
          totalPages: Number(data.totalPages) || 1,
          loading: false,
          error: ''
        });
      })
      .catch(err => {
        if (err.name === 'AbortError') return;

        setState(current => ({
          ...current,
          items: [],
          loading: false,
          error: err.message || 'Unable to load data.'
        }));
      });

    return () => controller.abort();
  }, [enabled, endpoint, listKey, page, limit, filterKey, nonce]);

  const reload = useCallback(() => {
    setNonce(current => current + 1);
  }, []);

  const changeLimit = useCallback(value => {
    setLimit(value);
    setPage(1);
  }, []);

  return {
    ...state,
    page,
    limit,
    setPage,
    changeLimit,
    reload
  };
};

/* =========================================
   REUSABLE COMPONENTS
========================================= */

const StatusBadge = ({ value }) => (
  <span className={`status-badge ${(value || '').toLowerCase()}`}>
    {statusLabel(value)}
  </span>
);

const ErrorBanner = ({ message, onRetry, onDismiss }) => {
  if (!message) return null;

  return (
    <div className="admin-error" role="alert">
      <span>{message}</span>

      <div className="admin-error-actions">
        {onRetry && (
          <button type="button" onClick={onRetry}>
            Try Again
          </button>
        )}

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
};

const Pagination = ({
  page,
  totalPages,
  total,
  noun,
  loading,
  onChange
}) => (
  <div className="admin-pagination">
    <span>
      Page {page} of {totalPages} ({total} {noun})
    </span>

    <div>
      <button
        type="button"
        className="btn-secondary"
        disabled={page <= 1 || loading}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>

      <button
        type="button"
        className="btn-secondary"
        disabled={page >= totalPages || loading}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </div>
  </div>
);

const PageSizeSelect = ({ value, onChange }) => (
  <select
    value={value}
    onChange={event => onChange(Number(event.target.value))}
    aria-label="Rows per page"
  >
    {PAGE_SIZES.map(size => (
      <option key={size} value={size}>
        {size} per page
      </option>
    ))}
  </select>
);

const ConfirmDialog = ({
  pending,
  busy,
  onCancel,
  onConfirm
}) => (
  <Modal
    show={Boolean(pending)}
    onHide={busy ? undefined : onCancel}
    centered
    dialogClassName="admin-confirm-dialog"
  >
    <Modal.Body>
      <h5 className="admin-confirm-title">
        Delete {pending?.kind}?
      </h5>

      <p className="admin-confirm-text">
        {pending?.kind === 'user'
          ? `${pending?.label} will be permanently removed, along with access to their account.`
          : `The booking between ${pending?.label} will be permanently removed.`}{' '}
        This cannot be undone.
      </p>

      <div className="admin-confirm-actions">
        <Button
          variant="light"
          disabled={busy}
          onClick={onCancel}
        >
          Keep {pending?.kind}
        </Button>

        <Button
          variant="danger"
          disabled={busy}
          onClick={onConfirm}
        >
          {busy ? (
            <>
              <Spinner size="sm" className="me-2" />
              Deleting...
            </>
          ) : (
            `Delete ${pending?.kind}`
          )}
        </Button>
      </div>
    </Modal.Body>
  </Modal>
);

/* =========================================
   ADMIN DASHBOARD
========================================= */

const AdminDashboard = () => {
  const navigate = useNavigate();

  const session = useMemo(getSession, []);
  const authorized = Boolean(session);

  const currentUserId = session?._id || session?.id;

  /* ---------------------------------------
     OVERVIEW
  --------------------------------------- */

  const [overview, setOverview] = useState({
    stats: INITIAL_STATS,
    recentBookings: [],
    categoryStats: [],
    loading: true,
    error: ''
  });

  const loadOverview = useCallback(async () => {
    setOverview(current => ({
      ...current,
      loading: true,
      error: ''
    }));

    try {
      const data = await apiRequest('/dashboard');

      setOverview({
        stats: {
          ...INITIAL_STATS,
          ...(data.stats || {})
        },
        recentBookings: Array.isArray(data.recentBookings)
          ? data.recentBookings
          : [],
        categoryStats: Array.isArray(data.categoryStats)
          ? data.categoryStats
          : [],
        loading: false,
        error: ''
      });
    } catch (err) {
      setOverview(current => ({
        ...current,
        loading: false,
        error: err.message || 'Unable to load dashboard statistics.'
      }));
    }
  }, []);

  /* ---------------------------------------
     USERS
  --------------------------------------- */

  const [userRole, setUserRole] = useState('');
  const [userCategory, setUserCategory] = useState('');
  const [userSearch, setUserSearch] = useState('');

  const debouncedSearch = useDebounce(userSearch.trim());

  const userFilters = useMemo(
    () => ({
      role: userRole,
      category: userCategory,
      search: debouncedSearch
    }),
    [userRole, userCategory, debouncedSearch]
  );

  const users = usePagedList(
    '/users',
    'users',
    userFilters,
    authorized
  );

  /* ---------------------------------------
     BOOKINGS
  --------------------------------------- */

  const [bookingStatus, setBookingStatus] = useState('');

  const bookingFilters = useMemo(
    () => ({ status: bookingStatus }),
    [bookingStatus]
  );

  const bookings = usePagedList(
    '/bookings',
    'bookings',
    bookingFilters,
    authorized
  );

  /* ---------------------------------------
     UI STATE
  --------------------------------------- */

  const [selectedUser, setSelectedUser] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const toastTimer = useRef(null);

  const notify = useCallback((type, text) => {
    clearTimeout(toastTimer.current);

    setToast({ type, text });

    toastTimer.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  useEffect(() => {
    return () => clearTimeout(toastTimer.current);
  }, []);

  /* ---------------------------------------
     ACCESS CHECK
  --------------------------------------- */

  useEffect(() => {
    if (!authorized) {
      navigate('/dashboard', { replace: true });
    }
  }, [authorized, navigate]);

  /* ---------------------------------------
     INITIAL DATA LOAD
  --------------------------------------- */

  useEffect(() => {
    if (authorized) {
      loadOverview();
    }
  }, [authorized, loadOverview]);

  /* ---------------------------------------
     DELETE ACTIONS
  --------------------------------------- */

  const requestUserDelete = user => {
    setSelectedUser(null);

    setPendingDelete({
      kind: 'user',
      id: user._id,
      label: user.name || user.email || 'This user'
    });
  };

  const requestBookingDelete = booking => {
    setPendingDelete({
      kind: 'booking',
      id: booking._id,
      label: `${booking.employer?.name || 'an employer'} and ${
        booking.labourer?.name || 'a labourer'
      }`
    });
  };

  const confirmDelete = async () => {
    if (!pendingDelete || deleting) return;

    setDeleting(true);

    try {
      const data = await apiRequest(
        `/${pendingDelete.kind === 'user' ? 'users' : 'bookings'}/${pendingDelete.id}`,
        { method: 'DELETE' }
      );

      notify(
        'success',
        data.message ||
          `${pendingDelete.kind === 'user' ? 'User' : 'Booking'} deleted.`
      );

      setPendingDelete(null);

      loadOverview();
      users.reload();
      bookings.reload();
    } catch (err) {
      notify('error', err.message || 'Unable to delete.');
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  /* ---------------------------------------
     DERIVED DATA
  --------------------------------------- */

  const categoryOptions = useMemo(() => {
    const values = [
      ...overview.categoryStats.map(item => item._id),
      ...users.items.map(user => user.category),
      userCategory
    ];

    return [...new Set(values.filter(Boolean))].sort((a, b) =>
      a.localeCompare(b)
    );
  }, [overview.categoryStats, users.items, userCategory]);

  const visibleUsers = useMemo(() => {
    const search = debouncedSearch.toLowerCase();

    return users.items.filter(user => {
      const matchesSearch =
        !search ||
        [user.name, user.email, user.role, user.phone].some(field =>
          field?.toLowerCase().includes(search)
        );

      const matchesCategory =
        !userCategory ||
        (user.category || '').toLowerCase() ===
          userCategory.toLowerCase();

      return matchesSearch && matchesCategory;
    });
  }, [users.items, debouncedSearch, userCategory]);

  const isSelf = user =>
    currentUserId && user._id === currentUserId;

  /* ---------------------------------------
     CONDITIONAL RETURN
     IMPORTANT: Keep this AFTER all hooks.
  --------------------------------------- */

  if (!authorized) return null;

  /* =========================================
     RENDER
  ========================================= */

  return (
    <div className="admin-container">

      {/* HEADER */}

      <header className="admin-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Manage the Labour Connect platform.</p>
        </div>
      </header>

      {/* PLATFORM OVERVIEW */}

      <section className="admin-section">
        <div className="section-heading">
          <div>
            <h2>Platform Overview</h2>
            <p>Overall statistics for Labour Connect.</p>
          </div>
        </div>

        <ErrorBanner
          message={overview.error}
          onRetry={loadOverview}
        />

        {overview.loading ? (
          <div className="loading">
            Loading statistics...
          </div>
        ) : (
          <div className="stats-grid">
            {STAT_CARDS.map(([key, label]) => (
              <div className="stat-card" key={key}>
                <span>{label}</span>
                <strong>{overview.stats[key]}</strong>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CATEGORIES AND RECENT BOOKINGS */}

      <section className="dashboard-two-columns">

        <div className="admin-panel">
          <h2>Labourers by Category</h2>

          {overview.categoryStats.length === 0 ? (
            <p className="empty-message">
              No category statistics yet.
            </p>
          ) : (
            <div className="category-list">
              {overview.categoryStats.map((item, index) => (
                <div
                  className="category-item"
                  key={item._id || index}
                >
                  <span>{item._id || 'Uncategorized'}</span>
                  <strong>{item.count}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="admin-panel">
          <h2>Recent Bookings</h2>

          {overview.recentBookings.length === 0 ? (
            <p className="empty-message">
              No recent bookings.
            </p>
          ) : (
            <div className="recent-booking-list">
              {overview.recentBookings.map(booking => (
                <div
                  className="recent-booking-item"
                  key={booking._id}
                >
                  <div>
                    <strong>
                      {booking.employer?.name || 'Unknown employer'}
                    </strong>

                    <span>
                      Labourer: {booking.labourer?.name || 'N/A'}
                    </span>
                  </div>

                  <div className="recent-booking-meta">
                    <StatusBadge value={booking.status} />
                    <small>{formatDate(booking.createdAt)}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </section>

      {/* USER MANAGEMENT */}

      <section className="admin-panel admin-table-section">
        <div className="section-heading">
          <div>
            <h2>User Management</h2>
            <p>{users.total} registered users</p>
          </div>
        </div>

        <div className="table-controls">
          <input
            type="search"
            placeholder="Search by name, email, phone or role..."
            value={userSearch}
            onChange={event => {
              setUserSearch(event.target.value);
              users.setPage(1);
            }}
            aria-label="Search users"
          />

          <select
            value={userRole}
            onChange={event => {
              setUserRole(event.target.value);
              users.setPage(1);
            }}
            aria-label="Filter by role"
          >
            <option value="">All Roles</option>
            <option value="labourer">Labourers</option>
            <option value="employer">Employers</option>
            <option value="admin">Admins</option>
          </select>

          <select
            value={userCategory}
            onChange={event => {
              setUserCategory(event.target.value);
              users.setPage(1);
            }}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>

            {categoryOptions.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <PageSizeSelect
            value={users.limit}
            onChange={users.changeLimit}
          />
        </div>

        <ErrorBanner
          message={users.error}
          onRetry={users.reload}
        />

        {users.loading ? (
          <div className="loading">Loading users...</div>
        ) : (
          <>
            <div className="table-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Category</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleUsers.map(user => (
                    <tr key={user._id}>
                      <td>
                        <div className="user-cell">
                          <span
                            className="user-cell-avatar"
                            aria-hidden="true"
                          >
                            {getInitials(user.name)}
                          </span>

                          <span>
                            {user.name || 'N/A'}

                            {isSelf(user) && (
                              <em className="you-tag">You</em>
                            )}
                          </span>
                        </div>
                      </td>

                      <td>{user.email || 'N/A'}</td>
                      <td>{user.phone || 'N/A'}</td>

                      <td>
                        <StatusBadge value={user.role || 'N/A'} />
                      </td>

                      <td>{user.category || 'N/A'}</td>
                      <td>{formatDate(user.createdAt)}</td>

                      <td className="action-buttons">
                        <button
                          type="button"
                          className="btn-info btn-sm"
                          onClick={() => setSelectedUser(user)}
                        >
                          View
                        </button>

                        <button
                          type="button"
                          className="btn-danger btn-sm"
                          disabled={deleting || isSelf(user)}
                          title={
                            isSelf(user)
                              ? 'You cannot delete your own account'
                              : undefined
                          }
                          onClick={() => requestUserDelete(user)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}

                  {visibleUsers.length === 0 && (
                    <tr>
                      <td colSpan="7" className="empty-message">
                        No users match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={users.page}
              totalPages={users.totalPages}
              total={users.total}
              noun="users"
              loading={users.loading}
              onChange={users.setPage}
            />
          </>
        )}
      </section>

      {/* BOOKING MANAGEMENT */}

      <section className="admin-panel admin-table-section">
        <div className="section-heading">
          <div>
            <h2>Booking Management</h2>
            <p>{bookings.total} total bookings</p>
          </div>
        </div>

        <div className="table-controls">
          <select
            value={bookingStatus}
            onChange={event => {
              setBookingStatus(event.target.value);
              bookings.setPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>

            {BOOKING_STATUSES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <PageSizeSelect
            value={bookings.limit}
            onChange={bookings.changeLimit}
          />
        </div>

        <ErrorBanner
          message={bookings.error}
          onRetry={bookings.reload}
        />

        {bookings.loading ? (
          <div className="loading">Loading bookings...</div>
        ) : (
          <>
            <div className="table-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Employer</th>
                    <th>Employer Email</th>
                    <th>Labourer</th>
                    <th>Labourer Email</th>
                    <th>Status</th>
                    <th>Booked On</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {bookings.items.map(booking => (
                    <tr key={booking._id}>
                      <td>{booking.employer?.name || 'N/A'}</td>
                      <td>{booking.employer?.email || 'N/A'}</td>
                      <td>{booking.labourer?.name || 'N/A'}</td>
                      <td>{booking.labourer?.email || 'N/A'}</td>

                      <td>
                        <StatusBadge value={booking.status} />
                      </td>

                      <td>{formatDate(booking.createdAt)}</td>

                      <td className="action-buttons">
                        <button
                          type="button"
                          className="btn-danger btn-sm"
                          disabled={deleting}
                          onClick={() => requestBookingDelete(booking)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}

                  {bookings.items.length === 0 && (
                    <tr>
                      <td colSpan="7" className="empty-message">
                        No bookings found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={bookings.page}
              totalPages={bookings.totalPages}
              total={bookings.total}
              noun="bookings"
              loading={bookings.loading}
              onChange={bookings.setPage}
            />
          </>
        )}
      </section>

      {/* USER DETAILS MODAL */}

      <UserDetailsModal
        user={selectedUser}
        canDelete={selectedUser ? !isSelf(selectedUser) : false}
        onDelete={requestUserDelete}
        onClose={() => setSelectedUser(null)}
      />

      {/* DELETE CONFIRMATION MODAL */}

      <ConfirmDialog
        pending={pendingDelete}
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />

      {/* TOAST NOTIFICATION */}

      {toast && (
        <div
          className={`admin-toast ${toast.type}`}
          role="status"
          aria-live="polite"
        >
          {toast.text}
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
