const DEFAULT_API_BASE = 'http://localhost:5000/api';

const AppConfig = {
  getApiBase() {
    return localStorage.getItem('scholarflow_api_base') || DEFAULT_API_BASE;
  },
  setApiBase(url) {
    const cleaned = (url || '').trim().replace(/\/+$/, '');
    localStorage.setItem('scholarflow_api_base', cleaned || DEFAULT_API_BASE);
  },
  getToken() {
    return sessionStorage.getItem('scholarflow_token') || '';
  },
  setToken(token) {
    if (token) {
      sessionStorage.setItem('scholarflow_token', token);
    } else {
      sessionStorage.removeItem('scholarflow_token');
    }
  },
  getUser() {
    try {
      return JSON.parse(sessionStorage.getItem('scholarflow_user') || 'null');
    } catch {
      return null;
    }
  },
  setUser(user) {
    if (user) {
      sessionStorage.setItem('scholarflow_user', JSON.stringify(user));
    } else {
      sessionStorage.removeItem('scholarflow_user');
    }
  },
};

function showToast(message, type = 'info') {
  let toast = document.getElementById('appToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'appToast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

async function apiRequest(endpoint, options = {}) {
  const base = AppConfig.getApiBase();
  const token = AppConfig.getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${base}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

// Auth page handlers
function initLoginPage() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  const apiInput = document.getElementById('apiBaseInput');
  if (apiInput) apiInput.value = AppConfig.getApiBase();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (apiInput) AppConfig.setApiBase(apiInput.value);

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const submitBtn = form.querySelector('button[type="submit"]');

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      AppConfig.setToken(data.token);
      AppConfig.setUser(data.user);
      showToast('Welcome back! Redirecting to dashboard...', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 450);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  });
}

function initRegisterPage() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  const apiInput = document.getElementById('apiBaseInput');
  if (apiInput) apiInput.value = AppConfig.getApiBase();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (apiInput) AppConfig.setApiBase(apiInput.value);

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const submitBtn = form.querySelector('button[type="submit"]');

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      AppConfig.setToken(data.token);
      AppConfig.setUser(data.user);
      showToast('Account created! Redirecting to dashboard...', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 450);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Account';
    }
  });
}

