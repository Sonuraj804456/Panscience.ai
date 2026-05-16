import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { request } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { isPdfFile, isValidDateInput } from '../utils/validation';

const initialForm = (assignedTo = '') => ({
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  dueDate: '',
  assignedTo
});

const formatDate = (value) => {
  if (!value) {
    return 'No due date';
  }

  return new Date(value).toLocaleDateString();
};

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function TasksPage() {
  const { token, user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadingTaskId, setUploadingTaskId] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [selectedFilesByTask, setSelectedFilesByTask] = useState({});
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });
  const [form, setForm] = useState(initialForm(''));
  const canManageUsers = user?.role === 'admin';

  const assignedToOptions = useMemo(() => {
    if (canManageUsers) {
      return users;
    }

    return user ? [user] : [];
  }, [canManageUsers, users, user]);

  useEffect(() => {
    if (!canManageUsers && user?.id) {
      setForm((current) => ({ ...current, assignedTo: user.id }));
    }
  }, [canManageUsers, user]);

  useEffect(() => {
    let cancelled = false;

    const loadUsers = async () => {
      if (!canManageUsers) {
        return;
      }

      try {
        const data = await request('/api/users?limit=100', { token });
        if (!cancelled) {
          setUsers(data.users || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      }
    };

    loadUsers();

    return () => {
      cancelled = true;
    };
  }, [canManageUsers, token]);

  const loadTasks = async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          params.set(key, value);
        }
      });

      const data = await request(`/api/tasks?${params.toString()}`, { token });
      setTasks(data.tasks || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, filters.search, filters.status, filters.priority, filters.sortBy, filters.sortOrder]);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleCreateTask = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    if (!form.title.trim()) {
      setError('Title is required');
      setSubmitting(false);
      return;
    }

    if (form.title.trim().length > 150) {
      setError('Title must be 150 characters or fewer');
      setSubmitting(false);
      return;
    }

    if (form.description.trim().length > 2000) {
      setError('Description must be 2000 characters or fewer');
      setSubmitting(false);
      return;
    }

    if (!form.assignedTo) {
      setError('Please assign the task to a user');
      setSubmitting(false);
      return;
    }

    if (!isValidDateInput(form.dueDate)) {
      setError('Please enter a valid due date');
      setSubmitting(false);
      return;
    }

    try {
      await request('/api/tasks', {
        method: 'POST',
        token,
        body: {
          ...form,
          dueDate: form.dueDate || undefined
        }
      });

      setForm(initialForm(canManageUsers && users[0] ? users[0]._id : user?.id || ''));
      await loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    const confirmed = window.confirm('Delete this task and its documents?');
    if (!confirmed) {
      return;
    }

    setError('');

    try {
      await request(`/api/tasks/${taskId}`, {
        method: 'DELETE',
        token
      });
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUploadDocuments = async (taskId) => {
    setUploadingTaskId(taskId);
    setUploadError('');

    try {
      const files = selectedFilesByTask[taskId] || [];

      if (files.length === 0) {
        throw new Error('Choose at least one PDF file');
      }

      if (files.length > 3) {
        throw new Error('You can upload at most 3 PDF files at once');
      }

      if (!files.every(isPdfFile)) {
        throw new Error('Only PDF files are allowed');
      }

      const formData = new FormData();
      files.forEach((file) => {
        formData.append('documents', file);
      });

      await request(`/api/tasks/${taskId}/documents`, {
        method: 'POST',
        token,
        body: formData
      });

      setSelectedFilesByTask((current) => ({ ...current, [taskId]: [] }));
      await loadTasks();
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploadingTaskId('');
    }
  };

  const handleDownloadDocument = async (taskId, document) => {
    try {
      const blob = await request(`/api/tasks/${taskId}/documents/${document._id}`, {
        token,
        responseType: 'blob'
      });
      downloadBlob(blob, document.originalName);
    } catch (err) {
      setUploadError(err.message);
    }
  };

  const handleFileChange = (event) => {
    const taskId = event.target.dataset.taskid;
    const files = Array.from(event.target.files || []);

    if (files.length > 3) {
      setUploadError('Choose up to 3 PDF files');
      event.target.value = '';
      return;
    }

    if (files.some((file) => !isPdfFile(file))) {
      setUploadError('Only PDF files are allowed');
      event.target.value = '';
      return;
    }

    setUploadError('');
    setSelectedFilesByTask((current) => ({ ...current, [taskId]: files }));
  };

  return (
    <section className="panel">
      <div className="section-header">
        <div>
          <p className="eyebrow">Tasks</p>
          <h1>Task workspace</h1>
        </div>
        <button className="btn btn-primary" type="button" onClick={loadTasks}>
          Refresh
        </button>
      </div>

      <div className="task-grid">
        <form className="card card-form" onSubmit={handleCreateTask}>
          <div className="card-header">
            <div>
              <h2>Create task</h2>
              <p className="muted">Create a task and assign it to a user.</p>
            </div>
          </div>

          <div className="form form-tight">
            <label>
              Title
              <input name="title" value={form.title} onChange={handleFormChange} required />
            </label>

            <label>
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={handleFormChange}
                rows="3"
              />
            </label>

            <div className="form-row">
              <label>
                Status
                <select name="status" value={form.status} onChange={handleFormChange}>
                  <option value="todo">Todo</option>
                  <option value="in-progress">In progress</option>
                  <option value="done">Done</option>
                </select>
              </label>

              <label>
                Priority
                <select name="priority" value={form.priority} onChange={handleFormChange}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
            </div>

            <label>
              Due date
              <input name="dueDate" value={form.dueDate} onChange={handleFormChange} type="date" />
            </label>

            <label>
              Assigned to
              {canManageUsers ? (
                <select name="assignedTo" value={form.assignedTo} onChange={handleFormChange} required>
                  <option value="">Select a user</option>
                  {assignedToOptions.map((person) => (
                    <option key={person._id || person.id} value={person._id || person.id}>
                      {person.name} ({person.email})
                    </option>
                  ))}
                </select>
              ) : (
                <input name="assignedTo" value={form.assignedTo} readOnly />
              )}
            </label>

            <button className="btn btn-primary" type="submit" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create task'}
            </button>
          </div>
        </form>

        <div className="card card-form">
          <div className="card-header">
            <div>
              <h2>Filters</h2>
              <p className="muted">Search and sort the task list.</p>
            </div>
          </div>

          <div className="form form-tight">
            <label>
              Search
              <input name="search" value={filters.search} onChange={handleFilterChange} placeholder="Search title..." />
            </label>

            <div className="form-row">
              <label>
                Status
                <select name="status" value={filters.status} onChange={handleFilterChange}>
                  <option value="">All</option>
                  <option value="todo">Todo</option>
                  <option value="in-progress">In progress</option>
                  <option value="done">Done</option>
                </select>
              </label>

              <label>
                Priority
                <select name="priority" value={filters.priority} onChange={handleFilterChange}>
                  <option value="">All</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
            </div>

            <div className="form-row">
              <label>
                Sort by
                <select name="sortBy" value={filters.sortBy} onChange={handleFilterChange}>
                  <option value="createdAt">Created at</option>
                  <option value="dueDate">Due date</option>
                  <option value="priority">Priority</option>
                </select>
              </label>

              <label>
                Order
                <select name="sortOrder" value={filters.sortOrder} onChange={handleFilterChange}>
                  <option value="desc">Descending</option>
                  <option value="asc">Ascending</option>
                </select>
              </label>
            </div>
          </div>
        </div>
      </div>

      {error ? <div className="form-error" style={{ marginTop: 18 }}>{error}</div> : null}
      {uploadError ? <div className="form-error" style={{ marginTop: 18 }}>{uploadError}</div> : null}

      {loading ? (
        <div className="empty-state" style={{ marginTop: 18 }}>
          <h2>Loading tasks...</h2>
          <p className="muted">Fetching tasks from the backend.</p>
        </div>
      ) : tasks.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 18 }}>
          <h2>No tasks yet</h2>
          <p className="muted">Create your first task to start testing the workflow.</p>
        </div>
      ) : (
        <div className="task-list">
          {tasks.map((task) => (
            <article key={task.id} className="task-card">
              <div className="task-card-top">
                <div>
                  <h3>
                    <Link className="task-link" to={`/tasks/${task.id}`}>
                      {task.title}
                    </Link>
                  </h3>
                  <p className="muted">{task.description || 'No description'}</p>
                </div>
                <div className="task-meta">
                  <span>{task.status}</span>
                  <span>{task.priority}</span>
                  <span>{formatDate(task.dueDate)}</span>
                </div>
              </div>

              <div className="task-details">
                <div>
                  <small>Assigned to</small>
                  <strong>{task.assignedTo?.name || 'Unknown'}</strong>
                </div>
                <div>
                  <small>Created by</small>
                  <strong>{task.createdBy?.name || 'Unknown'}</strong>
                </div>
                <div>
                  <small>Documents</small>
                  <strong>{task.documents?.length || 0}</strong>
                </div>
              </div>

              <div className="task-documents">
                {task.documents?.length ? (
                  task.documents.map((document) => (
                    <button
                      key={document._id}
                      type="button"
                      className="document-pill"
                      onClick={() => handleDownloadDocument(task.id, document)}
                    >
                      {document.originalName}
                    </button>
                  ))
                ) : (
                  <p className="muted">No documents attached.</p>
                )}
              </div>

              <div className="task-upload">
                <input
                  type="file"
                  accept="application/pdf"
                  multiple
                  data-taskid={task.id}
                  onChange={handleFileChange}
                />
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => handleUploadDocuments(task.id)}
                  disabled={uploadingTaskId === task.id}
                >
                  {uploadingTaskId === task.id ? 'Uploading...' : 'Upload PDFs'}
                </button>
              </div>

              <div className="task-actions">
                <button className="btn btn-secondary" type="button" onClick={() => handleDeleteTask(task.id)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
