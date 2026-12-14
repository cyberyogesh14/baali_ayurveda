import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  Leaf,
  Menu,
  Phone,
  Search,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';

const links = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/about', label: 'About Us' },
  { to: '/ingredients', label: 'Our Ingredients' },
  { to: '/contact', label: 'Contact' },
];

const navClass = ({ isActive }) =>
  `transition-colors pb-1 ${
    isActive ? 'text-[#1f4e3b] font-semibold border-b-2 border-[#a7c957]' : 'hover:text-[#a7c957]'
  }`;

export default function Navbar() {
  const { totalItems, openCart } = useCart();
  const { isAdminOrStaff } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleSearch = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/shop?search=${encodeURIComponent(trimmed)}` : '/shop');
    setMobileOpen(false);
  };

  return (
    <header className="w-full font-sans sticky top-0 z-50">
      <div className="bg-[#1f4e3b] text-white text-[11px] sm:text-xs py-2 px-3 sm:px-4 md:px-12 flex justify-between items-center gap-2">
        <div className="flex items-center gap-3 sm:gap-6 min-w-0">
          <span className="flex items-center gap-1 truncate">
            <Leaf size={14} className="shrink-0" /> प्राकृतिक देखभाल
          </span>
          <span className="hidden md:inline">शुद्ध आयुर्वेद</span>
          <span className="hidden md:inline">भारत में डिलीवरी</span>
        </div>
        <div className="flex items-center gap-3 sm:gap-6 shrink-0">
          <span className="hidden sm:flex items-center gap-1">
            <span className="text-[10px]">🚚</span> पूरे भारत में डिलीवरी
          </span>
          <Link to="/contact" className="flex items-center gap-1 border-l border-white/30 pl-3 sm:pl-4 hover:text-[#a7c957] whitespace-nowrap">
            <Phone size={14} className="shrink-0" /> कस्टमर सपोर्ट
          </Link>
          <span className="hidden md:flex items-center gap-1 border-l border-white/30 pl-4">
            <img src="https://flagcdn.com/w20/in.png" alt="IN flag" className="w-4 h-3" />
            हिंदी <ChevronDown size={14} />
          </span>
        </div>
      </div>

      <div className="bg-white py-3 sm:py-4 px-3 sm:px-4 md:px-12 flex justify-between items-center gap-2 shadow-sm">
        <Link to="/" className="flex items-center min-w-0" aria-label="Baali Ayurveda Home">
          <BrandLogo />
        </Link>

        <nav className="hidden lg:flex space-x-8 text-sm font-medium text-gray-700">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={navClass} end={link.to === '/'}>
              {link.label}
            </NavLink>
          ))}
          {isAdminOrStaff && (
            <NavLink to="/admin" className={navClass}>
              Admin Panel
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4 md:gap-6 shrink-0">
          <form onSubmit={handleSearch} className="relative hidden md:block">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="उत्पाद खोजें..."
              aria-label="Search products"
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-full text-sm focus:outline-none focus:border-[#a7c957] w-44 lg:w-64 bg-gray-50"
            />
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          </form>

          {isAdminOrStaff && (
            <Link
              to="/admin"
              className="hidden sm:flex flex-col items-center text-[#1f4e3b] hover:text-[#3a5a40]"
            >
              <LayoutDashboard size={20} />
              <span className="text-[10px] mt-1 font-semibold">Admin</span>
            </Link>
          )}

          <Link
            to="/account"
            className="hidden sm:flex flex-col items-center text-gray-600 hover:text-[#3a5a40]"
          >
            <User size={20} />
            <span className="text-[10px] mt-1">मेरा खाता</span>
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="flex flex-col items-center text-gray-600 hover:text-[#3a5a40] px-1"
            aria-label="Open cart"
          >
            <span className="relative inline-flex">
              <ShoppingCart size={20} />
              {totalItems > 0 && (
                <span className="absolute -top-2 -right-2.5 bg-[#d4a373] text-white text-[10px] font-bold min-w-5 h-5 px-1 rounded-full flex items-center justify-center">
                  {totalItems > 99 ? '99+' : totalItems}
                </span>
              )}
            </span>
            <span className="text-[10px] mt-1">कार्ट</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 text-gray-700"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-gray-100 px-4 py-4 shadow-md">
          <form onSubmit={handleSearch} className="relative mb-4">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="उत्पाद खोजें..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-full text-sm focus:outline-none focus:border-[#a7c957] bg-gray-50"
            />
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          </form>
          <nav className="flex flex-col gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium ${
                    isActive ? 'bg-[#e9f0d3] text-[#1f4e3b]' : 'text-gray-700 hover:bg-gray-50'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/account"
              className="px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              My Account
            </NavLink>
            {isAdminOrStaff && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-semibold ${
                    isActive ? 'bg-[#1f4e3b] text-white' : 'text-[#1f4e3b] hover:bg-[#e9f0d3]'
                  }`
                }
              >
                Admin Panel
              </NavLink>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
