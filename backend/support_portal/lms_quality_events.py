"""Notify the LMS of committed Quality status changes. The LMS rereads the linked row."""
import hashlib
import hmac
import logging
import os
import time
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from uuid import UUID, uuid4

from django.db import transaction

logger = logging.getLogger(__name__)
PATH = "/engagement_api/quality-ticket-events/"


class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def _publish(ticket_id, url, secret):
    try:
        target = urlsplit(url)
        if (target.scheme != "https" or not target.hostname or target.username is not None
                or target.path != PATH or target.query or target.fragment or len(secret) < 32):
            raise ValueError("Invalid Quality webhook configuration")
        data = f"{ticket_id}.{uuid4()}".encode("ascii")
        timestamp = str(int(time.time()))
        signed = b"quality.v1." + timestamp.encode("ascii") + b"." + data
        signature = hmac.new(secret.encode(), signed, hashlib.sha256).hexdigest()
        request = Request(url, data, headers={
            "Content-Type": "application/octet-stream",
            "X-Quality-Time": timestamp,
            "X-Quality-Signature": signature,
        })
        with build_opener(_NoRedirect()).open(request, timeout=2) as response:
            if response.status != 202:
                raise ValueError("Quality notification refused")
    except Exception as exc:
        # The ticket is committed. The independent LMS recovery sweep can recover it.
        logger.warning("LMS Quality notification deferred to reconciliation (%s)", type(exc).__name__)


def status_changed(ticket, status, metadata, *, team=None):
    url = os.environ.get("LMS_QUALITY_WEBHOOK_URL", "").strip()
    if not url or status == ticket.get("status") or metadata.get("source") != "lms":
        return
    assigned = ticket.get("assigned_team") if team is None else team
    if assigned != "Quality Team":
        return
    try:
        ticket_id = UUID(str(metadata.get("lms_ticket_id")))
    except ValueError:
        return
    secret = os.environ.get("LMS_QUALITY_WEBHOOK_SECRET", "").strip()
    transaction.on_commit(lambda: _publish(ticket_id, url, secret), robust=True)
