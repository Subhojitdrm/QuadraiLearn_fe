import React from 'react';
import './auth.css';
import { Box, Typography, TextField, Button, Alert, InputAdornment, IconButton } from '@mui/material';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { useNavigate } from 'react-router-dom';

const LoginForm = ({ onSwitch }) => {
  const navigate = useNavigate();
  const [formValues, setFormValues] = React.useState({
    email: '',
    password: '',
  });
  const [error, setError] = React.useState(null);
  const [fieldErrors, setFieldErrors] = React.useState({});
  const [loading, setLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const handleChange = (field) => (event) => {
    const { value } = event.target;
    setFormValues((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const errors = {};
    if (!formValues.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!emailRegex.test(formValues.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!formValues.password) {
      errors.password = 'Password is required.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('https://quadrailearn.quadravise.com/api/auth/login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: formValues.email,
          password: formValues.password,
        }),
      });

      const text = await response.text();
      const result = text ? JSON.parse(text) : {};

      if (!response.ok || !result.ok) {
        throw new Error(result.message || 'Login failed. Please try again.');
      }

      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));
      if (result.remember_token) {
        localStorage.setItem('remember_token', result.remember_token);
      }
      navigate('/library');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box component="form" className="auth-form" onSubmit={handleSubmit} noValidate>
      {error && (
        <Alert severity="error" onClose={() => setError(null)} className="auth-form__alert">
          {error}
        </Alert>
      )}

      <div className="auth-form__field">
        <TextField
          placeholder="Your email"
          fullWidth
          variant="outlined"
          value={formValues.email}
          onChange={handleChange('email')}
          error={Boolean(fieldErrors.email)}
          helperText={fieldErrors.email}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <MailOutlineIcon />
              </InputAdornment>
            ),
          }}
          inputProps={{ 'aria-label': 'Email Address' }}
        />
      </div>

      <div className="auth-form__field">
        <TextField
          placeholder="Password"
          fullWidth
          variant="outlined"
          type={showPassword ? 'text' : 'password'}
          value={formValues.password}
          onChange={handleChange('password')}
          error={Boolean(fieldErrors.password)}
          helperText={fieldErrors.password}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <LockOutlinedIcon />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={() => setShowPassword((prev) => !prev)} size="small">
                  {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </IconButton>
              </InputAdornment>
            ),
          }}
          inputProps={{ 'aria-label': 'Password' }}
        />
      </div>

      <div className="auth-form__actions">
        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          className="auth-form__submit"
          disabled={loading}
        >
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
        <Button
          type="button"
          variant="text"
          className="auth-form__link"
          onClick={() => navigate('/forgot-password')}
        >
          Forgot password?
        </Button>
      </div>

      <div className="auth-form__switch">
        Don&apos;t have an account?
        <button type="button" onClick={onSwitch}>
          Create one
        </button>
      </div>
    </Box>
  );
};

