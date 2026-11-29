import { Link, useNavigate } from "react-router-dom";
import { Code2, LayoutDashboard, Compass, LogOut, LogIn, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";

/**
 * Navbar Component
 * Shows the Perz brand, navigation links, and login/logout buttons.
 * Links change based on whether the user is logged in.
 */
export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-50">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-white">
          <Code2 className="h-6 w-6 text-indigo-400" />
          <span>Perz</span>
        </Link>

        {/* Navigation links */}
        <div className="flex items-center gap-1 text-sm">
          <Link
            to="/explore"
            className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <Compass className="h-4 w-4" />
            <span>Explore</span>
          </Link>

          {user ? (
            <>
              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>

              <span className="hidden px-2 text-slate-500 sm:inline">
                Hi, <strong className="text-slate-200">{user.name}</strong>
              </span>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-md bg-slate-800 px-3 py-1.5 text-slate-200 transition hover:bg-rose-600 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <LogIn className="h-4 w-4" />
                <span>Login</span>
              </Link>
              <Link
                to="/register"
                className="flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 font-medium text-white transition hover:bg-indigo-500"
              >
                <UserPlus className="h-4 w-4" />
                <span>Register</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
