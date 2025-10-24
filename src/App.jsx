import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { Button, Space, Avatar, Dropdown, Typography, message, Menu, Tooltip } from 'antd'
import { StyleProvider } from '@ant-design/cssinjs';
import { UserOutlined, LogoutOutlined, ExperimentOutlined, WalletOutlined, ReadOutlined, MenuOutlined, CloseOutlined, ArrowRightOutlined, PlusCircleOutlined } from '@ant-design/icons'
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import CloudDownloadOutlinedIcon from '@mui/icons-material/CloudDownloadOutlined';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import GeneratorPage from './pages/GeneratorPage'
import LibraryPage from './pages/LibraryPage'
import AuthPage from './pages/AuthPage'
import HomePage from './pages/HomePage';
import BookDetailPage from './pages/BookDetailPage';
import MockTestPage from './pages/MockTestPage';
import { AddTokenPage } from './pages/AddTokenPage';
import { DownloadedBooksPage } from './pages/DownloadedBooksPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { UserProvider, useUser } from './pages/UserContext';
import './styles/global.css'; // Import global styles
import './components/AppHeader.css';

function AppLayout({ children }) {
  const navigate = useNavigate();
  const { user, updateUser } = useUser();
  const tokenCount = user?.tokens ?? 0;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const location = useLocation();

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
        updateUser(result.user);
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
      const storedUser = localStorage.getItem('user'); // Keep this to check for session existence
      // The user state is now primarily managed by UserProvider
      if (!storedUser) {
        reAuth(); // If no active session, try to re-authenticate
      }
    };

    const handleLogout = () => {
      message.info('You have been logged out.');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('remember_token'); // Clear remember token on logout
      updateUser(null);
      navigate('/');
    };

    checkUser(); // Initial check on mount

    // Listen for cross-tab storage changes
    window.addEventListener('storage', checkUser);
    // Listen for explicit logout events from any component
    window.addEventListener('logout', handleLogout);

    const onScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };

    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('storage', checkUser);
      window.removeEventListener('logout', handleLogout);
      window.removeEventListener('scroll', onScroll);
    }; // updateUser is now from context
  }, [navigate, updateUser]);

  const handleLogoutClick = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('remember_token'); // Also clear on manual logout
    updateUser(null);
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
      key: 'add-token',
      icon: <PlusCircleOutlined />,
      label: 'Add Tokens',
      onClick: () => navigate('/add-token'),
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
            {user ? (
              <Space align="center" size="middle">
                <Tooltip title="Tokens Available">
                  <Link to="/add-token" className="header-token-balance">
                    <WalletOutlined />
                    <span>{tokenCount}</span>
                  </Link>
                </Tooltip>
                <Dropdown overlay={userMenu} trigger={['click']} placement="bottomRight">
                  <Avatar icon={<UserOutlined />} className="header-avatar" />
                </Dropdown>
              </Space>
            ) : (
              <Space align="center">
                <Button type="primary" onClick={() => navigate('/auth')}>Login</Button>
              </Space>
            )}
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
      <main className="app-main-content">{React.cloneElement(children, { user })}</main>

      {/* Global Mobile Bottom Navigation */}
      {user && (
        <>
          <nav className="mobile-bottom-nav" aria-label="Main Navigation">
            <button
              className={`mobile-nav-item ${location.pathname.startsWith('/library') || location.pathname.startsWith('/book') ? 'active' : ''}`}
              onClick={() => navigate('/library')}
              aria-label="Library"
            >
              <LibraryBooksOutlinedIcon />
              <span>Library</span>
            </button>
            <button
              className={`mobile-nav-item ${location.pathname === '/downloads' ? 'active' : ''}`}
              onClick={() => navigate('/library#downloads')}
              aria-label="Downloads"
            >
              <CloudDownloadOutlinedIcon />
              <span>Downloads</span>
            </button>
            <button
              className={`mobile-nav-item cta ${location.pathname === '/add-token' ? 'active' : ''}`}
              onClick={() => navigate('/add-token')}
              aria-label="Add Tokens"
            >
              <AddCircleOutlineIcon />
              <span>Add Tokens</span>
            </button>
            <button
              className={`mobile-nav-item ${profileMenuOpen ? 'active' : ''}`}
              onClick={() => setProfileMenuOpen((v) => !v)}
              aria-label="Profile"
            >
              <AccountCircleOutlinedIcon />
              <span>Profile</span>
            </button>
          </nav>

          {/* Mobile Profile quick menu */}
          {profileMenuOpen && (
            <>
              <div className="mobile-profile-backdrop" onClick={() => setProfileMenuOpen(false)} />
              <div className="mobile-profile-menu">
                <button
                  className="mobile-profile-item"
                  onClick={() => {
                    navigate('/library#edit-profile');
                    setProfileMenuOpen(false);
                  }}
                >
                  Edit Profile
                </button>
                <button
                  className="mobile-profile-item"
                  onClick={() => {
                    navigate('/library#transactions');
                    setProfileMenuOpen(false);
                  }}
                >
                  Transactions
                </button>
                <button
                  className="mobile-profile-item"
                  onClick={() => { setProfileMenuOpen(false); handleLogoutClick(); }}
                >
                  Logout
                </button>
              </div>
            </>
          )}
        </>
      )}
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <StyleProvider hashPriority="high">
        <UserProvider>
          <AppLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/generator" element={<GeneratorPage />} />
              <Route path="/library" element={<LibraryPage />} />
              <Route path="/book/:bookId" element={<BookDetailPage />} />
              <Route path="/mock-tests" element={<MockTestPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/add-token" element={<AddTokenPage />} />
              <Route path="/downloads" element={<DownloadedBooksPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
            </Routes>
          </AppLayout>
        </UserProvider>
      </StyleProvider>
    </BrowserRouter>
  )
}
