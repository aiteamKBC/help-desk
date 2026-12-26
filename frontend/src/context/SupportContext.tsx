import { useEffect, useState, type ReactNode } from "react";
import { type ChatAttachment } from "@/lib/supportChat";
import { SupportContext } from "@/context/support-context-value";

export type TicketStatus = "Open" | "Pending" | "Closed";
export type TicketChatState = "open" | "closed";
export type Category = "Learning" | "Technical" | "Others" | "";
export type TechnicalSubcategory =
  | "AI Team"
  | "Aptem"
  | "Coverage"
  | "LMS"
  | "Teams"
  | "Enrolment"
  | "Quality"
  | "Operation"
  | "Curriculum"
  | "Others"
  | "";

// The subcategories offered in the "Create inquiry" dropdown. Only categories
// that route to a real support team AND send that team an e-mail are picker-able,
// listed in the same order as the team sidebar. "LMS", "Others", "Aptem" and
// "Teams" are intentionally omitted from the picker but stay valid values the
// backend and chatbot may still produce, so existing tickets keep rendering.
export const SELECTABLE_TECHNICAL_SUBCATEGORIES: TechnicalSubcategory[] = [
  "Coverage",
  "AI Team",
  "Curriculum",
  "Enrolment",
  "Operation",
  "Quality",
];

// Display-only labels. The stored/internal values stay as-is (all routing, team
// assignment and webhooks depend on them); only what the user reads changes, so
// every surface (create form, dashboard column, sort menu) reads the team name
// shown in the sidebar.
const TECHNICAL_SUBCATEGORY_TEAM_LABELS: Record<string, string> = {
  Coverage: "Learning Plan Team",
  "AI Team": "Ai Team",
  Curriculum: "Curriculum Team",
  Enrolment: "Enrolment Team",
  Operation: "Operation Team",
  Quality: "Quality team",
};

export function formatTechnicalSubcategoryLabel(value: TechnicalSubcategory | string | null | undefined): string {
  const trimmed = (value || "").trim();
  return TECHNICAL_SUBCATEGORY_TEAM_LABELS[trimmed] ?? trimmed;
}
export type RequesterRole = "user" | "coach" | "tutor" | "employer";
export type RequesterSource = "kbc_users_data" | "lms_learners" | "microsoft_entra" | "support_portal_requester" | "";

export interface ChatMessage {
  id: string;
  clientMessageId?: string;
  sender: "bot" | "user" | "agent";
  source?: "message" | "history_event" | "intro";
  text: string;
  timestamp: string;
  attachments?: ChatAttachment[];
}

export interface EvidenceFile {
  name: string;
  size: number;
  mimeType?: string;
  previewUrl?: string;
  textContent?: string;
  file?: File;
}

export interface SubmittedForLearner {
  id: number;
  externalLearnerId?: string;
  fullName: string;
  email: string;
  notificationEmail?: string;
}

export interface CoverageSessionPlanItem {
  id: string;
  label: string;
  date: string;
  number: string;
  subject: string;
}

export interface Ticket {
  id: string;
  learnerName: string;
  email: string;
  requesterRole: RequesterRole;
  requesterSource: RequesterSource;
  canSubmitForLearner?: boolean;
  category: Category;
  technicalSubcategory: TechnicalSubcategory;
  subject: string;
  inquiry: string;
  aiTeamPersonName: string;
  aiTeamPersonEmail: string;
  coverageSessions: CoverageSessionPlanItem[];
  submittedForLearner: SubmittedForLearner | null;
  notifySubmittedForLearner: boolean;
  evidence: EvidenceFile[];
  status: TicketStatus;
  statusReason: string;
  assignedAgentId: number | null;
  assignedTeam: string;
  slaStatus: string;
  createdAt: string;
  chatState: TicketChatState;
  liveChatRequested: boolean;
  isQuickTicket: boolean;
  chatHistory: ChatMessage[];
}

export interface BookingSummary {
  dateLabel: string;
  timeLabel: string;
  reservationConfirmed: boolean;
  meetingJoinUrl: string | null;
  returnPath?: "/support/chat" | "/support/options";
}

interface PersistedSupportState {
  ticket?: Partial<Ticket>;
}

const defaultTicket: Ticket = {
  id: "",
  learnerName: "",
  email: "",
  requesterRole: "user",
  requesterSource: "",
  canSubmitForLearner: false,
  category: "",
  technicalSubcategory: "",
  subject: "",
  inquiry: "",
  aiTeamPersonName: "",
  aiTeamPersonEmail: "",
  coverageSessions: [],
  submittedForLearner: null,
  notifySubmittedForLearner: false,
  evidence: [],
  status: "Open",
  statusReason: "",
  assignedAgentId: null,
  assignedTeam: "Unassigned",
  slaStatus: "Pending Review",
  createdAt: "",
  chatState: "open",
  liveChatRequested: false,
  isQuickTicket: false,
  chatHistory: [],
};

const legacySupportStorageKey = "kbc-support-state-v1";
const supportStorageKey = "kbc-support-state-v2";

