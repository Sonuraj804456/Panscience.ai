import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand">Task Manager</div>
          <p className="brand-copy">Plan, assign, and track work.</p>
        </div>

        <nav className="nav">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/tasks">Tasks</NavLink>
          {user?.role === 'admin' ? <NavLink to="/users">Users</NavLink> : null}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <span>{user?.name || 'Guest'}</span>
            <small>{user?.role || 'user'}</small>
          </div>
          <button className="btn btn-secondary" onClick={handleLogout} type="button">
            Logout
          </button>
        </div>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
