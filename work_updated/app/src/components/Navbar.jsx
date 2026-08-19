import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const active = (path) => location.pathname === path || location.pathname.startsWith(`${path}/`);

  return (
    <header className="fixed top-0 left-0 z-50 flex h-16 w-full items-center justify-between border-b border-[#c3c6d7] bg-[#f9f9ff] px-6 shadow-sm lg:px-10">
      <div className="flex items-center gap-8">
        <Link to="/" className="font-bold text-xl tracking-tight text-[#004ac6]">
          CALIBER
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <Link
            to="/"
            className={`py-1 text-sm font-medium transition-colors ${active('/') && location.pathname === '/' ? 'border-b-2 border-[#004ac6] text-[#004ac6]' : 'text-[#434655] hover:text-[#004ac6]'}`}
          >
            Home
          </Link>
          {user && (
            <>
              <Link
                to="/calibration"
                className={`py-1 text-sm font-medium transition-colors ${active('/calibration') ? 'border-b-2 border-[#004ac6] text-[#004ac6]' : 'text-[#434655] hover:text-[#004ac6]'}`}
              >
                Perform Calibration
              </Link>
              <Link
                to="/reports"
                className={`py-1 text-sm font-medium transition-colors ${active('/reports') ? 'border-b-2 border-[#004ac6] text-[#004ac6]' : 'text-[#434655] hover:text-[#004ac6]'}`}
              >
                Reports Management
              </Link>
              {user.role === 'Admin' && (
                <Link
                  to="/admin"
                  className={`py-1 text-sm font-medium transition-colors ${active('/admin') ? 'border-b-2 border-[#004ac6] text-[#004ac6]' : 'text-[#434655] hover:text-[#004ac6]'}`}
                >
                  Admin Management
                </Link>
              )}
            </>
          )}
        </nav>
      </div>

      <div className="relative flex items-center gap-3 text-[#434655]">
        {user ? (
          <>
            <button
              type="button"
              onClick={() => setShowUserMenu((value) => !value)}
              className="flex items-center gap-2 rounded-lg p-2 transition-colors hover:bg-white"
              aria-label="User menu"
            >
              <span className="material-symbols-outlined">person</span>
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="rounded-lg p-2 transition-colors hover:bg-white hover:text-[#004ac6]"
              aria-label="Sign out"
            >
              <span className="material-symbols-outlined">logout</span>
            </button>

            {showUserMenu && (
              <div className="absolute right-0 top-12 w-56 rounded-xl border border-[#c3c6d7] bg-white p-3 text-xs shadow-xl">
                <div className="mb-2 border-b px-2 py-1.5">
                  <p className="text-sm font-semibold text-[#111c2d]">{user.name}</p>
                  <p className="text-xs text-[#737686]">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setShowUserMenu(false);
                    navigate('/login');
                  }}
                  className="w-full rounded-lg px-2 py-2 text-left text-xs font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]"
                >
                  Sign Out
                </button>
              </div>
            )}
          </>
        ) : (
          <Link to="/login" className="rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-medium text-white">
            Login
          </Link>
        )}
      </div>
    </header>
  );
}
