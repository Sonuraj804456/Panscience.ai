import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <section className="panel">
      <div className="hero-card">
        <p className="eyebrow">Dashboard</p>
        <h1>Task management, set up for the assignment.</h1>
        <p className="muted">
          Logged in as <strong>{user?.name}</strong> with role <strong>{user?.role}</strong>.
        </p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Auth</span>
          <strong>Ready</strong>
          <p>JWT login, register, and protected routes are wired up.</p>
        </div>
        <div className="stat-card">
          <span>Tasks</span>
          <strong>Ready</strong>
          <p>CRUD, filters, and document metadata support are live on the backend.</p>
        </div>
        <div className="stat-card">
          <span>Next</span>
          <strong>UI wiring</strong>
          <p>Connect task/user APIs to the pages and add upload controls.</p>
        </div>
      </div>
    </section>
  );
}
