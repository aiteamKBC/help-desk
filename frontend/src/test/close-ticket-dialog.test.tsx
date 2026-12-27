import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CloseTicketDialog } from "@/components/support/CloseTicketDialog";

it("keeps email off by default and only loads the editable draft after opt-in", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
    available: true,
    recipients: [{ type: "requester", name: "Ayman", email: "ayman@example.com" }],
    subject: "Your support ticket KBC-1 has been closed",
    message: "Default closure message",
    previewHtml: "<html></html>",
    maxImageMb: 5,
  }), { status: 200, headers: { "Content-Type": "application/json" } }));
  const onConfirm = vi.fn(async () => true);

  render(<CloseTicketDialog open onOpenChange={() => {}} ticketId="KBC-1" note="Reset the login permissions and verified access with the requester."
    onNoteChange={() => {}} isSaving={false} onConfirm={onConfirm} />);

  const toggle = screen.getByRole("switch", { name: "Send closure email" });
  expect(toggle).not.toBeChecked();
  expect(fetchMock).not.toHaveBeenCalled();

  fireEvent.click(toggle);
  expect(await screen.findByDisplayValue("Default closure message")).toBeInTheDocument();
  fireEvent.change(screen.getByDisplayValue("Default closure message"), { target: { value: "Custom resolution" } });
  const image = new File([new Uint8Array(4 * 1024 * 1024)], "resolution.png", { type: "image/png" });
  fireEvent.change(screen.getByLabelText("Closure evidence images (optional)"), { target: { files: [image] } });
  fireEvent.click(screen.getByRole("button", { name: "Close ticket & queue email" }));

  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith({
    send: true,
    subject: "Your support ticket KBC-1 has been closed",
    message: "Custom resolution",
    images: [image],
  }));
  fetchMock.mockRestore();
});

it("adds selected and dropped images, previews them, and removes one before emailing", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
    available: true,
    recipients: [{ type: "requester", name: "Ayman", email: "ayman@example.com" }],
    subject: "Ticket closed",
    message: "Here is the fix",
    maxImageMb: 3,
  }), { status: 200, headers: { "Content-Type": "application/json" } }));
  const onConfirm = vi.fn(async () => true);
  render(<CloseTicketDialog open onOpenChange={() => {}} ticketId="KBC-1" note="Resolved"
    onNoteChange={() => {}} isSaving={false} onConfirm={onConfirm} />);

  const input = screen.getByLabelText("Closure evidence images (optional)");
  expect(input).toHaveAttribute("multiple");
  const large = new File([new Uint8Array(4 * 1024 * 1024)], "large.png", { type: "image/png" });
  fireEvent.change(input, { target: { files: [large] } });
  expect(screen.getByRole("button", { name: "Close ticket without email" })).toBeEnabled();
  fireEvent.click(screen.getByRole("switch", { name: "Send closure email" }));
  await screen.findByDisplayValue("Here is the fix");
  expect(screen.getByRole("alert")).toHaveTextContent("Each image must be smaller than 3 MB.");
  expect(screen.getByRole("button", { name: "Close ticket & queue email" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Remove large.png" }));
  const first = new File(["image one"], "steps.png", { type: "image/png" });
  const second = new File(["image two"], "result.png", { type: "image/png" });
  const third = new File(["image three"], "extra.png", { type: "image/png" });
  fireEvent.change(input, { target: { files: [first, second] } });
  expect(screen.getByRole("status")).toHaveTextContent("2 images selected");
  fireEvent.drop(screen.getByRole("group", { name: "Closure image drop zone" }), { dataTransfer: { files: [third] } });
  expect(screen.getByRole("status")).toHaveTextContent("3 images selected");
  const previewButton = screen.getByRole("button", { name: "Preview result.png" });
  await waitFor(() => expect(previewButton).toBeEnabled());
  fireEvent.click(previewButton);
  const preview = screen.getByRole("dialog", { name: "result.png" });
  const image = screen.getByAltText("Preview of result.png");
  Object.defineProperties(image, { naturalWidth: { value: 1920 }, naturalHeight: { value: 1080 } });
  fireEvent.load(image);
  fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
  expect(preview).toHaveTextContent("1.5×");
  fireEvent.click(screen.getByRole("button", { name: "Fit" }));
  expect(screen.getByRole("button", { name: "Zoom out" })).toBeDisabled();
  expect(onConfirm).not.toHaveBeenCalled();
  fireEvent.keyDown(preview, { key: "Escape" });
  await waitFor(() => expect(previewButton).toHaveFocus());
  expect(screen.getByRole("dialog", { name: "Close Ticket KBC-1" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Remove steps.png" }));
  expect(screen.getByRole("status")).toHaveTextContent("2 images selected");
  fireEvent.click(screen.getByRole("button", { name: "Close ticket & queue email" }));
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith({
    send: true, subject: "Ticket closed", message: "Here is the fix", images: [second, third],
  }));

  fetchMock.mockRestore();
});

it("saves closure evidence when email remains off", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch");
  const onConfirm = vi.fn(async () => true);
  render(<CloseTicketDialog open onOpenChange={() => {}} ticketId="KBC-2" note=""
    onNoteChange={() => {}} isSaving={false} onConfirm={onConfirm} />);

  const first = new File(["image one"], "proof.png", { type: "image/png" });
  const second = new File(["image two"], "proof-2.png", { type: "image/png" });
  expect(screen.getByRole("button", { name: "Close ticket without email" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Closure evidence images (optional)"), { target: { files: [first, second] } });
  expect(screen.getByRole("status")).toHaveTextContent("2 images selected");
  fireEvent.click(screen.getByRole("button", { name: "Close ticket without email" }));

  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith({ send: false, subject: "", message: "", images: [first, second] }));
  expect(fetchMock).not.toHaveBeenCalled();
  fetchMock.mockRestore();
});

it("rejects more than five images without discarding the selected ones", () => {
  const onConfirm = vi.fn(async () => true);
  render(<CloseTicketDialog open onOpenChange={() => {}} ticketId="KBC-3" note="Resolved"
    onNoteChange={() => {}} isSaving={false} onConfirm={onConfirm} />);
  const input = screen.getByLabelText("Closure evidence images (optional)");
  const first = new File(["image"], "first.png", { type: "image/png" });
  fireEvent.change(input, { target: { files: [first] } });
  const extra = Array.from({ length: 5 }, (_, index) => new File(["image"], `extra-${index}.png`, { type: "image/png" }));
  fireEvent.drop(screen.getByRole("group", { name: "Closure image drop zone" }), { dataTransfer: { files: extra } });
  expect(screen.getByRole("alert")).toHaveTextContent("Choose up to 5 images.");
  expect(screen.getByRole("status")).toHaveTextContent("1 image selected");
  fireEvent.click(screen.getByRole("button", { name: "Close ticket without email" }));
  expect(onConfirm).toHaveBeenCalledWith({ send: false, subject: "", message: "", images: [first] });
});
