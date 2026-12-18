import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { TicketClosureDetailsDialog } from "@/components/support/TicketClosureDetailsDialog";

const detail = {
  ticket: {
    id: "KBC-TEST",
    status: "Closed",
    statusReason: "Closed via Agent",
    closedAt: "2026-12-05T12:00:00Z",
    resolvedBy: { name: "Support Admin" },
  },
  history: [
    { id: 10, eventType: "internal_note", actorLabel: "Support Admin", payload: { note: "Later follow-up note" }, createdAt: "2026-12-05T12:05:00Z" },
    { id: 9, eventType: "closure_email_requested", actorLabel: "Support Admin", payload: { subject: "Resolved", message: "Your ticket is closed" }, createdAt: "2026-12-05T12:00:02Z" },
    { id: 8, eventType: "internal_note", actorLabel: "Support Admin", payload: { note: "Fixed the login problem" }, createdAt: "2026-12-05T12:00:01Z" },
    { id: 7, eventType: "status_changed", actorLabel: "Support Admin", payload: { from: "Pending", to: "Closed" }, createdAt: "2026-12-05T12:00:00Z" },
    { id: 6, eventType: "internal_note", actorLabel: "Other Admin", payload: { note: "Earlier note" }, createdAt: "2026-12-05T11:30:00Z" },
  ],
};

