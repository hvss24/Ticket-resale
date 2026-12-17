import { Link } from 'react-router-dom';

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

function eventDate(value) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value));
}

export default function ListingCard({ listing }) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <Link to={`/listings/${listing._id}`} className="block">
        <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
          {listing.ticketImage ? (
            <img src={listing.ticketImage} alt={`Preview of the ${listing.title} ticket`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          ) : (
            <div className="grid h-full place-items-center text-slate-400">Ticket preview</div>
          )}
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-emerald-800">{listing.category}</span>
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 text-lg font-extrabold leading-snug text-slate-950">{listing.title}</h3>
            <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">{listing.ticketType}</span>
          </div>
          <p className="mt-2 text-sm text-slate-600">{listing.venue} · {listing.city}</p>
          <p className="mt-1 text-sm text-slate-500">{eventDate(listing.eventDate)}</p>
          <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Per ticket</p>
              <p className="mt-0.5 text-xl font-black text-slate-950">{money.format(listing.sellingPrice)}</p>
            </div>
            <p className="text-sm text-slate-400 line-through">{money.format(listing.originalPrice)}</p>
          </div>
        </div>
      </Link>
    </article>
  );
}
