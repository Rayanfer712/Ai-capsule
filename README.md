# AI Capsule — Cloud-Deployed AI Prompt Manager

A small full-stack application for saving and managing AI prompts. It uses React for the frontend, Node.js + Express for the backend, GitHub OAuth for sign-in, an Express-issued JWT in an HttpOnly cookie, and SQLite for storage.

> **Before submission:** Replace the deployment placeholders in this README with your own public URL and the real test results you obtain. Do not put secret values or a real JWT in this file.

## 1. Features

- Public landing page at `/`.
- GitHub sign-in at `/login`.
- Protected prompt dashboard at `/dashboard`.
- Create, read, update and delete prompt records.
- Search prompts and filter by category.
- Prompt fields: project name, title, version, prompt text, response summary, category, usefulness, reviewed, improved, screenshot URL, notes and creation date.
- Each record is owned by the GitHub account ID found in the verified application JWT.
- Public health endpoint: `GET /api/health`.
- All `/api/capsules` CRUD routes are protected by JWT middleware.

## 2. Technology

| Part | Technology |
|---|---|
| Frontend | React + Vite |
| Backend | Node.js + Express |
| OAuth | GitHub OAuth web application flow |
| Application session | `jsonwebtoken`, stored in a `Secure`, `HttpOnly` cookie called `token` |
| Database | SQLite using `better-sqlite3` |
| Hosting target | Render Web Service (one service serves the React build and Express API) |

### How this project covers the subject SILOs

| SILO | Evidence in this application |
|---|---|
| SILO 1 — JavaScript frontend design | React landing page, login page, prompt form and dashboard. |
| SILO 2 — Cloud infrastructure and web services | The React build and Express API are configured to run together on a public Render Web Service. |
| SILO 3 — Backend web servers | Express API routes, GitHub OAuth callback, JWT middleware and SQLite queries. |
| SILO 4 — Software engineering tools | npm scripts, Git/GitHub workflow, environment variables, code checks and deployment steps. |
| SILO 5 — Storage technologies | SQLite is implemented and compared with PostgreSQL in the storage section below. |

## 3. Requirements

- Node.js 22 recommended (Node.js 20.19 or newer is required by the Vite version used here).
- npm.
- A GitHub account.
- A GitHub OAuth App.
- A GitHub repository and Render account for deployment.

## 4. Run locally on Windows

1. Extract the ZIP file.
2. Open the extracted `ai-capsule` folder in VS Code.
3. Open Terminal → New Terminal. Check that the terminal is in the folder containing this `package.json`.
4. Install the packages:

   ```bash
   npm install
   ```

5. Create your local environment file by copying `.env.example` and naming the copy `.env`.
6. Generate a JWT secret. Run this command in the project terminal:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Copy the output into the `JWT_SECRET` value in `.env`. Do not share or commit this value.

7. Create a GitHub OAuth App:
   - Open GitHub → Settings → Developer settings → OAuth Apps → New OAuth App.
   - Application name: `AI Capsule Local`.
   - Homepage URL: `http://localhost:5173`.
   - Authorization callback URL: `http://localhost:5173/auth/github/callback`.
   - Register the app, copy its Client ID, and generate a Client Secret.
   - Put those values into `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in `.env`.
   - Keep `GITHUB_CALLBACK_URL=http://localhost:5173/auth/github/callback` for local testing.

8. Your local `.env` should look like this, using your own values:

   ```env
   NODE_ENV=development
   PORT=3000
   APP_BASE_URL=http://localhost:5173
   JWT_SECRET=paste_your_generated_random_secret_here
   GITHUB_CLIENT_ID=paste_your_github_client_id_here
   GITHUB_CLIENT_SECRET=paste_your_github_client_secret_here
   GITHUB_CALLBACK_URL=http://localhost:5173/auth/github/callback
   ```

9. Start both the Express server and React development server:

   ```bash
   npm run dev
   ```

10. Open **http://localhost:5173** in your browser. Use **Get started** or **Sign in**, complete GitHub authorisation, and the dashboard should open.

The Vite development server forwards `/api` and `/auth` requests to Express on port 3000. The browser continues to use one local host, which makes the cookie setup simple.

To stop the development servers, click the terminal and press **Ctrl + C**. If the terminal asks for confirmation, enter `Y` and press Enter.

### Local troubleshooting

- **`npm` is not recognised:** Install Node.js, close and reopen VS Code, then run `node -v` and `npm -v`.
- **GitHub returns an OAuth callback error:** Check that the callback URL in the GitHub OAuth App exactly matches `GITHUB_CALLBACK_URL` in `.env`.
- **GitHub sign-in says OAuth is not configured:** Confirm the three `GITHUB_...` variables are present in `.env`, then stop and restart `npm run dev`.
- **Port 3000 or 5173 is already in use:** Stop the other process using that port, then run the app again.
- **Login succeeds but the dashboard redirects to login:** Confirm the local callback URL uses `localhost` consistently (not a mix of `127.0.0.1` and `localhost`) and that the browser accepts cookies.
- **A database file is needed:** It is created automatically at `data/capsules.db` on the first server start. Do not upload a database containing personal data to GitHub.

