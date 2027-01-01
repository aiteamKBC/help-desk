from contextlib import nullcontext
from unittest import TestCase
from unittest.mock import patch
from uuid import uuid4

from django.core.management.base import CommandError
from support_portal.management.commands import sync_khaliduo_work as sync
from support_portal.services import MIN_CLOSURE_NOTE_LENGTH


class WorkSyncTests(TestCase):
    def test_forbid_http_and_out_of_scope(self):
        with self.assertRaises(CommandError):
            sync.Connector("http://example.invalid", "z" * 32, uuid4())
        self.assertFalse(
            sync.eligible({"assigned_team": "Other"}, {"is_active": True}, "Demo")
        )

    @patch.object(sync, "desk")
    def test_whitelist(self, desk):
        actor = {"is_active": True, "username": "demo"}
        item = dict(
            id=1,
            public_id="TEST-1",
            assigned_team="Demo",
            category="Website",
            last_history=10,
            learner_email="private",
            metadata={"phone": "private"},
            inquiry="private",
        )
        desk.run_query.return_value = [item]
        with patch.object(
            sync.Connector, "call", return_value={"id": str(uuid4())}
        ) as post:
            sync.send(
                sync.Connector("https://example.invalid", "x" * 32, uuid4()),
                actor,
                "Demo",
                None,
            )
            post.assert_called_once_with(
                "intake", {"reference": "TEST-1", "summary": "Website"}
            )

    @patch.object(sync.transaction, "atomic", side_effect=nullcontext)
    @patch.object(sync, "desk")
    def test_review_and_replay(self, desk, atomic):
        actor = {"is_active": True, "username": "demo"}
        claim = {"id": str(uuid4()), "reference": "TEST-2"}
        item = dict(id=2, public_id="TEST-2", assigned_team="Demo", status="Open")
        desk.run_query_one.return_value = item
        desk.get_ticket_resolution_review.return_value = {"state": "pending"}
        self.assertFalse(sync.finish(uuid4(), actor, "Demo", claim))
        desk.update_admin_ticket.assert_not_called()
        desk.get_ticket_resolution_review.return_value = {}
        desk.run_query_one.side_effect = [
            item,
            {"status": "Closed"},
            None,
            {**item, "status": "Closed", "handled_at": 1},
        ]
        self.assertTrue(sync.finish(uuid4(), actor, "Demo", claim))
        self.assertTrue(sync.finish(uuid4(), actor, "Demo", claim))
        desk.update_admin_ticket.assert_called_once()
        payload = desk.update_admin_ticket.call_args.args[1]
        self.assertGreaterEqual(len(" ".join(payload["note"].split())), MIN_CLOSURE_NOTE_LENGTH)
        self.assertEqual(payload["status"], "Closed")
        self.assertFalse(payload.get("sendClosureEmail"))

    @patch.object(sync.transaction, "atomic", side_effect=nullcontext)
    @patch.object(sync, "desk")
    def test_old_acceptance_cannot_close_a_reopened_ticket(self, desk, atomic):
        actor = {"is_active": True, "username": "demo"}
        claim = {"id": str(uuid4()), "reference": "TEST-2"}
        desk.run_query_one.return_value = dict(
            id=2, public_id="TEST-2", assigned_team="Demo", status="Open", reopened=True
        )
        self.assertFalse(sync.finish(uuid4(), actor, "Demo", claim))
        desk.update_admin_ticket.assert_not_called()
