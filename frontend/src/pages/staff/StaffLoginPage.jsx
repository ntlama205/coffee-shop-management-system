import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import BrandMark from '../../components/common/BrandMark.jsx';

export default function StaffLoginPage() {
  const { login, isStaff } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const goTo = location.state?.from || '/staff';
  if (isStaff) return <Navigate to={goTo} replace />;

  const submit = async (event) => {
    event.preventDefault();
    if (!values.username.trim() || !values.password) {
      setError('Please enter your username and password.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await login(values.username.trim(), values.password);
      navigate(goTo, { replace: true });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const change = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));

  return (
    <div className="login">
      <div className="login__panel">
        <BrandMark />
        <h1 className="login__title">Staff login</h1>
        <p className="muted">Sign in to manage orders and the menu.</p>

        <form onSubmit={submit} noValidate className="login__form">
          {error && <div className="notice notice--error" role="alert">{error}</div>}

          <div className="field">
            <label htmlFor="login-username" className="field__label">Username</label>
            <input id="login-username" className="input" autoComplete="username" value={values.username} onChange={change('username')} autoFocus />
          </div>
          <div className="field">
            <label htmlFor="login-password" className="field__label">Password</label>
            <input id="login-password" type="password" className="input" autoComplete="current-password" value={values.password} onChange={change('password')} />
          </div>

          <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <Link to="/" className="btn btn--ghost btn--block">← Back to the shop</Link>
      </div>
      <div className="login__art" aria-hidden="true">
        <p className="login__quote">“Good coffee is a pleasure.<br />Good service is a habit.”</p>
      </div>
    </div>
  );
}
