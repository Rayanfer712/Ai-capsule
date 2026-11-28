# AI Capsule

AI Capsule is a private prompt manager. Users sign in with GitHub and can save, view, edit and delete their own AI prompt records.

## Deployment

- **Platform:** Railway
- **Public URL:** https://ai-capsule-production-0d657cb1.up.railway.app/
- **Health endpoint:** https://ai-capsule-production-0d657cb1.up.railway.app/api/health

The health endpoint returns `{"status":"ok"}` when the backend is running.

## Technologies

- React
- Node.js and Express
- SQLite
- GitHub OAuth and JSON Web Token (JWT)
- Railway

## Main functionality

- GitHub login and a protected dashboard.
- Create, read, update and delete prompt records.
- Save prompt details such as project name, title, version, prompt text, category, response summary, usefulness and notes.
- Keep each prompt record associated with its authenticated owner.

## Run locally

You need Node.js and npm installed.

```bash
npm install
```

Create a `.env` file using `.env.example` as a guide. Add your own GitHub OAuth credentials and a random JWT secret. Do not commit `.env` to GitHub.

Start the Express application with:

```bash
npm start
```

For local frontend development, use:

```bash
npm run dev
```

The local development page is available at `http://127.0.0.1:5173/`. To build the frontend, run `npm run build`.

## API routes

The React frontend communicates with the Express API through the same deployed domain.

| Method | Route | Purpose | Access |
|---|---|---|---|
| GET | `/api/health` | Backend health check | Public |
| GET | `/api/capsules` | Read the signed-in user's records | Protected |
| POST | `/api/capsules` | Create a record | Protected |
| PUT | `/api/capsules/:id` | Update a record | Protected |
| DELETE | `/api/capsules/:id` | Delete a record | Protected |

The capsule routes require a valid JWT. Express gets the owner ID from the verified JWT, not from a value sent by the browser. This is used to restrict each user to their own records.

## GitHub OAuth and JWT

Users sign in through GitHub OAuth. After a successful login, Express creates its own application JWT and stores it in a cookie named `token`. The cookie is `HttpOnly` and uses the `Secure` setting in production. Express verifies the JWT before allowing access to the protected capsule routes. Requests without a valid token should receive `401 Unauthorized`.

The deployed GitHub callback URL is:

```text
https://ai-capsule-production-0d657cb1.up.railway.app/auth/github/callback
```

## Environment variables

The application uses these variables. Secret values are not included in this README or committed to GitHub.

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Application environment |
| `JWT_SECRET` | Signs and verifies application JWTs |
| `GITHUB_CLIENT_ID` | GitHub OAuth client ID |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth client secret |
| `APP_BASE_URL` | Public application URL |
| `GITHUB_CALLBACK_URL` | OAuth callback URL |

Railway provides the `PORT` value for the deployed service.

## Database and storage

The application uses SQLite. The database is initialised when the server starts. The Railway log showed the database file at:

```text
/app/data/capsules.db
```

Each prompt record is associated with the authenticated user's ID. A Railway Volume needs to be mounted at `/app/data` for the SQLite file to persist across service replacements or redeployments. Without a persistent volume, data may be lost. Confirm the Volume is configured in Railway before submission.

## Required security checks

Run these commands in PowerShell. Both requests should return `401 Unauthorized`.

**1. No authentication:**

```powershell
curl.exe -i https://ai-capsule-production-0d657cb1.up.railway.app/api/capsules
```

**2. Invalid token:**

```powershell
curl.exe -i -H "Cookie: token=fake-token-123" https://ai-capsule-production-0d657cb1.up.railway.app/api/capsules
```

Record the actual response from each test before submitting.

## AI-assisted development

**AI use category: AI Collaboration**

I used ChatGPT to help with sample code, the interface, understanding OAuth and JWT, deployment steps, debugging and this README. I set up the project locally, created the GitHub repository and OAuth application, added the Railway variables and deployed the application. I also tested the public website, health endpoint and GitHub login.

One issue I fixed was the Railway port setting. The application was listening on port `8080`, but the Railway domain was first configured for port `3000`. I changed the Railway target port to `8080`, which fixed the public connection.

I checked the GitHub login and health endpoint. The CRUD functions can be tested from the dashboard after signing in. The API uses the verified JWT identity to associate records with their owner. My implementation decision was to serve the React frontend and Express API from the same Railway service and public domain. This keeps the deployment simpler and avoids separate cross-origin cookie settings.

## Limitation

This is a small prompt manager. SQLite is suitable for this project, but it may not be the best choice for a larger application with many users making database changes at the same time. Railway data persistence also depends on a Volume being mounted at `/app/data`.
