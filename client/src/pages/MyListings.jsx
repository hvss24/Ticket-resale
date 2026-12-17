import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api/axios.js';
import { usePageTitle } from '../components/PageTitle.jsx';
import { useToast } from '../context/ToastContext.jsx';

const statusStyles = {
  pending: 'bg-amber-50 text-amber-800',
  active: 'bg-emerald-50 text-emerald-800',
  sold: 'bg-slate-100 text-slate-700',
  rejected: 'bg-rose-50 text-rose-800',
  expired: 'bg-slate-100 text-slate-500',
};
const statusLabels = { pending: 'Pending review', active: 'Active', sold: 'Sold', rejected: 'Rejected', expired: 'Expired' };
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const eventDate = (value) => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(value));

export default function MyListings() {
  usePageTitle('My listings');
  const location = useLocation();
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  const { showToast } = useToast();

  const loadListings = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/listings/my', { params: { page, limit: 12 } });
      setListings(response.data?.data?.listings ?? []);
      setPagination(response.data?.data?.pagination ?? { page: 1, pages: 1 });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'We couldn’t load your listings. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadListings(); }, [loadListings]);

  async function deleteListing(id) {
    if (!window.confirm('Delete this ticket listing? This cannot be undone.')) return;
    setError('');
    try {
      await api.delete(`/listings/${id}`);
      setNotice('');
      showToast('Listing deleted.');
      await loadListings(pagination.page);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'We couldn’t delete this listing.');
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Your ticket desk</p><h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">My listings</h1><p className="mt-2 text-slate-600">Track each ticket from review to sale. Approved tickets appear in Home and Browse.</p></div>
        <Link to="/sell" className="rounded-full bg-emerald-700 px-5 py-3 font-bold text-white transition hover:bg-emerald-800">+ Sell a ticket</Link>
      </div>

      {notice && <p className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{error}</p>}
      {loading && <p className="py-16 text-center text-slate-500">Loading your listings…</p>}
      {!loading && !error && listings.length === 0 && <div className="mt-8 rounded-3xl border border-dashed border-slate-300 p-12 text-center"><h2 className="text-xl font-bold text-slate-900">No tickets listed yet</h2><p className="mt-2 text-slate-600">Have a ticket you can’t use? Give it a new story.</p><Link to="/sell" className="mt-5 inline-flex rounded-full bg-emerald-700 px-5 py-3 font-bold text-white">Create a listing</Link></div>}

      {!loading && listings.length > 0 && <div className="mt-8 space-y-4">
        {listings.map((listing) => <article key={listing._id} className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[180px_1fr_auto] sm:items-center sm:p-5">
          <div className="aspect-[16/10] overflow-hidden rounded-xl bg-slate-100"><img src={listing.ticketImage} alt={`Protected preview of ${listing.title}`} className="h-full w-full object-cover blur-sm" /></div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-extrabold text-slate-950">{listing.title}</h2><span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyles[listing.status] || statusStyles.pending}`}>{statusLabels[listing.status] || listing.status}</span></div>
            <p className="mt-1 text-sm text-slate-600">{listing.venue} · {listing.city} · {eventDate(listing.eventDate)}</p>
            {listing.status === 'pending' && <p className="mt-2 text-xs font-medium text-amber-800">Only you can see this ticket until it is approved.</p>}
            <p className="mt-2 text-sm text-slate-500">{listing.category} · {listing.quantity} {listing.quantity === 1 ? 'ticket' : 'tickets'}</p>
            <p className="mt-2 font-bold text-slate-900">{money.format(listing.sellingPrice)} <span className="font-normal text-slate-500">per ticket</span></p>
          </div>
          <div className="flex gap-2 sm:flex-col">
            {listing.status !== 'sold' && listing.status !== 'expired' && <Link to={`/sell/${listing._id}`} className="rounded-xl border border-slate-300 px-4 py-2.5 text-center text-sm font-bold text-slate-700 transition hover:border-emerald-700 hover:text-emerald-800">Edit</Link>}
            <button onClick={() => deleteListing(listing._id)} className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-50">Delete</button>
          </div>
        </article>)}
      </div>}

      {pagination.pages > 1 && <nav className="mt-8 flex items-center justify-center gap-3" aria-label="My listing pages">
        <button disabled={pagination.page <= 1 || loading} onClick={() => loadListings(pagination.page - 1)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-40">Previous</button>
        <span className="text-sm text-slate-600">Page {pagination.page} of {pagination.pages}</span>
        <button disabled={pagination.page >= pagination.pages || loading} onClick={() => loadListings(pagination.page + 1)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-40">Next</button>
      </nav>}
    </section>
  );
}
