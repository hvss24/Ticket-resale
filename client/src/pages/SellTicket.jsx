import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios.js';
import ImageUploader from '../components/ImageUploader.jsx';
import { CITIES } from '../config/constants.js';
import { usePageTitle } from '../components/PageTitle.jsx';
import { useToast } from '../context/ToastContext.jsx';

function toLocalDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function apiErrorMessage(error) {
  const fieldError = error.response?.data?.data?.errors?.[0]?.message;
  return fieldError || error.response?.data?.message || 'We could not save this listing. Please try again.';
}

export default function SellTicket() {
  usePageTitle('Sell a ticket');
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState({ title: '', city: '', eventDate: '', originalPrice: '', sellingPrice: '' });
  const [file, setFile] = useState(null);
  const [existingPreview, setExistingPreview] = useState('');
  const [loadingListing, setLoadingListing] = useState(editing);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!editing) return undefined;
    let active = true;
    async function loadListing() {
      try {
        const firstPage = await api.get('/listings/my', { params: { page: 1, limit: 50 } });
        const pagination = firstPage.data?.data?.pagination;
        let allListings = firstPage.data?.data?.listings ?? [];
        for (let page = 2; pagination && page <= pagination.pages; page += 1) {
          const response = await api.get('/listings/my', { params: { page, limit: 50 } });
          allListings = allListings.concat(response.data?.data?.listings ?? []);
        }
        const listing = allListings.find((item) => item._id === id);
        if (!listing) throw new Error('Listing not found or you do not own it.');
        if (active) {
          setForm({
            title: listing.title,
            city: listing.city,
            eventDate: toLocalDateTime(listing.eventDate),
            originalPrice: String(listing.originalPrice),
            sellingPrice: String(listing.sellingPrice),
          });
          setExistingPreview(listing.ticketImage || '');
        }
      } catch (error) {
        if (active) setMessage(error.response?.data?.message || error.message);
      } finally {
        if (active) setLoadingListing(false);
      }
    }
    loadListing();
    return () => { active = false; };
  }, [editing, id]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    const faceValue = Number(form.originalPrice);
    const askingPrice = Number(form.sellingPrice);
    if (!editing && !file) {
      setMessage('Add a photo of your ticket to continue.');
      return;
    }
    if (!Number.isFinite(faceValue) || !Number.isFinite(askingPrice) || faceValue <= 0 || askingPrice <= 0) {
      setMessage('Enter a valid face value and asking price.');
      return;
    }
    if (askingPrice > faceValue * 1.1 + 0.001) {
      setMessage('The asking price can be at most 10% above face value.');
      return;
    }
    if (!form.eventDate || new Date(form.eventDate).getTime() <= Date.now()) {
      setMessage('Choose an event date and time in the future.');
      return;
    }

    const payload = new FormData();
    payload.append('title', form.title);
    payload.append('city', form.city);
    payload.append('eventDate', new Date(form.eventDate).toISOString());
    payload.append('originalPrice', String(faceValue));
    payload.append('sellingPrice', String(askingPrice));
    if (!editing) {
      payload.append('category', 'Other');
      payload.append('venue', form.city);
      payload.append('ticketType', 'e-ticket');
      payload.append('quantity', '1');
      payload.append('description', '');
    }
    if (file) payload.append('ticketImage', file);

    setSubmitting(true);
    try {
      if (editing) await api.put(`/listings/${id}`, payload);
      else await api.post('/listings', payload);
      showToast(editing ? 'Listing updated.' : 'Ticket is now live for buyers.');
      navigate('/my-listings');
    } catch (error) {
      setMessage(apiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass = 'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-normal outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100';

  if (loadingListing) return <p className="mx-auto max-w-4xl px-4 py-20 text-center text-slate-500">Loading your listing...</p>;

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/my-listings" className="text-sm font-semibold text-emerald-800 hover:underline">&lt;- My listings</Link>
      <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Simple and fair</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{editing ? 'Edit ticket' : 'List your ticket'}</h1>
        <p className="mt-2 leading-6 text-slate-600">Add the event, location, date, price, and a ticket photo. Your ticket appears in Home and Browse as soon as you submit it.</p>
        {message && <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{message}</p>}

        <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
          <label className="block text-sm font-semibold text-slate-700">Event name<input name="title" value={form.title} onChange={updateField} required className={inputClass} placeholder="e.g. Live concert" /></label>
          <label className="block text-sm font-semibold text-slate-700">Location<select name="city" value={form.city} onChange={updateField} required className={inputClass}><option value="">Choose a city</option>{CITIES.map((city) => <option key={city} value={city}>{city}</option>)}</select></label>
          <label className="block text-sm font-semibold text-slate-700">Event date and time<input name="eventDate" type="datetime-local" value={form.eventDate} onChange={updateField} required className={inputClass} /></label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">Ticket face value (INR)<input name="originalPrice" type="number" min="0.01" step="0.01" value={form.originalPrice} onChange={updateField} required className={inputClass} /></label>
            <label className="block text-sm font-semibold text-slate-700">Your asking price (INR)<input name="sellingPrice" type="number" min="0.01" max={form.originalPrice ? Number(form.originalPrice) * 1.1 : undefined} step="0.01" value={form.sellingPrice} onChange={updateField} required className={inputClass} /><span className="mt-1 block text-xs font-normal text-slate-500">Up to 10% above face value.</span></label>
          </div>
          <ImageUploader file={file} setFile={setFile} existingPreview={existingPreview} />
          <button type="submit" disabled={submitting} className="w-full rounded-xl bg-emerald-700 px-5 py-3.5 font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60">{submitting ? 'Saving...' : editing ? 'Save ticket' : 'Submit ticket'}</button>
        </form>
      </div>
    </section>
  );
}
