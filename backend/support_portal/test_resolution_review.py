import json
from contextlib import nullcontext
from datetime import datetime, timezone
from unittest.mock import MagicMock, patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase, override_settings

from . import services


@override_settings(SUPPORT_RESOLUTION_REVIEW_EMAIL="reviewer@example.com")
class TicketResolutionReviewTests(SimpleTestCase):
    agent = {"id": 27, "role": "admin", "username": "agent", "full_name": "Support Agent"}
    reviewer = {"id": 78, "role": "admin", "username": "reviewer", "full_name": "Aya Khater", "email": "reviewer@example.com"}

    def make_ticket(self, **overrides):
        return {
            "id": 17, "public_id": "KBC-000017", "learner_id": 44, "learner_email": "reviewer@example.com",
            "category": "Technical", "technical_subcategory": "Aptem", "inquiry": "I cannot log in",
            "status": "Pending", "status_reason": services.STATUS_REASON_QUICK_TICKET, "priority": "Normal",
            "assigned_agent_id": self.agent["id"], "assigned_team": "Support Desk",
            "sla_status": "On Track", "metadata": {}, "is_archived": False,
            "created_at": datetime.now(timezone.utc), "closed_at": None, "conversation_id": None,
            **overrides,
        }

    def make_pending_ticket(self):
        return self.make_ticket(metadata={
            "resolution_review": {
                "id": "review-1", "state": "pending", "reviewerId": self.reviewer["id"],
                "note": "Tested the fix and confirmed the learner can sign in.",
            },
        })

    def test_requests_are_independent_of_requester_email_and_keep_coverage_in_its_workflow(self):
        ticket = self.make_ticket(submitted_for_learner_id=55, submitted_for_learner_email="learner@example.com")
        self.assertTrue(services.ticket_can_request_resolution_review(ticket))
        self.assertTrue(services.ticket_can_request_resolution_review({**ticket, "learner_email": "other@example.com"}))
        self.assertTrue(services.ticket_can_request_resolution_review({**ticket, "learner_email": None}))
        self.assertFalse(services.ticket_can_request_resolution_review({**ticket, "technical_subcategory": "Coverage"}))

    def test_review_queue_is_scoped_to_the_reviewer_account(self):
        queued = {"ticketId": "KBC-000017", "reviewId": "review-1", "subject": "Login issue"}
        with (
            patch.object(services, "require_agent_session_actor", side_effect=[self.agent, self.reviewer]),
            patch.object(services, "run_query", side_effect=[[], [], [queued]]) as query,
            patch.object(services, "get_account_dismissed_notification_keys", return_value=set()),
        ):
            self.assertNotIn("resolutionReviewQueue", services.list_admin_notifications("agent", "session"))
            self.assertEqual(services.list_admin_notifications("reviewer", "session")["resolutionReviewQueue"], [queued])
        self.assertEqual(query.call_args.args[1], [str(self.reviewer["id"])])

    def test_inactivity_does_not_close_a_ticket_awaiting_review_or_rework(self):
        queued = self.make_ticket(status="Open", learner_email="other@example.com")
        locked = {**self.make_pending_ticket(), "status": "Open"}
        for state in ("pending", "returned"):
            locked["metadata"]["resolution_review"]["state"] = state
            with (
                self.subTest(state=state),
                patch.object(services, "_CHAT_INACTIVITY_AUTO_CLOSE_MINUTES", 4),
                patch.object(services.transaction, "atomic", return_value=nullcontext()),
                patch.object(services, "run_query", return_value=[queued]),
                patch.object(services, "run_query_one", return_value=locked) as locked_query,
                patch.object(services, "apply_ticket_chat_history_sync") as sync_history,
            ):
                result = services.sync_open_ticket_inactivity(public_id=queued["public_id"])
                self.assertEqual(result, {"scanned": 1, "reminded": 0, "closed": 0})
                locked_query.assert_called_once()
                sync_history.assert_not_called()

    def test_mark_fixed_persists_internal_review_evidence_without_closing_or_sending_mail(self):
        ticket = self.make_ticket(learner_email="other@example.com")
        support_agent = {**self.agent, "role": "agent", "team_access_keys": [services.TICKET_RECEIVER_SCOPE_SUPPORT]}
        image = SimpleUploadedFile("proof.png", b"\x89PNG\r\n\x1a\nimage", content_type="image/png")
        connection = MagicMock()
        cursor = connection.cursor.return_value.__enter__.return_value
        with (
            patch.object(services.transaction, "atomic", return_value=nullcontext()),
            patch.object(services, "connection", connection),
            patch.object(services, "run_query_one", return_value=ticket),
            patch.object(services, "fetch_actor_by_username", return_value=support_agent),
            patch.object(services, "fetch_staff_admin_account_by_email", return_value=self.reviewer),
            patch.object(services, "store_uploaded_ticket_attachments", return_value=[{"storageKey": "proof.png"}]),
            patch.object(services, "insert_ticket_attachment_rows", return_value=[{"attachmentId": 12}]) as insert,
            patch.object(services, "insert_history_event") as history,
            patch.object(services, "fetch_admin_ticket_detail", return_value={"ticket": {"status": "Pending"}}),
            patch.object(services, "queue_quick_ticket_closed_notification") as closure_email,
        ):
            result = services.update_admin_ticket(
                ticket["public_id"], {"actorUsername": "agent", "resolutionReviewAction": "request"}, closure_images=[image],
            )
        sql, params = cursor.execute.call_args.args
        review = json.loads(params[0])["resolution_review"]
        self.assertEqual(review["reviewerId"], self.reviewer["id"])
        self.assertEqual(review["attachmentIds"], [12])
        self.assertEqual(review["state"], "pending")
        self.assertNotIn("status =", sql)
        self.assertEqual(result["ticket"]["status"], "Pending")
        self.assertEqual(insert.call_args.kwargs["metadata_overrides"]["source"], "progress_evidence")
        self.assertEqual(history.call_args.args[1], "resolution_review_requested")
        closure_email.assert_not_called()

    def test_reviewer_can_mark_fixed_and_agents_are_limited_to_their_team_tickets(self):
        ticket = self.make_ticket()
        other_team_agent = {**self.agent, "role": "agent", "team_access_keys": [services.TICKET_RECEIVER_SCOPE_OPERATIONS]}
        connection = MagicMock()
        cursor = connection.cursor.return_value.__enter__.return_value
        note = "Tested the fix and confirmed the learner can sign in."
        with (
            patch.object(services.transaction, "atomic", return_value=nullcontext()),
            patch.object(services, "connection", connection),
            patch.object(services, "run_query_one", return_value=ticket),
            patch.object(services, "fetch_optional_account_team_access", return_value=False),
            patch.object(services, "fetch_staff_admin_account_by_email", return_value=self.reviewer),
            patch.object(services, "insert_history_event"),
            patch.object(services, "fetch_admin_ticket_detail", return_value={"ticket": {"status": "Pending"}}),
        ):
            with self.assertRaisesMessage(services.ApiError, "You do not have permission to access this ticket"):
                services.update_ticket_resolution_review(ticket["public_id"], other_team_agent, action="request", review_id="", note=note, images=[])
            cursor.execute.assert_not_called()
            services.update_ticket_resolution_review(ticket["public_id"], self.reviewer, action="request", review_id="", note=note, images=[])

        review = json.loads(cursor.execute.call_args.args[1][0])["resolution_review"]
        self.assertEqual(review["fixedById"], self.reviewer["id"])
        self.assertEqual(review["reviewerId"], self.reviewer["id"])

    def test_only_reviewer_can_return_the_current_review_with_a_reason(self):
        ticket = self.make_pending_ticket()
        connection = MagicMock()
        cursor = connection.cursor.return_value.__enter__.return_value
        with (
            patch.object(services.transaction, "atomic", return_value=nullcontext()),
            patch.object(services, "connection", connection),
            patch.object(services, "run_query_one", return_value=ticket),
            patch.object(services, "insert_history_event") as history,
            patch.object(services, "fetch_admin_ticket_detail", return_value={"ticket": {"status": "Pending"}}),
        ):
            with self.assertRaisesMessage(services.ApiError, "Write a reason for rejecting this fix"):
                services.update_ticket_resolution_review(ticket["public_id"], self.reviewer, action="return", review_id="review-1", note="   ", images=[])
            with self.assertRaisesMessage(services.ApiError, "Only the assigned reviewer"):
                services.update_ticket_resolution_review(ticket["public_id"], self.agent, action="return", review_id="review-1", note="Still broken", images=[])
            with self.assertRaisesMessage(services.ApiError, "This resolution review has changed"):
                services.update_ticket_resolution_review(ticket["public_id"], self.reviewer, action="return", review_id="stale", note="Still broken", images=[])
            services.update_ticket_resolution_review(ticket["public_id"], self.reviewer, action="return", review_id="review-1", note="Still broken", images=[])
        sql, params = cursor.execute.call_args.args
        self.assertNotIn("assigned_agent_id", sql)
        review = json.loads(params[0])["resolution_review"]
        self.assertEqual((review["state"], review["returnReason"]), ("returned", "Still broken"))
        self.assertTrue(services.ticket_can_request_resolution_review({**ticket, "metadata": {"resolution_review": review}}))
        self.assertEqual(history.call_args.args[1], "resolution_review_returned")
        payload = history.call_args.args[3]
        self.assertEqual(payload["toAgentId"], self.agent["id"])
        self.assertTrue(services.is_current_admin_notification_history_item(
            "resolution_review_returned", payload, {"resolution_review": review},
        ))
        self.assertFalse(services.is_current_admin_notification_history_item(
            "resolution_review_returned", payload, {"resolution_review": {**review, "id": "review-2", "state": "pending"}},
        ))

    def test_closure_requires_the_current_reviewers_approval_and_uses_normal_email_path(self):
        ticket = self.make_pending_ticket()
        connection = MagicMock()
        cursor = connection.cursor.return_value.__enter__.return_value
        approve = {"status": "Closed", "resolutionReviewAction": "approve", "resolutionReviewId": "review-1"}
        with (
            patch.object(services.transaction, "atomic", return_value=nullcontext()),
            patch.object(services, "connection", connection),
            patch.object(services, "run_query_one", return_value=ticket),
            patch.object(services, "fetch_actor_by_username", side_effect={"agent": self.agent, "reviewer": self.reviewer}.get),
            patch.object(services, "apply_ticket_sla_policy"),
            patch.object(services, "resolve_next_sla_state", return_value=("On Track", False, None)),
            patch.object(services, "fetch_agent_account_by_id", return_value=self.agent),
            patch.object(services, "get_latest_ticket_escalation_notification", return_value=None),
            patch.object(services, "insert_history_event") as history,
            patch.object(services, "fetch_admin_ticket_detail", return_value={"ticket": {"status": "Closed"}}),
            patch.object(services, "queue_submitted_for_learner_notification"),
            patch.object(services, "queue_quick_ticket_closed_notification") as closure_email,
        ):
            with self.assertRaisesMessage(services.ApiError, "assigned reviewer must approve"):
                services.update_admin_ticket(ticket["public_id"], {"actorUsername": "agent", "status": "Closed"})
            with self.assertRaisesMessage(services.ApiError, "Only the assigned reviewer"):
                services.update_admin_ticket(ticket["public_id"], {**approve, "actorUsername": "agent"})
            cursor.execute.assert_not_called()
            result = services.update_admin_ticket(ticket["public_id"], {
                **approve, "actorUsername": "reviewer", "closureNotification": {"send": True, "message": "Fixed."},
            })
        self.assertEqual(result["ticket"]["status"], "Closed")
        params = cursor.execute.call_args_list[0].args[1]
        self.assertNotIn("resolution_review", json.loads(params[6]))
        self.assertIn("resolution_review_approved", [event.args[1] for event in history.call_args_list])
        closure_email.assert_called_once()
