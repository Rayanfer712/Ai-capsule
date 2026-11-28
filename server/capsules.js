import { Router } from 'express';
import { db } from './db.js';
import { requireAuth } from './auth.js';

const router = Router();
router.use(requireAuth);

const allowedCategories = new Set(['Coding', 'Writing', 'Research', 'Study', 'Other']);
const allowedUsefulness = new Set(['Good', 'Needs Improvement', '']);

function cleanText(value, maxLength = 10000) {
  if (value === undefined || value === null) return '';
  return String(value).trim().slice(0, maxLength);
}

function normaliseCapsule(body) {
  return {
    project_name: cleanText(body.project_name, 120),
    prompt_title: cleanText(body.prompt_title, 120),
    prompt_version: cleanText(body.prompt_version, 30),
    prompt_text: cleanText(body.prompt_text, 10000),
    response_summary: cleanText(body.response_summary, 3000),
    category: cleanText(body.category, 40),
    usefulness: cleanText(body.usefulness, 40),
    reviewed: body.reviewed === true || body.reviewed === 1 || body.reviewed === '1' ? 1 : 0,
    improved: body.improved === true || body.improved === 1 || body.improved === '1' ? 1 : 0,
    screenshot_url: cleanText(body.screenshot_url, 500),
    notes: cleanText(body.notes, 3000)
  };
}

function validateCapsule(capsule) {
  if (!capsule.project_name || !capsule.prompt_title || !capsule.prompt_text) {
    return 'Project name, prompt title and prompt text are required.';
  }
  if (capsule.category && !allowedCategories.has(capsule.category)) {
    return 'Please choose a valid category.';
  }
  if (!allowedUsefulness.has(capsule.usefulness)) {
    return 'Please choose a valid usefulness value.';
  }
  if (capsule.screenshot_url) {
    try {
      const screenshotUrl = new URL(capsule.screenshot_url);
      if (!['http:', 'https:'].includes(screenshotUrl.protocol)) {
        return 'Screenshot evidence must use an HTTP or HTTPS URL.';
      }
    } catch {
      return 'Please enter a valid screenshot URL.';
    }
  }
  return null;
}

const fields = `project_name, prompt_title, prompt_version, prompt_text,
  response_summary, category, usefulness, reviewed, improved, screenshot_url, notes`;

router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT id, ${fields}, created_at
    FROM capsules
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
  `).all(req.user.id);

  return res.json({ capsules: rows });
});

router.post('/', (req, res) => {
  const capsule = normaliseCapsule(req.body || {});
  const validationError = validateCapsule(capsule);
  if (validationError) return res.status(400).json({ error: validationError });

  const result = db.prepare(`
    INSERT INTO capsules (user_id, ${fields})
    VALUES (@user_id, @project_name, @prompt_title, @prompt_version, @prompt_text,
      @response_summary, @category, @usefulness, @reviewed, @improved,
      @screenshot_url, @notes)
  `).run({ ...capsule, user_id: req.user.id });

  const created = db.prepare('SELECT * FROM capsules WHERE id = ? AND user_id = ?')
    .get(result.lastInsertRowid, req.user.id);
  return res.status(201).json({ capsule: created });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Invalid prompt ID.' });
  }

  const existing = db.prepare('SELECT id FROM capsules WHERE id = ? AND user_id = ?')
    .get(id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Prompt not found.' });

  const capsule = normaliseCapsule(req.body || {});
  const validationError = validateCapsule(capsule);
  if (validationError) return res.status(400).json({ error: validationError });

  db.prepare(`
    UPDATE capsules SET
      project_name = @project_name,
      prompt_title = @prompt_title,
      prompt_version = @prompt_version,
      prompt_text = @prompt_text,
      response_summary = @response_summary,
      category = @category,
      usefulness = @usefulness,
      reviewed = @reviewed,
      improved = @improved,
      screenshot_url = @screenshot_url,
      notes = @notes
    WHERE id = @id AND user_id = @user_id
  `).run({ ...capsule, id, user_id: req.user.id });

  const updated = db.prepare('SELECT * FROM capsules WHERE id = ? AND user_id = ?')
    .get(id, req.user.id);
  return res.json({ capsule: updated });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Invalid prompt ID.' });
  }

  const result = db.prepare('DELETE FROM capsules WHERE id = ? AND user_id = ?')
    .run(id, req.user.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Prompt not found.' });

  return res.json({ message: 'Prompt deleted.' });
});

export default router;
