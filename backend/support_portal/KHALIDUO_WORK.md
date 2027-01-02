# Support work queue

This integration is off until an operator supplies the settings, applies SQL
migration 005 and schedules the command. No changes are required on learner
devices. Start with a test house and a synthetic ticket.

1. Enable the corresponding Khaliduo restricted house, choose a request
   manager and approver, and configure a unique service secret for that
   house in the API. Never reuse a dashboard token or put a secret in Git.
2. Take the normal database backup and apply migrations through
   migrations/005_khaliduo_work_links.sql in order. Verify that history
   and support tables belong to the same database.
3. In the support service environment set KHALIDUO_WORK_API to the bare
   HTTPS API origin, KHALIDUO_WORK_HOUSE to the approved house UUID,
   KHALIDUO_WORK_TOKEN to the matching private value, KHALIDUO_WORK_TEAM
   to the exact assigned team, KHALIDUO_WORK_ACTOR to a dedicated active
   staff account with that team's ticket access, and KHALIDUO_WORK_FROM
   to the agreed ISO start instant including offset. No default backfill.
4. Run python manage.py sync_khaliduo_work from backend. Inspect counts.
   Repeat the run to verify deduplication. Use a scheduler with a single
   active run per house, at most once a minute. Alert on nonzero exits.
5. Confirm new work contains only the public reference and category hints.
   A manager writes the public task. A linked ticket remains open until
   the API queues its closure after final award. The regular ticket update
   path checks permissions and writes history. A pending human review,
   reopening, changed route or missing permission needs human review.
   No email content, contact fields, files or ticket transcript are synced.

Each run takes at most 10 closures and 25 candidates. Server claims expire
with bounded backoff. Failed confirmations can be retried against the same
link. Do not repurpose an existing house for a different help desk.
An inaccessible or malformed head of queue requires operator attention.
Stop the scheduler first for rollback, revoke the secret and keep the link
table. Review unfinished work in both systems. Never drop ticket history.
