import { Link } from 'react-router-dom';
import { usePageTitle } from '../components/PageTitle.jsx';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <section className="mx-auto grid min-h-[65vh] max-w-3xl place-items-center px-4 py-16 text-center">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-700">404 · Lost in the crowd?</p>
        <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">This page isn’t on the list.</h1>
        <p className="mx-auto mt-4 max-w-lg text-base leading-7 text-slate-600">The link may have moved. Head back and find your next great plan.</p>
        <Link to="/" className="mt-8 inline-flex rounded-full bg-emerald-700 px-6 py-3 font-semibold text-white transition hover:bg-emerald-800">Back to home</Link>
      </div>
    </section>
  );
}
