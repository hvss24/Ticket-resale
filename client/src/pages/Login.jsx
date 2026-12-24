import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../components/PageTitle.jsx';

function errorMessage(error) {
  const fieldError = error.response?.data?.data?.errors?.[0]?.message;
  return fieldError || error.response?.data?.message || 'Unable to log in right now. Please try again.';
}

export default function Login() {
  usePageTitle('Log in');
  const { user, loading: authLoading, setUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (authLoading) return <div className="grid min-h-[60vh] place-items-center text-slate-500" role="status">Checking your session...</div>;
  if (user) return <Navigate to="/" replace />;

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.email.trim() || !form.password) {
      setMessage('Enter your email and password to continue.');
      return;
    }

    setSubmitting(true);
    setMessage('');
    try {
      const response = await api.post('/auth/login', form);
      setUser(response.data.data.user);
      navigate(location.state?.from || '/', { replace: true });
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto grid min-h-[70vh] max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_0.9fr] lg:px-8">
      <div className="hidden rounded-[2rem] bg-emerald-950 p-10 text-white lg:block">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-300">The show must go on</p>
        <h1 className="mt-5 text-4xl font-black leading-tight">Your next great night is one ticket away.</h1>
        <p className="mt-5 max-w-md leading-7 text-emerald-100/80">Find a fair-priced ticket or pass yours along to someone who can make it.</p>
        <div className="mt-10 flex gap-2 text-2xl" aria-hidden="true"><span>✦</span><span>✦</span><span>✦</span></div>
      </div>

      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Welcome back</p>
        <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">Log in</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">Pick up where your plans left off.</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
          <label className="block text-sm font-semibold text-slate-700">
            Email address
            <input name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100" />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Password
            <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={updateField} required className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100" />
          </label>
          <div className="!mt-2 text-right">
            <Link to="/forgot-password" className="text-sm font-semibold text-emerald-800 hover:underline">Forgot password?</Link>
          </div>
          {message && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{message}</p>}
          <button type="submit" disabled={submitting} className="w-full rounded-xl bg-emerald-700 px-5 py-3.5 font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60">
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">New to TicketSwap? <Link to="/register" className="font-bold text-emerald-800 hover:underline">Create an account</Link></p>
      </div>
    </section>
  );
}
