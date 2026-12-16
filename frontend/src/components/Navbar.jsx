import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Heart,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Shield,
  Tag,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Logo from './Logo.jsx';
import Avatar from './Avatar.jsx';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const userRef = useRef(null);

  const closeAll = () => {
    setMenuOpen(false);
    setUserOpen(false);
  };

  // Close menus after navigating or when the account changes.
  useEffect(() => {
    closeAll();
  }, [location.pathname, location.search, user?.id]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 900) setMenuOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!userOpen) return undefined;

    const onPointerDown = (event) => {
      if (userRef.current && !userRef.current.contains(event.target)) {
        setUserOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setUserOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [userOpen]);

  const handleLogout = () => {
    closeAll();
    logout();
    toast.info('You have been logged out');
    navigate('/');
  };

  const navClass = ({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`;

  return (
    <header className={`navbar${scrolled ? ' is-scrolled' : ''}`}>
      <div className="container navbar-inner">
        <Logo />

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/browse" className={navClass}>
            Browse
          </NavLink>
          <NavLink to="/sell" className={navClass}>
            Sell an item
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <Link
                to="/favorites"
                className="nav-icon-btn"
                aria-label="Favorites"
                title="Favorites"
              >
                <Heart size={20} />
              </Link>
              <Link
                to="/messages"
                className="nav-icon-btn"
                aria-label="Messages"
                title="Messages"
              >
                <MessageCircle size={20} />
              </Link>
              <Link to="/sell" className="btn btn-primary btn-sm nav-sell-btn">
                <Plus size={16} strokeWidth={2.6} /> Sell
              </Link>

              <div className="user-menu" ref={userRef}>
                <button
                  type="button"
                  className="user-trigger"
                  onClick={() => setUserOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={userOpen}
                >
                  <Avatar name={user.name} size="sm" />
                  <span className="user-trigger-name">
                    {user.name.split(' ')[0]}
                  </span>
                  <ChevronDown
                    size={15}
                    className={userOpen ? 'rot' : ''}
                    aria-hidden="true"
                  />
                </button>

                {userOpen && (
                  <div className="user-dropdown" role="menu">
                    <div className="user-dropdown-head">
                      <Avatar name={user.name} size="md" />
                      <div>
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                      </div>
                    </div>

                    <div className="user-dropdown-links">
                      <Link
                        to="/my-listings"
                        role="menuitem"
                        className="dropdown-item"
                      >
                        <Tag size={17} /> My listings
                      </Link>
                      <Link
                        to="/favorites"
                        role="menuitem"
                        className="dropdown-item"
                      >
                        <Heart size={17} /> Favorites
                      </Link>
                      <Link
                        to="/messages"
                        role="menuitem"
                        className="dropdown-item"
                      >
                        <MessageCircle size={17} /> Messages
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          role="menuitem"
                          className="dropdown-item"
                        >
                          <Shield size={17} /> Admin dashboard
                        </Link>
                      )}
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      className="dropdown-item dropdown-logout"
                      onClick={handleLogout}
                    >
                      <LogOut size={17} /> Log out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm nav-auth-btn">
                Log in
              </Link>
              <Link
                to="/register"
                className="btn btn-primary btn-sm nav-auth-btn"
              >
                Sign up
              </Link>
            </>
          )}

          <button
            type="button"
            className="nav-burger"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-menu" id="mobile-menu">
          <nav className="container mobile-menu-inner" aria-label="Mobile navigation">
            <NavLink to="/browse" className={navClass}>
              Browse listings
            </NavLink>
            <NavLink to="/sell" className={navClass}>
              Sell an item
            </NavLink>
            {user && (
              <NavLink to="/favorites" className={navClass}>
                Favorites
              </NavLink>
            )}
            {user && (
              <NavLink to="/messages" className={navClass}>
                Messages
              </NavLink>
            )}
            {user && (
              <NavLink to="/my-listings" className={navClass}>
                My listings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navClass}>
                Admin dashboard
              </NavLink>
            )}

            {user ? (
              <div className="mobile-user">
                <div className="mobile-user-info">
                  <Avatar name={user.name} size="sm" />
                  <div>
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-block"
                  onClick={handleLogout}
                >
                  <LogOut size={16} /> Log out
                </button>
              </div>
            ) : (
              <div className="mobile-auth">
                <Link to="/login" className="btn btn-outline btn-block">
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary btn-block">
                  Create an account
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
