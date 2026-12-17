import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios.js';
import FilterBar from '../components/FilterBar.jsx';
import ListingCard from '../components/ListingCard.jsx';
import { usePageTitle } from '../components/PageTitle.jsx';

export default function Listings() {
  usePageTitle('Browse tickets');
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const filters = useMemo(() => Object.fromEntries(searchParams.entries()), [queryString]);
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get('/listings', { params: filters })
      .then((response) => {
        if (!active) return;
        const data = response.data?.data;
        setListings(data?.listings ?? []);
        setPagination(data?.pagination ?? { page: 1, pages: 1, total: 0 });
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.response?.data?.message || 'We couldn’t load these tickets. Please try again.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters]);

  function applyFilters(values) {
    setSearchParams({ ...values, page: '1' });
  }

  function changePage(page) {
    setSearchParams({ ...filters, page: String(page) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-7">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Make a plan</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Find your next event</h1>
        <p className="mt-2 text-slate-600">Browse fair-priced tickets shared by fans across India.</p>
      </div>
      <FilterBar initialValues={filters} onApply={applyFilters} />

      <div className="mt-8 flex items-center justify-between text-sm text-slate-500">
        <span>{loading ? 'Searching…' : `${pagination.total} ${pagination.total === 1 ? 'ticket' : 'tickets'} found`}</span>
        {filters.city && <span>In <strong className="text-slate-800">{filters.city}</strong></span>}
      </div>

      {error && <p role="alert" className="mt-4 rounded-2xl bg-rose-50 p-5 text-rose-800">{error}</p>}
      {loading && <p className="py-16 text-center text-slate-500">Finding tickets that fit…</p>}
      {!loading && !error && listings.length === 0 && <p className="mt-5 rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-600">No tickets match those filters. Try another city, date, or price range.</p>}
      {!loading && listings.length > 0 && <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{listings.map((listing) => <ListingCard key={listing._id} listing={listing} />)}</div>}

      {pagination.pages > 1 && <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Listing pages">
        <button disabled={pagination.page <= 1 || loading} onClick={() => changePage(pagination.page - 1)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40">Previous</button>
        <span className="text-sm text-slate-600">Page {pagination.page} of {pagination.pages}</span>
        <button disabled={pagination.page >= pagination.pages || loading} onClick={() => changePage(pagination.page + 1)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40">Next</button>
      </nav>}
    </section>
  );
}
