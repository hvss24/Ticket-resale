import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios.js';
import { usePageTitle } from '../components/PageTitle.jsx';
import { useToast } from '../context/ToastContext.jsx';

const statLabels = [
  ['totalUsers', 'Users'],
  ['totalListings', 'Listings'],
  ['activeListings', 'Active tickets'],
  ['pendingListings', 'Waiting review'],
  ['paidOrders', 'Paid orders'],
];

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export default function AdminDashboard() {
  usePageTitle('Admin dashboard');
  const [stats, setStats] = useState(null);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [workingId, setWorkingId] = useState('');
  const { showToast } = useToast();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsResponse, listingsResponse] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/listings', { params: { status: 'pending' } }),
      ]);
      setStats(statsResponse.data?.data?.stats ?? null);
      setListings(listingsResponse.data?.data?.listings ?? []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load the admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  async function reviewListing(listingId, action) {
    setWorkingId(listingId);
    setError('');
    setMessage('');
    try {
      await api.patch(`/admin/listings/${listingId}/${action}`);
      setMessage('');
      showToast(action === 'approve' ? 'Listing approved.' : 'Listing rejected.');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update this listing.');
    } finally {
      setWorkingId('');
    }
  }

  async function banSeller(user) {
    if (!window.confirm(`Ban ${user.name} from TicketSwap India?`)) return;
    setWorkingId(user.id || user._id);
    setError('');
    setMessage('');
    try {
      await api.patch(`/admin/users/${user.id || user._id}/ban`);
      setMessage('');
      showToast(`${user.name} has been banned.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not ban this user.');
    } finally {
      setWorkingId('');
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Marketplace controls</p><h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Admin dashboard</h1><p className="mt-2 text-slate-600">Review tickets and keep the marketplace safe.</p></div><button onClick={loadDashboard} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-white">Refresh</button></div>
      {error && <p role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      {message && <p role="status" className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
      {loading && <p className="py-14 text-center text-slate-500">Loading dashboard...</p>}

      {!loading && stats && <>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {statLabels.map(([key, label]) => <article key={key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-semibold text-slate-500">{label}</p><p className="mt-2 text-3xl font-black text-slate-950">{Number(stats[key] || 0).toLocaleString('en-IN')}</p></article>)}
        </div>
        <article className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-semibold text-slate-500">Paid ticket value</p><p className="mt-1 text-2xl font-black text-slate-950">{money.format(stats.totalRevenue || 0)}</p></article>
      </>}

      <div className="mt-10 flex items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.16em] text-amber-700">Needs attention</p><h2 className="mt-2 text-2xl font-black text-slate-950">Pending ticket reviews</h2></div><span className="rounded-full bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-800">{listings.length} waiting</span></div>
      {!loading && listings.length === 0 && <p className="mt-5 rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-600">Nothing is waiting for review.</p>}
      {!loading && listings.length > 0 && <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {listings.map((listing) => <article key={listing._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <img src={listing.ticketImage} alt={`Ticket submitted for ${listing.title}`} className="h-52 w-full bg-slate-100 object-contain" />
          <div className="p-5">
            <h3 className="text-xl font-extrabold text-slate-950">{listing.title}</h3>
            <p className="mt-1 text-sm text-slate-600">{listing.venue} · {listing.city} · {listing.category}</p>
            <p className="mt-2 text-sm text-slate-600">Face value {money.format(listing.originalPrice)} · Asking {money.format(listing.sellingPrice)}</p>
            <p className="mt-2 text-sm text-slate-500">Seller: {listing.seller?.name || 'Unknown'}{listing.seller?.email ? ` (${listing.seller.email})` : ''}</p>
            {listing.seller && <button disabled={workingId === (listing.seller.id || listing.seller._id)} onClick={() => banSeller(listing.seller)} className="mt-3 text-sm font-semibold text-rose-700 hover:underline disabled:opacity-50">{workingId === (listing.seller.id || listing.seller._id) ? 'Working...' : 'Ban seller'}</button>}
            <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
              <button disabled={Boolean(workingId)} onClick={() => reviewListing(listing._id, 'approve')} className="flex-1 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50">{workingId === listing._id ? 'Saving...' : 'Approve'}</button>
              <button disabled={Boolean(workingId)} onClick={() => reviewListing(listing._id, 'reject')} className="flex-1 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50">Reject</button>
            </div>
          </div>
        </article>)}
      </div>}
    </section>
  );
}
