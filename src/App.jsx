import { useEffect, useMemo, useState } from 'react';

const emptyCapsule = {
  project_name: '',
  prompt_title: '',
  prompt_version: 'v1',
  prompt_text: '',
  response_summary: '',
  category: 'Coding',
  usefulness: 'Good',
  reviewed: false,
  improved: false,
  screenshot_url: '',
  notes: ''
};

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });

  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function Brand({ light = false }) {
  return (
    <a className={`brand ${light ? 'brand-light' : ''}`} href="/" aria-label="AI Capsule home">
      <span className="brand-mark">AC</span>
      <span>AI Capsule</span>
    </a>
  );
}

function Header({ user, onLogout }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Brand />
        <div className="topbar-right">
          {user ? (
            <>
              <div className="user-chip">
                {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <span className="avatar-fallback">{(user.name || 'U').charAt(0)}</span>}
                <span>{user.name || user.login}</span>
              </div>
              <button className="button button-quiet button-small" onClick={onLogout}>Sign out</button>
            </>
          ) : (
            <a className="button button-outline button-small" href="/login">Sign in</a>
          )}
        </div>
      </div>
    </header>
  );
}

function LandingPage() {
  return (
    <>
      <Header />
      <main className="page-width">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">AI CAPSULE</p>
            <h1>Save and organise your AI prompts</h1>
            <p className="hero-description">
              This app is a simple place to keep prompts that you have used for
              assignments, projects or other work. You can save them and come
              back to them later.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="/login">Sign in with GitHub</a>
            </div>
          </div>
        </section>

        <section className="features">
          <div className="section-heading">
            <h2>What you can do</h2>
            <p>After signing in, you can:</p>
          </div>
          <div className="feature-grid">
            <article className="feature-card">
              <h3>Save prompts</h3>
              <p>Add a project name, title, prompt text and version.</p>
            </article>
            <article className="feature-card">
              <h3>Keep track of results</h3>
              <p>Write a short response summary and add notes about the prompt.</p>
            </article>
            <article className="feature-card">
              <h3>Manage your prompts</h3>
              <p>Search, edit or delete prompts saved to your account.</p>
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function LoginPage() {
  const params = new URLSearchParams(window.location.search);
  const errorCode = params.get('error');
  const errorMessage = errorCode
    ? 'Login was not completed. Please try again or check the GitHub OAuth settings.'
    : '';

  return (
    <>
      <Header />
      <main className="auth-page page-width">
        <div className="auth-card">
          <h1>Login</h1>
          <p>Sign in with GitHub to access your saved prompts.</p>
          {errorMessage && <div className="alert alert-error">{errorMessage}</div>}
          <a className="button button-primary button-full" href="/auth/github">Continue with GitHub</a>
          <a className="back-link" href="/">Back to home</a>
        </div>
      </main>
      <Footer />
    </>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="page-width footer-inner">
        <Brand />
        <span>AI prompt manager project</span>
      </div>
    </footer>
  );
}

function formatDate(value) {
  if (!value) return 'Just now';
  const date = new Date(`${String(value).replace(' ', 'T')}Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function CapsuleForm({ initial, onSave, onClose, saving }) {
  const [form, setForm] = useState({ ...emptyCapsule, ...(initial || {}) });
  const [error, setError] = useState('');
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      await onSave(form);
    } catch (saveError) {
      setError(saveError.message);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="form-title">
        <div className="modal-header"><div><span className="eyebrow">PROMPT DETAILS</span><h2 id="form-title">{initial ? 'Edit prompt' : 'Add a prompt'}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close">×</button></div>
        <form onSubmit={submit} className="capsule-form">
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-grid">
            <label className="field field-wide">Project name *<input value={form.project_name} onChange={(e) => update('project_name', e.target.value)} maxLength="120" required placeholder="e.g. SmartFarm Irrigation" /></label>
            <label className="field field-wide">Prompt title *<input value={form.prompt_title} onChange={(e) => update('prompt_title', e.target.value)} maxLength="120" required placeholder="e.g. Explain a code error clearly" /></label>
            <label className="field">Prompt version<input value={form.prompt_version} onChange={(e) => update('prompt_version', e.target.value)} maxLength="30" placeholder="v1" /></label>
            <label className="field">Category<select value={form.category} onChange={(e) => update('category', e.target.value)}><option>Coding</option><option>Writing</option><option>Research</option><option>Study</option><option>Other</option></select></label>
            <label className="field field-wide">Prompt text *<textarea value={form.prompt_text} onChange={(e) => update('prompt_text', e.target.value)} required rows="5" placeholder="Write or paste the prompt you want to save..." /></label>
            <label className="field field-wide">AI response summary<textarea value={form.response_summary} onChange={(e) => update('response_summary', e.target.value)} rows="3" placeholder="Briefly describe the result you received..." /></label>
            <label className="field">Usefulness<select value={form.usefulness} onChange={(e) => update('usefulness', e.target.value)}><option value="Good">Good</option><option value="Needs Improvement">Needs Improvement</option><option value="">Not rated</option></select></label>
            <label className="field">Screenshot evidence URL<input type="url" value={form.screenshot_url} onChange={(e) => update('screenshot_url', e.target.value)} placeholder="https://..." /></label>
            <label className="field field-wide">Notes<textarea value={form.notes} onChange={(e) => update('notes', e.target.value)} rows="2" placeholder="Any comments or things to remember..." /></label>
          </div>
          <div className="form-checks">
            <label><input type="checkbox" checked={Boolean(form.reviewed)} onChange={(e) => update('reviewed', e.target.checked)} /> Response reviewed</label>
            <label><input type="checkbox" checked={Boolean(form.improved)} onChange={(e) => update('improved', e.target.checked)} /> Prompt improved</label>
          </div>
          <div className="modal-actions"><button type="button" className="button button-outline" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Saving...' : initial ? 'Save changes' : 'Save prompt'}</button></div>
        </form>
      </section>
    </div>
  );
}

function CapsuleCard({ capsule, onEdit, onDelete }) {
  const screenshotUrl = capsule.screenshot_url && /^https?:\/\//i.test(capsule.screenshot_url) ? capsule.screenshot_url : '';
  return (
    <article className="capsule-card">
      <div className="capsule-card-top"><div className="capsule-tags"><span className={`category-tag category-${(capsule.category || 'other').toLowerCase()}`}>{capsule.category || 'Other'}</span>{capsule.prompt_version && <span className="version-tag">{capsule.prompt_version}</span>}</div><span className="capsule-date">{formatDate(capsule.created_at)}</span></div>
      <div className="capsule-project">{capsule.project_name}</div>
      <h3>{capsule.prompt_title}</h3>
      <p className="capsule-prompt">{capsule.prompt_text}</p>
      {capsule.response_summary && <div className="response-summary"><span>RESPONSE SUMMARY</span><p>{capsule.response_summary}</p></div>}
      <div className="capsule-status-row">
        <span className={`status-pill ${capsule.usefulness === 'Good' ? 'status-good' : capsule.usefulness === 'Needs Improvement' ? 'status-improve' : ''}`}>{capsule.usefulness || 'Not rated'}</span>
        {capsule.reviewed ? <span className="small-check">✓ Reviewed</span> : <span className="small-muted">Not reviewed</span>}
        {capsule.improved ? <span className="small-check">✓ Improved</span> : null}
      </div>
      {capsule.notes && <p className="capsule-notes">{capsule.notes}</p>}
      {screenshotUrl && <a className="evidence-link" href={screenshotUrl} target="_blank" rel="noreferrer">Open screenshot evidence ↗</a>}
      <div className="capsule-card-actions"><button className="button button-quiet button-small" onClick={() => onEdit(capsule)}>Edit</button><button className="button button-danger button-small" onClick={() => onDelete(capsule)}>Delete</button></div>
    </article>
  );
}

function DashboardPage() {
  const [user, setUser] = useState(null);
  const [capsules, setCapsules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  async function loadDashboard() {
    setLoading(true);
    setPageError('');
    try {
      const authData = await apiRequest('/api/auth/me');
      setUser(authData.user);
      const capsuleData = await apiRequest('/api/capsules');
      setCapsules(capsuleData.capsules || []);
    } catch (error) {
      if (error.status === 401) {
        window.location.replace('/login');
        return;
      }
      setPageError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadDashboard(); }, []);

  const filteredCapsules = useMemo(() => capsules.filter((capsule) => {
    const matchesFilter = filter === 'All' || capsule.category === filter;
    const searchText = `${capsule.project_name} ${capsule.prompt_title} ${capsule.prompt_text} ${capsule.category}`.toLowerCase();
    return matchesFilter && searchText.includes(search.toLowerCase());
  }), [capsules, filter, search]);

  async function saveCapsule(form) {
    setSaving(true);
    try {
      const editingId = editing?.id;
      const result = await apiRequest(editingId ? `/api/capsules/${editingId}` : '/api/capsules', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(form)
      });
      if (editingId) {
        setCapsules((current) => current.map((item) => item.id === editingId ? result.capsule : item));
      } else {
        setCapsules((current) => [result.capsule, ...current]);
      }
      setShowForm(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  }

  function openCreate() { setEditing(null); setShowForm(true); }
  function openEdit(capsule) { setEditing(capsule); setShowForm(true); }

  async function deleteCapsule(capsule) {
    const confirmed = window.confirm(`Delete “${capsule.prompt_title}”? This cannot be undone.`);
    if (!confirmed) return;
    try {
      await apiRequest(`/api/capsules/${capsule.id}`, { method: 'DELETE' });
      setCapsules((current) => current.filter((item) => item.id !== capsule.id));
    } catch (error) {
      setPageError(error.message);
    }
  }

  async function signOut() {
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); } catch { /* Return to the public page either way. */ }
    window.location.assign('/');
  }

  if (loading) {
    return <><Header /><main className="dashboard-wrap page-width"><div className="loading-card">Loading your prompt library...</div></main></>;
  }

  return (
    <>
      <Header user={user} onLogout={signOut} />
      <main className="dashboard-wrap page-width">
        <div className="dashboard-heading"><div><span className="eyebrow">DASHBOARD</span><h1>My prompts</h1><p>Add and manage the AI prompts you have saved.</p></div><button className="button button-primary" onClick={openCreate}><span>＋</span> Add prompt</button></div>
        {pageError && <div className="alert alert-error">{pageError}<button onClick={() => setPageError('')} aria-label="Dismiss">×</button></div>}
        <div className="stats-row"><div className="stat-card"><span className="stat-label">TOTAL PROMPTS</span><strong>{capsules.length}</strong><small>In your library</small></div><div className="stat-card"><span className="stat-label">REVIEWED</span><strong>{capsules.filter((item) => item.reviewed).length}</strong><small>Responses checked</small></div><div className="stat-card"><span className="stat-label">IMPROVED</span><strong>{capsules.filter((item) => item.improved).length}</strong><small>Prompts refined</small></div></div>
        <div className="library-toolbar"><div><h2>Saved prompts <span>{filteredCapsules.length}</span></h2><p>All prompts saved in your account.</p></div><div className="toolbar-controls"><input className="search-input" aria-label="Search prompts" placeholder="Search prompts..." value={search} onChange={(e) => setSearch(e.target.value)} /><select aria-label="Filter by category" value={filter} onChange={(e) => setFilter(e.target.value)}><option>All</option><option>Coding</option><option>Writing</option><option>Research</option><option>Study</option><option>Other</option></select></div></div>
        {filteredCapsules.length ? <div className="capsule-grid">{filteredCapsules.map((capsule) => <CapsuleCard key={capsule.id} capsule={capsule} onEdit={openEdit} onDelete={deleteCapsule} />)}</div> : (
          <div className="empty-state"><div className="empty-icon">✳</div><h3>{capsules.length ? 'No prompts found' : 'Your library is ready'}</h3><p>{capsules.length ? 'Try a different search or category.' : 'Save your first useful AI prompt to get started.'}</p>{!capsules.length && <button className="button button-primary" onClick={openCreate}>＋ Add your first prompt</button>}</div>
        )}
        <p className="privacy-note">Only you can access prompts saved to your account.</p>
      </main>
      <Footer />
      {showForm && <CapsuleForm key={editing?.id || 'new'} initial={editing} onSave={saveCapsule} onClose={() => { setShowForm(false); setEditing(null); }} saving={saving} />}
    </>
  );
}

export default function App() {
  const path = window.location.pathname;
  if (path === '/login') return <LoginPage />;
  if (path === '/dashboard') return <DashboardPage />;
  return <LandingPage />;
}
