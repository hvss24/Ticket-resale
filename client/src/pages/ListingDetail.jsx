import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios.js';
import CheckoutButton from '../components/CheckoutButton.jsx';
import { usePageTitle } from '../components/PageTitle.jsx';

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

function eventDate(value) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'full', timeZone: 'Asia/Kolkata' }).format(new Date(value));
}

export default function ListingDetail() {
  usePageTitle('Ticket details');
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get(`/listings/${id}`)
      .then((response) => { if (active) setListing(response.data?.data?.listing ?? null); })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.response?.data?.message || 'This ticket could not be found.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => { if (listing) setQuantity(1); }, [listing]);

  if (loading) return <p className="mx-auto max-w-7xl px-4 py-20 text-center text-slate-500">Loading event details...</p>;
  if (error || !listing) return <section className="mx-auto max-w-3xl px-4 py-20 text-center"><h1 className="text-3xl font-black text-slate-950">Ticket unavailable</h1><p className="mt-3 text-slate-600">{error || 'This ticket is no longer available.'}</p><Link to="/listings" className="mt-6 inline-flex rounded-full bg-emerald-700 px-5 py-3 font-bold text-white">Browse tickets</Link></section>;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/listings" className="text-sm font-semibold text-emerald-800 hover:underline">&lt;- All tickets</Link>
      <div className="mt-5 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="overflow-hidden rounded-3xl bg-slate-100">
          <img src={listing.ticketImage} alt={`Blurred preview of ${listing.title} ticket`} className="h-full max-h-[580px] min-h-72 w-full object-cover" />
          <p className="bg-slate-950 px-4 py-3 text-center text-xs font-medium text-white">Ticket details stay protected until payment is confirmed.</p>
        </div>
        <div className="self-center rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">{listing.category}</span>
          <h1 className="mt-4 text-3xl font-black leading-tight text-slate-950 sm:text-4xl">{listing.title}</h1>
          <p className="mt-3 text-slate-600">{listing.venue} - {listing.city}</p>
          <p className="mt-1 text-slate-600">{eventDate(listing.eventDate)}</p>
          <div className="my-6 border-t border-slate-100" />
          <div className="flex items-end justify-between gap-4">
            <div><p className="text-sm text-slate-500">Per ticket</p><p className="mt-1 text-3xl font-black text-slate-950">{money.format(listing.sellingPrice)}</p></div>
            <p className="pb-1 text-slate-400 line-through">Face value {money.format(listing.originalPrice)}</p>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Available</p><p className="mt-1 font-bold text-slate-900">{listing.quantity} {listing.quantity === 1 ? 'ticket' : 'tickets'}</p></div>
            <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Format</p><p className="mt-1 font-bold text-slate-900">{listing.ticketType}</p></div>
          </div>
          <label className="mt-5 block text-sm font-semibold text-slate-700">Tickets to buy
            <select value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100">
              {Array.from({ length: listing.quantity }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} {count === 1 ? 'ticket' : 'tickets'}</option>)}
            </select>
          </label>
          <CheckoutButton listing={listing} quantity={quantity} />
          {listing.description && <p className="mt-6 whitespace-pre-line leading-7 text-slate-600">{listing.description}</p>}
          {listing.seller?.name && <p className="mt-6 border-t border-slate-100 pt-5 text-sm text-slate-500">Listed by <span className="font-semibold text-slate-800">{listing.seller.name}</span></p>}
        </div>
      </div>
    </section>
  );
}