it("shows the note and email choice recorded with the latest closure", async () => {
  const onClose = vi.fn();
  const onViewActivity = vi.fn();
  const loadTicket = vi.fn(async () => detail);
  render(<TicketClosureDetailsDialog ticketId="KBC-TEST" onClose={onClose} loadTicket={loadTicket} onViewActivity={onViewActivity} />);

  expect(await screen.findByText("Fixed the login problem")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Reply to requester" })).toBeVisible();
  expect(screen.getByText("Closure email requested")).toBeInTheDocument();
  expect(screen.getByText("Your ticket is closed")).toBeInTheDocument();
  expect(screen.queryByText("Later follow-up note")).not.toBeInTheDocument();
  expect(loadTicket).toHaveBeenCalledWith("KBC-TEST");

  fireEvent.click(screen.getByRole("button", { name: "View full activity" }));
  expect(onClose).toHaveBeenCalledOnce();
  expect(onViewActivity).toHaveBeenCalledWith("KBC-TEST");
});

it("does not present an unrelated note or claim that an email was skipped", async () => {
  const laterNoteDetail = {
    ...detail,
    history: [
      { id: 3, eventType: "internal_note", actorLabel: "Support Admin", payload: { note: "Later note" }, createdAt: "2026-12-05T12:03:00Z" },
      { id: 2, eventType: "status_changed", actorLabel: "Support Admin", payload: { to: "Closed" }, createdAt: "2026-12-05T12:00:00Z" },
    ],
  };
  render(<TicketClosureDetailsDialog ticketId="KBC-TEST" onClose={vi.fn()} loadTicket={async () => laterNoteDetail} onViewActivity={vi.fn()} />);

  expect(await screen.findByText("No closing note recorded.")).toBeInTheDocument();
  expect(screen.getByText("No closure email record")).toBeInTheDocument();
  expect(screen.queryByText("Later note")).not.toBeInTheDocument();
});

it("shows closure evidence even when no email was requested", async () => {
  const noEmailDetail = {
    ...detail,
    history: [
      { id: 9, eventType: "closure_email_skipped", actorLabel: "Support Admin", payload: { send: false }, createdAt: "2026-12-05T12:00:02Z" },
      { id: 8, eventType: "internal_note", actorLabel: "Support Admin", payload: { note: "Fixed and checked" }, createdAt: "2026-12-05T12:00:01Z" },
      { id: 7, eventType: "status_changed", actorLabel: "Support Admin", payload: { from: "Pending", to: "Closed" }, createdAt: "2026-12-05T12:00:00Z" },
    ],
    attachments: [
      { id: 1, name: "request.png", mimeType: "image/png", storageUrl: "/request.png", metadata: {} },
      { id: 2, name: "proof.png", mimeType: "image/png", storageUrl: "/proof.png", metadata: { source: "closure_evidence" } },
    ],
  };
  render(<TicketClosureDetailsDialog ticketId="KBC-TEST" onClose={vi.fn()} loadTicket={async () => noEmailDetail} onViewActivity={vi.fn()} />);

  expect(await screen.findByText("proof.png")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Resolution evidence (1)" })).toBeVisible();
  expect(screen.getByRole("img", { name: "proof.png" })).toHaveClass("w-full", "object-contain");
  expect(screen.getByText("No closure email requested")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open full size" })).toHaveAttribute("href", "/proof.png");
  expect(screen.queryByText("request.png")).not.toBeInTheDocument();
});

it("shows an image attached to a closure email in the same quick view", async () => {
  const emailedDetail = {
    ...detail,
    attachments: [
      { id: 3, name: "emailed-proof.png", mimeType: "image/png", storageUrl: "/emailed-proof.png", metadata: { source: "closure_email" } },
    ],
  };
  render(<TicketClosureDetailsDialog ticketId="KBC-TEST" onClose={vi.fn()} loadTicket={async () => emailedDetail} onViewActivity={vi.fn()} />);

  expect(await screen.findByRole("img", { name: "emailed-proof.png" })).toBeInTheDocument();
  expect(screen.getByText("Closure email requested")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open full size" })).toHaveAttribute("href", "/emailed-proof.png");
});

it.each([
  ["quick_ticket_closed_email_sent", "Closure email sent"],
  ["quick_ticket_closed_email_failed", "Closure email failed"],
])("reports the recorded result %s for the current closing email", async (eventType, label) => {
  const history = detail.history.map((event) => event.eventType === "closure_email_requested"
    ? { ...event, payload: { ...event.payload, closureEmailId: "current" } }
    : event);
  const delivery = { id: 12, eventType, actorLabel: "support_notification", payload: { closureEmailId: "current" }, createdAt: "2026-12-05T12:01:00Z" };
  const priorDelivery = { ...delivery, id: 11, eventType: "quick_ticket_closed_email_sent", payload: { closureEmailId: "older" } };
  render(<TicketClosureDetailsDialog ticketId="KBC-TEST" onClose={vi.fn()} onViewActivity={vi.fn()}
    loadTicket={async () => ({ ...detail, history: [delivery, priorDelivery, ...history] })} />);
  expect(await screen.findByText(label)).toBeInTheDocument();
});

it("pastes a screenshot and saves it with an evidence note on an already closed ticket", async () => {
  const onAddEvidence = vi.fn(async () => ({
    ...detail,
    attachments: [{
      id: 4, name: "new-proof.png", mimeType: "image/png", storageUrl: "/new-proof.png",
      metadata: { source: "closure_evidence", note: "Verified the fix." },
    }],
  }));
  render(<TicketClosureDetailsDialog ticketId="KBC-TEST" onClose={vi.fn()} loadTicket={async () => detail}
    onViewActivity={vi.fn()} onAddEvidence={onAddEvidence} />);

  fireEvent.click(await screen.findByRole("button", { name: "Add evidence" }));
  const dropZone = screen.getByRole("group", { name: "Closure image drop zone" });
  expect(dropZone).toHaveFocus();
  expect(screen.getByRole("button", { name: "Upload images" })).toBeVisible();
  const image = new File(["image"], "", { type: "image/png" });
  fireEvent.paste(dropZone, { clipboardData: { files: [image] } });
  expect(screen.getByRole("status")).toHaveTextContent("1 image selected");
  const thumbnail = screen.getByRole("button", { name: "Preview Screenshot-1.png" });
  await waitFor(() => expect(thumbnail).toBeEnabled());
  fireEvent.click(thumbnail);
  expect(screen.getByAltText("Preview of Screenshot-1.png")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Close preview" }));
  fireEvent.change(screen.getByLabelText("Evidence note (optional)"), { target: { value: "Verified the fix." } });
  fireEvent.click(screen.getByRole("button", { name: "Save evidence" }));

  expect(await screen.findByRole("img", { name: "new-proof.png" })).toBeInTheDocument();
  expect(screen.getByText("Verified the fix.")).toBeInTheDocument();
  expect(screen.getByText("Fixed the login problem")).toBeInTheDocument();
  expect(screen.getByText("Closure email requested")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Add evidence" })).toBeInTheDocument();
  expect(onAddEvidence).toHaveBeenCalledWith("KBC-TEST", [
    expect.objectContaining({ name: "Screenshot-1.png", size: image.size, type: "image/png" }),
  ], "Verified the fix.");
});
