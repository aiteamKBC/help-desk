import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { SupportProvider } from "@/context/SupportContext";
import { buildCoverageInquiry, parseCoverageInquiry } from "@/lib/coverageSupport";
import InquiryDetails from "@/pages/support/InquiryDetails";
import SupportOptions from "@/pages/support/SupportOptions";

const supportStorageKey = "kbc-support-state-v2";

const LocationProbe = () => {
  const location = useLocation();
  return <span data-testid="location">{location.pathname}</span>;
};

describe("InquiryDetails", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);

        if (url.includes("/api/coverage-options?type=tutors")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ options: ["Ray", "Nathan"] }),
          });
        }

        if (url.includes("/api/coverage-options?type=modules") && url.includes("tutor=Ray")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ options: ["APM"] }),
          });
        }

        if (url.includes("/api/coverage-options?type=times") && url.includes("module=APM") && url.includes("tutor=Ray")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ options: ["Friday 12:00 - 14:00 | Fri-12 | Feb 2026"] }),
          });
        }

        if (
          url.includes("/api/coverage-options?type=session-dates") &&
          url.includes("module=APM") &&
          url.includes("tutor=Ray") &&
          url.includes("time=Friday+12%3A00+-+14%3A00+%7C+Fri-12+%7C+Feb+2026")
        ) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ options: ["Friday 06 Jun 2026", "Friday 13 Jun 2026"] }),
          });
        }

        if (url === "/api/tickets") {
          const body = init?.body instanceof FormData ? init.body : null;
          const technicalSubcategory = String(body?.get("technicalSubcategory") || "Coverage");
          const isAiTeamTicket = technicalSubcategory === "AI Team";

          return Promise.resolve({
            ok: true,
            json: async () => ({
              ticket: {
                id: "KBC-000321",
                learnerName: "Omar Two",
                email: "omar2@gmail.com",
                requesterRole: "user",
                requesterSource: "microsoft_entra",
                category: "Technical",
                technicalSubcategory,
                subject: String(body?.get("subject") || ""),
                inquiry: String(body?.get("inquiry") || ""),
                aiTeamPersonName: String(body?.get("aiTeamPersonName") || ""),
                aiTeamPersonEmail: String(body?.get("aiTeamPersonEmail") || ""),
                status: "Open",
                assignedTeam: isAiTeamTicket ? "Ai Team" : "Unassigned",
                slaStatus: "Pending Review",
                createdAt: "2026-06-03T12:00:00+00:00",
                chatState: "open",
                liveChatRequested: false,
              },
            }),
          });
        }

        if (url === "/api/tickets/KBC-000321/chat-history") {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              ticket: {
                status: "Pending",
                statusReason: "Quick Ticket",
                assignedTeam: "Ai Team",
                slaStatus: "Pending Review",
                createdAt: "2026-06-03T12:00:00+00:00",
                chatState: "closed",
              },
            }),
          });
        }

        return Promise.resolve({
          ok: true,
          json: async () => ({ options: [] }),
        });
      }),
    );
    window.localStorage.setItem(
      supportStorageKey,
      JSON.stringify({
        ticket: {
          email: "omar2@gmail.com",
          requesterRole: "user",
          technicalSubcategory: "Others",
        },
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });

  it("builds and parses session numbers in the coverage inquiry", () => {
    const inquiry = buildCoverageInquiry({
      tutor: "Ray",
      module: "APM",
      time: "Friday 12:00 - 14:00 | Fri-12 | Feb 2026",
      sessionDates: ["Friday 06 Jun 2026", "Friday 13 Jun 2026"],
      sessionNumbers: ["1", "2"],
      sessionSubjects: ["Assessment review", "Mock exam"],
      sessionSubject: "",
    });

    expect(inquiry).toContain("Session Number: 1; 2");
    expect(inquiry).toContain("Session Subject: Assessment review; Mock exam");
    expect(parseCoverageInquiry(inquiry)).toEqual({
      tutor: "Ray",
      module: "APM",
      time: "Friday 12:00 - 14:00 | Fri-12 | Feb 2026",
      sessionDates: ["Friday 06 Jun 2026", "Friday 13 Jun 2026"],
      sessionNumbers: ["1", "2"],
      sessionSubjects: ["Assessment review", "Mock exam"],
      sessionSubject: "Assessment review; Mock exam",
    });
  });

  it("renders the team-based inquiry categories in the picker", () => {
    render(
      <MemoryRouter initialEntries={["/support/inquiry"]}>
        <SupportProvider>
          <InquiryDetails />
        </SupportProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("combobox"));
    expect(screen.getByText("Learning Plan Team")).toBeInTheDocument();
    expect(screen.getByText("Ai Team")).toBeInTheDocument();
    expect(screen.getByText("Curriculum Team")).toBeInTheDocument();
    expect(screen.getByText("Enrolment Team")).toBeInTheDocument();
    expect(screen.getByText("Operation Team")).toBeInTheDocument();
    expect(screen.getByText("Quality team")).toBeInTheDocument();
    // LMS and Others no longer route to a team mailbox, so they are not pickable.
    expect(screen.queryByText("LMS")).not.toBeInTheDocument();
    expect(screen.queryByText("Others")).not.toBeInTheDocument();
  });

  it("accepts PowerPoint files as supporting evidence", async () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/support/inquiry"]}>
        <SupportProvider>
          <InquiryDetails />
        </SupportProvider>
      </MemoryRouter>,
    );
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput).toBeInTheDocument();

    const presentationFile = new File(["slides"], "coverage-plan.pptx", {
      type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    });

    fireEvent.change(fileInput!, { target: { files: [presentationFile] } });

    expect(await screen.findByText("coverage-plan.pptx")).toBeInTheDocument();
  });

  it("renders the coverage-specific fields when Coverage is selected", async () => {
    window.localStorage.setItem(
      supportStorageKey,
      JSON.stringify({
        ticket: {
          email: "omar2@gmail.com",
          requesterRole: "user",
          requesterSource: "microsoft_entra",
          subject: "Coverage session request",
          technicalSubcategory: "Coverage",
          inquiry: buildCoverageInquiry({
            tutor: "Ray",
            module: "APM",
            time: "Friday 12:00 - 14:00 | Fri-12 | Feb 2026",
            sessionDates: ["Friday 06 Jun 2026", "Friday 13 Jun 2026"],
            sessionNumbers: ["1", "2"],
            sessionSubjects: ["Assessment review", "Mock exam"],
            sessionSubject: "",
          }),
        },
      }),
    );

    render(
      <MemoryRouter initialEntries={["/support/inquiry"]}>
        <SupportProvider>
          <InquiryDetails />
        </SupportProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalled();
    });

    expect(screen.getAllByText("Tutor").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Module").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Time").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Session Date").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Session No.").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /2 session dates selected/i })).toBeInTheDocument();
    expect(screen.getByDisplayValue("1")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2")).toBeInTheDocument();
    expect(screen.getAllByLabelText("Session Subject")[0]).toHaveValue("Assessment review");
    expect(screen.getAllByLabelText("Session Subject")[1]).toHaveValue("Mock exam");
    expect(screen.queryByText("Generated Inquiry Preview")).not.toBeInTheDocument();
  });

  it.each(["kbc_users_data", "lms_learners"])("hides restricted categories for %s learner accounts", (requesterSource) => {
    window.localStorage.setItem(
      supportStorageKey,
      JSON.stringify({
        ticket: {
          email: "learner@example.com",
          requesterRole: "user",
          requesterSource,
          technicalSubcategory: "",
        },
      }),
    );

    render(
      <MemoryRouter initialEntries={["/support/inquiry"]}>
        <SupportProvider>
          <InquiryDetails />
        </SupportProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("combobox"));
    // Coverage (Learning Plan Team) stays staff-only; LMS/Others are not pickable.
    expect(screen.queryByText("Learning Plan Team")).not.toBeInTheDocument();
    expect(screen.queryByText("LMS")).not.toBeInTheDocument();
    expect(screen.queryByText("Others")).not.toBeInTheDocument();
    // The team-based categories a learner can still pick remain available.
    expect(screen.getByText("Ai Team")).toBeInTheDocument();
    expect(screen.getByText("Curriculum Team")).toBeInTheDocument();
    expect(screen.getByText("Enrolment Team")).toBeInTheDocument();
    expect(screen.getByText("Operation Team")).toBeInTheDocument();
    expect(screen.getByText("Quality team")).toBeInTheDocument();
    expect(screen.queryByText("For a learner")).not.toBeInTheDocument();
  });

  it("shows For a learner to staff with an LMS learner record when the API grants access", () => {
    window.localStorage.setItem(
      supportStorageKey,
      JSON.stringify({
        ticket: {
          email: "staff@example.com",
          requesterRole: "user",
          requesterSource: "lms_learners",
          canSubmitForLearner: true,
        },
      }),
    );

    render(
      <MemoryRouter initialEntries={["/support/inquiry"]}>
        <SupportProvider>
          <InquiryDetails />
        </SupportProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText("For a learner")).toBeInTheDocument();
  });

  it("shows submitted tickets in read-only inquiry review mode", () => {
    window.localStorage.setItem(
      supportStorageKey,
      JSON.stringify({
        ticket: {
          id: "KBC-000610",
          email: "omar2@gmail.com",
          requesterRole: "user",
          requesterSource: "microsoft_entra",
          category: "Technical",
          technicalSubcategory: "LMS",
          subject: "Submitted ticket",
          inquiry: "Already submitted.",
          status: "Pending",
          statusReason: "Quick Ticket",
          assignedAgentId: null,
          assignedTeam: "Support Desk",
          slaStatus: "On Track",
          createdAt: "2026-07-06T12:00:00+00:00",
          chatState: "open",
          liveChatRequested: false,
        },
      }),
    );

    render(
      <MemoryRouter initialEntries={["/support/inquiry"]}>
        <SupportProvider>
          <InquiryDetails />
        </SupportProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: /review support inquiry/i })).toBeInTheDocument();
    expect(screen.getByText(/submitted - read only/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Subject")).toHaveValue("Submitted ticket");
    expect(screen.getByLabelText("Subject")).toHaveAttribute("readonly");
    expect(screen.getByPlaceholderText("Please describe your issue in detail...")).toHaveValue("Already submitted.");
    expect(screen.getByPlaceholderText("Please describe your issue in detail...")).toHaveAttribute("readonly");
    expect(screen.queryByRole("button", { name: /next/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /submit ticket/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /return to ticket status/i })).toBeInTheDocument();
  });

  it("submits coverage directly to status after creating the ticket", async () => {
    window.localStorage.setItem(
      supportStorageKey,
      JSON.stringify({
        ticket: {
          email: "omar2@gmail.com",
          requesterRole: "user",
          requesterSource: "microsoft_entra",
          subject: "Coverage session request",
          technicalSubcategory: "Coverage",
          inquiry: buildCoverageInquiry({
            tutor: "Ray",
            module: "APM",
            time: "Friday 12:00 - 14:00 | Fri-12 | Feb 2026",
            sessionDates: ["Friday 06 Jun 2026", "Friday 13 Jun 2026"],
            sessionNumbers: ["1", "2"],
            sessionSubjects: ["Assessment review", "Mock exam"],
            sessionSubject: "",
          }),
        },
      }),
    );

    render(
      <MemoryRouter initialEntries={["/support/inquiry"]}>
        <SupportProvider>
          <InquiryDetails />
        </SupportProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();
    });

    fireEvent.click(screen.getByRole("button", { name: /next/i }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "/api/tickets",
        expect.objectContaining({
          method: "POST",
        }),
      );
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "/api/tickets/KBC-000321/chat-history",
        expect.objectContaining({
          method: "POST",
        }),
      );
    });

    const createCall = vi.mocked(globalThis.fetch).mock.calls.find(([input]) => String(input) === "/api/tickets");
    const formData = createCall?.[1]?.body as FormData;
    expect(formData.get("technicalSubcategory")).toBe("Coverage");
    expect(JSON.parse(String(formData.get("coverageSessions") || "[]"))).toEqual([
      {
        id: "session-1",
        label: "Session 1",
        date: "Friday 06 Jun 2026",
        number: "1",
        subject: "Assessment review",
      },
      {
        id: "session-2",
        label: "Session 2",
        date: "Friday 13 Jun 2026",
        number: "2",
        subject: "Mock exam",
      },
    ]);
  });

  it.each([
    ["with a contact email", "contact@example.com"],
    ["without a contact email", ""],
  ])("submits AI Team tickets %s", async (_scenario, email) => {
    window.localStorage.setItem(
      supportStorageKey,
      JSON.stringify({
        ticket: {
          email: "omar2@gmail.com",
          requesterRole: "user",
          requesterSource: "microsoft_entra",
          subject: "AI Team access issue",
          technicalSubcategory: "AI Team",
          inquiry: "Cannot access the AI Team workspace.",
        },
      }),
    );

    render(
      <MemoryRouter initialEntries={["/support/inquiry"]}>
        <SupportProvider>
          <Routes>
            <Route path="/support/inquiry" element={<InquiryDetails />} />
            <Route path="/support/options" element={<SupportOptions />} />
            <Route path="/support/status" element={<div>Ticket status</div>} />
          </Routes>
          <LocationProbe />
        </SupportProvider>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Person name"), { target: { value: "Team contact" } });
    const emailInput = screen.getByLabelText("Person email (optional)");
    const submitButton = screen.getByRole("button", { name: /^submit ticket$/i });
    fireEvent.change(emailInput, { target: { value: "invalid-email" } });
    expect(submitButton).toBeDisabled();
    fireEvent.change(emailInput, { target: { value: email } });
    expect(submitButton).toBeEnabled();
    fireEvent.click(submitButton);
    fireEvent.click(await screen.findByRole("button", { name: /submit ticket directly/i }));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "/api/tickets",
        expect.objectContaining({
          method: "POST",
          body: expect.any(FormData),
        }),
      );
      expect(globalThis.fetch).toHaveBeenCalledWith(
        "/api/tickets/KBC-000321/chat-history",
        expect.objectContaining({
          method: "POST",
        }),
      );
      expect(screen.getByTestId("location")).toHaveTextContent("/support/status");
    });

    const createCall = vi.mocked(globalThis.fetch).mock.calls.find(([input]) => String(input) === "/api/tickets");
    const formData = createCall?.[1]?.body as FormData;
    expect(formData.get("technicalSubcategory")).toBe("AI Team");
    expect(formData.get("aiTeamPersonName")).toBe("Team contact");
    expect(formData.get("aiTeamPersonEmail")).toBe(email);
  });
});
