"""Ownership and resolver attribution without external calls or a live database."""
import json
from contextlib import nullcontext
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from support_portal import services


class TicketOwnershipTests(SimpleTestCase):
    def setUp(self):
        self.ticket = {
            "id": 17, "public_id": "KBC-000017", "status": "Pending",
            "status_reason": "Awaiting resolution", "assigned_agent_id": None,
            "assigned_team": "Support Desk", "sla_status": "On Track",
            "metadata": {}, "created_at": datetime.now(timezone.utc),
            "closed_at": None, "conversation_id": None, "conversation_metadata": {},
            "inquiry": "Help needed", "is_archived": False,
        }
        self.actor = {
            "id": 9, "username": "example.agent", "full_name": "Example Agent",
            "email": "example.agent@example.com", "role": "agent", "account_scope": "staff",
            "is_active": True, "metadata": {"legacy_support_access": True},
        }
        self.cursor = MagicMock()
        context = MagicMock()
        context.__enter__.return_value = self.cursor
        self.connection = MagicMock()
        self.connection.cursor.return_value = context

    def update(self, payload, *, can_receive=True):
        def get_row(sql, params):
            if "FROM support_accounts" in sql:
                return self.actor
            if "FROM ticket_history" in sql:
                return None
            self.assertIn("FOR UPDATE OF t", sql)
            return self.ticket

        with (
            patch.object(services.transaction, "atomic", return_value=nullcontext()),
            patch.object(services, "run_query_one", side_effect=get_row),
            patch.object(services, "fetch_actor_by_username", return_value=self.actor),
            patch.object(services, "require_actor_can_access_admin_ticket"),
            patch.object(services, "account_can_receive_ticket_assignment", return_value=can_receive),
            patch.object(services, "apply_ticket_sla_policy"),
            patch.object(services, "connection", self.connection),
            patch.object(services, "insert_history_event") as history,
            patch.object(services, "fetch_admin_ticket_detail", return_value={"ticket": {"id": "KBC-000017"}}),
            patch.object(services, "queue_quick_ticket_closed_notification"),
        ):
            result = services.update_admin_ticket("KBC-000017", {**payload, "actorUsername": "example.agent"})
        return result, history

    def test_claim_records_real_account_email_and_time(self):
        _, history = self.update({"claim": True})
        values = next(call.args[1] for call in self.cursor.execute.call_args_list if "UPDATE tickets" in call.args[0])
        self.assertEqual(values[2], 9)
        ownership = self.saved_metadata(values)["assigned_agent_record"]
        self.assertEqual(ownership["email"], "example.agent@example.com")
        self.assertEqual(ownership["assignmentSource"], "claim")
        self.assertTrue(ownership["assignedAt"])
        self.assertIn("assignment_changed", [call.args[1] for call in history.call_args_list])

    def test_second_claim_is_rejected_without_writing(self):
        self.ticket["assigned_agent_id"] = 4
        with self.assertRaises(services.ApiError) as error:
            self.update({"claim": True})
        self.assertEqual(error.exception.status_code, 409)
        self.cursor.execute.assert_not_called()

    def test_claim_requires_receiver_access(self):
        with self.assertRaises(services.ApiError) as error:
            self.update({"claim": True}, can_receive=False)
        self.assertEqual(error.exception.status_code, 403)
        self.cursor.execute.assert_not_called()

    def test_closed_ticket_cannot_be_claimed(self):
        self.ticket["status"] = "Closed"
        with self.assertRaises(services.ApiError) as error:
            self.update({"claim": True})
        self.assertEqual(error.exception.status_code, 409)
        self.cursor.execute.assert_not_called()

    def test_closer_is_recorded_separately_from_owner(self):
        self.ticket["assigned_agent_id"] = 4
        self.ticket["assigned_agent_name"] = "Khaled"
        self.ticket["metadata"] = {"assigned_agent_record": {"id": 4, "email": "khaled@example.com", "assignedAt": "2026-11-06T10:00:00Z"}}
        self.update({"status": "Closed", "statusReason": "Closed via Agent", "note": "Resolved and verified by the operator."})
        values = next(call.args[1] for call in self.cursor.execute.call_args_list if "UPDATE tickets" in call.args[0])
        metadata = self.saved_metadata(values)
        self.assertEqual(values[2], 4)
        self.assertEqual(metadata["assigned_agent_record"]["id"], 4)
        self.assertEqual(metadata["resolved_by"]["id"], 9)
        self.assertEqual(metadata["resolved_by"]["email"], "example.agent@example.com")

    def test_team_transfer_clears_owner_and_preserves_history(self):
        self.ticket["assigned_agent_id"] = 4
        self.ticket["assigned_agent_name"] = "Khaled"
        self.ticket["metadata"] = {"assigned_agent_record": {"id": 4, "email": "khaled@example.com"}}
        self.actor["role"] = "admin"
        with patch.object(services, "normalize_assigned_team", return_value="Ai Team"), patch.object(services, "actor_can_transfer_ticket_between_teams", return_value=True), patch.object(services, "notify_team_members_ticket_assignment"):
            _, history = self.update({"assignedTeam": "Ai Team", "note": "Moved to Ai Team"})
        values = next(call.args[1] for call in self.cursor.execute.call_args_list if "UPDATE tickets" in call.args[0])
        self.assertIsNone(values[2])
        self.assertNotIn("assigned_agent_record", self.saved_metadata(values))
        self.assertIn("team_transferred", [call.args[1] for call in history.call_args_list])

    def test_reopening_clears_resolver_but_keeps_owner(self):
        self.ticket["status"] = "Closed"
        self.ticket["assigned_agent_id"] = 4
        self.ticket["metadata"] = {"resolved_by": {"id": 9}, "assigned_agent_record": {"id": 4}}
        self.update({"status": "Open", "note": "Needs further review"})
        values = next(call.args[1] for call in self.cursor.execute.call_args_list if "UPDATE tickets" in call.args[0])
        metadata = self.saved_metadata(values)
        self.assertNotIn("resolved_by", metadata)
        self.assertEqual(metadata["assigned_agent_record"]["id"], 4)

    def saved_metadata(self, values):
        # The UPDATE now increments evidence_count before writing metadata.
        sql = next(call.args[0] for call in self.cursor.execute.call_args_list if "UPDATE tickets" in call.args[0])
        prefix, marker, _ = sql.partition("metadata = %s::jsonb")
        self.assertTrue(marker)
        return json.loads(values[prefix.count("%s")])

    def server_case(self):
        self.ticket.update(assigned_team="Ai Team", assigned_agent_id=9,
                           metadata={"source": "lms_montage_server", "montage_owner_id": 9})

    def test_server_incident_denies_non_owner_even_for_superadmins(self):
        self.server_case()
        self.actor.update(id=8, role="superadmin")
        with self.assertRaises(services.ApiError) as caught:
            self.update({"status": "Closed", "note": "Repaired and checked protected playback."})
        self.assertEqual(caught.exception.status_code, 403)
        self.cursor.execute.assert_not_called()

    def test_server_incident_cannot_be_delegated_or_emailed(self):
        self.server_case()
        for payload in ({"assignedAgentId": 45}, {"assignedAgentId": None},
                        {"assignedTeam": "Support Desk"}, {"claim": True},
                        {"status": "Closed", "closureNotification": {"send": True, "message": "Done"}}):
            with self.subTest(payload=payload), self.assertRaises(services.ApiError):
                self.update(payload)
        self.cursor.execute.assert_not_called()
        self.assertFalse(services.assign_quick_ticket_to_agent(self.ticket, self.actor, datetime.now(timezone.utc)))
        self.assertFalse(services.assign_ticket_to_agent(self.ticket, self.actor, datetime.now(timezone.utc)))

    def test_server_incident_rechecks_account_and_snapshot(self):
        self.server_case()
        for change in ({"is_active": False}, {"account_scope": "requester"}):
            with self.assertRaises(services.ApiError):
                services.require_montage_owner({**self.actor, **change}, self.ticket)
        for owner in (None, True, 8, "9"):
            self.ticket["metadata"]["montage_owner_id"] = owner
            with self.assertRaises(services.ApiError):
                services.require_montage_owner(self.actor, self.ticket)

    def test_server_incident_assigned_operator_can_resolve_without_a_learner(self):
        self.server_case()
        self.update({"status": "Closed", "statusReason": "Closed via Agent",
                     "note": "Fixed the image and verified protected playback."})
        values = next(call.args[1] for call in self.cursor.execute.call_args_list if "UPDATE tickets" in call.args[0])
        self.assertEqual(values[2], 9)
        self.assertEqual(self.saved_metadata(values)["resolved_by"]["id"], 9)

    def test_transfer_requests_are_denied_even_if_the_operator_is_logged_in(self):
        self.server_case()
        with patch.object(services.transaction, "atomic", return_value=nullcontext()), \
             patch.object(services, "run_query_one", return_value=self.ticket):
            for action in (services.request_ticket_transfer, services.accept_ticket_transfer_request):
                with self.assertRaises(services.ApiError) as caught:
                    action("KBC-000017", {"actorUsername": "example.agent", "targetAgentId": 8, "reason": "transfer"})
                self.assertEqual(caught.exception.status_code, 409)
