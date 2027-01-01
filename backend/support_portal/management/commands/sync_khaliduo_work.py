"""One bounded, outbound sync. No dashboard sessions or public support callbacks."""

import json
from datetime import datetime
from http.client import HTTPSConnection
from urllib.parse import urlsplit
from uuid import UUID

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from config.env import get_env
from support_portal import services as desk


class Connector:
    def __init__(self, base, secret, house):
        origin = urlsplit(base)
        if (
            origin.scheme != "https"
            or not origin.hostname
            or origin.username is not None
            or origin.password is not None
            or origin.query
            or origin.fragment
            or origin.path not in ("", "/")
            or len(secret.strip()) < 32
        ):
            raise CommandError(
                "Configure an HTTPS API origin and a dedicated house credential."
            )
        self.host, self.port = origin.hostname, origin.port or 443
        self.house, self.secret = house, secret

    def call(self, operation, payload):
        conn = HTTPSConnection(self.host, self.port, timeout=12)
        try:
            conn.request(
                "POST",
                f"/api/v1/integrations/work/support/{self.house}/{operation}",
                json.dumps(payload).encode(),
                {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + self.secret,
                },
            )
            answer = conn.getresponse()
            if answer.status != 200:
                raise CommandError(
                    f"Work sync returned HTTP {answer.status}. Retry the bounded batch."
                )
            return json.loads(answer.read(32768))["data"]
        finally:
            conn.close()


def eligible(ticket, actor, team):
    return bool(
        ticket
        and actor
        and actor.get("is_active")
        and not ticket.get("is_archived")
        and ticket.get("assigned_team") == team
        and desk.actor_can_access_admin_ticket(actor, ticket)
    )


def send(connector, actor, team, first):
    if not desk.actor_can_access_admin_ticket(actor, {"assigned_team": team}):
        raise CommandError("The connector account cannot access this support team.")
    tickets = desk.run_query(
        """
        SELECT t.id,t.public_id,t.assigned_team,t.category,t.technical_subcategory,t.metadata,t.is_archived,
            COALESCE((SELECT MAX(h.id) FROM ticket_history h WHERE h.ticket_id=t.id),0) AS last_history
        FROM tickets t
        WHERE t.created_at >= %s AND t.assigned_team=%s AND NOT t.is_archived
          AND t.status <> 'Closed' AND t.public_id NOT LIKE 'TMP-%%'
          AND NOT EXISTS (SELECT 1 FROM khaliduo_work_links k WHERE k.ticket_id=t.id AND k.house_id=%s)
        ORDER BY t.id LIMIT 25
    """,
        [first, team, str(connector.house)],
    )
    count = 0
    for ticket in tickets:
        if not eligible(ticket, actor, team):
            continue
        summary = " · ".join(
            x
            for x in (ticket.get("category"), ticket.get("technical_subcategory"))
            if x
        )
        info = connector.call(
            "intake",
            {
                "reference": ticket["public_id"],
                "summary": (summary or "Support request")[:500],
            },
        )
        desk.run_query_one(
            """
            INSERT INTO khaliduo_work_links(ticket_id,house_id,request_id,team,last_history)
            VALUES (%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING RETURNING ticket_id
        """,
            [
                ticket["id"],
                str(connector.house),
                str(UUID(info["id"])),
                team,
                ticket["last_history"],
            ],
        )
        count += 1
    return count


def finish(house, actor, team, claim):
    """Only update the already linked ticket and respect a pending human review."""
    with transaction.atomic():
        ticket = desk.run_query_one(
            """
            SELECT t.id,t.public_id,t.status,t.assigned_team,t.metadata,t.technical_subcategory,
                   t.is_archived,k.closed_at AS handled_at, EXISTS(
                       SELECT 1 FROM ticket_history h
                       WHERE h.ticket_id=t.id AND h.id>k.last_history
                         AND h.event_type='status_changed' AND h.payload->>'from'='Closed'
                   ) AS reopened
            FROM khaliduo_work_links k JOIN tickets t ON t.id=k.ticket_id
            WHERE k.request_id=%s AND k.house_id=%s AND k.team=%s AND t.public_id=%s
            FOR UPDATE OF t,k
        """,
            [str(UUID(claim["id"])), str(house), team, claim["reference"]],
        )
        if not eligible(ticket, actor, team):
            return False
        if ticket.get("handled_at") or ticket.get("reopened"):
            return ticket["status"] == "Closed"
        if ticket["status"] != "Closed":
            if desk.get_ticket_resolution_review(ticket).get("state") == "pending":
                return False
            desk.update_admin_ticket(
                ticket["public_id"],
                {
                    "status": "Closed",
                    "actorUsername": actor["username"],
                    "note": "The linked task was completed and its points received final approval in Khaliduo.",
                },
            )
            status = desk.run_query_one(
                "SELECT status FROM tickets WHERE id=%s", [ticket["id"]]
            )
            if not status or status["status"] != "Closed":
                return False
        desk.run_query_one(
            """
            UPDATE khaliduo_work_links SET closed_at=NOW()
            WHERE request_id=%s RETURNING ticket_id
        """,
            [claim["id"]],
        )
        return True


class Command(BaseCommand):
    help = "Process up to 25 new requests and 10 close confirmations for one configured support team."

    def handle(self, *args, **options):
        try:
            first = datetime.fromisoformat(get_env("KHALIDUO_WORK_FROM", "") or "")
            house = UUID(get_env("KHALIDUO_WORK_HOUSE", "") or "")
        except ValueError as exc:
            raise CommandError(
                "Set the first sync timestamp and target house."
            ) from exc
        team = get_env("KHALIDUO_WORK_TEAM", "")
        actor_name = get_env("KHALIDUO_WORK_ACTOR", "")
        if not first.tzinfo or not team or not actor_name:
            raise CommandError(
                "A time zone, a team and a dedicated account are required."
            )
        connector = Connector(
            get_env("KHALIDUO_WORK_API", "") or "",
            get_env("KHALIDUO_WORK_TOKEN", "") or "",
            house,
        )
        actor = desk.fetch_actor_by_username(actor_name)
        if (
            not actor
            or not actor.get("is_active")
            or actor.get("account_scope") != desk.ACCOUNT_SCOPE_STAFF
        ):
            raise CommandError("Work sync requires active staff credentials.")
        completed = 0
        pending = 0
        for claim in connector.call("claim", {})["items"]:
            try:
                closed = finish(house, actor, team, claim)
            except desk.ApiError:
                closed = False
            connector.call("confirm", {**claim, "closed": closed})
            completed += int(closed)
            pending += int(not closed)
        count = send(connector, actor, team, first)
        self.stdout.write(
            f"Sent {count}. Closed {completed}. Waiting for support {pending}."
        )
