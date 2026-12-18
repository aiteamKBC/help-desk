interface ClosureEmailEvent {
  id: number;
  eventType: string;
  payload: Record<string, unknown>;
}

const sentEvents = new Set(["quick_ticket_closed_email_sent", "submitted_for_learner_closed_email_sent"]);
const failedEvents = new Set(["quick_ticket_closed_email_failed", "submitted_for_learner_closed_email_failed"]);

export function getClosureEmailStatus(history: ClosureEmailEvent[]) {
  const latestClose = history.reduce((latest, event) => (
    event.eventType === "status_changed" && event.payload.to === "Closed" ? Math.max(latest, event.id) : latest
  ), 0);
  if (!latestClose) return { label: "No closure email record", request: undefined };

  const closureEvents = history.filter((event) => event.id > latestClose);
  const choice = closureEvents.find((event) => (
    event.eventType === "closure_email_requested" || event.eventType === "closure_email_skipped"
  ));
  if (choice?.eventType === "closure_email_skipped") return { label: "No closure email requested", request: undefined };

  const deliveryEvents = closureEvents.filter((event) => (
    event.payload.closureEmailId === choice?.payload.closureEmailId
  ));
  if (deliveryEvents.some((event) => sentEvents.has(event.eventType))) {
    return { label: "Closure email sent", request: choice };
  }
  if (deliveryEvents.some((event) => failedEvents.has(event.eventType))) {
    return { label: "Closure email failed", request: choice };
  }
  return { label: choice ? "Closure email requested" : "No closure email record", request: choice };
}
