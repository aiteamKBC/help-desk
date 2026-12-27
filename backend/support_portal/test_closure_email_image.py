import base64
import json
from contextlib import nullcontext
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import MagicMock, patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import RequestFactory, SimpleTestCase, override_settings

from support_portal import graph_mail, services, views


class ClosureEmailImageTests(SimpleTestCase):
    def test_post_closure_evidence_appends_images_and_counts_without_changing_status(self):
        self.assert_evidence_upload("Closed", "closure", "closureImages", views.admin_ticket_closure_evidence)

    def test_post_progress_evidence_appends_internal_images_without_changing_status(self):
        for status in ("Open", "Pending"):
            with self.subTest(status=status):
                self.assert_evidence_upload(status, "progress", "images", views.admin_ticket_progress_evidence)

    def assert_evidence_upload(self, status, evidence_type, file_field, handler):
        public_id = "KBC-000017"
        actor = {"id": 3, "role": "admin", "username": "support"}
        ticket = {"id": 17, "public_id": public_id, "status": status, "is_archived": False}
        image = SimpleUploadedFile("proof.png", b"\x89PNG\r\n\x1a\nimage", content_type="image/png")
        stored = {"name": "proof.png", "storageKey": f"{public_id}/proof.png"}
        detail = {"ticket": {"id": public_id, "status": status, "evidenceCount": 2}}
        request = RequestFactory().post(
            f"/api/admin/tickets/{public_id}/{evidence_type}-evidence",
            {"note": " Verified the fix ", file_field: [image]},
        )
        cursor = MagicMock()
        with (
            patch.object(views, "require_request_admin_session", return_value=(actor, {})),
            patch.object(services.transaction, "atomic", return_value=nullcontext()),
            patch.object(services, "run_query_one", return_value=ticket),
            patch.object(services, "require_actor_can_access_admin_ticket") as authorize,
            patch.object(services, "store_uploaded_ticket_attachments", return_value=[stored]),
            patch.object(services, "insert_ticket_attachment_rows", return_value=[{**stored, "attachmentId": 56}]) as insert,
            patch.object(services, "insert_history_event") as history,
            patch.object(services, "fetch_admin_ticket_detail", return_value=detail),
            patch.object(services, "connection") as connection,
        ):
            connection.cursor.return_value.__enter__.return_value = cursor
            response = handler(request, public_id)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(json.loads(response.content), detail)
        authorize.assert_called_once_with(actor, ticket)
        insert.assert_called_once_with(17, public_id, [stored], metadata_overrides={
            "source": f"{evidence_type}_evidence", "sentWithEmail": False, "note": "Verified the fix",
        })
        cursor.execute.assert_called_once_with(
            "UPDATE tickets SET evidence_count = COALESCE(evidence_count, 0) + %s WHERE id = %s", [1, 17],
        )
        self.assertEqual(history.call_args.args[1], f"{evidence_type}_evidence_added")
        self.assertEqual(history.call_args.args[3]["note"], "Verified the fix")

    def test_post_closure_evidence_checks_current_status_before_uploading(self):
        image = SimpleUploadedFile("proof.png", b"\x89PNG\r\n\x1a\nimage", content_type="image/png")
        with (
            patch.object(services.transaction, "atomic", return_value=nullcontext()),
            patch.object(services, "run_query_one", return_value={"status": "Open", "is_archived": False}),
            patch.object(services, "require_actor_can_access_admin_ticket"),
            patch.object(services, "store_uploaded_ticket_attachments") as store,
        ):
            with self.assertRaisesMessage(services.ApiError, "This ticket is no longer closed."):
                services.add_closed_ticket_evidence("KBC-000017", {}, [image], "")
        store.assert_not_called()

    def test_progress_evidence_is_excluded_from_public_attachment_links(self):
        evidence = {"metadata": {"source": "progress_evidence"}}
        self.assertFalse(services.is_public_coverage_attachment_allowed({
            **evidence, "technicalSubcategory": "Coverage",
        }))
        self.assertFalse(services.is_public_support_notification_attachment_allowed({
            **evidence, "technicalSubcategory": services.TECHNICAL_SUBCATEGORY_AI_TEAM,
        }))

    def test_progress_update_can_save_a_note_without_an_attachment(self):
        public_id = "KBC-000017"
        actor = {"id": 3, "role": "admin", "username": "support"}
        ticket = {"id": 17, "status": "Pending", "is_archived": False}
        detail = {"ticket": {"id": public_id, "status": "Pending", "hasInternalNote": True}}
        request = RequestFactory().post(f"/api/admin/tickets/{public_id}/progress-evidence", {"note": "Checked login"})
        with (
            patch.object(views, "require_request_admin_session", return_value=(actor, {})),
            patch.object(services.transaction, "atomic", return_value=nullcontext()),
            patch.object(services, "run_query_one", return_value=ticket),
            patch.object(services, "require_actor_can_access_admin_ticket"),
            patch.object(services, "store_uploaded_ticket_attachments") as store,
            patch.object(services, "insert_history_event") as history,
            patch.object(services, "fetch_admin_ticket_detail", return_value=detail),
        ):
            response = views.admin_ticket_progress_evidence(request, public_id)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(json.loads(response.content), detail)
        store.assert_not_called()
        history.assert_called_once_with(
            17, "internal_note", {"id": 3, "role": "admin", "label": "support"}, {"note": "Checked login"},
        )

    def test_closing_ticket_stores_and_queues_selected_images(self):
        ticket = {
            "id": 17, "public_id": "KBC-000017", "learner_id": 44,
            "category": "Technical", "technical_subcategory": "Aptem", "inquiry": "Help needed",
            "status": "Pending", "status_reason": services.STATUS_REASON_QUICK_TICKET,
            "priority": "Normal", "assigned_agent_id": None, "assigned_team": "Support Desk",
            "sla_status": "On Track", "metadata": {}, "is_archived": False,
            "created_at": datetime.now(timezone.utc), "closed_at": None,
            "conversation_id": None, "conversation_metadata": {},
            "learner_name": "Omar Badr", "learner_email": "omar@example.com",
            "assigned_agent_username": None, "assigned_agent_name": None,
        }
        image = SimpleUploadedFile("steps.png", b"\x89PNG\r\n\x1a\n" + b"x" * (4 * 1024 * 1024 - 8), content_type="image/png")
        second_image = SimpleUploadedFile("result.png", b"\x89PNG\r\n\x1a\nsecond", content_type="image/png")
        stored_image = {"name": "steps.png", "mimeType": "image/png", "size": image.size, "storageKey": "KBC-000017/steps.png"}
        stored_second = {"name": "result.png", "mimeType": "image/png", "size": second_image.size, "storageKey": "KBC-000017/result.png"}
        inserted_image = {**stored_image, "attachmentId": 55}
        inserted_second = {**stored_second, "attachmentId": 56}
        detail = {"ticket": {"id": "KBC-000017", "status": "Closed"}}
        cursor = MagicMock()
        mock_connection = MagicMock()
        mock_connection.cursor.return_value.__enter__.return_value = cursor

        with (
            patch.object(services.transaction, "atomic", return_value=nullcontext()),
            patch.object(services, "run_query_one", return_value=ticket),
            patch.object(services, "apply_ticket_sla_policy"),
            patch.object(services, "require_actor_can_access_admin_ticket"),
            patch.object(services, "resolve_next_sla_state", return_value=("On Track", False, None)),
            patch.object(services, "connection", mock_connection),
            patch.object(services, "insert_history_event") as history,
            patch.object(services, "get_latest_ticket_escalation_notification", return_value=None),
            patch.object(services, "fetch_admin_ticket_detail", return_value=detail),
            patch.object(services, "store_uploaded_ticket_attachments", return_value=[stored_image, stored_second]) as store,
            patch.object(services, "insert_ticket_attachment_rows", return_value=[inserted_image, inserted_second]) as insert,
            patch.object(services, "queue_submitted_for_learner_notification"),
            patch.object(services, "queue_quick_ticket_closed_notification") as queue,
        ):
            result = services.update_admin_ticket(
                "KBC-000017",
                {"status": "Closed", "note": "Resolved", "closureNotification": {
                    "send": True, "subject": "Fixed", "message": "See attached",
                }},
                closure_images=[image, second_image],
            )

        self.assertEqual(result, detail)
        store.assert_called_once_with("KBC-000017", [image, second_image])
        self.assertEqual(insert.call_args.kwargs["metadata_overrides"], {"source": "closure_evidence", "sentWithEmail": True})
        self.assertEqual(queue.call_args.kwargs["attachments"], [inserted_image, inserted_second])
        self.assertEqual([item["name"] for item in queue.call_args.kwargs["closure_email"]["attachments"]], ["steps.png", "result.png"])
        request_event = next(call.args[3] for call in history.call_args_list if call.args[1] == "closure_email_requested")
        self.assertTrue(request_event["closureEmailId"])
        self.assertEqual(request_event["closureEmailId"], queue.call_args.kwargs["closure_email"]["id"])

    def test_closing_without_email_saves_evidence_and_queues_no_email(self):
        ticket = {
            "id": 17, "public_id": "KBC-000017", "learner_id": 44,
            "category": "Technical", "technical_subcategory": "Aptem", "inquiry": "Help needed",
            "status": "Pending", "status_reason": services.STATUS_REASON_QUICK_TICKET,
            "priority": "Normal", "assigned_agent_id": None, "assigned_team": "Support Desk",
            "sla_status": "On Track", "metadata": {}, "is_archived": False,
            "created_at": datetime.now(timezone.utc), "closed_at": None,
            "conversation_id": None, "conversation_metadata": {},
            "learner_name": "Omar Badr", "learner_email": "omar@example.com",
            "assigned_agent_username": None, "assigned_agent_name": None,
        }
        image = SimpleUploadedFile("proof.png", b"\x89PNG\r\n\x1a\n" + b"x" * (4 * 1024 * 1024 - 8), content_type="image/png")
        second_image = SimpleUploadedFile("proof-2.png", b"\x89PNG\r\n\x1a\nsecond", content_type="image/png")
        stored_image = {"name": "proof.png", "mimeType": "image/png", "size": image.size, "storageKey": "KBC-000017/proof.png"}
        stored_second = {"name": "proof-2.png", "mimeType": "image/png", "size": second_image.size, "storageKey": "KBC-000017/proof-2.png"}
        inserted_image = {**stored_image, "attachmentId": 56}
        inserted_second = {**stored_second, "attachmentId": 57}
        cursor = MagicMock()
        mock_connection = MagicMock()
        mock_connection.cursor.return_value.__enter__.return_value = cursor

        with (
            patch.object(services.transaction, "atomic", return_value=nullcontext()),
            patch.object(services, "run_query_one", return_value=ticket),
            patch.object(services, "apply_ticket_sla_policy"),
            patch.object(services, "require_actor_can_access_admin_ticket"),
            patch.object(services, "resolve_next_sla_state", return_value=("On Track", False, None)),
            patch.object(services, "connection", mock_connection),
            patch.object(services, "insert_history_event") as history,
            patch.object(services, "get_latest_ticket_escalation_notification", return_value=None),
            patch.object(services, "fetch_admin_ticket_detail", return_value={"ticket": {"id": "KBC-000017", "status": "Closed"}}),
            patch.object(services, "store_uploaded_ticket_attachments", return_value=[stored_image, stored_second]) as store,
            patch.object(services, "insert_ticket_attachment_rows", return_value=[inserted_image, inserted_second]) as insert,
            patch.object(services, "queue_submitted_for_learner_notification") as submitted_queue,
            patch.object(services, "queue_quick_ticket_closed_notification") as quick_queue,
        ):
            result = services.update_admin_ticket(
                "KBC-000017",
                {"status": "Closed", "closureNotification": {"send": False}},
                closure_images=[image, second_image],
            )

        self.assertEqual(result["ticket"]["status"], "Closed")
        store.assert_called_once_with("KBC-000017", [image, second_image])
        self.assertEqual(insert.call_args.kwargs["metadata_overrides"], {"source": "closure_evidence", "sentWithEmail": False})
        self.assertEqual([call.args[3]["name"] for call in history.call_args_list if call.args[1] == "closure_evidence_added"], ["proof.png", "proof-2.png"])
        self.assertTrue(any("evidence_count = COALESCE(evidence_count, 0) + %s" in call.args[0] and 2 in call.args[1] for call in cursor.execute.call_args_list))
        submitted_queue.assert_not_called()
        quick_queue.assert_not_called()

    def test_multipart_ticket_update_keeps_image_separate_from_documentation(self):
        image = SimpleUploadedFile("steps.png", b"\x89PNG\r\n\x1a\nimage", content_type="image/png")
        second_image = SimpleUploadedFile("result.png", b"\x89PNG\r\n\x1a\nsecond", content_type="image/png")
        request = RequestFactory().post(
            "/api/admin/tickets/KBC-000001",
            {"status": "Closed", "closureNotification": json.dumps({"send": True, "message": "Fixed"}), "closureImages": [image, second_image]},
        )

        payload, documentation_files, closure_images = views.parse_admin_ticket_update_request(request)

        self.assertEqual(payload["closureNotification"]["message"], "Fixed")
        self.assertEqual(documentation_files, [])
        self.assertEqual([item.name for item in closure_images], ["steps.png", "result.png"])

    def test_multipart_ticket_update_still_accepts_legacy_single_image_field(self):
        image = SimpleUploadedFile("old-client.png", b"\x89PNG\r\n\x1a\nimage", content_type="image/png")
        request = RequestFactory().post(
            "/api/admin/tickets/KBC-000001",
            {"status": "Closed", "closureImage": image},
        )

        _, _, closure_images = views.parse_admin_ticket_update_request(request)
        self.assertEqual([item.name for item in closure_images], ["old-client.png"])

    def test_closure_rejects_more_than_five_images_and_over_ten_mb_total(self):
        payload = {"status": "Closed", "note": "Resolved"}
        with self.assertRaisesMessage(services.ApiError, "Attach up to 5 closure evidence images."):
            services.update_admin_ticket("KBC-000017", payload, closure_images=[MagicMock(size=1)] * 6)
        with self.assertRaisesMessage(services.ApiError, "Closure evidence images must be 10 MB or less in total."):
            services.update_admin_ticket("KBC-000017", payload, closure_images=[MagicMock(size=2_700_000)] * 4)

    def test_internal_closure_evidence_is_not_reused_in_submission_notifications(self):
        rows = [
            {"id": 1, "file_name": "request.png", "mime_type": "image/png", "file_size": 10,
             "storage_url": "request.png", "metadata": {}},
            {"id": 2, "file_name": "proof.png", "mime_type": "image/png", "file_size": 10,
             "storage_url": "proof.png", "metadata": {"source": "closure_evidence"}},
            {"id": 3, "file_name": "old-proof.png", "mime_type": "image/png", "file_size": 10,
             "storage_url": "old-proof.png", "metadata": {"source": "closure_email"}},
        ]
        with patch.object(services, "run_query", return_value=rows):
            files = services.list_ticket_evidence_webhook_files(17)

        self.assertEqual([file["name"] for file in files], ["request.png"])

    def test_image_validation_checks_file_contents_and_size(self):
        valid = SimpleUploadedFile("steps.png", b"\x89PNG\r\n\x1a\nimage", content_type="image/png")
        services.validate_closure_evidence_images([valid])
        self.assertEqual(valid.read(8), b"\x89PNG\r\n\x1a\n")

        invalid = SimpleUploadedFile("steps.png", b"not an image", content_type="image/png")
        with self.assertRaisesMessage(services.ApiError, "Choose a valid PNG, JPEG, WebP, or GIF image."):
            services.validate_closure_evidence_images([invalid])

        oversized = SimpleUploadedFile("steps.png", b"x" * services.CLOSURE_EVIDENCE_IMAGE_MAX_BYTES, content_type="image/png")
        with self.assertRaisesMessage(services.ApiError, "Choose an image smaller than 5 MB."):
            services.validate_closure_evidence_images([oversized])

        email_attachment = SimpleUploadedFile("steps.png", b"x" * services.CLOSURE_EMAIL_IMAGE_MAX_BYTES, content_type="image/png")
        with (
            override_settings(IS_TESTING=False),
            patch.object(graph_mail, "is_graph_mail_configured", return_value=True),
            self.assertRaisesMessage(services.ApiError, "Choose an image smaller than 3 MB."),
        ):
            services.update_admin_ticket(
                "KBC-000017",
                {"status": "Closed", "closureNotification": {"send": True, "message": "Resolved"}},
                closure_images=[email_attachment],
            )

    def test_closed_notification_passes_image_to_delivery(self):
        ticket = {"id": 1, "public_id": "KBC-000001", "learner_name": "Ayman", "learner_email": "ayman@example.com", "status": "Closed"}
        image = {"name": "steps.png", "mimeType": "image/png", "size": 12, "storageKey": "KBC-000001/steps.png"}

        with patch.object(services, "queue_support_notification_delivery") as queue:
            services.queue_quick_ticket_closed_notification(
                ticket, status="Closed", status_reason="Closed via Agent",
                closure_email={"id": "reply-1", "subject": "Fixed", "message": "See attached", "attachments": [{"name": "steps.png"}]},
                attachments=[image],
            )

        self.assertEqual(queue.call_args.kwargs["attachments"], [image])
        self.assertEqual(queue.call_args.kwargs["payload"]["closureEmail"]["attachments"], [{"name": "steps.png"}])

    def test_graph_mail_sends_image_as_attachment(self):
        payload = {
            "event": "quick_ticket_closed",
            "recipients": ["ayman@example.com"],
            "ticket": {"id": "KBC-000001", "status": "Closed"},
            "requester": {"name": "Ayman"},
            "closureEmail": {"subject": "Fixed", "message": "See attached"},
        }
        with TemporaryDirectory() as temporary_dir:
            path = Path(temporary_dir) / "steps.png"
            path.write_bytes(b"image bytes")
            with (
                patch.object(services, "resolve_support_attachment_path", return_value=path),
                patch.object(graph_mail, "send_graph_mail", return_value={"delivered": True}) as send,
            ):
                result = graph_mail.send_notification_via_graph(payload, attachments=[{
                    "storageKey": "KBC-000001/steps.png", "name": "steps.png", "mimeType": "image/png",
                }])

        self.assertTrue(result["delivered"])
        attachment = send.call_args.kwargs["attachments"][0]
        self.assertEqual(attachment["name"], "steps.png")
        self.assertEqual(base64.b64decode(attachment["contentBytes"]), b"image bytes")

    @override_settings(
        AZURE_MAIL_TENANT_ID="tenant", AZURE_MAIL_CLIENT_ID="client",
        AZURE_MAIL_CLIENT_SECRET="secret", AZURE_MAIL_SENDER="support@example.com",
    )
    def test_graph_request_contains_image_bytes(self):
        attachment = {
            "@odata.type": "#microsoft.graph.fileAttachment",
            "name": "steps.png", "contentType": "image/png",
            "contentBytes": base64.b64encode(b"image bytes").decode("ascii"),
        }
        with (
            patch.object(graph_mail, "_get_token", return_value="token"),
            patch.object(graph_mail, "_post", return_value=(202, "")) as post,
        ):
            result = graph_mail.send_graph_mail(
                to=["ayman@example.com"], subject="Fixed", html="<p>See attached</p>",
                attachments=[attachment],
            )

        self.assertTrue(result["delivered"])
        request = json.loads(post.call_args.kwargs["data"])
        self.assertEqual(request["message"]["attachments"], [attachment])

    def test_missing_image_prevents_email_without_attachment(self):
        payload = {"event": services.SUPPORT_NOTIFICATION_EVENT_QUICK_TICKET_CLOSED}
        with TemporaryDirectory() as temporary_dir:
            with (
                patch.object(services, "resolve_support_attachment_path", return_value=Path(temporary_dir) / "missing.png"),
                patch.object(services, "send_webhook_with_optional_attachments") as send,
            ):
                result = services.send_support_notification_webhook(payload, attachments=[{"storageKey": "missing-image.png"}])

        self.assertFalse(result["delivered"])
        self.assertEqual(result["response"], "attachment_unavailable")
        send.assert_not_called()
