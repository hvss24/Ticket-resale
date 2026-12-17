import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import { CITIES } from '../config/constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../components/PageTitle.jsx';

function errorMessage(error) {
  const fieldError = error.response?.data?.data?.errors?.[0]?.message;
  return fieldError || error.response?.data?.message || 'Unable to create your account right now. Please try again.';
}

export default function Register() {
  usePageTitle('Create account');
  const { user, loading: authLoading, setUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '', password: '', confirmPassword: '' });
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
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.city || !form.password) {
      setMessage('Complete all fields to create your account.');
      return;
    }
    if (form.password.length < 8) {
      setMessage('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setMessage('Your passwords do not match.');
      return;
    }

    setSubmitting(true);
    setMessage('');
    try {
      const { confirmPassword, ...payload } = form;
      const response = await api.post('/auth/register', payload);
      setUser(response.data.data.user);
      navigate(location.state?.from || '/', { replace: true });
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Join the crowd</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Make room for a great plan.</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">One account lets you find tickets and pass yours on when plans change.</p>
        </div>

        <form onSubmit={handleSubmit} className="mx-auto mt-8 grid max-w-xl gap-5 sm:grid-cols-2" noValidate>
          <label className="block text-sm font-semibold text-slate-700">
            Full name
            <input name="name" autoComplete="name" value={form.name} onChange={updateField} required className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100" />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Phone number
            <input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={updateField} required className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100" />
          </label>
          <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
            Email address
            <input name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100" />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            City
            <select name="city" value={form.city} onChange={updateField} required className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100">
              <option value="">Choose your city</option>
              {CITIES.map((city) => <option key={city} value={city}>{city}</option>)}
            </select>
          </label>
          <div className="hidden sm:block" />
          <label className="block text-sm font-semibold text-slate-700">
            Password
            <input name="password" type="password" autoComplete="new-password" value={form.password} onChange={updateField} required minLength={8} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100" />
            <span className="mt-1 block text-xs font-normal text-slate-500">At least 8 characters</span>
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Confirm password
            <input name="confirmPassword" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={updateField} required className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100" />
          </label>
          {message && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 sm:col-span-2">{message}</p>}
          <button type="submit" disabled={submitting} className="w-full rounded-xl bg-emerald-700 px-5 py-3.5 font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60 sm:col-span-2">
            {submitting ? 'Creating your account…' : 'Create free account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">Already have an account? <Link to="/login" className="font-bold text-emerald-800 hover:underline">Log in</Link></p>
      </div>
    </section>
  );
}