const RegisterForm = ({ onSwitch }) => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [fieldErrors, setFieldErrors] = React.useState({});
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]{8,}$/;

  const [formValues, setFormValues] = React.useState({
    firstName: '',
    lastName: '',
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
  });

  const handleChange = (field) => (event) => {
    const { value } = event.target;
    setFormValues((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const errors = {};

    if (!formValues.firstName.trim()) errors.firstName = 'First name is required.';
    if (!formValues.lastName.trim()) errors.lastName = 'Last name is required.';
    if (!formValues.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!emailRegex.test(formValues.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!formValues.username.trim()) errors.username = 'Username is required.';
    if (!formValues.password) {
      errors.password = 'Password is required.';
    } else if (!passwordRegex.test(formValues.password)) {
      errors.password = 'Use 8+ characters with letters and numbers.';
    }
    if (!formValues.confirmPassword) errors.confirmPassword = 'Please confirm your password.';
    if (formValues.password && formValues.confirmPassword && formValues.password !== formValues.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setError(null);
    try {
      const payload = {
        firstName: formValues.firstName,
        lastName: formValues.lastName,
        username: formValues.username,
        email: formValues.email,
        password: formValues.password,
        confirmPassword: formValues.confirmPassword,
      };

      const response = await fetch('https://quadrailearn.quadravise.com/api/auth/register.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const text = await response.text();
      const result = text ? JSON.parse(text) : {};

      if (!response.ok || result.ok === false) {
        throw new Error(result.message || 'Registration failed. Please try again.');
      }

      if (result.token) {
        localStorage.setItem('token', result.token);
        if (result.user) {
          localStorage.setItem('user', JSON.stringify(result.user));
        }
        navigate('/library');
        setFieldErrors({});
        return;
      }

      const loginResponse = await fetch('https://quadrailearn.quadravise.com/api/auth/login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: formValues.email,
          password: formValues.password,
        }),
      });

      const loginText = await loginResponse.text();
      const loginResult = loginText ? JSON.parse(loginText) : {};

      if (!loginResponse.ok || loginResult.ok === false) {
        throw new Error(loginResult.message ? `Account created but login failed: ${loginResult.message}` : 'Account created but login failed. Please try logging in manually.');
      }

      localStorage.setItem('token', loginResult.token);
      if (loginResult.user) {
        localStorage.setItem('user', JSON.stringify(loginResult.user));
      }
      if (loginResult.remember_token) {
        localStorage.setItem('remember_token', loginResult.remember_token);
      }
      setFieldErrors({});
      navigate('/library');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box component="form" className="auth-register" noValidate onSubmit={handleSubmit}>
      {error && (
        <Alert severity="error" onClose={() => setError(null)} className="auth-form__alert">
          {error}
        </Alert>
      )}

      <div className="auth-register__fields">
        <div className="auth-form__field">
          <TextField
            placeholder="First name"
            autoComplete="given-name"
            fullWidth
            variant="outlined"
            value={formValues.firstName}
            onChange={handleChange('firstName')}
            error={Boolean(fieldErrors.firstName)}
            helperText={fieldErrors.firstName}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PersonOutlineIcon />
                </InputAdornment>
              ),
            }}
          />
        </div>
        <div className="auth-form__field">
          <TextField
            placeholder="Last name"
            autoComplete="family-name"
            fullWidth
            variant="outlined"
            value={formValues.lastName}
            onChange={handleChange('lastName')}
            error={Boolean(fieldErrors.lastName)}
            helperText={fieldErrors.lastName}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PersonOutlineIcon />
                </InputAdornment>
              ),
            }}
          />
        </div>
        <div className="auth-form__field">
          <TextField
            placeholder="Email"
            autoComplete="email"
            fullWidth
            variant="outlined"
            value={formValues.email}
            onChange={handleChange('email')}
            error={Boolean(fieldErrors.email)}
            helperText={fieldErrors.email}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <MailOutlineIcon />
                </InputAdornment>
              ),
            }}
          />
        </div>
        <div className="auth-form__field">
          <TextField
            placeholder="Username"
            autoComplete="username"
            fullWidth
            variant="outlined"
            value={formValues.username}
            onChange={handleChange('username')}
            error={Boolean(fieldErrors.username)}
            helperText={fieldErrors.username}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <BadgeOutlinedIcon />
                </InputAdornment>
              ),
            }}
          />
        </div>
        <div className="auth-form__field">
          <TextField
            placeholder="Password"
            autoComplete="new-password"
            fullWidth
            variant="outlined"
            type={showPassword ? 'text' : 'password'}
            value={formValues.password}
            onChange={handleChange('password')}
            error={Boolean(fieldErrors.password)}
            helperText={fieldErrors.password}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockOutlinedIcon />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPassword((prev) => !prev)} size="small">
                    {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </div>
        <div className="auth-form__field">
          <TextField
            placeholder="Confirm password"
            autoComplete="new-password"
            fullWidth
            variant="outlined"
            type={showConfirm ? 'text' : 'password'}
            value={formValues.confirmPassword}
            onChange={handleChange('confirmPassword')}
            error={Boolean(fieldErrors.confirmPassword)}
            helperText={fieldErrors.confirmPassword}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockOutlinedIcon />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowConfirm((prev) => !prev)} size="small">
                    {showConfirm ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </div>
      </div>

      <div className="auth-register__footer auth-form__actions">
        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          className="auth-form__submit"
          disabled={loading}
        >
          {loading ? 'Creating account…' : 'Create account'}
        </Button>
        <Button type="button" variant="text" className="auth-form__link" onClick={onSwitch}>
          Back to sign in
        </Button>
      </div>
    </Box>
  );
};

export default function AuthPage({ user }) {
  const navigate = useNavigate();
  const [view, setView] = React.useState('login');

  React.useEffect(() => {
    if (user) {
      navigate('/library', { replace: true });
    }
  }, [user, navigate]);

  return (
    <div className="auth-page">
      <div className="auth-page__shape auth-page__shape--one" aria-hidden="true" />
      <div className="auth-page__shape auth-page__shape--two" aria-hidden="true" />
      <div className="auth-shell">
        <div className="auth-shell__header">
          <div className="auth-shell__icon" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M6.5 7h10.8l-.9 6.3a2 2 0 0 1-2 1.7h-5.4a2 2 0 0 1-2-1.7L6.5 7Zm4.5 7.5h2M10 11.5 12 9l2 2.5"
                stroke="#f8fafc"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9.5 18.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0Zm7 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"
                stroke="#f8fafc"
                strokeWidth="1.5"
              />
            </svg>
          </div>
          <Typography className="auth-shell__brand" component="h1">
            QuadraiLearn
          </Typography>
        </div>

        <div className="auth-shell__tabs" role="tablist">
          <button
            type="button"
            role="tab"
            className={`auth-shell__tab ${view === 'login' ? 'is-active' : ''}`}
            aria-selected={view === 'login'}
            onClick={() => setView('login')}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            className={`auth-shell__tab ${view === 'register' ? 'is-active' : ''}`}
            aria-selected={view === 'register'}
            onClick={() => setView('register')}
          >
            Create account
          </button>
        </div>

        <Typography className="auth-card__intro">
          {view === 'login'
            ? 'Enter your credentials to access your library.'
            : 'Provide a few details to set up your workspace.'}
        </Typography>

        {view === 'login' ? (
          <LoginForm onSwitch={() => setView('register')} />
        ) : (
          <RegisterForm onSwitch={() => setView('login')} />
        )}
      </div>
    </div>
  );
}



