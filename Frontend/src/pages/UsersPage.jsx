import { useEffect, useState } from 'react';
import { request } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { isValidEmail, validateName, validatePassword } from '../utils/validation';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  role: 'user'
};

export default function UsersPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [createForm, setCreateForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);

  const loadUsers = async (query = search) => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('limit', '100');
      if (query) {
        params.set('search', query);
      }

      const data = await request(`/api/users?${params.toString()}`, { token });
      setUsers(data.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setCreateForm((current) => ({ ...current, [name]: value }));
  };

  const handleSearchSubmit = async (event) => {
    event.preventDefault();
    await loadUsers(search);
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    const nameError = validateName(createForm.name);
    if (nameError) {
      setError(nameError);
      setSubmitting(false);
      return;
    }

    if (!isValidEmail(createForm.email)) {
      setError('Please enter a valid email address');
      setSubmitting(false);
      return;
    }

    const passwordError = validatePassword(createForm.password);
    if (passwordError) {
      setError(passwordError);
      setSubmitting(false);
      return;
    }

    try {
      await request('/api/users', {
        method: 'POST',
        token,
        body: createForm
      });
      setCreateForm(emptyForm);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (user) => {
    setEditingId(user.id);
    setEditForm({
      name: user.name || '',
      email: user.email || '',
      password: '',
      role: user.role || 'user'
    });
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    if (!editingId) {
      return;
    }

    setSubmitting(true);
    setError('');

    const nameError = validateName(editForm.name);
    if (nameError) {
      setError(nameError);
      setSubmitting(false);
      return;
    }

    if (!isValidEmail(editForm.email)) {
      setError('Please enter a valid email address');
      setSubmitting(false);
      return;
    }

    const passwordError = validatePassword(editForm.password, { required: false });
    if (passwordError) {
      setError(passwordError);
      setSubmitting(false);
      return;
    }

    try {
      const payload = {
        name: editForm.name,
        email: editForm.email,
        role: editForm.role
      };

      if (editForm.password.trim()) {
        payload.password = editForm.password;
      }

      await request(`/api/users/${editingId}`, {
        method: 'PUT',
        token,
        body: payload
      });

      setEditingId('');
      setEditForm(emptyForm);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm('Delete this user?');
    if (!confirmed) {
      return;
    }

    setError('');

    try {
      await request(`/api/users/${id}`, {
        method: 'DELETE',
        token
      });
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const cancelEdit = () => {
    setEditingId('');
    setEditForm(emptyForm);
  };

  return (
    <section className="panel">
      <div className="section-header">
        <div>
          <p className="eyebrow">Users</p>
          <h1>User management</h1>
        </div>
        <button className="btn btn-primary" type="button" onClick={() => loadUsers()}>
          Refresh
        </button>
      </div>

      <div className="task-grid">
        <form className="card card-form" onSubmit={handleCreate}>
          <div className="card-header">
            <div>
              <h2>Create user</h2>
              <p className="muted">Create a new user or admin account.</p>
            </div>
          </div>

          <div className="form form-tight">
            <label>
              Name
              <input
                name="name"
                value={createForm.name}
                onChange={handleChange}
                required
              />
            </label>
            <label>
              Email
              <input
                name="email"
                type="email"
                value={createForm.email}
                onChange={handleChange}
                required
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                value={createForm.password}
                onChange={handleChange}
                required
              />
            </label>
            <label>
              Role
              <select name="role" value={createForm.role} onChange={handleChange}>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <button className="btn btn-primary" type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Create user'}
            </button>
          </div>
        </form>

        <div className="card card-form">
          <div className="card-header">
            <div>
              <h2>Search users</h2>
              <p className="muted">Find and manage users by name or email.</p>
            </div>
          </div>

          <form className="form form-tight" onSubmit={handleSearchSubmit}>
            <label>
              Search
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name or email" />
            </label>
            <button className="btn btn-secondary" type="submit">
              Search
            </button>
          </form>
        </div>
      </div>

      {error ? <div className="form-error" style={{ marginTop: 18 }}>{error}</div> : null}

      <div className="user-list">
        {loading ? (
          <div className="empty-state" style={{ marginTop: 18 }}>
            <h2>Loading users...</h2>
            <p className="muted">Fetching user records from the backend.</p>
          </div>
        ) : users.length === 0 ? (
          <div className="empty-state" style={{ marginTop: 18 }}>
            <h2>No users found</h2>
            <p className="muted">Try a different search or create a new account.</p>
          </div>
        ) : (
          users.map((user) => (
            <article key={user.id} className="user-card">
              <div className="user-card-top">
                <div>
                  <h3>{user.name}</h3>
                  <p className="muted">{user.email}</p>
                </div>
                <span className="role-pill">{user.role}</span>
              </div>

              <div className="user-card-meta">
                <div>
                  <small>Created</small>
                  <strong>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}</strong>
                </div>
                <div>
                  <small>Updated</small>
                  <strong>{user.updatedAt ? new Date(user.updatedAt).toLocaleDateString() : 'Unknown'}</strong>
                </div>
              </div>

              {editingId === user.id ? (
                <form className="form form-tight edit-form" onSubmit={handleUpdate}>
                  <label>
                    Name
                    <input
                      value={editForm.name}
                      onChange={(event) =>
                        setEditForm((current) => ({ ...current, name: event.target.value }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Email
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(event) =>
                        setEditForm((current) => ({ ...current, email: event.target.value }))
                      }
                      required
                    />
                  </label>
                  <label>
                    New password
                    <input
                      type="password"
                      value={editForm.password}
                      onChange={(event) =>
                        setEditForm((current) => ({ ...current, password: event.target.value }))
                      }
                      placeholder="Leave blank to keep current"
                    />
                  </label>
                  <label>
                    Role
                    <select
                      value={editForm.role}
                      onChange={(event) =>
                        setEditForm((current) => ({ ...current, role: event.target.value }))
                      }
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </label>

                  <div className="task-actions edit-actions">
                    <button className="btn btn-secondary" type="button" onClick={cancelEdit}>
                      Cancel
                    </button>
                    <button className="btn btn-primary" type="submit" disabled={submitting}>
                      {submitting ? 'Updating...' : 'Update'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="task-actions edit-actions">
                  <button className="btn btn-secondary" type="button" onClick={() => startEdit(user)}>
                    Edit
                  </button>
                  <button className="btn btn-secondary" type="button" onClick={() => handleDelete(user.id)}>
                    Delete
                  </button>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
