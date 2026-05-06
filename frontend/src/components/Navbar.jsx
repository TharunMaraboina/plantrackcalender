import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { Moon, Sun, CalendarDays, LogOut } from 'lucide-react';
import './Navbar.css';

const Navbar = () => {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const { user, logout } = useContext(AuthContext);

  return (
    <nav className="navbar glass">
      <div className="navbar-brand">
        <Link to="/">
          <CalendarDays className="logo-icon" />
          <span className="logo-text">PlanTrack</span>
        </Link>
      </div>
      <div className="navbar-actions">
        <button className="theme-toggle" onClick={toggleTheme}>
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        </button>
        {user && (
          <div className="user-menu">
            <span className="username">{user.username}</span>
            <button className="logout-btn" onClick={logout} title="Logout">
              <LogOut size={20} />
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
