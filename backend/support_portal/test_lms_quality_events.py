"""Synthetic status transitions only. Do not contact an LMS."""
import hmac
import os
from unittest import TestCase
from unittest.mock import patch
from uuid import UUID, uuid4

from django.db import transaction

from . import lms_quality_events as events


class QualityEventTests(TestCase):
    def setUp(self):
        self.url = "https://example.invalid" + events.PATH
        self.key = "synthetic-test-secret-for-quality-events"
        self.enterContext(patch.dict(os.environ, LMS_QUALITY_WEBHOOK_URL=self.url,
                                     LMS_QUALITY_WEBHOOK_SECRET=self.key))
        self.open = self.enterContext(patch.object(events, "build_opener")).return_value.open
        self.open.return_value.__enter__.return_value.status = 202
        self.ticket = {"status": "Open", "assigned_team": "Quality Team"}
        self.metadata = {"source": "lms", "lms_ticket_id": str(uuid4())}

    def test_commit_only_signs_ids_and_no_ticket_fields(self):
        with transaction.atomic():
            events.status_changed(self.ticket, "Closed", self.metadata)
            self.open.assert_not_called()
        request = self.open.call_args.args[0]
        self.assertEqual(self.open.call_args.kwargs, {"timeout": 2})
        self.assertEqual(request.full_url, self.url)
        ticket, event = request.data.decode().split(".")
        self.assertEqual(ticket, self.metadata["lms_ticket_id"])
        self.assertEqual(UUID(event).version, 4)
        headers = {name.lower(): value for name, value in request.header_items()}
        signed = b"quality.v1." + headers["x-quality-time"].encode() + b"." + request.data
        self.assertTrue(hmac.compare_digest(headers["x-quality-signature"],
                                            hmac.digest(self.key.encode(), signed, "sha256").hex()))

    def test_rollback_does_not_notify(self):
        with transaction.atomic():
            events.status_changed(self.ticket, "Pending", self.metadata)
            transaction.set_rollback(True)
        self.open.assert_not_called()

    def test_controlled_scope_and_exact_team(self):
        events.status_changed(self.ticket, "Open", self.metadata)
        events.status_changed(self.ticket, "Closed", self.metadata, team="Other")
        events.status_changed(self.ticket, "Closed", dict(self.metadata, source="portal"))
        events.status_changed(self.ticket, "Closed", dict(self.metadata, lms_ticket_id="invalid"))
        with patch.dict(os.environ, LMS_QUALITY_WEBHOOK_URL=""):
            events.status_changed(self.ticket, "Closed", self.metadata)
        self.open.assert_not_called()

    def test_bad_config_and_redirects_cannot_forward_a_signature(self):
        with self.assertLogs(events.logger, level="WARNING"):
            for url in ("http://example.invalid" + events.PATH, self.url + "?debug=1",
                        "https://user@example.invalid" + events.PATH, self.url + "other/"):
                events._publish(uuid4(), url, self.key)
            events._publish(uuid4(), self.url, "weak")
        self.assertIsNone(events._NoRedirect().redirect_request(None))
        self.open.assert_not_called()

    def test_provider_failure_does_not_break_committed_reopen(self):
        self.open.side_effect = TimeoutError("sensitive provider details")
        with self.assertLogs(events.logger, level="WARNING") as logs:
            events.status_changed(dict(self.ticket, status="Closed"), "Open", self.metadata)
        self.open.assert_called_once()
        self.assertNotIn("sensitive", str(logs.output))
