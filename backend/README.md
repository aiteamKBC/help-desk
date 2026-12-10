# Django Backend

The backend now runs on Django and keeps the support desk API under `/api/...`.

## Layout

- `manage.py`: Django management entrypoint
- `config/`: Django project settings, URL routing, ASGI, and WSGI files
- `support_portal/`: Main Django app for API views and service modules
- `migrations/`: SQL schema used by the support database

## Current Status

- Django serves the support API
- Django can serve the built frontend from `frontend/dist`
- Webhook configuration still uses `backend/.env.local`
- Support schema and learner import commands are available as Django management commands

## Django Setup

For day-to-day development, run `npm.cmd run dev` from `frontend` in PowerShell. Vite serves the site at `http://localhost:3000` and starts Django at `http://127.0.0.1:8000` when `backend/.venv` is available. Open `http://localhost:3000/admin` to sign in.

```powershell
cd frontend
npm.cmd run dev
```

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python manage.py runserver 127.0.0.1:8000
```

If you want to run Django by itself, the command above still works.

## Environment Files

Django reads its environment from:

- `backend/.env.local`
- `backend/.env`

The existing `DATABASE_URL`, `SUPPORT_PORTAL_PASSWORD`, `N8N_BOOKING_WEBHOOK_URL`, and `N8N_CHATBOT_WEBHOOK_URL` values can be reused during migration.

Requester coach roles can be inferred from active auth-group membership in
`KBC_AUTH_DATABASE_URL` (falling back to `LEGACY_DATABASE_URL`). Set
`SUPPORT_COACH_ACCESS_GROUPS` to comma-separated, exact group names if the auth
database uses different names. The defaults are `coach access,call centre coach access`.
An explicit setting replaces those defaults, so include every approved coach group.
Matching is case-insensitive and applies to every member of each configured group.
After changing this setting, restart Django and verify that `/api/verify-email`
returns `requesterRole: "coach"` for a coach.

The `canSubmitForLearner` response field also grants the "For a learner" flow to
requesters with active support staff access (Support, Operations, Admin, or an
active support team's auth group), even if their email exists in the LMS learner
table. Learner search and ticket submission check the same staff access again on
the server.

For the admin console AI panel, you can optionally set `N8N_ADMIN_AI_WEBHOOK_URL` to route the AI Agent `Send` button to a dedicated workflow without changing the learner chatbot webhook.

Ticket attachment metadata is stored in the database; the files themselves are stored in
`backend/media/support_attachments`. Sharing a database with another environment does not
copy its files. To preview existing attachments locally, copy the original attachment
folder (preserving its subdirectories), or set `SUPPORT_ATTACHMENT_ROOT` in `.env.local`
to the folder containing those files and restart Django. Relative paths are resolved
from `backend`. This setting also controls where new attachments are saved.

## Management Commands

```powershell
python manage.py apply_support_schema
python manage.py create_support_account username password --email name@example.com --role user
python manage.py import_legacy_learners
```

`support_accounts` is now the single source of truth for support portal and admin sign-in, while `learners` remains the ticket owner/profile store.
