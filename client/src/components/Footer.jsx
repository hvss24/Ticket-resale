import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-7 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <Link to="/" className="font-bold text-slate-800">TicketSwap India</Link>
        <p>Good plans deserve a second chance.</p>
        <p>© {new Date().getFullYear()} TicketSwap India</p>
      </div>
    </footer>
  );
}