## 5. API routes

The required routes use the exact paths in the assignment brief.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Returns `{ "status": "ok" }` |
| GET | `/api/capsules` | Protected | Lists the signed-in user's records |
| POST | `/api/capsules` | Protected | Creates a record for the signed-in user |
| PUT | `/api/capsules/:id` | Protected | Updates a record owned by the signed-in user |
| DELETE | `/api/capsules/:id` | Protected | Deletes a record owned by the signed-in user |

Additional authentication routes:

- `GET /auth/github` starts GitHub OAuth.
- `GET /auth/github/callback` handles the OAuth response and issues the application JWT.
- `GET /api/auth/me` returns the current authenticated user.
- `POST /api/auth/logout` clears the application cookie.

The React frontend calls the Express API using same-origin paths. In production Express also serves the built React files, so the frontend and API use the same public URL.

## 6. Authentication and security

1. The user selects **Continue with GitHub**.
2. Express creates a random OAuth `state` value and stores it in a short-lived HttpOnly cookie.
3. The browser is redirected to GitHub for authorisation. GitHub returns to `/auth/github/callback`.
4. Express checks the returned `state`, exchanges the temporary OAuth code with GitHub, and requests the GitHub profile.
5. Express signs its own application JWT. The token contains the GitHub user ID as its subject (`sub`).
6. Express stores that JWT in a cookie named `token` with `HttpOnly`, `SameSite=Lax`, and `Secure` in production. The GitHub access token is not stored as the application session.
7. The JWT middleware verifies the cookie on every capsule API request. It gets the record owner ID from the verified JWT, not from the browser request body.
8. SQL read, update and delete operations include both the record ID and authenticated `user_id` in their conditions.

The application does not use Firebase Authentication, localStorage for the JWT, or a custom username/password registration system.

## 7. Environment variables

Set these in the local `.env` file and in the Render service settings. Add the real values only in the environment settings, never in GitHub.

| Name | Purpose |
|---|---|
| `NODE_ENV` | Use `development` locally and `production` on Render |
| `PORT` | Local Express port; Render provides its own port |
| `APP_BASE_URL` | Base URL for the application (kept as a deployment reference) |
| `JWT_SECRET` | Long random secret used by Express to sign and verify the application JWT |
| `GITHUB_CLIENT_ID` | GitHub OAuth App client ID |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth App client secret |
| `GITHUB_CALLBACK_URL` | Exact OAuth callback URL for the current environment |
| `DATABASE_PATH` | Optional SQLite file location; defaults to `data/capsules.db` |

## 8. Database and storage

The application creates a SQLite database and a `capsules` table automatically when the Express server starts. The table contains each required prompt field, an integer record ID, a `user_id`, and an automatically generated `created_at` value. An index is created on `user_id` to make user-specific lookups more efficient.

SQLite is used because it is the minimum database option accepted by the assignment and is simple to set up for a small application. A relational cloud database such as PostgreSQL is a suitable alternative when persistent managed storage and growth beyond a small single-instance project are more important.

| Storage option | Advantages | Limitations | Suitability for this assignment |
|---|---|---|---|
| SQLite (implemented) | Simple setup, no separate database server, stored in one database file. | The file needs persistent storage on the host; it is less suitable for a larger multi-instance deployment with many concurrent writers. | Good for this small assignment and explicitly meets the minimum requirement. |
| PostgreSQL (alternative) | Managed cloud options, relational structure, stronger fit for multiple application instances and concurrent users. | Needs database provisioning, connection settings and additional configuration. | Better for a longer-running public application where persistent cloud storage is important. |

**Deployment limitation:** This project uses a local SQLite file. Render's ordinary web-service filesystem is ephemeral unless a persistent disk is configured. Therefore, data in this SQLite file may be lost after a restart or redeployment. This implementation is suitable for demonstrating the required CRUD behaviour, but it should be moved to persistent managed storage (for example, PostgreSQL) before being used for important long-term data. The assignment allows SQLite and asks that this limitation be explained.

## 9. Deploy to Render

The simplest setup is one Render Web Service serving both the built React frontend and Express API.

1. Create a GitHub repository for the project.
2. Extract the project ZIP, open the folder in VS Code, and check that `.env` is not present in the project files you are about to upload. `.gitignore` excludes it, but check anyway.
3. In the project terminal, run:

   ```bash
   git init
   git add .
   git commit -m "Initial AI Capsule application"
   git branch -M main
   git remote add origin https://github.com/YOUR-GITHUB-USERNAME/YOUR-REPOSITORY.git
   git push -u origin main
   ```

   Replace the remote URL with your own repository URL. If Git asks you to sign in, complete the GitHub sign-in flow.

