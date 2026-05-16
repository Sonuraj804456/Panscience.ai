import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { request } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { isPdfFile, isValidDateInput } from '../utils/validation';

const buildFormFromTask = (task) => ({
  title: task?.title || '',
  description: task?.description || '',
  status: task?.status || 'todo',
  priority: task?.priority || 'medium',
  dueDate: task?.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : '',
  assignedTo: task?.assignedTo?._id || task?.assignedTo?.id || ''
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

export default function TaskDetailPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const [task, setTask] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [form, setForm] = useState(null);

  const canReassign = user?.role === 'admin';

  const assignedUsers = useMemo(() => {
    if (canReassign) {
      if (!task?.assignedTo) {
        return users;
      }

      const currentAssigneeId = task.assignedTo._id || task.assignedTo.id;
      const alreadyPresent = users.some((person) => (person._id || person.id) === currentAssigneeId);

      return alreadyPresent ? users : [task.assignedTo, ...users];
    }

    return task?.assignedTo ? [task.assignedTo] : [];
  }, [canReassign, task, users]);

  useEffect(() => {
    let cancelled = false;

    const loadTask = async () => {
      setLoading(true);
      setError('');

      try {
        const data = await request(`/api/tasks/${taskId}`, { token });
        if (cancelled) {
          return;
        }

        setTask(data.task);
        setForm(buildFormFromTask(data.task));
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadTask();

    return () => {
      cancelled = true;
    };
  }, [taskId, token]);

  useEffect(() => {
    let cancelled = false;

    const loadUsers = async () => {
      if (!canReassign) {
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
  }, [canReassign, token]);

  const refreshTask = async () => {
    const data = await request(`/api/tasks/${taskId}`, { token });
    setTask(data.task);
    setForm(buildFormFromTask(data.task));
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    if (!form.title.trim()) {
      setError('Title is required');
      setSaving(false);
      return;
    }

    if (form.title.trim().length > 150) {
      setError('Title must be 150 characters or fewer');
      setSaving(false);
      return;
    }

    if (form.description.trim().length > 2000) {
      setError('Description must be 2000 characters or fewer');
      setSaving(false);
      return;
    }

    if (!isValidDateInput(form.dueDate)) {
      setError('Please enter a valid due date');
      setSaving(false);
      return;
    }

    if (canReassign && !form.assignedTo) {
      setError('Please choose an assignee');
      setSaving(false);
      return;
    }

    try {
      const payload = {
        title: form.title,
        description: form.description,
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate || undefined
      };

      if (canReassign && form.assignedTo) {
        payload.assignedTo = form.assignedTo;
      }

      await request(`/api/tasks/${taskId}`, {
        method: 'PUT',
        token,
        body: payload
      });

      await refreshTask();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm('Delete this task and all attached documents?');
    if (!confirmed) {
      return;
    }

    try {
      await request(`/api/tasks/${taskId}`, { method: 'DELETE', token });
      navigate('/tasks');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpload = async () => {
    try {
      if (selectedFiles.length === 0) {
        throw new Error('Choose at least one PDF file');
      }

      if (selectedFiles.length > 3) {
        throw new Error('You can upload at most 3 PDF files at once');
      }

      if (!selectedFiles.every(isPdfFile)) {
        throw new Error('Only PDF files are allowed');
      }

      setUploading(true);
      setError('');

      const formData = new FormData();
      selectedFiles.forEach((file) => {
        formData.append('documents', file);
      });

      await request(`/api/tasks/${taskId}/documents`, {
        method: 'POST',
        token,
        body: formData
      });

      setSelectedFiles([]);
      await refreshTask();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (document) => {
    try {
      const blob = await request(`/api/tasks/${taskId}/documents/${document._id}`, {
        token,
        responseType: 'blob'
      });

      downloadBlob(blob, document.originalName);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading || !form) {
    return (
      <section className="panel">
        <div className="empty-state">
          <h2>Loading task...</h2>
          <p className="muted">Fetching task details and documents.</p>
        </div>
      </section>
    );
  }

  if (!task) {
    return (
      <section className="panel">
        <div className="empty-state">
          <h2>Task not found</h2>
          <p className="muted">The task may have been deleted or you may not have access.</p>
          <Link className="btn btn-primary" to="/tasks">
            Back to tasks
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="section-header">
        <div>
          <p className="eyebrow">Task detail</p>
          <h1>{task.title}</h1>
        </div>
        <div className="detail-actions">
          <Link className="btn btn-secondary" to="/tasks">
            Back
          </Link>
          <button className="btn btn-secondary" type="button" onClick={handleDelete}>
            Delete
          </button>
        </div>
      </div>

      {error ? <div className="form-error" style={{ marginBottom: 18 }}>{error}</div> : null}

      <div className="task-grid">
        <form className="card card-form" onSubmit={handleSave}>
          <div className="card-header">
            <div>
              <h2>Edit task</h2>
              <p className="muted">Update status, priority, and assignment.</p>
            </div>
          </div>

          <div className="form form-tight">
            <label>
              Title
              <input name="title" value={form.title} onChange={handleChange} required />
            </label>

            <label>
              Description
              <textarea name="description" rows="4" value={form.description} onChange={handleChange} />
            </label>

            <div className="form-row">
              <label>
                Status
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="todo">Todo</option>
                  <option value="in-progress">In progress</option>
                  <option value="done">Done</option>
                </select>
              </label>

              <label>
                Priority
                <select name="priority" value={form.priority} onChange={handleChange}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
            </div>

            <label>
              Due date
              <input name="dueDate" type="date" value={form.dueDate} onChange={handleChange} />
            </label>

            <label>
              Assigned to
              {canReassign ? (
                <select name="assignedTo" value={form.assignedTo} onChange={handleChange}>
                  {assignedUsers.map((person) => (
                    <option key={person._id || person.id} value={person._id || person.id}>
                      {person.name} ({person.email})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={task.assignedTo?.name || 'Unknown'}
                  readOnly
                />
              )}
            </label>

            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>

        <div className="card card-form">
          <div className="card-header">
            <div>
              <h2>Task info</h2>
              <p className="muted">Quick overview and document management.</p>
            </div>
          </div>

          <div className="task-details detail-grid">
            <div>
              <small>Status</small>
              <strong>{task.status}</strong>
            </div>
            <div>
              <small>Priority</small>
              <strong>{task.priority}</strong>
            </div>
            <div>
              <small>Due date</small>
              <strong>{formatDate(task.dueDate)}</strong>
            </div>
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

          <div className="task-documents detail-documents">
            {task.documents?.length ? (
              task.documents.map((document) => (
                <button
                  key={document._id}
                  type="button"
                  className="document-pill"
                  onClick={() => handleDownload(document)}
                >
                  {document.originalName}
                </button>
              ))
            ) : (
              <p className="muted">No documents attached.</p>
            )}
          </div>

          <div className="task-upload detail-upload">
            <input
              type="file"
              accept="application/pdf"
              multiple
              onChange={(event) => setSelectedFiles(Array.from(event.target.files || []))}
            />
            <button className="btn btn-secondary" type="button" onClick={handleUpload} disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload PDFs'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
