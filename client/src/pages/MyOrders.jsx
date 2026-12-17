import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api/axios.js';
import { usePageTitle } from '../components/PageTitle.jsx';

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const paymentStyle = {
  pending: 'bg-amber-50 text-amber-800',
  paid: 'bg-emerald-50 text-emerald-800',
  failed: 'bg-rose-50 text-rose-800',
};

function formatDate(value) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(value));
}

export default function MyOrders() {
  usePageTitle('My orders');
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/orders/my')
      .then((response) => { if (active) setOrders(response.data?.data?.orders ?? []); })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'We couldn’t load your orders. Please try again.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div><p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Your plans</p><h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">My orders</h1><p className="mt-2 text-slate-600">Your payment status and ticket details, all in one place.</p></div>
      {location.state?.notice && <p className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{location.state.notice}</p>}
      {error && <p role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      {loading && <p className="py-16 text-center text-slate-500">Loading your orders…</p>}
      {!loading && !error && orders.length === 0 && <div className="mt-8 rounded-3xl border border-dashed border-slate-300 p-12 text-center"><h2 className="text-xl font-bold text-slate-900">No orders yet</h2><p className="mt-2 text-slate-600">There’s a great night waiting for you.</p><Link to="/listings" className="mt-5 inline-flex rounded-full bg-emerald-700 px-5 py-3 font-bold text-white">Browse tickets</Link></div>}
      {!loading && orders.length > 0 && <div className="mt-8 space-y-5">
        {orders.map((order) => <article key={order._id} className="grid gap-5 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[220px_1fr] sm:p-5">
          {order.listing ? <div className="overflow-hidden rounded-xl bg-slate-100">
            <img src={order.listing.ticketImage} alt={order.paymentStatus === 'paid' ? `Your full ticket for ${order.listing.title}` : `Protected preview of ${order.listing.title}`} className={`max-h-64 min-h-40 w-full object-cover ${order.paymentStatus === 'paid' ? '' : 'blur-sm'}`} />
            {order.paymentStatus !== 'paid' && <p className="px-3 py-2 text-center text-xs text-slate-500">Full ticket image unlocks after payment.</p>}
          </div> : <div className="grid min-h-40 place-items-center rounded-xl bg-slate-100 text-sm text-slate-500">Listing unavailable</div>}
          <div className="flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-bold ${paymentStyle[order.paymentStatus] || paymentStyle.pending}`}>{order.paymentStatus === 'paid' ? 'Paid' : order.paymentStatus === 'failed' ? 'Payment failed' : 'Payment pending'}</span><span className="text-xs text-slate-500">Order {order._id.slice(-8).toUpperCase()}</span></div>
            <h2 className="mt-3 text-xl font-extrabold text-slate-950">{order.listing?.title || 'Ticket order'}</h2>
            <p className="mt-1 text-sm text-slate-600">{order.listing?.venue} · {order.listing?.city}</p>
            <p className="mt-2 text-sm text-slate-500">{order.quantity} {order.quantity === 1 ? 'ticket' : 'tickets'} · Ordered {formatDate(order.createdAt)}</p>
            <p className="mt-3 text-lg font-black text-slate-950">{money.format(order.amount)}</p>
            {order.paymentStatus === 'paid' && order.listing?.ticketImage && <p className="mt-3 text-sm font-semibold text-emerald-800">Payment confirmed — your ticket image is available above.</p>}
          </div>
        </article>)}
      </div>}
    </section>
  );
}
