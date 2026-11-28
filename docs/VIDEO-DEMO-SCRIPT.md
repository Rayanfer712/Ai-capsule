# AI Capsule — 3–5 minute video demonstration guide

Record the **deployed public application**, not localhost. Keep the video between 3 and 5 minutes and make sure the audio works. Do not show secret values or a real JWT.

## Suggested recording order (about 4 minutes)

### 0:00–0:25 — Public deployment
- Open your Render URL in the browser.
- Point out that the address is a public HTTPS URL, not localhost.
- Briefly introduce AI Capsule as a private prompt manager.

### 0:25–0:45 — Health endpoint
- Open `https://YOUR-APP/api/health` in a browser tab.
- Show the JSON response: `{"status":"ok"}`.

### 0:45–1:15 — API rejects unauthenticated requests
- Open a terminal.
- Run `curl -i https://YOUR-APP/api/capsules`.
- Show the 401 Unauthorized response.
- Run `curl -i -H "Cookie: token=fake-token-123" https://YOUR-APP/api/capsules`.
- Show the second 401 Unauthorized response.

### 1:15–1:45 — OAuth login
- Return to the deployed application.
- Sign in using GitHub and show that the protected dashboard opens.
- Do not open browser developer tools or copy the token cookie.

### 1:45–2:55 — Complete CRUD
- Create a prompt record with a project name, title and prompt text.
- Show that it appears in the prompt library (CREATE and READ).
- Edit the title or prompt text and save it (UPDATE).
- Delete that record and confirm it disappears (DELETE).

### 2:55–3:35 — Cloud configuration
- Open the Render service's Environment page.
- Show only the **variable names**: `NODE_ENV`, `JWT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `APP_BASE_URL` and `GITHUB_CALLBACK_URL`.
- Keep every value hidden. Do not click reveal or copy a secret.

### 3:35–4:00 — Storage and limitation
- Explain that the application uses SQLite and stores each record with the authenticated GitHub user ID.
- Explain that Render's ordinary filesystem may be temporary, so SQLite data may not persist after restart or redeployment.
- Mention one implementation decision: one Render Web Service serves both React and Express from the same URL.

## Before recording

- [ ] Deploy the latest working code.
- [ ] Replace `YOUR-APP` in the cURL commands with your real Render hostname.
- [ ] Confirm both cURL tests return 401.
- [ ] Prepare one temporary test prompt for the CRUD demonstration.
- [ ] Close tabs or notifications that might expose private information.
- [ ] Check that microphone audio is clear.
- [ ] Watch the finished MP4 before uploading it to the LMS.