// Dashboard page logic
function initDashboardPage() {
  const tasksContainer = document.getElementById('tasksContainer');
  if (!tasksContainer) return;

  let tasks = [];
  let viewMode = 'cards';
  let statusChartInstance = null;
  let categoryChartInstance = null;

  const user = AppConfig.getUser();
  const userNameEl = document.getElementById('studentNameDisplay');
  if (userNameEl && user) {
    userNameEl.textContent = user.name;
  }

  const apiInput = document.getElementById('dashApiBaseInput');
  if (apiInput) apiInput.value = AppConfig.getApiBase();

  document.getElementById('saveApiBtn')?.addEventListener('click', () => {
    if (apiInput) {
      AppConfig.setApiBase(apiInput.value);
      showToast('API base URL updated', 'success');
      refreshAll();
    }
  });

  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    AppConfig.setToken('');
    AppConfig.setUser(null);
    showToast('Logged out', 'success');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 350);
  });

  const modal = document.getElementById('taskModal');
  const taskForm = document.getElementById('taskForm');

  function openTaskModal(task = null) {
    document.getElementById('modalTitle').textContent = task ? 'Edit Task' : 'New School Task';
    document.getElementById('taskIdInput').value = task ? task._id : '';
    document.getElementById('taskTitle').value = task ? task.title : '';
    document.getElementById('taskSubject').value = task ? task.subject : '';
    document.getElementById('taskCategory').value = task ? task.category : 'Homework';
    document.getElementById('taskPriority').value = task ? task.priority : 'Medium';
    document.getElementById('taskStatus').value = task ? task.status : 'Pending';
    document.getElementById('taskDueDate').value = task && task.dueDate
      ? new Date(task.dueDate).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0];
    document.getElementById('taskDescription').value = task ? task.description || '' : '';
    modal.classList.add('open');
  }

  function closeTaskModal() {
    modal.classList.remove('open');
    taskForm.reset();
  }

  document.getElementById('openNewTaskBtn')?.addEventListener('click', () => openTaskModal(null));
  document.getElementById('closeModalBtn')?.addEventListener('click', closeTaskModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeTaskModal();
  });

  taskForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('taskIdInput').value;
    const payload = {
      title: document.getElementById('taskTitle').value.trim(),
      subject: document.getElementById('taskSubject').value.trim(),
      category: document.getElementById('taskCategory').value,
      priority: document.getElementById('taskPriority').value,
      status: document.getElementById('taskStatus').value,
      dueDate: document.getElementById('taskDueDate').value,
      description: document.getElementById('taskDescription').value.trim(),
    };

    try {
      if (id) {
        await apiRequest(`/tasks/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Task updated', 'success');
      } else {
        await apiRequest('/tasks', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Task created', 'success');
      }
      closeTaskModal();
      await refreshAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  function buildQueryString() {
    const params = new URLSearchParams();
    const search = document.getElementById('filterSearch')?.value.trim();
    const subject = document.getElementById('filterSubject')?.value;
    const category = document.getElementById('filterCategory')?.value;
    const priority = document.getElementById('filterPriority')?.value;
    const status = document.getElementById('filterStatus')?.value;
    const sort = document.getElementById('sortBy')?.value;

    if (search) params.set('search', search);
    if (subject && subject !== 'All') params.set('subject', subject);
    if (category && category !== 'All') params.set('category', category);
    if (priority && priority !== 'All') params.set('priority', priority);
    if (status && status !== 'All') params.set('status', status);
    if (sort) params.set('sort', sort);

    const qs = params.toString();
    return qs ? `?${qs}` : '';
  }

  function renderStats(stats) {
    document.getElementById('statTotal').textContent = stats.totalTasks ?? 0;
    document.getElementById('statCompleted').textContent = stats.completedTasks ?? 0;
    document.getElementById('statPending').textContent = stats.pendingTasks ?? 0;
    document.getElementById('statOverdue').textContent = stats.overdueTasks ?? 0;
    document.getElementById('statCompletion').textContent = `${stats.completionPercentage ?? 0}%`;

    const upcomingList = document.getElementById('upcomingList');
    if (upcomingList) {
      const items = stats.upcomingDeadlines || [];
      upcomingList.innerHTML = items.length
        ? items
            .map(
              (t) =>
                `<li><strong>${escapeHtml(t.title)}</strong> (${escapeHtml(t.subject)}) — <span>${new Date(
                  t.dueDate
                ).toLocaleDateString()}</span></li>`
            )
            .join('')
        : '<li>No upcoming deadlines</li>';
    }

    if (typeof Chart !== 'undefined') {
      const statusCtx = document.getElementById('statusChart')?.getContext('2d');
      const categoryCtx = document.getElementById('categoryChart')?.getContext('2d');

      if (statusCtx) {
        if (statusChartInstance) statusChartInstance.destroy();
        const s = stats.byStatus || {};
        statusChartInstance = new Chart(statusCtx, {
          type: 'doughnut',
          data: {
            labels: ['Pending', 'In Progress', 'Completed'],
            datasets: [
              {
                data: [s.Pending || 0, s['In Progress'] || 0, s.Completed || 0],
                backgroundColor: ['#94a3b8', '#2563eb', '#16a34a'],
              },
            ],
          },
          options: { responsive: true, maintainAspectRatio: false },
        });
      }

      if (categoryCtx) {
        if (categoryChartInstance) categoryChartInstance.destroy();
        const c = stats.byCategory || {};
        const labels = Object.keys(c);
        const values = Object.values(c);
        categoryChartInstance = new Chart(categoryCtx, {
          type: 'bar',
          data: {
            labels: labels.length ? labels : ['No Tasks'],
            datasets: [
              {
                label: 'Tasks',
                data: values.length ? values : [0],
                backgroundColor: '#0ea5e9',
                borderRadius: 6,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
          },
        });
      }
    }
  }

  function priorityBadge(priority) {
    const map = {
      High: 'badge-high',
      Medium: 'badge-medium',
      Low: 'badge-low',
    };
    return `<span class="badge ${map[priority] || 'badge-low'}">${escapeHtml(priority)}</span>`;
  }

  function statusBadge(status) {
    const map = {
      Completed: 'badge-completed',
      'In Progress': 'badge-progress',
      Pending: 'badge-pending',
    };
    return `<span class="badge ${map[status] || 'badge-pending'}">${escapeHtml(status)}</span>`;
  }

  function renderTasks() {
    if (!tasks.length) {
      tasksContainer.innerHTML = `<div class="card" style="padding:24px;text-align:center;color:var(--text-muted)">No tasks match the current filter.</div>`;
      return;
    }

    if (viewMode === 'table') {
      tasksContainer.innerHTML = `
        <div class="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Subject</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${tasks
                .map(
                  (t) => `
                <tr>
                  <td><strong>${escapeHtml(t.title)}</strong></td>
                  <td>${escapeHtml(t.subject)}</td>
                  <td>${escapeHtml(t.category)}</td>
                  <td>${priorityBadge(t.priority)}</td>
                  <td>${new Date(t.dueDate).toLocaleDateString()}</td>
                  <td>${statusBadge(t.status)}</td>
                  <td>
                    <button class="btn btn-secondary" data-toggle-status="${t._id}" data-current-status="${t.status}">Toggle</button>
                    <button class="btn btn-secondary" data-edit-id="${t._id}">Edit</button>
                    <button class="btn btn-danger" data-delete-id="${t._id}">Delete</button>
                  </td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      tasksContainer.innerHTML = `
        <div class="tasks-grid">
          ${tasks
            .map(
              (t) => `
            <article class="card card-hover task-card anim-enter">
              <div>
                <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
                  <h3 style="margin:0;font-size:1.05rem;">${escapeHtml(t.title)}</h3>
                  ${priorityBadge(t.priority)}
                </div>
                <p style="margin:8px 0;color:var(--text-secondary);font-size:0.9rem;">${escapeHtml(t.description || 'No description')}</p>
                <div style="font-size:0.84rem;color:var(--text-muted);">
                  <strong>${escapeHtml(t.subject)}</strong> • ${escapeHtml(t.category)} • Due ${new Date(t.dueDate).toLocaleDateString()}
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                ${statusBadge(t.status)}
                <div style="display:flex;gap:6px;">
                  <button class="btn btn-secondary" data-toggle-status="${t._id}" data-current-status="${t.status}">
                    ${t.status === 'Completed' ? 'Mark Pending' : 'Complete'}
                  </button>
                  <button class="btn btn-secondary" data-edit-id="${t._id}">Edit</button>
                  <button class="btn btn-danger" data-delete-id="${t._id}">Delete</button>
                </div>
              </div>
            </article>
          `
            )
            .join('')}
        </div>
      `;
    }
  }

  tasksContainer.addEventListener('click', async (e) => {
    const editId = e.target.getAttribute('data-edit-id');
    const deleteId = e.target.getAttribute('data-delete-id');
    const toggleId = e.target.getAttribute('data-toggle-status');

    if (editId) {
      const targetTask = tasks.find((item) => item._id === editId);
      if (targetTask) openTaskModal(targetTask);
    } else if (deleteId) {
      if (!confirm('Delete this task?')) return;
      try {
        await apiRequest(`/tasks/${deleteId}`, { method: 'DELETE' });
        showToast('Task deleted', 'success');
        await refreshAll();
      } catch (err) {
        showToast(err.message, 'error');
      }
    } else if (toggleId) {
      const currentStatus = e.target.getAttribute('data-current-status');
      const nextStatus = currentStatus === 'Completed' ? 'Pending' : 'Completed';
      try {
        await apiRequest(`/tasks/${toggleId}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus }),
        });
        showToast(`Marked as ${nextStatus}`, 'success');
        await refreshAll();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });

  async function refreshAll() {
    try {
      const [tasksRes, statsRes] = await Promise.all([
        apiRequest(`/tasks${buildQueryString()}`),
        apiRequest('/dashboard/stats'),
      ]);
      tasks = tasksRes.tasks || [];
      renderTasks();
      renderStats(statsRes.stats || {});
    } catch (err) {
      showToast(err.message || 'Unable to connect to backend API', 'error');
      tasks = [];
      renderTasks();
    }
  }

  document.getElementById('toggleViewBtn')?.addEventListener('click', () => {
    viewMode = viewMode === 'cards' ? 'table' : 'cards';
    renderTasks();
  });

  ['filterSearch', 'filterSubject', 'filterCategory', 'filterPriority', 'filterStatus', 'sortBy'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', refreshAll);
    document.getElementById(id)?.addEventListener('change', refreshAll);
  });

  refreshAll();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

document.addEventListener('DOMContentLoaded', () => {
  initLoginPage();
  initRegisterPage();
  initDashboardPage();
});