function normalizeCategory(value: unknown, fallback: Category = defaultTicket.category): Category {
  if (value === "Learning" || value === "Technical" || value === "Others" || value === "") {
    return value;
  }

  return fallback;
}

function normalizeTechnicalSubcategory(
  value: unknown,
  fallback: TechnicalSubcategory = defaultTicket.technicalSubcategory,
): TechnicalSubcategory {
  if (
    value === "Aptem"
    || value === "AI Team"
    || value === "Coverage"
    || value === "LMS"
    || value === "Teams"
    || value === "Enrolment"
    || value === "Quality"
    || value === "Operation"
    || value === "Curriculum"
    || value === "Others"
    || value === ""
  ) {
    return value;
  }

  return fallback;
}

function normalizeTicketStatus(value: unknown, fallback: TicketStatus = defaultTicket.status): TicketStatus {
  if (value === "Open" || value === "Pending" || value === "Closed") {
    return value;
  }

  return fallback;
}

function normalizeTicketChatState(value: unknown, fallback: TicketChatState = defaultTicket.chatState): TicketChatState {
  if (value === "open" || value === "closed") {
    return value;
  }

  return fallback;
}

function normalizeString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function normalizeNullableNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function normalizeRequesterRole(value: unknown, fallback: RequesterRole = defaultTicket.requesterRole): RequesterRole {
  if (typeof value !== "string") {
    return fallback;
  }

  const normalizedValue = value.trim().toLowerCase();
  if (normalizedValue === "user" || normalizedValue === "coach" || normalizedValue === "tutor" || normalizedValue === "employer") {
    return normalizedValue;
  }

  return fallback;
}

function normalizeRequesterSource(
  value: unknown,
  fallback: RequesterSource = defaultTicket.requesterSource,
): RequesterSource {
  if (typeof value !== "string") {
    return fallback;
  }

  const normalizedValue = value.trim().toLowerCase();
  if (
    normalizedValue === "kbc_users_data"
    || normalizedValue === "legacy_kbc_users_data"
  ) {
    return "kbc_users_data";
  }
  if (normalizedValue === "microsoft_entra") {
    return "microsoft_entra";
  }
  if (normalizedValue === "lms_learners") {
    return "lms_learners";
  }
  if (normalizedValue === "support_portal_requester") {
    return "support_portal_requester";
  }

  return fallback;
}

function normalizeSubmittedForLearner(value: unknown): SubmittedForLearner | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const learner = value as Partial<SubmittedForLearner>;
  const id = typeof learner.id === "number" && Number.isFinite(learner.id) ? learner.id : 0;
  const email = normalizeString(learner.email);
  const fullName = normalizeString(learner.fullName, email);

  if (!id || !email) {
    return null;
  }

  return {
    id,
    externalLearnerId: normalizeString(learner.externalLearnerId),
    fullName,
    email,
    notificationEmail: normalizeString(learner.notificationEmail),
  };
}

function normalizeCoverageSessionPlanItem(item: unknown, index: number): CoverageSessionPlanItem | null {
  if (!item || typeof item !== "object") {
    return null;
  }

  const payload = item as Partial<Record<keyof CoverageSessionPlanItem, unknown>>;
  const id = normalizeString(payload.id) || `session-${index + 1}`;
  const label = normalizeString(payload.label) || `Session ${index + 1}`;
  const date = normalizeString(payload.date);
  const number = normalizeString(payload.number);
  const subject = normalizeString(payload.subject);
  if (!id && !date && !number && !subject) {
    return null;
  }

  return { id, label, date, number, subject };
}

function normalizeCoverageSessionPlan(value: unknown): CoverageSessionPlanItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item, index) => {
    const normalizedItem = normalizeCoverageSessionPlanItem(item, index);
    return normalizedItem ? [normalizedItem] : [];
  });
}

function normalizeTicketState(ticket?: Partial<Ticket> | null): Ticket {
  const nextTicket = { ...defaultTicket, ...(ticket || {}) };

  return {
    ...nextTicket,
    requesterRole: normalizeRequesterRole(nextTicket.requesterRole),
    requesterSource: normalizeRequesterSource(nextTicket.requesterSource),
    canSubmitForLearner: Boolean(nextTicket.canSubmitForLearner),
    learnerName: normalizeString(nextTicket.learnerName),
    email: normalizeString(nextTicket.email),
    category: normalizeCategory(nextTicket.category),
    technicalSubcategory: normalizeTechnicalSubcategory(nextTicket.technicalSubcategory),
    subject: normalizeString(nextTicket.subject),
    inquiry: normalizeString(nextTicket.inquiry),
    aiTeamPersonName: normalizeString(nextTicket.aiTeamPersonName),
    aiTeamPersonEmail: normalizeString(nextTicket.aiTeamPersonEmail),
    coverageSessions: normalizeCoverageSessionPlan(nextTicket.coverageSessions),
    submittedForLearner: normalizeSubmittedForLearner(nextTicket.submittedForLearner),
    notifySubmittedForLearner: Boolean(nextTicket.notifySubmittedForLearner),
    evidence: Array.isArray(nextTicket.evidence) ? nextTicket.evidence : [],
    status: normalizeTicketStatus(nextTicket.status),
    statusReason: normalizeString(nextTicket.statusReason),
    assignedAgentId: normalizeNullableNumber(nextTicket.assignedAgentId),
    assignedTeam: normalizeString(nextTicket.assignedTeam, defaultTicket.assignedTeam),
    slaStatus: normalizeString(nextTicket.slaStatus, defaultTicket.slaStatus),
    createdAt: normalizeString(nextTicket.createdAt),
    chatState: normalizeTicketChatState(nextTicket.chatState),
    liveChatRequested: Boolean(nextTicket.liveChatRequested),
    isQuickTicket: Boolean(nextTicket.isQuickTicket),
    chatHistory: Array.isArray(nextTicket.chatHistory) ? nextTicket.chatHistory : [],
  };
}

