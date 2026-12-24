import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios.js';
import { usePageTitle } from '../components/PageTitle.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function ResetPassword() {
  usePageTitle('Reset password');
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const { showToast } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const response = await api.post('/auth/reset-password', { token, password });
      setUser(null);
      showToast(response.data.message);
      navigate('/login', { replace: true });
    } catch (requestError) {
      const data = requestError.response?.data;
      setError(data?.data?.errors?.[0]?.message || data?.message || 'Unable to reset the password right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <h1 className="text-3xl font-black tracking-tight text-slate-950">Set a new password</h1>
        {token ? (
          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <label className="block text-sm font-semibold text-slate-700">
              New password
              <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Confirm new password
              <input type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} required className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100" />
            </label>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</p>}
            <button type="submit" disabled={submitting} className="w-full rounded-xl bg-emerald-700 px-5 py-3.5 font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60">{submitting ? 'Saving…' : 'Update password'}</button>
          </form>
        ) : (
          <p role="alert" className="mt-7 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">This reset link is incomplete.</p>
        )}
        <p className="mt-6 text-center text-sm"><Link to="/forgot-password" className="font-bold text-emerald-800 hover:underline">Request a new link</Link></p>
      </div>
    </section>
  );
}