4. In Render, choose **New → Web Service**, connect your GitHub repository, and configure:

   | Setting | Value |
   |---|---|
   | Runtime | Node |
   | Build command | `npm install && npm run build` |
   | Start command | `npm start` |
   | Instance | Free (if available for your account) |

5. Add these environment variables in Render:

   | Name | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `JWT_SECRET` | Generate a new random secret; do not reuse or publish it |
   | `GITHUB_CLIENT_ID` | Your GitHub OAuth App client ID |
   | `GITHUB_CLIENT_SECRET` | Your GitHub OAuth App client secret |
   | `APP_BASE_URL` | Your Render URL, for example `https://your-app.onrender.com` |
   | `GITHUB_CALLBACK_URL` | `https://your-app.onrender.com/auth/github/callback` |

   Render provides `PORT`; do not hardcode the production port. Do not add `DATABASE_PATH` unless you have a specific reason.

6. Deploy the service and wait for its status to show **Live**. Open the assigned `https://...onrender.com` URL.
7. Open your GitHub OAuth App settings and change its **Authorization callback URL** to the exact deployed callback URL:

   `https://your-app.onrender.com/auth/github/callback`

8. Save the OAuth App settings. Return to Render and confirm the environment variables use the same callback URL. Redeploy if you changed the Render environment variables.
9. Test the deployed public page, `/api/health`, GitHub login and all CRUD actions.

Render's free web services can spin down after inactivity, so the first request may take a short time to start. Keep the deployed service available until marking is complete. Check Render's current plan limits before deployment.

## 10. Required cURL security checks

Replace `YOUR-APP` with the deployed host, without a trailing slash. Run these commands in Windows PowerShell, Command Prompt, macOS Terminal or Linux Terminal.

**Test 1 — no authentication cookie (must return 401):**

```bash
curl -i https://YOUR-APP/api/capsules
```

**Test 2 — fake/invalid JWT cookie (must return 401):**

```bash
curl -i -H "Cookie: token=fake-token-123" https://YOUR-APP/api/capsules
```

Expected status line for both tests: `HTTP/2 401` or `HTTP/1.1 401`. The response body should contain an authentication error. Do not copy or submit a real JWT.

Public health check:

```bash
curl -i https://YOUR-APP/api/health
```

Expected response body:

```json
{"status":"ok"}
```

Record your actual deployed URL and observed results here before submission:

- Public application URL: **REPLACE WITH YOUR URL**
- Health check: **REPLACE WITH YOUR ACTUAL RESULT**
- cURL Test 1: **REPLACE WITH YOUR ACTUAL HTTP STATUS**
- cURL Test 2: **REPLACE WITH YOUR ACTUAL HTTP STATUS**

## 11. AI-assisted development statement

This application was prepared with assistance from ChatGPT. AI assistance was used for project structure, React interface code, Express routes, SQLite queries, GitHub OAuth/JWT integration, setup instructions and test planning. I reviewed the code and remain responsible for testing and explaining the submitted implementation.

**Problem identified and corrected:** During code review, the create-record SQL statement was checked to make sure the authenticated user ID was bound as a named SQL parameter together with the prompt fields. The insert was corrected to pass a single named-parameter object. This keeps record ownership controlled by the verified JWT and avoids mixing positional and named SQLite parameters.

**How the implementation should be verified before submission:**

- Sign in through GitHub and confirm the dashboard opens.
- Sign out and confirm the protected dashboard redirects to login.
- Run both required cURL tests and confirm they return 401.
- Create, read, update and delete a prompt from the deployed application.
- Inspect the server code to confirm all four capsule routes use `requireAuth` and use `req.user.id` for ownership.
- Confirm the Render environment contains the required variables without exposing their values in the video.

**Implementation decision:** I selected SQLite because it is the minimum database required by the assignment and keeps setup simple. I selected a single Render Web Service to serve both the React build and Express API, which keeps them on one origin and avoids unnecessary CORS and cross-origin cookie configuration. The local SQLite file on Render may be ephemeral, and that limitation is documented above.

> Update this section if your actual testing or implementation changes. Do not claim tests passed until you have run them yourself.

## 12. Build and code checks

```bash
npm run check
npm run build
```

For local development use `npm run dev`. For the deployed service Render runs `npm start` after building the frontend.

## 13. Submission checklist

- [ ] Submit one `.zip` containing the project source, `package.json`, database setup and README.
- [ ] Do not include `node_modules`, `dist`, `.env`, secrets or database files containing personal data.
- [ ] Replace every README placeholder with your own deployed URL and actual cURL results.
- [ ] Keep the deployed service available until marking is complete.
- [ ] Record a 3–5 minute `.mp4` video with working audio using the guide in `docs/VIDEO-DEMO-SCRIPT.md`.
- [ ] Upload both the ZIP and MP4 directly to the LMS.
