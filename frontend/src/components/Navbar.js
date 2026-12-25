import React from 'react';
import {
  Navbar as BSNavbar,
  Nav,
  Container,
  NavDropdown
} from 'react-bootstrap';

import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  User,
  LayoutDashboard,
  LogOut
} from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role?.toLowerCase() === 'admin';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <BSNavbar bg="dark" variant="dark" expand="lg" sticky="top">
      <Container>
        <BSNavbar.Brand as={Link} to="/" className="fw-bold">
          Labour Connect
        </BSNavbar.Brand>

        <BSNavbar.Toggle aria-controls="basic-navbar-nav" />

        <BSNavbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            <Nav.Link as={Link} to="/">
              Home
            </Nav.Link>

            <Nav.Link as={Link} to="/labourers">
              Find Labourers
            </Nav.Link>
          </Nav>

          <Nav className="ms-auto align-items-lg-center">
            {user ? (
              <>
                <Nav.Link as={Link} to="/dashboard" className="me-lg-2">
                  Dashboard
                </Nav.Link>

                {isAdmin && (
                  <Nav.Link
                    as={Link}
                    to="/admin-dashboard"
                    className="me-lg-2"
                  >
                    Admin Dashboard
                  </Nav.Link>
                )}

                <NavDropdown
                  id="user-dropdown"
                  align="end"
                  className="user-navbar-dropdown"
                  title={
                    <span className="account-trigger">
                      <span className="account-avatar">
                        {(user.name || 'U').charAt(0).toUpperCase()}
                      </span>
                      <span className="account-name">
                        {user.name || 'User'}
                      </span>
                    </span>
                  }
                >
                  <div className="account-menu-header">
                    <div className="account-avatar account-avatar-large">
                      {(user.name || 'U').charAt(0).toUpperCase()}
                    </div>

                    <div className="account-info">
                      <strong>{user.name || 'User'}</strong>
                      <span>{user.email || 'Account'}</span>
                      <span className="account-role">
                        {(user.role || 'user').toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <NavDropdown.Divider />

                  <NavDropdown.Item as={Link} to="/profile">
                    <User size={17} />
                    <span>My Profile</span>
                  </NavDropdown.Item>

                  <NavDropdown.Item as={Link} to="/dashboard">
                    <LayoutDashboard size={17} />
                    <span>Dashboard</span>
                  </NavDropdown.Item>

                  <NavDropdown.Divider />

                  <NavDropdown.Item
                    onClick={handleLogout}
                    className="logout-item"
                  >
                    <LogOut size={17} />
                    <span>Sign out</span>
                  </NavDropdown.Item>
                </NavDropdown>
              </>
            ) : (
              <>
                <Nav.Link as={Link} to="/login">
                  Login
                </Nav.Link>

                <Nav.Link as={Link} to="/register">
                  Register
                </Nav.Link>
              </>
            )}
          </Nav>
        </BSNavbar.Collapse>
      </Container>
    </BSNavbar>
  );
};

export default Navbar;