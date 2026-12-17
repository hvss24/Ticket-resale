import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const linkClass = ({ isActive }) =>
  `rounded-full px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:text-slate-950'
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate('/');
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8" aria-label="Main navigation">
        <Link to="/" className="flex items-center gap-2 font-extrabold tracking-tight text-slate-950">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-700 text-lg text-white">T</span>
          <span>TicketSwap <span className="text-emerald-700">India</span></span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={linkClass}>Home</NavLink>
          <NavLink to="/listings" className={linkClass}>Browse tickets</NavLink>
          {user && <NavLink to="/sell" className={linkClass}>Sell a ticket</NavLink>}
          {user && <NavLink to="/my-listings" className={linkClass}>My listings</NavLink>}
          {user && <NavLink to="/my-orders" className={linkClass}>My orders</NavLink>}
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden max-w-36 truncate text-sm text-slate-600 sm:inline">Hi, {user.name}</span>
              {user.role === 'admin' && <Link to="/admin" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:inline-flex">Admin</Link>}
              <button onClick={handleLogout} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500">Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="rounded-full px-3 py-2 text-sm font-semibold text-slate-700 hover:text-slate-950">Login</NavLink>
              <Link to="/register" className="rounded-full bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800">Sign up</Link>
            </>
          )}
        </div>
      </nav>
      <div className="flex gap-2 overflow-x-auto px-4 pb-3 md:hidden">
        <NavLink to="/" end className={linkClass}>Home</NavLink>
        <NavLink to="/listings" className={linkClass}>Browse</NavLink>
        {user && <NavLink to="/sell" className={linkClass}>Sell</NavLink>}
        {user && <NavLink to="/my-listings" className={linkClass}>Listings</NavLink>}
        {user && <NavLink to="/my-orders" className={linkClass}>Orders</NavLink>}
        {user?.role === 'admin' && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
      </div>
    </header>
  );
}
