import React, { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Link, useNavigate } from 'react-router-dom'
import { Button, Space, Avatar, Dropdown, Typography, message, Menu, Tooltip } from 'antd'
import { StyleProvider } from '@ant-design/cssinjs';
import { UserOutlined, LogoutOutlined, ExperimentOutlined, WalletOutlined, ReadOutlined, MenuOutlined, CloseOutlined, ArrowRightOutlined } from '@ant-design/icons'
import GeneratorPage from './pages/GeneratorPage'
import LibraryPage from './pages/LibraryPage'
import AuthPage from './pages/AuthPage'
import HomePage from './pages/HomePage';
import BookDetailPage from './pages/BookDetailPage';
import MockTestPage from './pages/MockTestPage';
import './components/AppHeader.css';

function AppLayout({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [tokenCount, setTokenCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Function to re-authenticate using a remember token
  const reAuth = async () => {
    const rememberToken = localStorage.getItem('remember_token');
    if (!rememberToken) return;

    try {
      const response = await fetch('https://quadrailearn.quadravise.com/api/auth/re-auth.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: rememberToken }),
      });

      const result = await response.json();

      if (response.ok && result.ok) {
        // Successfully re-authenticated, set new tokens and user
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
        if (result.remember_token) { // Store the new rotated remember token
          localStorage.setItem('remember_token', result.remember_token);
        }
        setUser(result.user);
        message.success(`Welcome back, ${result.user.name || result.user.username}!`);
      } else {
        // Re-auth failed, clear the invalid remember token
        localStorage.removeItem('remember_token');
      }
    } catch (error) {
      console.error('Re-authentication failed:', error);
      localStorage.removeItem('remember_token');
    }
  };

  useEffect(() => {
    const checkUser = () => {
      const storedUser = localStorage.getItem('user');
      setUser(storedUser ? JSON.parse(storedUser) : null);
      if (!storedUser) {
        reAuth(); // If no active session, try to re-authenticate
      }
    };

    const checkTokens = () => {
      setTokenCount(localStorage.getItem('token_count') || 0);
    };

    const handleLogout = () => {
      message.info('You have been logged out.');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('remember_token'); // Clear remember token on logout
      setUser(null);
      navigate('/');
    };

    checkUser(); // Initial check on mount
    checkTokens();

    // Listen for cross-tab storage changes
    window.addEventListener('storage', checkUser);
    window.addEventListener('storage', checkTokens);
    // Listen for explicit logout events from any component
    window.addEventListener('logout', handleLogout);

    const onScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };

    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('storage', checkUser);
      window.removeEventListener('storage', checkTokens);
      window.removeEventListener('logout', handleLogout);
      window.removeEventListener('scroll', onScroll);
    };
  }, [navigate]);

  const handleLogoutClick = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('remember_token'); // Also clear on manual logout
    setUser(null);
    navigate('/');
  };

  const menuItems = [
    {
      key: 'library',
      icon: <UserOutlined />,
      label: 'My Library',
      onClick: () => navigate('/library'),
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Logout',
      onClick: handleLogoutClick,
      danger: true,
    },
  ];

  const userMenu = (
    <div className="user-dropdown-menu">
      <div className="user-dropdown-header">
        <Avatar icon={<UserOutlined />} size="large" />
        <div className="user-dropdown-info">
          <Typography.Text strong>{user?.name || user?.username}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>{user?.email}</Typography.Text>
        </div>
      </div>
      <Menu items={menuItems} className="user-dropdown-nav" />
    </div>
  )

  return (
    <>
      <header className={`app-header${isScrolled ? ' is-scrolled' : ''}`}>
        <div className="app-header-inner">
          <div className="header-left">
            <NavLink to="/" className="header-logo">
              <img src="/vite.svg" alt="QuadraiLearn logo" className="header-logo__icon" />
              <span className="brand-text"> QuadraiLearn</span>
            </NavLink>
            <nav className="header-nav">
              <NavLink to="/library"><ReadOutlined /> <span className="nav-text">Library</span></NavLink>
              <NavLink to="/mock-tests"><ExperimentOutlined /> <span className="nav-text">Mock Tests</span></NavLink>
            </nav>
          </div>
          <div className="header-right">
            {/* Mobile menu toggle */}
            <button
              className="header-burger"
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <CloseOutlined /> : <MenuOutlined />}
            </button>
          </div>
        </div>
      </header>
      {/* Mobile navigation panel */}
      <div className={`mobile-nav${mobileOpen ? ' open' : ''}`} onClick={() => setMobileOpen(false)}>
        <div className="mobile-nav-panel" onClick={(e) => e.stopPropagation()}>
          <div className="mobile-nav-header">
            <div className="mobile-nav-brand">
              <img src="/vite.svg" alt="QuadraiLearn logo" className="mobile-nav-brand__icon" />
              <div className="mobile-nav-brand__text">
                <span className="mobile-nav-brand__name">QuadraiLearn</span>
                <span className="mobile-nav-brand__tagline">A knowledge repository for any question you ask</span>
              </div>
            </div>
            <p className="mobile-nav-header__copy">Pick up where you left off and explore the next chapter.</p>
          </div>
          <nav className="mobile-nav-links">
            <NavLink
              to="/library"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}
            >
              <span className="mobile-nav-link__icon">
                <ReadOutlined />
              </span>
              <div className="mobile-nav-link__text">
                <span className="mobile-nav-link__title">Library</span>
                <span className="mobile-nav-link__subtitle">Browse curated resources and saved reads</span>
              </div>
              <ArrowRightOutlined className="mobile-nav-link__chevron" />
            </NavLink>
            <NavLink
              to="/mock-tests"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}
            >
              <span className="mobile-nav-link__icon">
                <ExperimentOutlined />
              </span>
              <div className="mobile-nav-link__text">
                <span className="mobile-nav-link__title">Mock Tests</span>
                <span className="mobile-nav-link__subtitle">Challenge yourself with exam-style practice</span>
              </div>
              <ArrowRightOutlined className="mobile-nav-link__chevron" />
            </NavLink>
          </nav>
          <div className="mobile-nav-footer">
            {user ? (
              <button
                type="button"
                className="mobile-nav-action mobile-nav-action--signoff"
                onClick={() => { setMobileOpen(false); handleLogoutClick(); }}
              >
                <LogoutOutlined />
                <span>Sign Off</span>
              </button>
            ) : (
              <Link
                to="/auth"
                className="mobile-nav-action mobile-nav-action--login"
                onClick={() => setMobileOpen(false)}
              >
                <ArrowRightOutlined />
                <span>Login</span>
              </Link>
            )}
          </div>
        </div>
      </div>
      <main>{React.cloneElement(children, { user })}</main>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <StyleProvider hashPriority="high">
        <AppLayout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/generator" element={<GeneratorPage />} />
            <Route path="/library" element={<LibraryPage />} /> {/* LibraryPage will receive props via cloneElement */}
            <Route path="/book/:bookId" element={<BookDetailPage />} />
            <Route path="/mock-tests" element={<MockTestPage />} />
            <Route path="/auth" element={<AuthPage />} />
          </Routes>
        </AppLayout>
      </StyleProvider>
    </BrowserRouter>
  )
}
