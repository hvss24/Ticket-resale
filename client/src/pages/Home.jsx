import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import FilterBar from '../components/FilterBar.jsx';
import ListingCard from '../components/ListingCard.jsx';
import { usePageTitle } from '../components/PageTitle.jsx';

export default function Home() {
  usePageTitle('Find tickets');
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api.get('/listings', { params: { page: 1, limit: 6, sort: 'newest' } })
      .then((response) => { if (active) setListings(response.data?.data?.listings ?? []); })
      .catch(() => { if (active) setError('We could not load tickets right now. Please try again shortly.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function searchTickets(filters) {
    const params = new URLSearchParams(filters);
    navigate(`/listings${params.size ? `?${params}` : ''}`);
  }

  return (
    <>
      <section className="relative overflow-hidden bg-emerald-950 text-white">
        <div className="absolute -right-20 -top-28 size-96 rounded-full bg-emerald-700/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8">
          <div>
            <p className="inline-flex rounded-full border border-emerald-300/30 bg-emerald-900/60 px-4 py-2 text-sm font-semibold text-emerald-100">Fair prices. Better nights.</p>
            <h1 className="mt-6 max-w-3xl text-4xl font-black leading-[1.08] tracking-tight sm:text-6xl">Plans change. <span className="text-emerald-300">Good nights</span> do not have to go to waste.</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-emerald-100/80">Find a ticket from someone who cannot make it, or pass yours on at a fair price.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/listings" className="rounded-full bg-white px-6 py-3.5 font-bold text-emerald-950 transition hover:bg-emerald-50">Explore tickets</Link>
            </div>
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5 text-slate-900 backdrop-blur sm:p-7">
            <p className="mb-4 px-1 text-lg font-extrabold text-white">Find tickets by location and date</p>
            <FilterBar onApply={searchTickets} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Coming up</p><h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">Latest tickets</h2></div>
          <Link to="/listings" className="text-sm font-bold text-emerald-800 hover:underline">Browse all tickets -&gt;</Link>
        </div>
        {loading && <p className="py-12 text-center text-slate-500">Finding the latest plans...</p>}
        {error && <p role="alert" className="rounded-2xl bg-rose-50 p-5 text-center text-rose-800">{error}</p>}
        {!loading && !error && listings.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-600">No active tickets yet. Check back soon.</p>}
        {listings.length > 0 && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{listings.map((listing) => <ListingCard key={listing._id} listing={listing} />)}</div>}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 rounded-3xl bg-amber-50 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div><p className="text-sm font-bold uppercase tracking-[0.16em] text-amber-800">Cannot make it?</p><h2 className="mt-2 text-2xl font-black text-slate-950">Give your ticket a new story.</h2><p className="mt-2 text-slate-600">List it at a fair price and let someone else enjoy the event.</p></div>
          <Link to="/sell" className="inline-flex shrink-0 justify-center rounded-full bg-slate-950 px-6 py-3 font-bold text-white transition hover:bg-slate-800">Sell a ticket</Link>
        </div>
      </section>
    </>
  );
}
