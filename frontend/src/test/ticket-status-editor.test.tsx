import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { TicketStatusEditor } from "@/components/support/TicketStatusEditor";

function setup(onConfirm = vi.fn(async () => {}), disabled = false) {
  const onRowClick = vi.fn();
  const onRowKeyDown = vi.fn();
  render(<div onClick={onRowClick} onKeyDown={onRowKeyDown}>
    <TicketStatusEditor ticketId="KBC-TEST" status="Pending" label="Pending" disabled={disabled} onConfirm={onConfirm} />
  </div>);
  return { onConfirm, onRowClick, onRowKeyDown };
}

it("shows closure note, evidence and email choice together with one confirmation", async () => {
  const { onConfirm, onRowClick, onRowKeyDown } = setup();
  fireEvent.click(screen.getByRole("button", { name: "Change status for KBC-TEST" }));
  const confirm = screen.getByRole("button", { name: "Confirm change" });
  expect(confirm).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: /^Closed$/ }));
  expect(screen.queryByRole("button", { name: "Confirm change" })).not.toBeInTheDocument();
  expect(screen.getByRole("switch", { name: "Send closure email" })).not.toBeChecked();
  expect(screen.getByLabelText("Closure evidence images (optional)")).toHaveAttribute("multiple");
  expect(screen.getByRole("button", { name: "Upload images" })).toBeVisible();
  const note = screen.getByRole("textbox", { name: "Internal note" });
  expect(screen.getByRole("button", { name: "Close ticket without email" })).toBeDisabled();
  fireEvent.change(note, { target: { value: "Fixed                     login" } });
  expect(screen.getByRole("button", { name: "Close ticket without email" })).toBeDisabled();
  fireEvent.change(note, { target: { value: "Done" } });
  expect(screen.getByText("4 / 50 characters minimum")).toBeVisible();
  expect(screen.getByRole("button", { name: "Close ticket without email" })).toBeDisabled();
  fireEvent.change(note, { target: { value: "Verified the fix and confirmed the issue is gone." } });
  expect(screen.getByText("49 / 50 characters minimum")).toBeVisible();
  expect(screen.getByRole("button", { name: "Close ticket without email" })).toBeDisabled();
  const resolution = "Verified the fix and confirmed the issue was gone.";
  fireEvent.change(note, { target: { value: `  ${resolution}  ` } });
  expect(screen.getByText("50 / 50 characters minimum")).toBeVisible();
  fireEvent.keyDown(note, { key: " " });
  expect(onConfirm).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Close ticket without email" }));
  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith("Closed", resolution, {
    send: false,
    subject: "",
    message: "",
  }));
  await waitFor(() => expect(screen.queryByRole("button", { name: "Close ticket without email" })).not.toBeInTheDocument());
  expect(onRowClick).not.toHaveBeenCalled();
  expect(onRowKeyDown).not.toHaveBeenCalled();
});

it("cancels without sending an update", () => {
  const { onConfirm } = setup();
  fireEvent.click(screen.getByRole("button", { name: "Change status for KBC-TEST" }));
  fireEvent.click(screen.getByRole("button", { name: /^Open$/ }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onConfirm).not.toHaveBeenCalled();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
});

it("adds screenshots pasted from the status button or note field when closing a ticket", async () => {
  const { onConfirm } = setup();
  fireEvent.click(screen.getByRole("button", { name: "Change status for KBC-TEST" }));
  const closedButton = screen.getByRole("button", { name: /^Closed$/ });
  closedButton.focus();
  fireEvent.click(closedButton);

  const screenshot = new File(["image"], "", { type: "image/png" });
  fireEvent.paste(closedButton, { clipboardData: { files: [screenshot] } });
  expect(screen.getByRole("status")).toHaveTextContent("1 image selected");

  const note = screen.getByRole("textbox", { name: "Internal note" });
  expect(fireEvent.paste(note, { clipboardData: { files: [], getData: () => "Resolution note" } })).toBe(true);
  fireEvent.change(note, { target: { value: "Resolution note" } });
  fireEvent.paste(note, { clipboardData: { files: [screenshot] } });
  const dropped = new File(["image"], "verification.png", { type: "image/png" });
  fireEvent.drop(screen.getByRole("group", { name: "Closure image drop zone" }), { dataTransfer: { files: [dropped] } });
  expect(screen.getByRole("status")).toHaveTextContent("3 images selected");
  fireEvent.click(screen.getByRole("button", { name: "Close ticket without email" }));

  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith("Closed", "Resolution note", {
    send: false,
    subject: "",
    message: "",
    images: [
      expect.objectContaining({ name: "Screenshot-1.png", type: "image/png" }),
      expect.objectContaining({ name: "Screenshot-2.png", type: "image/png" }),
      dropped,
    ],
  }));
});

it("does not submit an already closed ticket again and still allows reopening", async () => {
  const onConfirm = vi.fn(async () => {});
  render(<TicketStatusEditor ticketId="KBC-CLOSED" status="Closed" label="Closed" disabled={false} onConfirm={onConfirm} />);
  fireEvent.click(screen.getByRole("button", { name: "Change status for KBC-CLOSED" }));

  expect(screen.queryByRole("switch", { name: "Send closure email" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Confirm change" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: /^Open$/ }));
  fireEvent.change(screen.getByRole("textbox", { name: "Reason for status change" }), { target: { value: "Needs another review" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirm change" }));

  await waitFor(() => expect(onConfirm).toHaveBeenCalledWith("Open", "Needs another review"));
});

it("keeps the note and shows the server error so an admin can retry", async () => {
  setup(vi.fn(async () => { throw new Error("This ticket has been archived."); }));
  fireEvent.click(screen.getByRole("button", { name: "Change status for KBC-TEST" }));
  fireEvent.click(screen.getByRole("button", { name: /^Open$/ }));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Reopen for review" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirm change" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("This ticket has been archived.");
  expect(screen.getByRole("textbox")).toHaveValue("Reopen for review");
});

it("blocks repeated submissions while an update is pending", async () => {
  let finish!: () => void;
  const onConfirm = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
  setup(onConfirm);
  fireEvent.click(screen.getByRole("button", { name: "Change status for KBC-TEST" }));
  fireEvent.click(screen.getByRole("button", { name: /^Open$/ }));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Review" } });
  const confirm = screen.getByRole("button", { name: "Confirm change" });
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
  finish();
  await waitFor(() => expect(screen.queryByRole("textbox")).not.toBeInTheDocument());
});

it("does not allow editing an archived or unauthorized ticket", () => {
  const { onConfirm } = setup(undefined, true);
  const trigger = screen.getByRole("button", { name: "Change status for KBC-TEST" });
  expect(trigger).toBeDisabled();
  fireEvent.click(trigger);
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(onConfirm).not.toHaveBeenCalled();
});