function buildPersistedTicket(ticket: Ticket): Partial<Ticket> | null {
  const hasDraftDetails = Boolean(
    ticket.email
    || ticket.learnerName
    || ticket.category
    || ticket.technicalSubcategory
    || ticket.subject
    || ticket.inquiry
    || ticket.submittedForLearner,
  );

  if (!ticket.id && !hasDraftDetails) {
    return null;
  }

  return {
    id: ticket.id,
    learnerName: ticket.learnerName,
    email: ticket.email,
    requesterRole: ticket.requesterRole,
    requesterSource: ticket.requesterSource,
    canSubmitForLearner: ticket.canSubmitForLearner,
    category: ticket.category,
    technicalSubcategory: ticket.technicalSubcategory,
    subject: ticket.subject,
    inquiry: ticket.inquiry,
    aiTeamPersonName: ticket.aiTeamPersonName,
    aiTeamPersonEmail: ticket.aiTeamPersonEmail,
    coverageSessions: ticket.coverageSessions,
    submittedForLearner: ticket.submittedForLearner,
    notifySubmittedForLearner: ticket.notifySubmittedForLearner,
    status: ticket.status,
    statusReason: ticket.statusReason,
    assignedAgentId: ticket.assignedAgentId,
    assignedTeam: ticket.assignedTeam,
    slaStatus: ticket.slaStatus,
    createdAt: ticket.createdAt,
    chatState: ticket.chatState,
    liveChatRequested: ticket.liveChatRequested,
    isQuickTicket: ticket.isQuickTicket,
  };
}

function readPersistedSupportState() {
  if (typeof window === "undefined") {
    return {
      ticket: defaultTicket,
      bookingSummary: null as BookingSummary | null,
    };
  }

  try {
    const rawValue = window.localStorage.getItem(supportStorageKey)
      || window.localStorage.getItem(legacySupportStorageKey);
    if (!rawValue) {
      return {
        ticket: defaultTicket,
        bookingSummary: null as BookingSummary | null,
      };
    }

    const parsedValue = JSON.parse(rawValue) as PersistedSupportState;

    return {
      ticket: normalizeTicketState(parsedValue.ticket),
      bookingSummary: null as BookingSummary | null,
    };
  } catch {
    return {
      ticket: defaultTicket,
      bookingSummary: null as BookingSummary | null,
    };
  }
}

export const SupportProvider = ({ children }: { children: ReactNode }) => {
  const persistedState = readPersistedSupportState();
  const [ticket, setTicketState] = useState<Ticket>(persistedState.ticket);
  const [bookingSummary, setBookingSummary] = useState<BookingSummary | null>(persistedState.bookingSummary);
  const setTicket = (nextTicket: Ticket) => setTicketState(normalizeTicketState(nextTicket));
  const updateTicket = (patch: Partial<Ticket>) =>
    setTicketState((currentTicket) => normalizeTicketState({ ...currentTicket, ...patch }));
  const clearBookingSummary = () => setBookingSummary(null);
  const startNewTicket = () => {
    setTicketState(({ learnerName, email, requesterRole, requesterSource, canSubmitForLearner }) => ({
      ...defaultTicket,
      learnerName,
      email,
      requesterRole,
      requesterSource,
      canSubmitForLearner,
    }));
    clearBookingSummary();
  };
  const resetTicket = () => {
    setTicketState(defaultTicket);
    clearBookingSummary();
  };

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const persistedTicket = buildPersistedTicket(ticket);

    window.localStorage.removeItem(legacySupportStorageKey);

    if (!persistedTicket) {
      window.localStorage.removeItem(supportStorageKey);
      return;
    }

    window.localStorage.setItem(
      supportStorageKey,
      JSON.stringify({
        ticket: persistedTicket,
      } satisfies PersistedSupportState),
    );
  }, [ticket]);

  return (
    <SupportContext.Provider
      value={{ ticket, bookingSummary, setTicket, updateTicket, setBookingSummary, clearBookingSummary, startNewTicket, resetTicket }}
    >
      {children}
    </SupportContext.Provider>
  );
};
