import { useEffect, useState } from 'react';
import { CITIES } from '../config/constants.js';

const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-100';
const EMPTY_INITIAL_VALUES = {};

export default function FilterBar({ initialValues = EMPTY_INITIAL_VALUES, onApply }) {
  const [city, setCity] = useState(initialValues.city || '');
  const [eventDate, setEventDate] = useState(initialValues.dateFrom || '');

  useEffect(() => {
    setCity(initialValues.city || '');
    setEventDate(initialValues.dateFrom || '');
  }, [initialValues]);

  function submit(event) {
    event.preventDefault();
    const filters = {};
    if (city) filters.city = city;
    if (eventDate) {
      filters.dateFrom = eventDate;
      filters.dateTo = eventDate;
    }
    onApply(filters);
  }

  function clear() {
    setCity('');
    setEventDate('');
    onApply({});
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold text-slate-700">
          Location
          <select value={city} onChange={(event) => setCity(event.target.value)} className={fieldClass}>
            <option value="">All cities</option>
            {CITIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="block text-sm font-bold text-slate-700">
          Event date
          <input type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} className={fieldClass} />
        </label>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={clear} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Clear</button>
        <button type="submit" className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800">Find tickets</button>
      </div>
    </form>
  );
}
