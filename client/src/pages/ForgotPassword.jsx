import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import { usePageTitle } from '../components/PageTitle.jsx';

export default function ForgotPassword() {
  usePageTitle('Forgot password');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const response = await api.post('/auth/forgot-password', { email });
      setSent(response.data.message);
    } catch (requestError) {
      const data = requestError.response?.data;
      setError(data?.data?.errors?.[0]?.message || data?.message || 'Unable to send the link right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <h1 className="text-3xl font-black tracking-tight text-slate-950">Forgot password</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Enter your account email and we will send you a reset link.</p>
        {sent ? (
          <p role="status" className="mt-7 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{sent} Check your inbox and spam folder.</p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <label className="block text-sm font-semibold text-slate-700">
              Email address
              <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100" />
            </label>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</p>}
            <button type="submit" disabled={submitting} className="w-full rounded-xl bg-emerald-700 px-5 py-3.5 font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60">{submitting ? 'Sending…' : 'Send reset link'}</button>
          </form>
        )}
        <p className="mt-6 text-center text-sm"><Link to="/login" className="font-bold text-emerald-800 hover:underline">Back to log in</Link></p>
      </div>
    </section>
  );
}
