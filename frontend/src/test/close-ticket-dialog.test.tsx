import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CloseTicketDialog } from "@/components/support/CloseTicketDialog";

it("keeps email off by default and only loads the editable draft after opt-in", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
    available: true,
    recipients: [{ type: "requester", name: "Ayman", email: "ayman@example.com" }],
    subject: "Your support ticket KBC-1 has been closed",
    message: "Default closure message",
    previewHtml: "<html></html>",
  }), { status: 200, headers: { "Content-Type": "application/json" } }));
  const onConfirm = vi.fn(async () => true);

  render(<CloseTicketDialog open onOpenChange={() => {}} ticketId="KBC-1" note="Resolved"
    onNoteChange={() => {}} isSaving={false} onConfirm={onConfirm} />);

  const toggle = screen.getByRole("switch", { name: "Send closure email" });
  expect(toggle).not.toBeChecked();
  expect(fetchMock).not.toHaveBeenCalled();

  fireEvent.click(toggle);
  expect(await screen.findByDisplayValue("Default closure message")).toBeInTheDocument();
  fireEvent.change(screen.getByDisplayValue("Default closure message"), { target: { value: "Custom resolution" } });
  fireEvent.click(screen.getByRole("button", { name: "Close ticket & queue email" }));

  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith({
    send: true,
    subject: "Your support ticket KBC-1 has been closed",
    message: "Custom resolution",
  }));
  fetchMock.mockRestore();
});

it("attaches a selected image to the closure email and allows removing it", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
    available: true,
    recipients: [{ type: "requester", name: "Ayman", email: "ayman@example.com" }],
    subject: "Ticket closed",
    message: "Here is the fix",
  }), { status: 200, headers: { "Content-Type": "application/json" } }));
  const onConfirm = vi.fn(async () => true);
  render(<CloseTicketDialog open onOpenChange={() => {}} ticketId="KBC-1" note="Resolved"
    onNoteChange={() => {}} isSaving={false} onConfirm={onConfirm} />);

  fireEvent.click(screen.getByRole("switch", { name: "Send closure email" }));
  await screen.findByLabelText("Closure evidence image (optional)");
  expect(screen.getByText("Choose image")).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("No image selected");
  const image = new File(["image bytes"], "steps.png", { type: "image/png" });
  fireEvent.change(screen.getByLabelText("Closure evidence image (optional)"), { target: { files: [image] } });
  expect(screen.getByText("Change image")).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Image selected");
  expect(screen.getByText("steps.png")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close ticket & queue email" }));
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith({
    send: true, subject: "Ticket closed", message: "Here is the fix", image,
  }));
  fireEvent.click(screen.getByRole("button", { name: "Remove image" }));
  expect(screen.queryByText("steps.png")).not.toBeInTheDocument();
  expect(screen.getByText("Choose image")).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("No image selected");

  fetchMock.mockRestore();
});

it("saves closure evidence when email remains off", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch");
  const onConfirm = vi.fn(async () => true);
  render(<CloseTicketDialog open onOpenChange={() => {}} ticketId="KBC-2" note="Resolved"
    onNoteChange={() => {}} isSaving={false} onConfirm={onConfirm} />);

  const image = new File(["image bytes"], "proof.png", { type: "image/png" });
  fireEvent.change(screen.getByLabelText("Closure evidence image (optional)"), { target: { files: [image] } });
  expect(screen.getByText("proof.png")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close ticket without email" }));

  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith({ send: false, subject: "", message: "", image }));
  expect(fetchMock).not.toHaveBeenCalled();
  fetchMock.mockRestore();
});
