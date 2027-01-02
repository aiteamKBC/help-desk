import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Archive,
  Bot,
  AlertOctagon,
  ArrowLeft,
  ArrowRightLeft,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Hash,
  Headphones,
  GripHorizontal,
  Image as ImageIcon,
  ImagePlus,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Mail,
  MessageSquareText,
  Paperclip,
  Phone,
  RefreshCw,
  Search,
  Save,
  SendHorizontal,
  Settings2,
  Ticket as TicketIcon,
  Trash2,
  Undo2,
  UserRound,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SupportLayout } from "@/components/support/SupportLayout";
import { StatusBadge } from "@/components/support/StatusBadge";
import { TicketStatusEditor } from "@/components/support/TicketStatusEditor";
import { ResolutionReviewDialog } from "@/components/support/ResolutionReviewDialog";
import { TicketClosureDetailsDialog } from "@/components/support/TicketClosureDetailsDialog";
import { getClosureEmailStatus } from "@/lib/closureEmail";
import { CloseTicketDialog, type ClosureNotificationInput } from "@/components/support/CloseTicketDialog";
import { closureEvidenceRequirement, meetsClosureEvidenceRequirement } from "@/lib/closureEvidence";
import {
  clearAdminSession,
  fetchVerifiedAdminSession,
  getAdminSession,
  isSameAdminIdentity,
  isSameAdminSession,
  setAdminSession,
  setAdminSessionOnWindow,
  type AdminSession,
} from "@/lib/adminSession";
import {
  fetchCoverageCoachEmail,
  fetchCoverageOptions,
  fetchCoverageTutorAvailability,
  fetchCoverageTutorEmail,
  parseCoverageInquiry,
  type CoverageTutorAvailabilityItem,
  type CoverageTutorAvailabilityStatus,
} from "@/lib/coverageSupport";
import { buildCsrfHeaders } from "@/lib/csrf";
import {
  buildChatRequestBody,
  createPendingChatAttachment,
  getChatAttachmentOpenUrl,
  getChatAttachmentPreviewKind,
  revokeChatAttachmentPreviewUrl,
  revokeChatAttachmentPreviewUrls,
  supportChatAttachmentAccept,
  type ChatAttachment,
} from "@/lib/supportChat";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface AdminAgent {
  id: number;
  username: string;
  fullName: string;
  email: string | null;
  accountScope?: string;
  role: string;
  isActive?: boolean;
  sessionActive?: boolean;
  consoleStatus?: string;
  selectedConsoleStatus?: string;
  legacySupportAccess?: boolean;
  legacyOperationsAccess?: boolean;
  legacyAdminAccess?: boolean;
  entraDirectoryAdmin?: boolean;
  teamAccess?: TeamAccessInfo[];
  teamAccessKeys?: string[];
}

interface PendingTransferRequest {
  fromAgentId: number;
  fromAgentName: string;
  fromAgentUsername: string;
  toAgentId: number;
  toAgentName: string;
  toAgentUsername: string;
  reason: string;
  requestedAt: string;
}

interface PendingEscalationNotification {
  fromAgentId: number;
  fromAgentName: string;
  fromAgentUsername: string;
  toAgentId: number;
  toAgentName: string;
  toAgentUsername: string;
  note: string;
  ticketId: string;
  requestedAt: string;
}

interface PendingTeamsCallNotification {
  toAgentId: number;
  toAgentName: string;
  toAgentUsername: string;
  requesterName: string;
  requesterEmail: string;
  requesterRole: string;
  note: string;
  targetLabel: string;
  ticketId: string;
  requestedAt: string;
}

interface PendingSupportQueueNotification {
  ticketId: string;
  requesterName: string;
  requesterEmail: string;
  requesterRole: string;
  queue: string;
  reason: string;
  createdAt: string;
}

interface AiTeamRequest {
  personName: string;
  personEmail: string;
}

interface PendingCoverageTicketNotification {
  ticketId: string;
  requesterName: string;
  requesterEmail: string;
  requesterRole: string;
  createdAt: string;
}

interface PendingLearningPlanTransferNotification {
  ticketId: string;
  requesterName: string;
  requesterEmail: string;
  requesterRole: string;
  fromTeam: string;
  toTeam: string;
  transferredAt: string;
  transferredById: number | null;
  transferredByName: string;
  transferredByUsername: string;
  assignedAgentId: number | null;
  assignedAgentName: string;
  assignedAgentUsername: string;
  note: string;
}

interface LatestEscalationClosure {
  fromAgentId: number;
  fromAgentName: string;
  fromAgentUsername: string;
  toAgentId: number;
  toAgentName: string;
  toAgentUsername: string;
  closedById: number;
  closedByName: string;
  closedByUsername: string;
  note: string;
  ticketId: string;
  requestedAt: string;
  closedAt: string;
  closedStatusReason: string;
  requesterAcknowledged: boolean;
}

interface LatestTransferDecision {
  status: "accepted" | "rejected";
  fromAgentId: number;
  fromAgentName: string;
  fromAgentUsername: string;
  toAgentId: number;
  toAgentName: string;
  toAgentUsername: string;
  reason: string;
  requestedAt: string;
  decidedAt: string;
  decidedById: number;
  decidedByName: string;
  decidedByUsername: string;
  requesterAcknowledged: boolean;
}

interface LatestCoverageTutorResponse {
  outcome: "accepted" | "rejected";
  toAgentId: number;
  toAgentName: string;
  toAgentUsername: string;
  ticketId: string;
  tutor: string;
  tutorEmail: string;
  cardId: string;
  relatedTutorChoiceCardId: string;
  requestedAt: string | null;
  respondedAt: string;
  sessionDetails: string;
  replyText: string;
  sessionStartAt: string | null;
  sessionEndAt: string | null;
  requesterAcknowledged: boolean;
}

interface TicketState {
  ticketType: string;
  workflowStage: string;
  queueScope: string;
  dashboardBucket: string;
  canShowConversation: boolean;
  canReceiveChat: boolean;
  resolutionReason: string;
}

interface SubmittedForLearnerSummary {
  id: number;
  externalLearnerId?: string;
  fullName: string;
  email: string;
  notificationEmail?: string;
  notifyByEmail?: boolean;
}

interface ResolutionReview {
  id: string;
  state: "pending" | "returned";
  reviewerId: number;
  reviewerName: string;
  fixedByName: string;
  fixedAt: string;
  note: string;
  attachmentIds: number[];
  returnReason?: string;
}

interface ResolutionReviewQueueItem {
  ticketId: string;
  subject: string;
  reviewId: string;
}

interface TicketSummary {
  id: string;
  learnerName: string;
  requesterName?: string;
  email: string;
  learnerPhone: string;
  requesterRole: string;
  requesterSource?: string;
  priority: string;
  category: string;
  technicalSubcategory: string;
  subject?: string;
  aiTeamRequest?: AiTeamRequest | null;
  aiTeamPersonName?: string;
  aiTeamPersonEmail?: string;
  submittedForLearner?: SubmittedForLearnerSummary | null;
  notifySubmittedForLearner?: boolean;
  inquiryPreview: string;
  status: "Open" | "Pending" | "Closed";
  isReopened?: boolean;
  statusReason: string;
  canRequestResolutionReview?: boolean;
  resolutionReview?: ResolutionReview | null;
  hasResolutionEvidence?: boolean;
  hasResolutionEmail?: boolean;
  progressImageCount?: number;
  hasInternalNote?: boolean;
  ticketState?: TicketState;
  isQuickTicket?: boolean;
  hasBooking?: boolean;
  assignedAgentId: number | null;
  assignedAgentName: string;
  assignedAgentUsername: string;
  assignedAgentEmail?: string;
  assignedAt?: string | null;
  resolvedBy?: { id?: number; name?: string; username?: string; email?: string; resolvedAt?: string };
  assignedTeam: string;
  chatId: string;
  chatIsActive: boolean;
  liveChatRequested: boolean;
  liveChatRequestedAt: string | null;
  queueAssignedAt: string | null;
  chatDurationMinutes: number;
  chatState: string;
  lastMessageAt: string | null;
  pendingTransferRequest?: PendingTransferRequest | null;
  pendingEscalationNotification?: PendingEscalationNotification | null;
  pendingTeamsCallNotification?: PendingTeamsCallNotification | null;
  pendingSupportQueueNotification?: PendingSupportQueueNotification | null;
  pendingCoverageTicketNotification?: PendingCoverageTicketNotification | null;
  pendingLearningPlanTransferNotification?: PendingLearningPlanTransferNotification | null;
  teamsCallRequested?: boolean;
  latestEscalationClosure?: LatestEscalationClosure | null;
  latestTransferDecision?: LatestTransferDecision | null;
  latestCoverageTutorResponse?: LatestCoverageTutorResponse | null;
  documentation?: AdminDocumentation | null;
  slaStatus: "Pending Review" | "On Track" | "Breached";
  slaAttentionRequired?: boolean;
  slaAttentionReason?: string | null;
  slaPolicyKey?: string | null;
  slaStartedAt?: string | null;
  slaDueAt?: string | null;
  slaBreachedAt?: string | null;
  slaResolvedAt?: string | null;
  slaOutcomeStatus?: string | null;
  evidenceCount: number;
  isArchived?: boolean;
  archivedAt?: string | null;
  scheduledDeletionAt?: string | null;
  archivedById?: number | null;
  archivedByName?: string;
  archivedByUsername?: string;
  createdAt: string;
  updatedAt: string;
}

interface TicketDetail extends TicketSummary {
  inquiry: string;
  closedAt: string | null;
  documentation: AdminDocumentation;
}

interface ChatHistoryItem {
  id: string | number;
  clientMessageId?: string;
  role: string;
  source?: "message" | "history_event" | "intro";
  senderLabel: string;
  text: string;
  createdAt: string;
  attachments?: ChatAttachment[];
}

interface AttachmentItem {
  id: number;
  name: string;
  mimeType: string | null;
  size: number;
  storageUrl: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

interface AttachmentPreviewItem {
  id: string | number;
  name: string;
  mimeType: string | null;
  size: number;
  source: string;
}

interface HistoryItem {
  id: number;
  eventType: string;
  actorType: string;
  actorLabel: string | null;
  payload: Record<string, unknown>;
  createdAt: string;
}

interface AdminNotificationLogItem extends HistoryItem {
  ticketId: string;
  chatId: string;
  learnerName: string;
  requesterName?: string;
  email: string;
  requesterRole: string;
  requesterSource?: string;
  status: "Open" | "Pending" | "Closed";
  statusReason: string;
  isCurrent: boolean;
}

interface SessionRequestItem {
  id: number;
  requestedDate: string;
  requestedTime: string;
  status: string;
  createdBy: string;
  notes: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

interface DocumentationImage {
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
}

interface CoverageCardAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl?: string;
  storageUrl?: string;
  storageKey?: string;
  attachmentId?: number | null;
  objectUrl?: string;
  file?: File;
  uploadProgress?: number;
  uploadStatus?: "pending" | "uploading" | "uploaded" | "failed";
  uploadError?: string;
}

interface CoverageSessionAttachmentGroup {
  id: string;
  label: string;
  date: string;
  number: string;
  subject: string;
  attachments: CoverageCardAttachment[];
}

type CoverageWorkflowCardType = "tutor_choice" | "tutor_reply" | "note";
type CoverageTutorRequestStatus = "draft" | "requested" | "accepted" | "refused";
type CoverageTutorEmailDeliveryStatus = "" | "pending" | "sent" | "failed";
type CoverageTutorReplyOutcome = "" | "accepted" | "refused";
type CoveragePresentationUploadSource = "coverage_tutor_request" | "coverage_tutor_follow_up";

interface CoverageWorkflowCard {
  id: string;
  type: CoverageWorkflowCardType;
  title: string;
  note: string;
  tutor: string;
  tutorEmail: string;
  coach: string;
  coachEmail: string;
  sessionDetails: string;
  replyText: string;
  requestStatus: CoverageTutorRequestStatus;
  replyOutcome: CoverageTutorReplyOutcome;
  locked: boolean;
  createdAt: string;
  updatedAt: string;
  createdByAgentId?: number | null;
  createdByAgentName?: string;
  createdByAgentUsername?: string;
  updatedByAgentId?: number | null;
  updatedByAgentName?: string;
  updatedByAgentUsername?: string;
  submittedAt: string;
  respondedAt: string;
  relatedTutorChoiceCardId: string;
  requestSubmittedByAgentId?: number | null;
  requestSubmittedByAgentName?: string;
  requestSubmittedByAgentUsername?: string;
  responseToken?: string;
  emailDeliveryStatus?: CoverageTutorEmailDeliveryStatus;
  emailDeliveryUpdatedAt?: string;
  emailDeliveryMessageId?: string;
  emailDeliveryThreadId?: string;
  emailDeliveryError?: string;
  emailDeliveryRetryCount?: number;
  sessionStartAt?: string;
  sessionEndAt?: string;
  confirmedAt?: string;
  confirmedByAgentId?: number | null;
  confirmedByAgentName?: string;
  confirmedByAgentUsername?: string;
  presentationFiles: CoverageCardAttachment[];
  selectedSessionIds: string[];
  sessionFiles: CoverageSessionAttachmentGroup[];
}

interface DocumentationWorkflowCard {
  id: string;
  inquiry: string;
  symptoms: string;
  errors: string;
  steps: string;
  resources: string;
  attachments: CoverageCardAttachment[];
  locked: boolean;
  createdAt: string;
  updatedAt: string;
  createdByAgentId?: number | null;
  createdByAgentName?: string;
  createdByAgentUsername?: string;
  updatedByAgentId?: number | null;
  updatedByAgentName?: string;
  updatedByAgentUsername?: string;
}

interface AdminDocumentation {
  inquiry: string;
  symptoms: string;
  errors: string;
  steps: string;
  resources: string;
  chatId: string;
  ticketId: string;
  ticketStatus?: string;
  statusReason?: string;
  issuesAddressed?: string;
  escalationAgentId?: number | null;
  escalationAgentName?: string;
  escalationNote?: string;
  coverageNotes: string;
  coverageCards: CoverageWorkflowCard[];
  documentationCards: DocumentationWorkflowCard[];
  errorImages: DocumentationImage[];
}

interface AiConsoleMessage {
  id: string;
  role: "assistant" | "user" | "system";
  text: string;
  createdAt: string;
}

interface TicketDetailResponse {
  ticket: TicketDetail;
  chatHistory: ChatHistoryItem[];
  attachments: AttachmentItem[];
  history: HistoryItem[];
  sessionRequests: SessionRequestItem[];
}

type PendingTeamTransfer = {
  ticket: Pick<
    TicketSummary,
    "id" | "assignedTeam" | "isArchived" | "requesterName" | "learnerName" | "email" | "category" | "technicalSubcategory"
  >;
  nextAssignedTeam: string;
};

interface ListResponse {
  message?: string;
  tickets?: TicketSummary[];
  dismissedNotificationKeys?: string[];
  pagination?: TicketListPagination;
  accounts?: AdminAgent[];
  agents?: AdminAgent[];
  account?: AdminAgent;
  agent?: AdminAgent;
}

interface EntraAgentSearchResult {
  entraId: string;
  displayName: string;
  email: string;
  username: string;
  alreadyAdded?: boolean;
  existingAccountId?: number | null;
}

interface EntraAgentSearchResponse {
  message?: string;
  results?: EntraAgentSearchResult[];
}

interface TicketListPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  isPaginated: boolean;
}

interface DashboardTicketSectionMetrics {
  coverage: number;
  learningPlanOther: number;
}

interface DashboardTicketMetrics {
  total: number;
  open: number;
  pending: number;
  escalation: number;
  closed: number;
  slaBreached: number;
  coverage: number;
  quickResolution: number;
  booking: number;
  sections: DashboardTicketSectionMetrics;
}

interface DashboardMetricsResponse {
  message?: string;
  metrics?: DashboardTicketMetrics;
}

interface TeamListResponse {
  message?: string;
  teams?: AdminTeam[];
}

interface TeamMutationResponse {
  message?: string;
  team?: AdminTeam;
}

interface DetailResponse extends TicketDetailResponse {
  message?: string;
  dismissedNotificationKeys?: string[];
}

interface PermanentDeleteResponse {
  ok?: boolean;
  ticketId?: string;
  message?: string;
}

interface MigrationStatusResponse {
  adminAiWebhookConfigured?: boolean;
  chatbotWebhookConfigured?: boolean;
  nativeAssistantConfigured?: boolean;
}

interface NotificationLogResponse {
  message?: string;
  notifications?: AdminNotificationLogItem[];
  resolutionReviewQueue?: ResolutionReviewQueueItem[];
}

interface AdminSessionHeartbeatResponse {
  admin?: AdminSession;
  ok?: boolean;
  sessionActive?: boolean;
  sessionReplaced?: boolean;
  message?: string;
}

interface AdminAiMessageResponse {
  message?: string;
  ok?: boolean;
  reply?: string;
  webhookConfigured?: boolean;
  webhookDelivered?: boolean;
}

type AssignedAgentAccent = {
  badgeClassName: string;
  dotClassName: string;
  stripeClassName: string;
};

const statuses: TicketSummary["status"][] = ["Open", "Pending", "Closed"];
const slaStatuses: TicketSummary["slaStatus"][] = ["Pending Review", "On Track", "Breached"];
const autoManagedSlaStatuses = new Set<TicketSummary["status"]>(["Open", "Pending", "Closed"]);
const adminConsoleStatuses = ["Available", "Busy", "Off"] as const;
const adminSelectableConsoleStatuses = ["Available", "Off"] as const;
const consolePollIntervalMs = 2500;
const dashboardTicketPollIntervalMs = 10000;
const dashboardAgentPollIntervalMs = 15000;
const defaultDashboardPageSize = 50;
const maximumVisibleDesktopTicketNotifications = 3;
const activeAdminDesktopNotifications: Notification[] = [];
const documentationWorkflowStatuses = ["Closed", "Pending"] as const;
const defaultPendingDocumentationStatusReason = "Awaiting resolution";
const emptyTicketSummaryList: TicketSummary[] = [];
const supportDeskAssignedTeam = "Support Desk";
const learningPlanAssignedTeam = "Learning Plan Team";
const managementTeamTabPrefix = "team:";
const teamDashboardViewPrefix = "team:";

function isBrowserTabHidden() {
  return typeof document !== "undefined" && document.hidden;
}

function trackAdminDesktopNotification(notification: Notification) {
  activeAdminDesktopNotifications.push(notification);

  const removeNotification = () => {
    const notificationIndex = activeAdminDesktopNotifications.indexOf(notification);
    if (notificationIndex >= 0) {
      activeAdminDesktopNotifications.splice(notificationIndex, 1);
    }
  };

  notification.addEventListener("close", removeNotification, { once: true });
  notification.addEventListener("error", removeNotification, { once: true });

  while (activeAdminDesktopNotifications.length > maximumVisibleDesktopTicketNotifications) {
    activeAdminDesktopNotifications.shift()?.close();
  }
}

type TeamAccessInfo = {
  key: string;
  name?: string;
  assignedTeam?: string;
  label?: string;
  canReceiveTickets?: boolean;
};

type AdminTeam = {
  id?: number | null;
  key?: string | null;
  name?: string | null;
  assignedTeam?: string | null;
  label?: string | null;
  description?: string | null;
  receiverAccessMetadataKey?: string | null;
  receiverErrorTicketLabel?: string | null;
  isActive?: boolean;
};

type LegacyTeamReceiverAccessKey = "legacySupportAccess" | "legacyOperationsAccess";

type TeamRoutingPolicy = {
  key: string;
  assignedTeam: string;
  label: string;
  description: string;
  receiverAccessKey?: LegacyTeamReceiverAccessKey;
  receiverAccessMetadataKey?: string;
};

type TeamAccessCarrier = Pick<
  AdminSession,
  "role" | "legacySupportAccess" | "legacyOperationsAccess" | "teamAccess" | "teamAccessKeys"
> | Pick<
  AdminAgent,
  "role" | "legacySupportAccess" | "legacyOperationsAccess" | "teamAccess" | "teamAccessKeys"
>;

const defaultTeamRoutingPolicies: TeamRoutingPolicy[] = [
  {
    key: "support",
    assignedTeam: supportDeskAssignedTeam,
    label: supportDeskAssignedTeam,
    description: "Return this ticket to the support desk queue.",
    receiverAccessKey: "legacySupportAccess",
  },
  {
    key: "operations",
    assignedTeam: learningPlanAssignedTeam,
    label: learningPlanAssignedTeam,
    description: "Route this ticket to the learning plan team queue.",
    receiverAccessKey: "legacyOperationsAccess",
  },
];
const supportTeamRoutingPolicy = defaultTeamRoutingPolicies[0];
const learningPlanTeamRoutingPolicy = defaultTeamRoutingPolicies[1];
let activeTeamRoutingPolicies: TeamRoutingPolicy[] = defaultTeamRoutingPolicies;

function normalizeTeamPolicyKey(value: string | null | undefined) {
  return (value || "").trim().toLowerCase();
}

function normalizeTeamPolicyText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function getActiveTeamRoutingPolicies() {
  return activeTeamRoutingPolicies.length ? activeTeamRoutingPolicies : defaultTeamRoutingPolicies;
}

function setActiveTeamRoutingPolicies(policies: TeamRoutingPolicy[]) {
  activeTeamRoutingPolicies = policies.length ? policies : defaultTeamRoutingPolicies;
}

function getDefaultTeamRoutingPolicyByKey(key: string) {
  const normalizedKey = normalizeTeamPolicyKey(key);
  return defaultTeamRoutingPolicies.find((policy) => policy.key === normalizedKey);
}

function getSupportTeamRoutingPolicy() {
  return getActiveTeamRoutingPolicies().find((policy) => policy.key === supportTeamRoutingPolicy.key) || supportTeamRoutingPolicy;
}

function getLearningPlanTeamRoutingPolicy() {
  return getActiveTeamRoutingPolicies().find((policy) => policy.key === learningPlanTeamRoutingPolicy.key) || learningPlanTeamRoutingPolicy;
}

function getLegacyReceiverAccessKey(teamKey: string): LegacyTeamReceiverAccessKey | undefined {
  if (teamKey === supportTeamRoutingPolicy.key) {
    return "legacySupportAccess";
  }
  if (teamKey === learningPlanTeamRoutingPolicy.key) {
    return "legacyOperationsAccess";
  }
  return undefined;
}

function isBuiltInTeamPolicy(policy: Pick<TeamRoutingPolicy, "key"> | null | undefined) {
  return policy?.key === supportTeamRoutingPolicy.key || policy?.key === learningPlanTeamRoutingPolicy.key;
}

function buildTeamRoutingPoliciesFromTeams(teams: AdminTeam[] | null | undefined): TeamRoutingPolicy[] {
  if (!Array.isArray(teams) || teams.length === 0) {
    return defaultTeamRoutingPolicies;
  }

  const policiesByKey = new Map<string, TeamRoutingPolicy>(
    defaultTeamRoutingPolicies.map((policy) => [policy.key, policy]),
  );

  for (const team of teams) {
    if (team?.isActive === false) {
      continue;
    }

    const key = normalizeTeamPolicyKey(team?.key || "");
    const assignedTeam = normalizeTeamPolicyText(team?.assignedTeam || team?.name || team?.label);
    if (!key || !assignedTeam) {
      continue;
    }

    const defaultPolicy = getDefaultTeamRoutingPolicyByKey(key);
    const label = normalizeTeamPolicyText(team?.label) || assignedTeam;
    policiesByKey.set(key, {
      key,
      assignedTeam,
      label,
      description: normalizeTeamPolicyText(team?.description)
        || defaultPolicy?.description
        || `Route this ticket to the ${label} queue.`,
      receiverAccessKey: getLegacyReceiverAccessKey(key),
      receiverAccessMetadataKey: normalizeTeamPolicyText(team?.receiverAccessMetadataKey) || undefined,
    });
  }

  return [...policiesByKey.values()];
}

function buildTeamRoutingPolicyFromTeam(team: AdminTeam | null | undefined) {
  const teamKey = normalizeTeamPolicyKey(team?.key || "");
  if (!teamKey) {
    return null;
  }

  return buildTeamRoutingPoliciesFromTeams([team]).find((policy) => policy.key === teamKey) || null;
}

function getDashboardTeamTransferOptions(policies: TeamRoutingPolicy[]) {
  return policies.map((policy) => ({
    value: policy.assignedTeam,
    label: policy.label,
    description: policy.description,
  }));
}

function buildManagementTeamTabValue(teamKey: string): ManagementAccessTab {
  return `${managementTeamTabPrefix}${normalizeTeamPolicyKey(teamKey)}` as ManagementAccessTab;
}

function getManagementTeamKeyFromTab(tab: ManagementAccessTab) {
  return tab.startsWith(managementTeamTabPrefix)
    ? normalizeTeamPolicyKey(tab.slice(managementTeamTabPrefix.length))
    : "";
}

function buildTeamDashboardView(teamKey: string): AdminView {
  return `${teamDashboardViewPrefix}${normalizeTeamPolicyKey(teamKey)}` as AdminView;
}

function isTeamDashboardView(view: AdminView) {
  return view.startsWith(teamDashboardViewPrefix);
}

function getTeamKeyFromDashboardView(view: AdminView) {
  return isTeamDashboardView(view)
    ? normalizeTeamPolicyKey(view.slice(teamDashboardViewPrefix.length))
    : "";
}

function getPreloadedTeamAccessKeys(
  account: Pick<TeamAccessCarrier, "teamAccess" | "teamAccessKeys"> | null | undefined,
) {
  if (!account) {
    return [];
  }

  const teamKeys = new Set<string>();
  for (const key of account.teamAccessKeys || []) {
    const normalizedKey = normalizeTeamPolicyKey(key);
    if (normalizedKey) {
      teamKeys.add(normalizedKey);
    }
  }

  for (const teamAccess of account.teamAccess || []) {
    const normalizedKey = normalizeTeamPolicyKey(teamAccess.key);
    if (normalizedKey && teamAccess.canReceiveTickets !== false) {
      teamKeys.add(normalizedKey);
    }
  }

  return [...teamKeys];
}

function hasPreloadedTeamAccess(
  account: Pick<TeamAccessCarrier, "teamAccess" | "teamAccessKeys"> | null | undefined,
  teamKey: string,
) {
  const normalizedTeamKey = normalizeTeamPolicyKey(teamKey);
  if (!account || !normalizedTeamKey) {
    return false;
  }

  return getPreloadedTeamAccessKeys(account).includes(normalizedTeamKey);
}

type TeamAccessFields = Pick<AdminAgent, "legacySupportAccess" | "legacyOperationsAccess" | "teamAccess" | "teamAccessKeys">;

function pickTeamAccessFields(agent: AdminAgent): TeamAccessFields {
  return {
    legacySupportAccess: agent.legacySupportAccess,
    legacyOperationsAccess: agent.legacyOperationsAccess,
    teamAccess: agent.teamAccess,
    teamAccessKeys: agent.teamAccessKeys,
  };
}

// The access state the server will return after a successful toggle, so the
// switch can reflect the click immediately (canReceiveTeamTickets reads both
// the legacy receiver flag and the preloaded team keys).
function withOptimisticTeamAccess(agent: AdminAgent, policy: TeamRoutingPolicy, enabled: boolean): AdminAgent {
  const normalizedKey = normalizeTeamPolicyKey(policy.key);
  const nextAgent: AdminAgent = { ...agent };
  if (policy.receiverAccessKey) {
    nextAgent[policy.receiverAccessKey] = enabled;
  }
  if (!enabled && normalizedKey) {
    nextAgent.teamAccessKeys = (agent.teamAccessKeys || []).filter((key) => normalizeTeamPolicyKey(key) !== normalizedKey);
    nextAgent.teamAccess = (agent.teamAccess || []).filter((item) => normalizeTeamPolicyKey(item.key) !== normalizedKey);
  } else if (enabled && normalizedKey && !policy.receiverAccessKey) {
    nextAgent.teamAccessKeys = [...(agent.teamAccessKeys || []), policy.key];
  }
  return nextAgent;
}

function hasAnyPreloadedTeamAccess(account?: Pick<TeamAccessCarrier, "teamAccess" | "teamAccessKeys"> | null) {
  return getPreloadedTeamAccessKeys(account).length > 0;
}

const documentationStatusReasons = {
  Closed: ["Closed due to inactivity", "Closed via Chatbot", "Closed by Requester", "Closed via Agent"],
  Pending: [defaultPendingDocumentationStatusReason, "Awaiting support meeting", "Escalation", "Quick Ticket"],
} as const;
const adminDashboardAccessRoles = new Set<string>(["agent", "admin", "superadmin"]);
const userManagementRoles = new Set<string>(["admin", "superadmin"]);
const ticketAssignmentRoles = new Set<string>(["admin", "superadmin"]);
type AdminConsoleStatus = (typeof adminConsoleStatuses)[number];
type AdminSelectableConsoleStatus = (typeof adminSelectableConsoleStatuses)[number];
type DocumentationWorkflowStatus = (typeof documentationWorkflowStatuses)[number];
type DocumentationIssuesAddressed = "yes" | "no" | "";
type DashboardTicketFilter = "all" | "open" | "pending" | "closed" | "slaBreached" | "quickResolution" | "booking" | "escalation" | "coverage";
type AdminTicketDashboardFilterParam = DashboardTicketFilter | "learningPlanOther";
type DashboardSortOrder = "newest" | "oldest" | "priorityDesc" | "priorityAsc";
type DashboardAssignedFilter = "all" | "me" | "unassigned" | `agent:${number}`;
type DashboardDatePreset =
  | "all"
  | "lastHour"
  | "last24Hours"
  | "today"
  | "last7Days"
  | "last30Days"
  | "last3Months";
type DashboardDateFilter = DashboardDatePreset | "custom";
type DashboardTimeUnit = "hours" | "days" | "weeks" | "months";
type DashboardCustomRange = { amount: number; unit: DashboardTimeUnit };
const DASHBOARD_DATE_DEFAULT_CUSTOM_RANGE: DashboardCustomRange = { amount: 3, unit: "days" };
// Quick-range presets shown as chips in the creative time filter.
const DASHBOARD_DATE_PRESETS: { value: DashboardDatePreset; label: string }[] = [
  { value: "all", label: "All Time" },
  { value: "lastHour", label: "Last Hour" },
  { value: "last24Hours", label: "Last 24 Hours" },
  { value: "today", label: "Today" },
  { value: "last7Days", label: "Last 7 Days" },
  { value: "last30Days", label: "Last 30 Days" },
  { value: "last3Months", label: "Last 3 Months" },
];
const DASHBOARD_TIME_UNITS: { value: DashboardTimeUnit; label: string }[] = [
  { value: "hours", label: "Hours" },
  { value: "days", label: "Days" },
  { value: "weeks", label: "Weeks" },
  { value: "months", label: "Months" },
];
const DASHBOARD_TIME_UNIT_SINGULAR: Record<DashboardTimeUnit, string> = {
  hours: "Hour",
  days: "Day",
  weeks: "Week",
  months: "Month",
};
function clampDashboardCustomAmount(amount: number): number {
  if (!Number.isFinite(amount)) {
    return 1;
  }
  return Math.min(Math.max(Math.floor(amount), 1), 999);
}
function formatDashboardCustomRangeLabel(range: DashboardCustomRange): string {
  const amount = clampDashboardCustomAmount(range.amount);
  const unitLabel = DASHBOARD_TIME_UNIT_SINGULAR[range.unit];
  return `Last ${amount} ${unitLabel}${amount === 1 ? "" : "s"}`;
}
function getDashboardDateFilterLabel(filter: DashboardDateFilter, customRange: DashboardCustomRange): string {
  if (filter === "custom") {
    return formatDashboardCustomRangeLabel(customRange);
  }
  return DASHBOARD_DATE_PRESETS.find((preset) => preset.value === filter)?.label || "All Time";
}
type DashboardArchiveScope = "active" | "archived";
type DashboardStatusFilterParam = "Open" | "Pending" | "Closed";

// Clicking a ticket-table column header SORTS the loaded rows by that column
// (it never hides rows). Maps the header label shown in the table to a sort key.
type DashboardColumnSortKey =
  | "ticket"
  | "chatId"
  | "requester"
  | "category"
  | "status"
  | "statusReason"
  | "assignedAgent"
  | "created"
  | "sla";
const DASHBOARD_COLUMN_SORT_KEYS: Record<string, DashboardColumnSortKey> = {
  "Chat ID": "chatId",
  "Category": "category",
  "Status": "status",
  "Status Reason": "statusReason",
  "Assigned Agent": "assignedAgent",
  "Created": "created",
  "SLA": "sla",
};
// Status is ordered Open -> Pending -> Closed, and SLA most-urgent first, so an
// ascending sort surfaces the rows an admin most likely wants on top.
const DASHBOARD_STATUS_SORT_ORDER: Record<string, number> = { Open: 0, Pending: 1, Closed: 2 };
const DASHBOARD_SLA_SORT_ORDER: Record<string, number> = { Breached: 0, "Pending Review": 1, "On Track": 2 };

type DashboardColumnSortState = { key: DashboardColumnSortKey; dir: "asc" | "desc"; value?: string };

// Categorical columns are sorted by choosing a VALUE to bring to the top (rows
// that do not match stay below, nothing is hidden) instead of an A->Z order.
const DASHBOARD_COLUMN_VALUE_OPTIONS: Partial<Record<DashboardColumnSortKey, { value: string; label: string }[]>> = {
  status: [
    { value: "Open", label: "Open first" },
    { value: "Pending", label: "Pending first" },
    { value: "Closed", label: "Closed first" },
  ],
  sla: [
    { value: "Breached", label: "Breached first" },
    { value: "Pending Review", label: "Pending Review first" },
    { value: "On Track", label: "On Track first" },
  ],
};

function getTicketColumnRawValue(ticket: TicketSummary, key: DashboardColumnSortKey): string {
  switch (key) {
    case "category":
      return ticket.category || "";
    case "status":
      return ticket.status || "";
    case "sla":
      return ticket.slaStatus || "";
    default:
      return "";
  }
}

// Human-readable labels for each column's ascending / descending sort choice,
// shown inside the column-header selection menu.
function getDashboardColumnSortLabels(key: DashboardColumnSortKey): { asc: string; desc: string } {
  switch (key) {
    case "status":
      return { asc: "Open first", desc: "Closed first" };
    case "sla":
      return { asc: "Breached first", desc: "On Track first" };
    case "created":
      return { asc: "Oldest first", desc: "Newest first" };
    default:
      return { asc: "A → Z", desc: "Z → A" };
  }
}

function getTicketColumnSortComparable(ticket: TicketSummary, key: DashboardColumnSortKey): string | number {
  switch (key) {
    case "ticket":
      return (ticket.id || "").toLowerCase();
    case "chatId":
      return (ticket.chatId || "").toLowerCase();
    case "requester":
      return (ticket.requesterName || ticket.learnerName || ticket.email || "").toLowerCase();
    case "category":
      return `${ticket.category || ""} ${ticket.technicalSubcategory || ""}`.trim().toLowerCase();
    case "status":
      return DASHBOARD_STATUS_SORT_ORDER[ticket.status] ?? 99;
    case "statusReason":
      return (ticket.statusReason || "").toLowerCase();
    case "assignedAgent":
      // Push unassigned tickets to the end of an ascending sort.
      return (ticket.assignedAgentName || "￿").toLowerCase();
    case "created":
      return Date.parse(ticket.createdAt) || 0;
    case "sla":
      return DASHBOARD_SLA_SORT_ORDER[ticket.slaStatus] ?? 99;
    default:
      return 0;
  }
}

function sortTicketsByColumn(
  tickets: TicketSummary[],
  sort: DashboardColumnSortState | null,
): TicketSummary[] {
  if (!sort) {
    return tickets;
  }
  // Value-targeted sort (categorical columns): bring rows matching the chosen
  // value to the top, keeping everything else below in its original order.
  if (sort.value != null) {
    const target = sort.value;
    return tickets
      .map((ticket, index) => ({ ticket, index }))
      .sort((a, b) => {
        const aMatch = doesTicketMatchColumnSortValue(a.ticket, sort.key, target) ? 0 : 1;
        const bMatch = doesTicketMatchColumnSortValue(b.ticket, sort.key, target) ? 0 : 1;
        if (aMatch !== bMatch) {
          return aMatch - bMatch;
        }
        return a.index - b.index;
      })
      .map((entry) => entry.ticket);
  }
  const directionFactor = sort.dir === "asc" ? 1 : -1;
  // Decorate with the original index so equal values keep their incoming order
  // (stable sort), then sort a copy so the source array is left untouched.
  return tickets
    .map((ticket, index) => ({ ticket, index }))
    .sort((a, b) => {
      const aValue = getTicketColumnSortComparable(a.ticket, sort.key);
      const bValue = getTicketColumnSortComparable(b.ticket, sort.key);
      let comparison = 0;
      if (typeof aValue === "number" && typeof bValue === "number") {
        comparison = aValue - bValue;
      } else {
        comparison = String(aValue).localeCompare(String(bValue), undefined, { numeric: true, sensitivity: "base" });
      }
      if (comparison !== 0) {
        return comparison * directionFactor;
      }
      return a.index - b.index;
    })
    .map((entry) => entry.ticket);
}

function doesTicketMatchColumnSortValue(ticket: TicketSummary, key: DashboardColumnSortKey, target: string) {
  if (key === "category" && target.startsWith(`${teamDashboardViewPrefix}`)) {
    return getTicketRoutingPolicy(ticket).key === getTeamKeyFromDashboardView(target);
  }

  return getTicketColumnRawValue(ticket, key) === target;
}
type DashboardTicketPageLoadOptions = { silent?: boolean; signal?: AbortSignal };
type DashboardMetricsLoadOptions = { silent?: boolean; signal?: AbortSignal };
type AdminView = "dashboard" | "adminDashboard" | "coverage" | "console" | "management" | `${typeof teamDashboardViewPrefix}${string}`;
type ManagementAccessTab = `${typeof managementTeamTabPrefix}${string}` | "admins";
type TicketAccessKind = "support" | "operations";
type LearningPlanTeamSection = "coverage" | "others";
type TicketDetailTab = "conversation" | "documentation" | "activity" | "details";
type CoverageWorkspaceTab = "documentation" | "activity" | "details";
const coverageCoachUnsetSelectValue = "__coverage_no_coach__";
const coveragePresentationMaxFileBytes = 50 * 1024 * 1024;
const nonRequesterAttachmentSources = new Set([
  "documentation_card",
  "coverage_tutor_request",
  "coverage_tutor_follow_up",
  "closure_email",
  "closure_evidence",
  "progress_evidence",
]);

function getDefaultDashboardSortOrder(isLearningPlanCoverageSection: boolean): DashboardSortOrder {
  return isLearningPlanCoverageSection ? "priorityDesc" : "newest";
}

function buildAdminJsonHeaders() {
  return buildCsrfHeaders({
    "Content-Type": "application/json",
  });
}

function submitAdminTicketUpdate(
  ticketId: string, body: Record<string, unknown>, documentationFiles: File[] = [], reviewImages: File[] = [],
) {
  const notification = body.closureNotification as ClosureNotificationInput | undefined;
  const images = notification?.images ?? reviewImages;
  const requestBody = notification ? { ...body, closureNotification: {
    send: notification.send, subject: notification.subject, message: notification.message,
  } } : body;
  const url = `/api/admin/tickets/${encodeURIComponent(ticketId)}`;

  if (images.length === 0 && documentationFiles.length === 0) {
    return fetch(url, { method: "PATCH", headers: buildAdminJsonHeaders(), body: JSON.stringify(requestBody) });
  }

  const formData = new FormData();
  Object.entries(requestBody).forEach(([key, value]) => {
    formData.append(key, key === "documentation" || key === "closureNotification"
      ? JSON.stringify(value) : value == null ? "" : String(value));
  });
  documentationFiles.forEach((file) => formData.append("documentationFiles", file, file.name || "attachment"));
  images.forEach((image) => formData.append("closureImages", image, image.name));
  return fetch(url, { method: "POST", headers: buildCsrfHeaders(), body: formData });
}

function getNormalizedAdminRole(session?: Pick<AdminSession, "role"> | null) {
  return (session?.role || "").trim().toLowerCase();
}

function hasFullAdminDashboardAccess(
  session?: Pick<AdminSession, "role" | "legacyAdminAccess" | "entraDirectoryAdmin"> | null,
) {
  return Boolean(
    userManagementRoles.has(getNormalizedAdminRole(session))
    || session?.legacyAdminAccess
    || session?.entraDirectoryAdmin,
  );
}

function hasLegacySupportDashboardAccess(
  session?: (Pick<AdminSession, "role" | "legacySupportAccess" | "legacyOperationsAccess"> & Partial<Pick<AdminSession, "teamAccess" | "teamAccessKeys">>) | null,
) {
  if (!session) {
    return false;
  }

  if (typeof session.legacySupportAccess === "boolean") {
    return session.legacySupportAccess;
  }

  if (hasAnyPreloadedTeamAccess(session)) {
    return hasPreloadedTeamAccess(session, supportTeamRoutingPolicy.key);
  }

  return false;
}

function hasLegacyOperationsDashboardAccess(
  session?: Pick<AdminSession, "legacyOperationsAccess"> | null,
) {
  return session?.legacyOperationsAccess === true;
}

function hasTeamRoutingDashboardAccess(
  session: TeamAccessCarrier | null | undefined,
  policy: TeamRoutingPolicy,
) {
  if (!session) {
    return false;
  }

  if (policy.receiverAccessKey === "legacySupportAccess" && hasLegacySupportDashboardAccess(session)) {
    return true;
  }

  if (policy.receiverAccessKey === "legacyOperationsAccess" && hasLegacyOperationsDashboardAccess(session)) {
    return true;
  }

  return hasPreloadedTeamAccess(session, policy.key);
}

function hasAnyTeamRoutingDashboardAccess(session?: TeamAccessCarrier | null) {
  return getActiveTeamRoutingPolicies().some((policy) => hasTeamRoutingDashboardAccess(session, policy))
    || hasAnyPreloadedTeamAccess(session);
}

function hasLearningPlanTeamDashboardAccess(session?: TeamAccessCarrier | null) {
  return hasTeamRoutingDashboardAccess(session, getLearningPlanTeamRoutingPolicy());
}

function hasSupportTeamDashboardAccess(session?: TeamAccessCarrier | null) {
  return hasTeamRoutingDashboardAccess(session, getSupportTeamRoutingPolicy());
}

function getFirstCustomTeamDashboardPolicy(session?: TeamAccessCarrier | null) {
  return getActiveTeamRoutingPolicies().find((policy) => (
    !isBuiltInTeamPolicy(policy)
    && hasTeamRoutingDashboardAccess(session, policy)
  )) || null;
}

function hasAnyAdminDashboardAccess(session?: AdminSession | null) {
  return Boolean(
    hasFullAdminDashboardAccess(session)
    || hasAnyTeamRoutingDashboardAccess(session),
  );
}

function getDefaultAdminLandingView(session?: TeamAccessCarrier | null): AdminView {
  if (hasSupportTeamDashboardAccess(session)) {
    return "dashboard";
  }

  if (hasLearningPlanTeamDashboardAccess(session)) {
    return "coverage";
  }

  const customTeamPolicy = getFirstCustomTeamDashboardPolicy(session);
  if (customTeamPolicy) {
    return buildTeamDashboardView(customTeamPolicy.key);
  }

  if (hasFullAdminDashboardAccess(session)) {
    return "adminDashboard";
  }

  return "dashboard";
}

const AgentDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSessionState] = useState<AdminSession | null>(() => getAdminSession());
  const initialConsoleDeepLink = parseAdminDeepLink(location.search);
  const hasInitialAdminDeepLink = Boolean(location.search);
  const isMountedRef = useRef(true);
  const sessionRef = useRef<AdminSession | null>(session);
  const previousConsoleChatStateRef = useRef<{ ticketId: string; chatState: string } | null>(null);
  const processedConsoleDeepLinkRef = useRef<string>("");
  const activeTicketDetailRequestRef = useRef(0);
  const consoleTicketDetailRequestRef = useRef(0);
  const pendingConsoleStatusRef = useRef<AdminSelectableConsoleStatus | null>(null);
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [agents, setAgents] = useState<AdminAgent[]>([]);
  const [adminView, setAdminView] = useState<AdminView>(() => (
    hasInitialAdminDeepLink ? initialConsoleDeepLink.view : getDefaultAdminLandingView(session)
  ));
  const [isAdminSidebarCollapsed, setIsAdminSidebarCollapsed] = useState(false);
  const [isStackedAdminLayout, setIsStackedAdminLayout] = useState(() => (
    typeof window !== "undefined" ? window.innerWidth < 1024 : false
  ));
  const [activeTicketId, setActiveTicketId] = useState("");
  const [activeTicketTab, setActiveTicketTab] = useState<TicketDetailTab>("conversation");
  const [activeDetail, setActiveDetail] = useState<TicketDetailResponse | null>(null);
  const [claimingTicketId, setClaimingTicketId] = useState("");
  const [assigningTicketId, setAssigningTicketId] = useState("");
  const [consoleCaseScope, setConsoleCaseScope] = useState<"my" | "all">(initialConsoleDeepLink.scope);
  const [consoleQueueTab, setConsoleQueueTab] = useState<"open" | "closed">(initialConsoleDeepLink.queueTab);
  const [consoleSearch, setConsoleSearch] = useState("");
  const [isConsoleSearchOptionsVisible, setIsConsoleSearchOptionsVisible] = useState(false);
  const [consoleSearchStatusFilter, setConsoleSearchStatusFilter] = useState<"all" | "open" | "closed">("all");
  const [consoleStatus, setConsoleStatus] = useState<AdminSelectableConsoleStatus | null>(
    session?.consoleStatus ? normalizeAdminSelectableConsoleStatus(session.consoleStatus) : null,
  );
  const [consoleTicketId, setConsoleTicketId] = useState(initialConsoleDeepLink.ticketId);
  const [consoleDetail, setConsoleDetail] = useState<TicketDetailResponse | null>(null);
  const [consoleChatInput, setConsoleChatInput] = useState("");
  const [activeConversationInput, setActiveConversationInput] = useState("");
  const [consolePendingAttachments, setConsolePendingAttachments] = useState<ChatAttachment[]>([]);
  const [chatPreviewAttachment, setChatPreviewAttachment] = useState<ChatAttachment | null>(null);
  const [chatbotHistoryOpen, setChatbotHistoryOpen] = useState(false);
  const [chatbotHistoryLoading, setChatbotHistoryLoading] = useState(false);
  const [chatbotHistoryError, setChatbotHistoryError] = useState<string | null>(null);
  const [chatbotHistoryMessages, setChatbotHistoryMessages] = useState<Array<{
    sender: string;
    text: string;
    route?: string;
    escalated?: boolean;
    createdAt?: string | null;
  }>>([]);
  const consoleAttachmentInputRef = useRef<HTMLInputElement | null>(null);
  const consolePendingAttachmentsRef = useRef<ChatAttachment[]>([]);
  const standardActionNoteRef = useRef<HTMLTextAreaElement | null>(null);
  const [consoleAiInput, setConsoleAiInput] = useState("");
  const [dashboardTicketFilter, setDashboardTicketFilter] = useState<DashboardTicketFilter>("all");
  const [dashboardColumnSort, setDashboardColumnSort] = useState<DashboardColumnSortState | null>(null);
  const [dashboardSortOrder, setDashboardSortOrder] = useState<DashboardSortOrder>(() => (
    getDefaultDashboardSortOrder(initialConsoleDeepLink.view === "coverage")
  ));
  const [dashboardAssignedFilter, setDashboardAssignedFilter] = useState<DashboardAssignedFilter>("all");
  const [dashboardDateFilter, setDashboardDateFilter] = useState<DashboardDateFilter>("all");
  const [dashboardCustomRange, setDashboardCustomRange] = useState<DashboardCustomRange>(DASHBOARD_DATE_DEFAULT_CUSTOM_RANGE);
  // Memoized so rolling ranges (hours / custom), which read the current clock,
  // produce a STABLE value between renders. Recomputing every render would hand
  // the data-loading effects a new createdFrom/createdBefore each time and spin
  // them into an endless fetch loop. The window is re-based whenever the filter
  // or the custom amount/unit changes.
  const { createdFrom: dashboardCreatedFrom, createdBefore: dashboardCreatedBefore } = useMemo(
    () => getDashboardDateRange(dashboardDateFilter, dashboardCustomRange),
    [dashboardDateFilter, dashboardCustomRange],
  );
  const dashboardDateFilterLabel = getDashboardDateFilterLabel(dashboardDateFilter, dashboardCustomRange);
  const applyDashboardCustomRange = (patch: Partial<DashboardCustomRange>) => {
    setDashboardCustomRange((current) => ({
      amount: clampDashboardCustomAmount(patch.amount ?? current.amount),
      unit: patch.unit ?? current.unit,
    }));
    setDashboardDateFilter("custom");
  };
  const [dashboardArchiveScope, setDashboardArchiveScope] = useState<DashboardArchiveScope>("active");
  // Attachment preview popup opened from the table's "Attachment" column: shows
  // the requester's note plus the images they submitted with the ticket.
  const [attachmentPopupTicket, setAttachmentPopupTicket] = useState<TicketSummary | null>(null);
  const [attachmentPopupDetail, setAttachmentPopupDetail] = useState<TicketDetailResponse | null>(null);
  const [attachmentPopupTab, setAttachmentPopupTab] = useState("requester");
  const [attachmentPopupLoading, setAttachmentPopupLoading] = useState(false);
  const [attachmentPopupError, setAttachmentPopupError] = useState("");
  const [attachmentPopupPreview, setAttachmentPopupPreview] = useState<AttachmentPreviewItem | null>(null);
  const attachmentPopupTicketIdRef = useRef("");
  const [learningPlanTeamSection, setLearningPlanTeamSection] = useState<LearningPlanTeamSection>("coverage");
  const [dashboardSearch, setDashboardSearch] = useState("");
  const [dashboardPage, setDashboardPage] = useState(1);
  const dashboardPageSize = defaultDashboardPageSize;
  const [serverDashboardTickets, setServerDashboardTickets] = useState<TicketSummary[]>([]);
  const [serverDashboardPagination, setServerDashboardPagination] = useState<TicketListPagination | null>(null);
  const [serverDashboardRequestKey, setServerDashboardRequestKey] = useState("");
  const [pendingDashboardRequestKey, setPendingDashboardRequestKey] = useState("");
  const [isDashboardPageLoading, setIsDashboardPageLoading] = useState(false);
  const [dashboardPageError, setDashboardPageError] = useState("");
  const [serverDashboardMetrics, setServerDashboardMetrics] = useState<DashboardTicketMetrics | null>(null);
  const [isDashboardMetricsLoading, setIsDashboardMetricsLoading] = useState(false);
  const [dashboardMetricsError, setDashboardMetricsError] = useState("");
  const [serverDashboardMetricsRequestKey, setServerDashboardMetricsRequestKey] = useState("");
  const [pendingDashboardMetricsRequestKey, setPendingDashboardMetricsRequestKey] = useState("");
  const [documentationDraft, setDocumentationDraft] = useState<AdminDocumentation | null>(null);
  const [activeDocumentationDraft, setActiveDocumentationDraft] = useState<AdminDocumentation | null>(null);
  const [standardDocumentationDraftsByTicketId, setStandardDocumentationDraftsByTicketId] = useState<Record<string, AdminDocumentation>>({});
  const activeDocumentationBaselineRef = useRef<{ ticketId: string; value: string } | null>(null);
  const standardDocumentationDraftsRef = useRef<Record<string, AdminDocumentation>>({});
  const [documentationStep, setDocumentationStep] = useState(1);
  const [documentationTicketStatus, setDocumentationTicketStatus] = useState<DocumentationWorkflowStatus | "">("");
  const [documentationStatusReason, setDocumentationStatusReason] = useState("");
  const [documentationEscalationAgentId, setDocumentationEscalationAgentId] = useState("");
  const [documentationEscalationNote, setDocumentationEscalationNote] = useState("");
  const [documentationIssuesAddressed, setDocumentationIssuesAddressed] = useState<DocumentationIssuesAddressed>("");
  const [aiThreads, setAiThreads] = useState<Record<string, AiConsoleMessage[]>>({});
  const [draftStatus, setDraftStatus] = useState<TicketSummary["status"]>("Open");
  const [draftAgentId, setDraftAgentId] = useState("unassigned");
  const [draftSlaStatus, setDraftSlaStatus] = useState<TicketSummary["slaStatus"]>("Pending Review");
  const [notes, setNotes] = useState("");
  const [standardCloseDialogOpen, setStandardCloseDialogOpen] = useState(false);
  const [closureDetailsTicketId, setClosureDetailsTicketId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isAgentsLoading, setIsAgentsLoading] = useState(true);
  const [isOpening, setIsOpening] = useState(false);
  const [isConsoleOpening, setIsConsoleOpening] = useState(false);
  const [isSendingConsoleChat, setIsSendingConsoleChat] = useState(false);
  const [isSendingActiveConversation, setIsSendingActiveConversation] = useState(false);
  const [isForceClosingConsoleChat, setIsForceClosingConsoleChat] = useState(false);
  const [isTransferMenuOpen, setIsTransferMenuOpen] = useState(false);
  const [isTransferringConsoleTicket, setIsTransferringConsoleTicket] = useState(false);
  const [isTransferNotificationsOpen, setIsTransferNotificationsOpen] = useState(false);
  // Shared ticket notifications (new support / coverage tickets, learning plan
  // transfers) this admin has dismissed. Stored per admin in the database and
  // returned with the ticket list, so it survives refresh, logout and login.
  const [dismissedNotificationKeys, setDismissedNotificationKeys] = useState<Set<string>>(() => new Set());
  const [isDismissingAllNotifications, setIsDismissingAllNotifications] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | "unsupported">(
    () => (typeof window !== "undefined" && "Notification" in window ? window.Notification.permission : "unsupported"),
  );
  const [showNotificationBlockedDialog, setShowNotificationBlockedDialog] = useState(false);
  const [activeTransferRequestTicketId, setActiveTransferRequestTicketId] = useState("");
  const [transferReason, setTransferReason] = useState("");
  const [teamTransferTicketId, setTeamTransferTicketId] = useState("");
  const [pendingTeamTransfer, setPendingTeamTransfer] = useState<PendingTeamTransfer | null>(null);
  const [teamTransferNote, setTeamTransferNote] = useState("");
  const [isSendingAiMessage, setIsSendingAiMessage] = useState(false);
  const [isSavingDocumentation, setIsSavingDocumentation] = useState(false);
  const [isSavingActiveDocumentation, setIsSavingActiveDocumentation] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [archiveActionTicketId, setArchiveActionTicketId] = useState("");
  const [ticketPendingArchive, setTicketPendingArchive] = useState<TicketSummary | null>(null);
  const [deleteActionTicketId, setDeleteActionTicketId] = useState("");
  const [ticketPendingPermanentDelete, setTicketPendingPermanentDelete] = useState<TicketSummary | null>(null);
  const [isUpdatingConsoleStatus, setIsUpdatingConsoleStatus] = useState(false);
  const [managementSearch, setManagementSearch] = useState("");
  const [entraAgentSearchResults, setEntraAgentSearchResults] = useState<EntraAgentSearchResult[]>([]);
  const [isSearchingEntraAgents, setIsSearchingEntraAgents] = useState(false);
  const [entraAgentSearchError, setEntraAgentSearchError] = useState("");
  const [addingEntraAgentKey, setAddingEntraAgentKey] = useState("");
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamDescription, setNewTeamDescription] = useState("");
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [teamSettingsKey, setTeamSettingsKey] = useState("");
  const [teamSettingsName, setTeamSettingsName] = useState("");
  const [teamSettingsDescription, setTeamSettingsDescription] = useState("");
  const [editingTeamKey, setEditingTeamKey] = useState("");
  const [savingTeamKey, setSavingTeamKey] = useState("");
  const [disablingTeamKey, setDisablingTeamKey] = useState("");
  const [teamRoutingPolicyState, setTeamRoutingPolicyState] = useState<TeamRoutingPolicy[]>(defaultTeamRoutingPolicies);
  const [hasCheckedTeamRoutingPolicies, setHasCheckedTeamRoutingPolicies] = useState(false);
  const [managementAccessTab, setManagementAccessTab] = useState<ManagementAccessTab>(buildManagementTeamTabValue(supportTeamRoutingPolicy.key));
  const [togglingAccessIds, setTogglingAccessIds] = useState<Set<number>>(new Set());
  const [error, setError] = useState("");
  const teamRoutingPolicies = teamRoutingPolicyState.length ? teamRoutingPolicyState : defaultTeamRoutingPolicies;
  const dashboardTeamTransferOptions = getDashboardTeamTransferOptions(teamRoutingPolicies);
  const managementTeamTabs = teamRoutingPolicies.map((policy) => ({
    value: buildManagementTeamTabValue(policy.key),
    policy,
  }));
  const selectedManagementTeamKey = getManagementTeamKeyFromTab(managementAccessTab);
  const selectedManagementTeamPolicy = teamRoutingPolicies.find((policy) => policy.key === selectedManagementTeamKey) || null;
  const chatPreviewAttachmentUrl = chatPreviewAttachment ? getChatAttachmentOpenUrl(chatPreviewAttachment) : "";
  const chatPreviewAttachmentKind = getChatAttachmentPreviewKind(chatPreviewAttachment);
  const [chatbotWorkflowConfigured, setChatbotWorkflowConfigured] = useState(false);
  const [consoleTimerNow, setConsoleTimerNow] = useState(() => Date.now());
  const [notificationLog, setNotificationLog] = useState<AdminNotificationLogItem[]>([]);
  const [resolutionReviewQueue, setResolutionReviewQueue] = useState<ResolutionReviewQueueItem[] | null>(null);
  const [resolutionReviewDialog, setResolutionReviewDialog] = useState<{ ticket: TicketSummary; action: "request" | "return" } | null>(null);
  const [closeResolutionReviewId, setCloseResolutionReviewId] = useState<string>();
  const seenTransferNotificationKeysRef = useRef<Set<string>>(new Set());
  const hasHydratedTransferNotificationsRef = useRef(false);
  const loadDashboardInFlightRef = useRef(false);
  const refreshTicketsInFlightRef = useRef(false);
  const pendingTicketsRefreshRef = useRef(false);
  const refreshAgentsInFlightRef = useRef(false);
  const pendingAgentsRefreshRef = useRef(false);
  const dashboardPageLoadInFlightKeyRef = useRef("");
  const dashboardMetricsLoadInFlightKeyRef = useRef("");
  const loadDashboardRef = useRef<() => Promise<void>>(async () => {});
  const fetchNotificationLogRef = useRef<() => Promise<AdminNotificationLogItem[]>>(async () => []);
  const syncAgentSessionHeartbeatRef = useRef<
    (silent?: boolean, statusOverride?: AdminSelectableConsoleStatus) => Promise<boolean>
  >(async () => false);
  const refreshTicketsOnlyRef = useRef<(silent?: boolean) => Promise<void>>(async () => {});
  const loadDashboardTicketPageRef = useRef<(options?: DashboardTicketPageLoadOptions) => Promise<void>>(async () => {});
  const loadDashboardMetricsRef = useRef<(options?: DashboardMetricsLoadOptions) => Promise<void>>(async () => {});
  const refreshAgentsOnlyRef = useRef<(silent?: boolean) => Promise<void>>(async () => {});
  const refreshConsoleTicketDetailRef = useRef<(ticketId: string) => Promise<void>>(async () => {});
  const clearConsolePendingAttachmentsRef = useRef<(revokePreviewUrls?: boolean) => void>(() => {});
  const showAdminDesktopNotificationRef = useRef<(key: string, title: string, body: string) => void>(() => {});
  const openConsoleChatRef = useRef<(ticketId: string) => Promise<void>>(async () => {});
  const signedInAgent = agents.find((agent) => (
    (session?.id && agent.id === session.id)
    || (session?.username && agent.username === session.username)
  ));
  const accessSession = signedInAgent || session;
  const normalizedSessionRole = getNormalizedAdminRole(accessSession);
  const hasFullAdminAccess = hasFullAdminDashboardAccess(accessSession);
  const activeResolutionReview = activeDetail?.ticket.resolutionReview?.state === "pending" ? activeDetail.ticket.resolutionReview : null;
  const isActiveResolutionReviewer = hasFullAdminAccess && Boolean(activeResolutionReview && activeResolutionReview.reviewerId === accessSession?.id);
  const activeTicketIsReopened = Boolean(activeDetail && getDisplayedTicketStatus(activeDetail.ticket) === "Reopened");
  const openStatusOptionLabel = activeDetail?.ticket.status === "Closed" ? "Reopen" : activeTicketIsReopened ? "Reopened" : "Open";
  const hasAnyTeamDashboardAccess = hasAnyTeamRoutingDashboardAccess(accessSession);
  const hasSupportDashboardAccess = hasSupportTeamDashboardAccess(accessSession);
  const hasLearningPlanDashboardAccess = hasLearningPlanTeamDashboardAccess(accessSession);
  const isSuperadminSession = normalizedSessionRole === "superadmin";
  const canViewSupportDashboard = hasFullAdminAccess || hasSupportDashboardAccess;
  const canViewAdminDashboard = hasFullAdminAccess;
  const canViewLearningPlanTeam = hasFullAdminAccess || hasLearningPlanDashboardAccess;
  const canUseTicketReceiving = hasFullAdminAccess || hasAnyTeamDashboardAccess;
  const canViewConsole = canUseTicketReceiving;
  const canManageUsers = userManagementRoles.has(normalizedSessionRole) && hasFullAdminAccess;
  const canAssignTickets = ticketAssignmentRoles.has(normalizedSessionRole) && hasFullAdminAccess;
  const isConsoleView = adminView === "console";
  const isAdminDashboardView = adminView === "adminDashboard";
  const isCoverageDashboardView = adminView === "coverage";
  const selectedDashboardTeamKey = getTeamKeyFromDashboardView(adminView);
  const selectedDashboardTeamPolicy = teamRoutingPolicies.find((policy) => policy.key === selectedDashboardTeamKey) || null;
  const isCustomTeamDashboardView = Boolean(selectedDashboardTeamPolicy && !isBuiltInTeamPolicy(selectedDashboardTeamPolicy));
  const customDashboardTeamTabs = teamRoutingPolicies
    .filter((policy) => !isBuiltInTeamPolicy(policy))
    .filter((policy) => hasFullAdminAccess || hasTeamRoutingDashboardAccess(accessSession, policy))
    .map((policy) => ({
      value: buildTeamDashboardView(policy.key),
      policy,
    }));
  const dashboardCategoryTeamOptions = [
    ...(canViewSupportDashboard
      ? [{ value: buildTeamDashboardView(getSupportTeamRoutingPolicy().key), label: "Support Dashboard" }]
      : []),
    ...(canViewLearningPlanTeam
      ? [{ value: buildTeamDashboardView(getLearningPlanTeamRoutingPolicy().key), label: "Learning Plan Team" }]
      : []),
    ...customDashboardTeamTabs.map(({ value, policy }) => ({ value, label: policy.label })),
  ];
  const isLearningPlanCoverageSection = isCoverageDashboardView && learningPlanTeamSection === "coverage";
  const defaultDashboardSortOrder = getDefaultDashboardSortOrder(isLearningPlanCoverageSection);
  const isDashboardLikeView = adminView === "dashboard" || adminView === "adminDashboard" || adminView === "coverage" || isCustomTeamDashboardView;
  const useCompactAdminSidebar = !isStackedAdminLayout && isAdminSidebarCollapsed;
  const trimmedNotes = notes.trim();
  const dashboardSessionAgentName = session?.fullName || session?.username || "Me";
  const isSlaAutoManaged = Boolean(activeDetail) && autoManagedSlaStatuses.has(draftStatus);
  const effectiveDraftSlaStatus = draftSlaStatus;
  const isStatusChanging = Boolean(activeDetail) && draftStatus !== activeDetail.ticket.status;
  const canSubmitStatusChange = !isStatusChanging || (!activeResolutionReview && (
    draftStatus === "Closed" ? meetsClosureEvidenceRequirement(trimmedNotes) : Boolean(trimmedNotes)
  ));
  const normalizedConsoleSearch = normalizeConsoleSearchValue(consoleSearch);
  const compactConsoleSearch = compactConsoleSearchValue(normalizedConsoleSearch);
  const normalizedDashboardSearch = normalizeConsoleSearchValue(dashboardSearch);
  const compactDashboardSearch = compactConsoleSearchValue(normalizedDashboardSearch);
  const dashboardSearchPlaceholder = isCoverageDashboardView
    ? isLearningPlanCoverageSection
      ? "Search by tutor, module, requester, chat ID, or ticket ID"
      : "Search by requester, chat ID, or ticket ID"
    : isCustomTeamDashboardView
      ? `Search ${selectedDashboardTeamPolicy?.label || "team"} tickets by requester, chat ID, or ticket ID`
    : "Search by requester name, chat ID, or ticket ID";
  const isActiveCoverageTicket = isCoverageTicket(activeDetail?.ticket);
  const activeTicketIsArchived = Boolean(activeDetail?.ticket.isArchived);
  const activeTicketCanBePermanentlyDeleted = activeTicketIsArchived && isSuperadminSession;
  const canShowActiveTicketConversation = Boolean(activeDetail) && canShowTicketConversation(activeDetail.ticket);
  const effectiveActiveTicketTab = !canShowActiveTicketConversation && activeTicketTab === "conversation"
    ? "documentation"
    : activeTicketTab;
  const activeCoverageDocumentationBaseline = activeDetail && isActiveCoverageTicket
    ? buildCoverageDocumentationDraft(activeDetail.ticket)
    : null;
  const activeCoverageDocumentationDraft = activeDocumentationDraft
    && activeDetail
    && activeDocumentationDraft.ticketId === activeDetail.ticket.id
    ? activeDocumentationDraft
    : activeCoverageDocumentationBaseline;
  const activeCoverageDocumentationReadOnly = Boolean(activeDetail) && (activeDetail.ticket.status === "Closed" || activeTicketIsArchived);
  const activeCoverageDocumentationDirty = Boolean(activeCoverageDocumentationBaseline && activeCoverageDocumentationDraft)
    && JSON.stringify(activeCoverageDocumentationDraft) !== JSON.stringify(activeCoverageDocumentationBaseline);
  const isActiveStandardDocumentationTicket = Boolean(activeDetail)
    && activeDetail.ticket.status === "Pending"
    && !isActiveCoverageTicket
    && !activeTicketIsArchived;
  const activeStandardDocumentationBaseline = activeDetail && isActiveStandardDocumentationTicket
    ? buildStandardDocumentationDraft(activeDetail.ticket)
    : null;
  const activeStandardDocumentationDraft = activeDocumentationDraft
    && activeDetail
    && activeDocumentationDraft.ticketId === activeDetail.ticket.id
    ? activeDocumentationDraft
    : activeStandardDocumentationBaseline;
  const activeStandardDocumentationDirty = Boolean(activeStandardDocumentationBaseline && activeStandardDocumentationDraft)
    && JSON.stringify(activeStandardDocumentationDraft) !== JSON.stringify(activeStandardDocumentationBaseline);
  const standardDocumentationWorkspaceDraft = activeDetail && !isActiveCoverageTicket
    ? activeStandardDocumentationDraft || buildStandardDocumentationDraft(activeDetail.ticket)
    : null;
  const shouldRenderStandardDocumentationWorkspace = Boolean(
    standardDocumentationWorkspaceDraft
    && (isActiveStandardDocumentationTicket || standardDocumentationWorkspaceDraft.documentationCards.length > 0),
  );
  const activeAgents = agents.filter((agent) => (
    agent.isActive !== false
    && isStaffSupportAccount(agent)
    && hasCurrentCommunicationCentreAccess(agent)
  ));
  const managementAgents = agents.filter((agent) => (
    agent.isActive !== false
    && isStaffSupportAccount(agent)
  ));
  const resolvedSessionAgentId = signedInAgent?.id ?? session?.id ?? null;
  const dashboardSessionAgentId = resolvedSessionAgentId;
  const accessibleTickets = tickets.filter((ticket) => {
    if (hasFullAdminAccess) {
      return true;
    }

    return hasTeamRoutingDashboardAccess(accessSession, getTicketRoutingPolicy(ticket));
  });
  const scopedConsoleTickets = accessibleTickets.filter((ticket) => {
    if (isArchivedTicket(ticket)) {
      return false;
    }

    if (!canShowTicketConversation(ticket)) {
      return false;
    }

    if (!isOpenConsoleQueueTicket(ticket) && !isClosedConsoleHistoryTicket(ticket)) {
      return false;
    }

    if (consoleCaseScope === "my") {
      return ticket.assignedAgentId === resolvedSessionAgentId;
    }

    return true;
  });
  const openConsoleQueueTickets = sortConsoleTickets(
    scopedConsoleTickets.filter(isOpenConsoleQueueTicket),
    "open",
  );
  const closedConsoleQueueTickets = sortConsoleTickets(
    scopedConsoleTickets.filter(isClosedConsoleHistoryTicket),
    "closed",
  );

  function persistAdminSessionState(nextSession: AdminSession | null) {
    sessionRef.current = nextSession;
    setSessionState(nextSession);
    if (nextSession) {
      setAdminSession(nextSession);
      return;
    }

    clearAdminSession();
  }

  function redirectForEndedAdminSession(message: string, redirectTarget: "/admin/login" | "/support" = "/admin/login") {
    persistAdminSessionState(null);
    toast.error(message);
    navigate(redirectTarget);
  }

  async function revalidateAdminSession(options?: {
    silent?: boolean;
    mismatchMessage?: string;
    expiredMessage?: string;
  }) {
    try {
      const { response, admin } = await fetchVerifiedAdminSession();
      if (response.status === 401) {
        redirectForEndedAdminSession(options?.expiredMessage || "Your admin session ended. Please sign in again.");
        return null;
      }

      if (response.status === 403) {
        redirectForEndedAdminSession(options?.expiredMessage || "This account no longer has support dashboard access.", "/support");
        return null;
      }

      if (!response.ok) {
        if (!options?.silent) {
          toast.error("We could not verify your admin session right now.");
        }
        return sessionRef.current;
      }

      if (!admin) {
        redirectForEndedAdminSession(options?.expiredMessage || "Your admin session ended. Please sign in again.");
        return null;
      }

      const normalizedRole = (admin.role || "").trim().toLowerCase();
      if (!adminDashboardAccessRoles.has(normalizedRole) || !hasAnyAdminDashboardAccess(admin)) {
        redirectForEndedAdminSession(options?.expiredMessage || "This account no longer has support dashboard access.", "/support");
        return null;
      }

      const currentSession = sessionRef.current;
      if (currentSession && !isSameAdminSession(currentSession, admin)) {
        if (isSameAdminIdentity(currentSession, admin)) {
          persistAdminSessionState(admin);
          return admin;
        }

        redirectForEndedAdminSession(
          options?.mismatchMessage || "Your admin session changed. Please sign in again.",
        );
        return null;
      }

      persistAdminSessionState(admin);
      return admin;
    } catch {
      if (!options?.silent) {
        toast.error("We could not verify your admin session right now.");
      }

      return null;
    }
  }

  async function reconcileAdminAuthorizationFailure(options?: {
    mismatchMessage?: string;
    expiredMessage?: string;
  }) {
    const nextSession = await revalidateAdminSession({
      silent: true,
      mismatchMessage: options?.mismatchMessage,
      expiredMessage: options?.expiredMessage,
    });
    return !nextSession;
  }

  const reconcileAdminAuthorizationFailureRef = useRef(reconcileAdminAuthorizationFailure);
  useEffect(() => {
    reconcileAdminAuthorizationFailureRef.current = reconcileAdminAuthorizationFailure;
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const mediaQuery = window.matchMedia("(max-width: 1023.98px)");
    const updateLayoutMode = (matches: boolean) => {
      setIsStackedAdminLayout(matches);
    };

    updateLayoutMode(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      updateLayoutMode(event.matches);
    };

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    setActiveTeamRoutingPolicies(teamRoutingPolicies);
  }, [teamRoutingPolicies]);

  useEffect(() => {
    if (managementAccessTab === "admins") {
      return;
    }

    const activeTeamKey = getManagementTeamKeyFromTab(managementAccessTab);
    if (teamRoutingPolicies.some((policy) => policy.key === activeTeamKey)) {
      return;
    }

    setManagementAccessTab(buildManagementTeamTabValue(teamRoutingPolicies[0]?.key || supportTeamRoutingPolicy.key));
  }, [managementAccessTab, teamRoutingPolicies]);

  useEffect(() => {
    if (!selectedManagementTeamPolicy || isBuiltInTeamPolicy(selectedManagementTeamPolicy)) {
      if (teamSettingsKey || editingTeamKey) {
        setEditingTeamKey("");
        setTeamSettingsKey("");
        setTeamSettingsName("");
        setTeamSettingsDescription("");
      }
      return;
    }

    if (!editingTeamKey) {
      if (teamSettingsKey) {
        setTeamSettingsKey("");
        setTeamSettingsName("");
        setTeamSettingsDescription("");
      }
      return;
    }

    if (editingTeamKey !== selectedManagementTeamPolicy.key) {
      setEditingTeamKey("");
      setTeamSettingsKey("");
      setTeamSettingsName("");
      setTeamSettingsDescription("");
      return;
    }

    if (teamSettingsKey === selectedManagementTeamPolicy.key) {
      return;
    }

    setTeamSettingsKey(selectedManagementTeamPolicy.key);
    setTeamSettingsName(selectedManagementTeamPolicy.label);
    setTeamSettingsDescription(selectedManagementTeamPolicy.description);
  }, [editingTeamKey, selectedManagementTeamPolicy, teamSettingsKey]);

  useEffect(() => {
    const query = managementSearch.trim();
    if (!canManageUsers || managementAccessTab === "admins" || !selectedManagementTeamPolicy || query.length < 2) {
      setEntraAgentSearchResults([]);
      setEntraAgentSearchError("");
      setIsSearchingEntraAgents(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      setIsSearchingEntraAgents(true);
      setEntraAgentSearchError("");

      fetch(`/api/admin/agents/search?q=${encodeURIComponent(query)}`, {
        cache: "no-store",
        signal: controller.signal,
      })
        .then(async (response) => {
          const payload = (await response.json().catch(() => null)) as EntraAgentSearchResponse | null;
          if (!response.ok) {
            if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailureRef.current()) {
              return;
            }
            throw new Error(payload?.message || "We could not search Microsoft Entra right now.");
          }
          setEntraAgentSearchResults(payload?.results || []);
        })
        .catch((error) => {
          if (controller.signal.aborted) {
            return;
          }
          setEntraAgentSearchResults([]);
          setEntraAgentSearchError(error instanceof Error ? error.message : "We could not search Microsoft Entra right now.");
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsSearchingEntraAgents(false);
          }
        });
    }, 350);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [canManageUsers, managementAccessTab, managementSearch, selectedManagementTeamPolicy]);

  useEffect(() => {
    if (typeof document === "undefined" || isStackedAdminLayout) {
      return;
    }

    const htmlElement = document.documentElement;
    const bodyElement = document.body;
    const previousHtmlOverflowY = htmlElement.style.overflowY;
    const previousBodyOverflowY = bodyElement.style.overflowY;

    htmlElement.style.overflowY = "hidden";
    bodyElement.style.overflowY = "hidden";

    return () => {
      htmlElement.style.overflowY = previousHtmlOverflowY;
      bodyElement.style.overflowY = previousBodyOverflowY;
    };
  }, [isStackedAdminLayout]);

  useEffect(() => {
    if (!session?.username || !browserDesktopNotificationsSupported()) {
      return;
    }

    if (window.Notification.permission !== "default") {
      return;
    }

    // Ask every time the dashboard mounts while permission is still "default".
    // The browser is the one deciding whether to actually show the popup, so a
    // user that previously dismissed it will see it again on the next load; a
    // user that already granted or denied is skipped by the check above.
    void window.Notification.requestPermission()
      .then((result) => setNotificationPermission(result))
      .catch(() => undefined);
  }, [session?.username]);

  const searchMatchedConsoleTickets = scopedConsoleTickets.filter((ticket) => {
    if (!normalizedConsoleSearch) {
      return true;
    }

    const searchableFields = [
      ticket.id,
      getDisplayedChatReference(ticket),
      getRequesterDisplayName(ticket),
      ticket.email,
      formatRequesterRoleLabel(ticket.requesterRole),
      ticket.category,
      ticket.technicalSubcategory,
      ticket.subject,
      ticket.submittedForLearner?.fullName,
      ticket.submittedForLearner?.email,
      ticket.submittedForLearner?.externalLearnerId,
      ticket.inquiryPreview,
    ];

    return searchableFields.some((fieldValue) => {
      const normalizedFieldValue = normalizeConsoleSearchValue(fieldValue);
      if (normalizedFieldValue.includes(normalizedConsoleSearch)) {
        return true;
      }

      return compactConsoleSearchValue(normalizedFieldValue).includes(compactConsoleSearch);
    });
  });
  const searchFilteredConsoleTickets = searchMatchedConsoleTickets.filter((ticket) => (
    consoleSearchStatusFilter === "all"
      ? true
      : consoleSearchStatusFilter === "open"
        ? isOpenConsoleQueueTicket(ticket)
        : isClosedConsoleHistoryTicket(ticket)
  ));
  const searchResultConsoleTickets = !normalizedConsoleSearch
    ? []
    : consoleSearchStatusFilter === "all"
      ? sortConsoleSearchResults(searchFilteredConsoleTickets)
      : sortConsoleTickets(searchFilteredConsoleTickets, consoleSearchStatusFilter);
  const visibleOpenConsoleTickets = openConsoleQueueTickets;
  const visibleClosedConsoleTickets = closedConsoleQueueTickets;
  const hasVisibleOpenConsoleQueue = visibleOpenConsoleTickets.length > 0;
  const activeConsoleQueueTickets = consoleQueueTab === "open"
    ? visibleOpenConsoleTickets
    : visibleClosedConsoleTickets;
  const myOpenConsoleQueueTickets = accessibleTickets.filter((ticket) => {
    if (isArchivedTicket(ticket)) {
      return false;
    }

    if (!canShowTicketConversation(ticket)) {
      return false;
    }

    if (!isOpenConsoleQueueTicket(ticket)) {
      return false;
    }

    return ticket.assignedAgentId === resolvedSessionAgentId;
  });
  const myOpenChatCount = myOpenConsoleQueueTickets.length;
  // Keep admin availability tied to the signed-in admin's own live queue.
  // The All Cases tab may still surface other admins' chats for review.
  const hasCurrentAdminOpenConsoleQueue = myOpenConsoleQueueTickets.length > 0;
  const myOpenChatCardToneClassName = myOpenChatCount === 0
    ? "border-emerald-200 bg-emerald-50/90"
    : "border-red-200 bg-red-50/90";

  function openAdminNotificationsFromDesktopAlert() {
    if (typeof window !== "undefined") {
      window.focus();
    }

    const nextView = canViewSupportDashboard
      ? "dashboard"
      : canViewLearningPlanTeam
        ? "coverage"
        : customDashboardTeamTabs[0]?.value
          || (canViewAdminDashboard
            ? "adminDashboard"
            : "dashboard");
    setAdminView(nextView);
    setDashboardSortOrder(getDefaultDashboardSortOrder(nextView === "coverage" && learningPlanTeamSection === "coverage"));
    setIsTransferNotificationsOpen(true);
  }

  function showAdminDesktopNotification(key: string, title: string, body: string) {
    if (!shouldDispatchAdminDesktopNotification()) {
      return;
    }

    try {
      const notification = new window.Notification(title, {
        body,
        tag: `support-admin:${key}`,
        icon: "/kent-crest.svg",
        requireInteraction: true,
      });
      trackAdminDesktopNotification(notification);

      notification.onclick = () => {
        notification.close();
        openAdminNotificationsFromDesktopAlert();
      };
    } catch {
      // Ignore browser notification failures so in-app alerts still work.
    }
  }

  const myActualConsoleStatus = signedInAgent
    ? normalizeAdminConsoleStatus(signedInAgent.consoleStatus)
    : normalizeAdminConsoleStatus(hasCurrentAdminOpenConsoleQueue ? "Busy" : (consoleStatus || "Off"));
  const consoleAvailabilityEmptyMessage = !hasCurrentAdminOpenConsoleQueue && consoleCaseScope === "all" && hasVisibleOpenConsoleQueue
    ? "Your queue is clear right now. All Cases can still show chats assigned to other admins."
    : "Your queue is clear right now. New chats will appear here as soon as they become available.";
  const sortedAgents = [...activeAgents].sort((leftAgent, rightAgent) => {
    const leftStatusRank = getAgentConsoleStatusRank(normalizeAdminConsoleStatus(leftAgent.consoleStatus));
    const rightStatusRank = getAgentConsoleStatusRank(normalizeAdminConsoleStatus(rightAgent.consoleStatus));

    if (leftStatusRank !== rightStatusRank) {
      return leftStatusRank - rightStatusRank;
    }

    return getAgentDisplayName(leftAgent).localeCompare(getAgentDisplayName(rightAgent), undefined, { sensitivity: "base" });
  });
  const selectedDraftAgent = sortedAgents.find((agent) => String(agent.id) === draftAgentId) || null;
  const ticketReceivingAgents = sortedAgents.filter(hasTicketAccess);
  const teamStatusPolicy = isAdminDashboardView
    ? null
    : adminView === "dashboard"
      ? getSupportTeamRoutingPolicy()
      : isCoverageDashboardView
        ? getLearningPlanTeamRoutingPolicy()
        : selectedDashboardTeamPolicy;
  const teamStatusAgents = teamStatusPolicy
    ? sortedAgents.filter((agent) => canReceiveTeamTickets(agent, teamStatusPolicy))
    : ticketReceivingAgents;
  const teamStatusLabel = teamStatusPolicy?.label || "Ticket";
  const teamStatusDescription = teamStatusPolicy
    ? `Live availability for staff who can receive ${teamStatusLabel} tickets.`
    : "Live availability for all ticket-enabled staff.";
  const teamStatusEmptyMessage = teamStatusPolicy
    ? `No receivers are enabled for ${teamStatusLabel} tickets.`
    : "No ticket-enabled staff found.";
  const availableAgentCount = teamStatusAgents.filter((agent) => normalizeAdminConsoleStatus(agent.consoleStatus) === "Available").length;
  const busyAgentCount = teamStatusAgents.filter((agent) => normalizeAdminConsoleStatus(agent.consoleStatus) === "Busy").length;
  const offAgentCount = teamStatusAgents.filter((agent) => normalizeAdminConsoleStatus(agent.consoleStatus) === "Off").length;
  const teamStatusAgentCount = teamStatusAgents.length;
  const teamStatusAgentCountLabel = `${teamStatusAgentCount} ${teamStatusAgentCount === 1 ? "receiver" : "receivers"}`;
  const dashboardAgentFilterOptions = [
    {
      value: "all" as DashboardAssignedFilter,
      label: isCoverageDashboardView
        ? (isLearningPlanCoverageSection ? "All Coverage Tickets" : "All Other Learning Plan Tickets")
        : isAdminDashboardView
          ? "All Tickets"
          : isCustomTeamDashboardView
            ? `All ${selectedDashboardTeamPolicy?.label || "Team"} Tickets`
            : "All Support Tickets",
    },
    ...(dashboardSessionAgentId ? [{ value: "me" as DashboardAssignedFilter, label: "Me" }] : []),
    { value: "unassigned" as DashboardAssignedFilter, label: "Unassigned" },
    ...(hasFullAdminAccess
      ? sortedAgents
        .filter((agent) => agent.id !== dashboardSessionAgentId)
        .map((agent) => ({
          value: buildDashboardAssignedAgentFilterValue(agent.id),
          label: getAgentDisplayName(agent),
          searchText: `${agent.username} ${agent.email || ""}`,
        }))
      : []),
  ];
  const activeTicketAssignableAgents = sortedAgents.filter((agent) => (
    canReceiveTicketAssignment(agent, activeDetail?.ticket)
  ));
  const activeAccessibleTickets = accessibleTickets.filter((ticket) => !isArchivedTicket(ticket));
  const dashboardArchiveScopedTickets = accessibleTickets.filter((ticket) => (
    dashboardArchiveScope === "archived" ? isArchivedTicket(ticket) : !isArchivedTicket(ticket)
  )).filter((ticket) => {
    if (!dashboardCreatedFrom || !dashboardCreatedBefore) {
      return true;
    }
    const createdAt = Date.parse(ticket.createdAt);
    return createdAt >= Date.parse(dashboardCreatedFrom) && createdAt < Date.parse(dashboardCreatedBefore);
  });
  const learningPlanCoverageBaseTickets = dashboardArchiveScopedTickets.filter((ticket) => isCoverageTicket(ticket));
  const learningPlanOtherBaseTickets = dashboardArchiveScopedTickets.filter((ticket) => isLearningPlanOtherTicket(ticket));
  const supportDashboardBaseTickets = dashboardArchiveScopedTickets.filter((ticket) => (
    getTicketRoutingPolicy(ticket).key === getSupportTeamRoutingPolicy().key
  ));
  const customTeamDashboardBaseTickets = selectedDashboardTeamPolicy
    ? dashboardArchiveScopedTickets.filter((ticket) => getTicketRoutingPolicy(ticket).key === selectedDashboardTeamPolicy.key)
    : emptyTicketSummaryList;
  const activeLearningPlanCoverageTickets = activeAccessibleTickets.filter((ticket) => isCoverageTicket(ticket));
  const activeLearningPlanOtherTickets = activeAccessibleTickets.filter((ticket) => isLearningPlanOtherTicket(ticket));
  const activeLearningPlanTicketCount = activeLearningPlanCoverageTickets.length + activeLearningPlanOtherTickets.length;
  const activeSupportDashboardTickets = activeAccessibleTickets.filter((ticket) => (
    getTicketRoutingPolicy(ticket).key === getSupportTeamRoutingPolicy().key
  ));
  const activeCustomTeamDashboardTickets = selectedDashboardTeamPolicy
    ? activeAccessibleTickets.filter((ticket) => getTicketRoutingPolicy(ticket).key === selectedDashboardTeamPolicy.key)
    : emptyTicketSummaryList;
  const overviewTicketCount = isCoverageDashboardView
    ? activeLearningPlanTicketCount
    : isAdminDashboardView || adminView === "management"
      ? activeAccessibleTickets.length
      : isCustomTeamDashboardView
        ? activeCustomTeamDashboardTickets.length
      : activeSupportDashboardTickets.length;
  const overviewTicketCountLabel = isCoverageDashboardView
    ? "Learning Plan Tickets"
    : isAdminDashboardView || adminView === "management"
      ? "All Tickets"
      : isCustomTeamDashboardView
        ? `${selectedDashboardTeamPolicy?.label || "Team"} Tickets`
      : "Support Tickets";
  const overviewTicketBreakdownItems = isCoverageDashboardView
    ? [
        { label: "Coverage", value: activeLearningPlanCoverageTickets.length },
        { label: "Others", value: activeLearningPlanOtherTickets.length },
      ]
    : [];
  const dashboardBaseTickets = isCoverageDashboardView
    ? (isLearningPlanCoverageSection ? learningPlanCoverageBaseTickets : learningPlanOtherBaseTickets)
    : isAdminDashboardView
      ? dashboardArchiveScopedTickets
      : isCustomTeamDashboardView
        ? customTeamDashboardBaseTickets
      : supportDashboardBaseTickets;
  const learningPlanCoverageAssignmentScopedTickets = filterDashboardTicketsByAssignee(
    learningPlanCoverageBaseTickets,
    dashboardAssignedFilter,
    dashboardSessionAgentId,
  );
  const learningPlanOtherAssignmentScopedTickets = filterDashboardTicketsByAssignee(
    learningPlanOtherBaseTickets,
    dashboardAssignedFilter,
    dashboardSessionAgentId,
  );
  const dashboardAssignmentScopedTickets = filterDashboardTicketsByAssignee(
    dashboardBaseTickets,
    dashboardAssignedFilter,
    dashboardSessionAgentId,
  );
  const coveragePriorityReferenceDate = new Date();
  const quickResolutionTickets = dashboardAssignmentScopedTickets.filter(isDashboardQuickResolutionTicket);
  const scopedDashboardTickets = filterDashboardTickets(dashboardAssignmentScopedTickets, dashboardTicketFilter);
  const visibleDashboardTickets = [...scopedDashboardTickets]
    .filter((ticket) => {
      if (!normalizedDashboardSearch) {
        return true;
      }

      const searchableFields = [
        getDisplayedChatReference(ticket),
        ticket.id,
        ...getDashboardRequesterColumnSummary(ticket, { preferCoverageInquiry: isLearningPlanCoverageSection }).searchTerms,
        ...getDashboardRelatedPersonSearchTerms(ticket),
        ticket.subject,
        ticket.submittedForLearner?.fullName,
        ticket.submittedForLearner?.email,
        ticket.submittedForLearner?.externalLearnerId,
        formatRequesterRoleLabel(ticket.requesterRole),
      ];

      return searchableFields.some((fieldValue) => {
        const normalizedFieldValue = normalizeConsoleSearchValue(fieldValue);
        if (normalizedFieldValue.includes(normalizedDashboardSearch)) {
          return true;
        }

        return compactConsoleSearchValue(normalizedFieldValue).includes(compactDashboardSearch);
      });
    })
    .sort((leftTicket, rightTicket) => {
      if (dashboardSortOrder === "priorityDesc") {
        const lifecycleDifference = compareTicketLifecycleRank(leftTicket, rightTicket);
        if (lifecycleDifference !== 0) {
          return lifecycleDifference;
        }

        if (isLearningPlanCoverageSection) {
          const sessionPriorityDifference = compareCoverageTicketUpcomingSessionPriority(
            leftTicket,
            rightTicket,
            coveragePriorityReferenceDate,
          );
          if (sessionPriorityDifference !== 0) {
            return sessionPriorityDifference;
          }
        }

        const priorityDifference = compareTicketPriority(leftTicket, rightTicket);
        if (priorityDifference !== 0) {
          return priorityDifference;
        }
      }

      if (dashboardSortOrder === "priorityAsc") {
        const lifecycleDifference = compareTicketLifecycleRank(leftTicket, rightTicket);
        if (lifecycleDifference !== 0) {
          return -lifecycleDifference;
        }

        const priorityDifference = compareTicketPriority(leftTicket, rightTicket);
        if (priorityDifference !== 0) {
          return -priorityDifference;
        }
      }

      const leftTimestamp = getDashboardTicketSortTimestamp(leftTicket);
      const rightTimestamp = getDashboardTicketSortTimestamp(rightTicket);
      return dashboardSortOrder === "oldest"
        ? leftTimestamp - rightTimestamp
        : rightTimestamp - leftTimestamp;
    });
  const dashboardDefaultTableTitle = isCoverageDashboardView
    ? (isLearningPlanCoverageSection ? "Coverage Tickets" : "Other Learning Plan Tickets")
    : isAdminDashboardView
      ? "All Tickets"
      : isCustomTeamDashboardView
        ? `${selectedDashboardTeamPolicy?.label || "Team"} Tickets`
      : "Support Tickets";
  const dashboardActiveTableTitle = dashboardTicketFilter === "all"
    ? dashboardDefaultTableTitle
    : getDashboardTableTitle(dashboardTicketFilter);
  const dashboardTableTitle = dashboardArchiveScope === "archived"
    ? dashboardTicketFilter === "all"
      ? (
        isCoverageDashboardView
          ? (isLearningPlanCoverageSection ? "Archived Coverage Tickets" : "Archived Other Learning Plan Tickets")
          : isAdminDashboardView
            ? "Archived Tickets"
            : isCustomTeamDashboardView
              ? `Archived ${selectedDashboardTeamPolicy?.label || "Team"} Tickets`
            : "Archived Support Tickets"
      )
      : `Archived ${dashboardActiveTableTitle}`
    : dashboardActiveTableTitle;
  const isArchiveMode = dashboardArchiveScope === "archived";
  const useCompactDashboardTable = true;
  const dashboardCellClassName = useCompactDashboardTable ? "px-3 py-3.5 align-middle" : "px-4 py-3.5";
  const hasDashboardViewOverrides = (
    dashboardTicketFilter !== "all"
    || dashboardDateFilter !== "all"
    || dashboardSortOrder !== defaultDashboardSortOrder
    || dashboardArchiveScope !== "active"
  );
  const dashboardResetActionLabel = isArchiveMode ? "Back to Active" : "Reset Filters";
  const dashboardAssignedFilterLabel = getDashboardAssignedFilterLabel(
    dashboardAssignedFilter,
    dashboardSessionAgentName,
    sortedAgents,
  );
  const dashboardAssignedFilterEmptyTarget = getDashboardAssignedFilterEmptyTargetLabel(
    dashboardAssignedFilter,
    dashboardSessionAgentName,
    sortedAgents,
  );
  const dashboardTableCountLabel = getDashboardTableCountLabel(
    dashboardTicketFilter,
    visibleDashboardTickets.length,
    scopedDashboardTickets.length,
    dashboardAssignmentScopedTickets.length,
    dashboardBaseTickets.length,
    Boolean(normalizedDashboardSearch),
    dashboardAssignedFilter !== "all",
    dashboardAssignedFilterLabel,
  );
  const dashboardTicketPageRequestKey = buildDashboardTicketPageSearchParams().toString();
  const hasCurrentServerDashboardPage = Boolean(
    serverDashboardPagination && serverDashboardRequestKey === dashboardTicketPageRequestKey,
  );
  const activeServerDashboardPagination = hasCurrentServerDashboardPage ? serverDashboardPagination : null;
  const hasPendingDashboardPageRequest = pendingDashboardRequestKey === dashboardTicketPageRequestKey;
  const shouldShowDashboardTableSkeleton = Boolean(
    isDashboardLikeView
    && hasCheckedTeamRoutingPolicies
    && !dashboardPageError
    && !activeServerDashboardPagination
    && isDashboardPageLoading
    && hasPendingDashboardPageRequest,
  );
  const dashboardDisplayedTickets = activeServerDashboardPagination
    ? serverDashboardTickets.filter((ticket) => (
      dashboardArchiveScope === "archived" ? isArchivedTicket(ticket) : !isArchivedTicket(ticket)
    ))
    : shouldShowDashboardTableSkeleton
      ? emptyTicketSummaryList
      : visibleDashboardTickets;
  // A column-header selection re-orders the loaded rows without hiding any of them.
  const dashboardSortedDisplayedTickets = sortTicketsByColumn(dashboardDisplayedTickets, dashboardColumnSort);
  const shouldShowDashboardRelatedPersonColumn = (
    isLearningPlanCoverageSection
    || dashboardDisplayedTickets.some(shouldShowDashboardRelatedPersonSummary)
  );
  const dashboardTableHeadings = useCompactDashboardTable
    ? [
        "Ticket",
        "Requester",
        ...(shouldShowDashboardRelatedPersonColumn ? ["Related Person"] : []),
        "Category",
        "Status",
        "Assigned Agent",
        "Created",
        "SLA",
        "Attachment",
        "Actions",
      ]
    : [
        "Chat ID",
        "Ticket ID",
        "Requester",
        ...(shouldShowDashboardRelatedPersonColumn ? ["Related Person"] : []),
        "Category",
        "Status",
        "Status Reason",
        "Assigned Agent",
        "Created",
        "SLA",
        "Attachment",
        "Actions",
      ];
  const dashboardCompactColumnWidths = shouldShowDashboardRelatedPersonColumn
    ? ["10%", "11%", "10%", "10%", "11.5%", "9.5%", "9%", "8%", "9.5%", "11.5%"]
    : ["11%", "15%", "11%", "12.5%", "11%", "10%", "8.5%", "9%", "12%"];
  const dashboardTableMinWidthClassName = dashboardCompactColumnWidths.length >= 10
    ? "min-w-[1040px]"
    : dashboardCompactColumnWidths.length === 9
      ? "min-w-[940px]"
      : "min-w-[860px]";
  const dashboardDisplayedTableCountLabel = activeServerDashboardPagination
    ? getServerDashboardTableCountLabel(
        activeServerDashboardPagination,
        Boolean(normalizedDashboardSearch),
        dashboardAssignedFilter !== "all",
        dashboardAssignedFilterLabel,
      )
    : shouldShowDashboardTableSkeleton
      ? "Loading tickets..."
      : dashboardTableCountLabel;
  const hasResolvedDashboardPage = Boolean(activeServerDashboardPagination);
  const hasAnyDashboardRowsReady = dashboardDisplayedTickets.length > 0 || hasResolvedDashboardPage;
  const isDashboardTableLoading = shouldShowDashboardTableSkeleton || (!hasAnyDashboardRowsReady && (
    isDashboardPageLoading
    || (isLoading && tickets.length === 0)
  ));
  const dashboardPaginationTotalPages = Math.max(activeServerDashboardPagination?.totalPages || 0, 1);
  const dashboardPaginationRangeLabel = activeServerDashboardPagination
    ? getDashboardPaginationRangeLabel(activeServerDashboardPagination)
    : "";
  const shouldShowDashboardPagination = Boolean(
    activeServerDashboardPagination && activeServerDashboardPagination.totalPages > 1,
  );
  const dashboardEmptyMessage = normalizedDashboardSearch
    ? "No matching tickets found for this search."
    : dashboardDateFilter !== "all"
      ? `No tickets match the current filters ${dashboardDateFilter === "today" ? "for today" : `in the ${dashboardDateFilterLabel.toLowerCase()}`}.`
    : dashboardArchiveScope === "archived"
      ? (
        isCoverageDashboardView
          ? (isLearningPlanCoverageSection ? "No archived coverage tickets found." : "No archived other learning plan tickets found.")
          : isAdminDashboardView
            ? "No archived tickets found."
            : isCustomTeamDashboardView
              ? `No archived ${selectedDashboardTeamPolicy?.label || "team"} tickets found.`
            : "No archived support tickets found."
      )
    : dashboardAssignedFilter !== "all"
      ? getDashboardAssignedFilterEmptyMessage(dashboardTicketFilter, dashboardAssignedFilterEmptyTarget)
      : isCoverageDashboardView && dashboardTicketFilter === "all"
        ? (isLearningPlanCoverageSection ? "No coverage tickets have been created yet." : "No transferred learning plan tickets have been created yet.")
        : isCustomTeamDashboardView && dashboardTicketFilter === "all"
          ? `No ${selectedDashboardTeamPolicy?.label || "team"} tickets are currently available.`
        : dashboardTicketFilter === "all" && !isAdminDashboardView
          ? "No support tickets are currently available."
          : getDashboardEmptyMessage(dashboardTicketFilter);
  const isConsoleOwnedBySignedInAgent = Boolean(
    consoleDetail
    && resolvedSessionAgentId
    && consoleDetail.ticket.assignedAgentId === resolvedSessionAgentId
  );
  const canAssignActiveTicket = Boolean(
    canAssignTickets
    && activeDetail
    && !activeResolutionReview
    && !activeTicketIsArchived,
  );
  const canTransferTicketToTeam = (
    ticket: Pick<TicketSummary, "technicalSubcategory" | "assignedTeam" | "isArchived"> & Partial<Pick<TicketSummary, "ticketState">>,
  ) => Boolean(
    !isArchivedTicket(ticket)
    && !isCoverageTicket(ticket)
    && (
      canAssignTickets
      || hasTeamRoutingDashboardAccess(accessSession, getTicketRoutingPolicy(ticket))
    ),
  );
  const canTransferActiveTicketToTeam = Boolean(
    activeDetail
    && !activeResolutionReview
    && canTransferTicketToTeam(activeDetail.ticket),
  );
  const isActiveTicketAlreadyAssigned = Boolean(activeDetail?.ticket.assignedAgentId);
  const canForceCloseConsoleChat = Boolean(consoleDetail)
    && consoleDetail.ticket.status === "Closed"
    && consoleDetail.ticket.chatState !== "closed";
  const transferTargetAgents = consoleDetail
    ? sortedAgents.filter((agent) => (
        agent.id !== consoleDetail.ticket.assignedAgentId
        && canReceiveTicketAssignment(agent, consoleDetail.ticket)
      ))
    : [];
  const pendingTransferRequests = activeAccessibleTickets
    .filter((ticket) => {
      const pendingTransferRequest = ticket.pendingTransferRequest;
      if (!pendingTransferRequest) {
        return false;
      }

      if (resolvedSessionAgentId) {
        return pendingTransferRequest.toAgentId === resolvedSessionAgentId;
      }

      return sanitizeAssignedAgentName(pendingTransferRequest.toAgentUsername) === sanitizeAssignedAgentName(session?.username || "");
    })
    .sort((leftTicket, rightTicket) => {
      const leftRequestedAt = Date.parse(leftTicket.pendingTransferRequest?.requestedAt || "");
      const rightRequestedAt = Date.parse(rightTicket.pendingTransferRequest?.requestedAt || "");
      return (Number.isNaN(rightRequestedAt) ? 0 : rightRequestedAt) - (Number.isNaN(leftRequestedAt) ? 0 : leftRequestedAt);
    });
  const pendingEscalationNotifications = activeAccessibleTickets
    .filter((ticket) => {
      const pendingEscalationNotification = ticket.pendingEscalationNotification;
      if (!pendingEscalationNotification) {
        return false;
      }

      if (resolvedSessionAgentId) {
        return pendingEscalationNotification.toAgentId === resolvedSessionAgentId;
      }

      return sanitizeAssignedAgentName(pendingEscalationNotification.toAgentUsername) === sanitizeAssignedAgentName(session?.username || "");
    })
    .sort((leftTicket, rightTicket) => {
      const leftRequestedAt = Date.parse(leftTicket.pendingEscalationNotification?.requestedAt || "");
      const rightRequestedAt = Date.parse(rightTicket.pendingEscalationNotification?.requestedAt || "");
      return (Number.isNaN(rightRequestedAt) ? 0 : rightRequestedAt) - (Number.isNaN(leftRequestedAt) ? 0 : leftRequestedAt);
    });
  const pendingTeamsCallNotifications = activeAccessibleTickets
    .filter((ticket) => {
      const pendingTeamsCallNotification = ticket.pendingTeamsCallNotification;
      if (!pendingTeamsCallNotification) {
        return false;
      }

      if (resolvedSessionAgentId) {
        return pendingTeamsCallNotification.toAgentId === resolvedSessionAgentId;
      }

      return sanitizeAssignedAgentName(pendingTeamsCallNotification.toAgentUsername) === sanitizeAssignedAgentName(session?.username || "");
    })
    .sort((leftTicket, rightTicket) => {
      const leftRequestedAt = Date.parse(leftTicket.pendingTeamsCallNotification?.requestedAt || "");
      const rightRequestedAt = Date.parse(rightTicket.pendingTeamsCallNotification?.requestedAt || "");
      return (Number.isNaN(rightRequestedAt) ? 0 : rightRequestedAt) - (Number.isNaN(leftRequestedAt) ? 0 : leftRequestedAt);
    });
  const waitingLiveChatNotifications = canUseTicketReceiving && myActualConsoleStatus === "Off"
    ? activeAccessibleTickets
      .filter((ticket) => (
        ticket.liveChatRequested
        && ticket.chatState !== "closed"
        && ticket.status !== "Closed"
        && !ticket.assignedAgentId
      ))
      .sort((leftTicket, rightTicket) => {
        const leftRequestedAt = Date.parse(leftTicket.liveChatRequestedAt || "");
        const rightRequestedAt = Date.parse(rightTicket.liveChatRequestedAt || "");
        return (Number.isNaN(rightRequestedAt) ? 0 : rightRequestedAt) - (Number.isNaN(leftRequestedAt) ? 0 : leftRequestedAt);
      })
    : emptyTicketSummaryList;
  const transferDecisionNotifications = activeAccessibleTickets
    .filter((ticket) => {
      const latestTransferDecision = ticket.latestTransferDecision;
      if (!latestTransferDecision || latestTransferDecision.requesterAcknowledged) {
        return false;
      }

      if (resolvedSessionAgentId) {
        return latestTransferDecision.fromAgentId === resolvedSessionAgentId;
      }

      return sanitizeAssignedAgentName(latestTransferDecision.fromAgentUsername) === sanitizeAssignedAgentName(session?.username || "");
    })
    .sort((leftTicket, rightTicket) => {
      const leftDecidedAt = Date.parse(leftTicket.latestTransferDecision?.decidedAt || "");
      const rightDecidedAt = Date.parse(rightTicket.latestTransferDecision?.decidedAt || "");
      return (Number.isNaN(rightDecidedAt) ? 0 : rightDecidedAt) - (Number.isNaN(leftDecidedAt) ? 0 : leftDecidedAt);
    });
  const escalationClosureNotifications = activeAccessibleTickets
    .filter((ticket) => {
      const latestEscalationClosure = ticket.latestEscalationClosure;
      if (!latestEscalationClosure || latestEscalationClosure.requesterAcknowledged) {
        return false;
      }

      if (resolvedSessionAgentId) {
        return latestEscalationClosure.fromAgentId === resolvedSessionAgentId;
      }

      return sanitizeAssignedAgentName(latestEscalationClosure.fromAgentUsername) === sanitizeAssignedAgentName(session?.username || "");
    })
    .sort((leftTicket, rightTicket) => {
      const leftClosedAt = Date.parse(leftTicket.latestEscalationClosure?.closedAt || "");
      const rightClosedAt = Date.parse(rightTicket.latestEscalationClosure?.closedAt || "");
      return (Number.isNaN(rightClosedAt) ? 0 : rightClosedAt) - (Number.isNaN(leftClosedAt) ? 0 : leftClosedAt);
    });
  const coverageTutorResponseNotifications = activeAccessibleTickets
    .filter((ticket) => {
      const latestCoverageTutorResponse = ticket.latestCoverageTutorResponse;
      if (!latestCoverageTutorResponse || latestCoverageTutorResponse.requesterAcknowledged) {
        return false;
      }

      if (resolvedSessionAgentId) {
        return latestCoverageTutorResponse.toAgentId === resolvedSessionAgentId;
      }

      return sanitizeAssignedAgentName(latestCoverageTutorResponse.toAgentUsername) === sanitizeAssignedAgentName(session?.username || "");
    })
    .sort((leftTicket, rightTicket) => {
      const leftRespondedAt = Date.parse(leftTicket.latestCoverageTutorResponse?.respondedAt || "");
      const rightRespondedAt = Date.parse(rightTicket.latestCoverageTutorResponse?.respondedAt || "");
      return (Number.isNaN(rightRespondedAt) ? 0 : rightRespondedAt) - (Number.isNaN(leftRespondedAt) ? 0 : leftRespondedAt);
    });
  const supportQueueNotifications = activeAccessibleTickets
    .filter((ticket) => Boolean(ticket.pendingSupportQueueNotification) && !dismissedNotificationKeys.has(getSupportQueueNotificationKey(ticket)))
    .sort((leftTicket, rightTicket) => {
      const leftCreatedAt = Date.parse(leftTicket.pendingSupportQueueNotification?.createdAt || leftTicket.createdAt || "");
      const rightCreatedAt = Date.parse(rightTicket.pendingSupportQueueNotification?.createdAt || rightTicket.createdAt || "");
      return (Number.isNaN(rightCreatedAt) ? 0 : rightCreatedAt) - (Number.isNaN(leftCreatedAt) ? 0 : leftCreatedAt);
    });
  const coverageTicketNotifications = activeAccessibleTickets
    .filter((ticket) => Boolean(ticket.pendingCoverageTicketNotification) && !dismissedNotificationKeys.has(getCoverageTicketNotificationKey(ticket)))
    .sort((leftTicket, rightTicket) => {
      const leftCreatedAt = Date.parse(leftTicket.pendingCoverageTicketNotification?.createdAt || leftTicket.createdAt || "");
      const rightCreatedAt = Date.parse(rightTicket.pendingCoverageTicketNotification?.createdAt || rightTicket.createdAt || "");
      return (Number.isNaN(rightCreatedAt) ? 0 : rightCreatedAt) - (Number.isNaN(leftCreatedAt) ? 0 : leftCreatedAt);
    });
  const learningPlanTransferNotifications = activeAccessibleTickets
    .filter((ticket) => Boolean(ticket.pendingLearningPlanTransferNotification) && !dismissedNotificationKeys.has(getLearningPlanTransferNotificationKey(ticket)))
    .sort((leftTicket, rightTicket) => {
      const leftTransferredAt = Date.parse(leftTicket.pendingLearningPlanTransferNotification?.transferredAt || leftTicket.updatedAt || "");
      const rightTransferredAt = Date.parse(rightTicket.pendingLearningPlanTransferNotification?.transferredAt || rightTicket.updatedAt || "");
      return (Number.isNaN(rightTransferredAt) ? 0 : rightTransferredAt) - (Number.isNaN(leftTransferredAt) ? 0 : leftTransferredAt);
    });
  const reworkNotifications = notificationLog.filter((item) => item.eventType === "resolution_review_returned"
    && item.isCurrent && !dismissedNotificationKeys.has(`log:${item.id}`));
  const totalAdminNotificationCount = supportQueueNotifications.length
    + pendingTransferRequests.length
    + pendingEscalationNotifications.length
    + pendingTeamsCallNotifications.length
    + waitingLiveChatNotifications.length
    + transferDecisionNotifications.length
    + escalationClosureNotifications.length
    + coverageTicketNotifications.length
    + learningPlanTransferNotifications.length
    + coverageTutorResponseNotifications.length
    + reworkNotifications.length
    + (resolutionReviewQueue?.length ?? 0);
  // "Dismiss all" clears this admin's informational alerts only. Alerts that
  // need a decision (transfer requests, escalations, Teams calls, waiting live
  // chats) stay in the list.
  const dismissibleAdminNotificationCount = supportQueueNotifications.length
    + coverageTicketNotifications.length
    + learningPlanTransferNotifications.length
    + transferDecisionNotifications.length
    + escalationClosureNotifications.length
    + coverageTutorResponseNotifications.length;
  const archivedNotificationLog = notificationLog
    .filter((item) => !item.isCurrent && !dismissedNotificationKeys.has(`log:${item.id}`))
    .slice(0, 12);
  const liveChatLocked = Boolean(consoleDetail) && (
    consoleDetail.ticket.status === "Closed" || consoleDetail.ticket.chatState === "closed"
  );
  const consoleWorkspaceReadOnly = Boolean(consoleDetail) && (
    consoleCaseScope === "all"
    || !isConsoleOwnedBySignedInAgent
    || liveChatLocked
  );
  const consoleWorkspaceReadOnlyMessage = !consoleDetail
    ? ""
    : canForceCloseConsoleChat
      ? "This ticket is already closed, but the live chat is still open. Use Force Close Chat to finalize it."
      : consoleCaseScope === "all"
      ? "All Cases is view-only. Switch to My Cases to reply, document, or use the AI assistant."
      : !isConsoleOwnedBySignedInAgent
        ? `This case is assigned to ${consoleDetail.ticket.assignedAgentName || "another agent"}.`
        : liveChatLocked
          ? "This case is closed, so the workspace is now view-only."
          : "";
  const consoleTransferHandoffNotice = consoleDetail
    && resolvedSessionAgentId
    && consoleDetail.ticket.assignedAgentId === resolvedSessionAgentId
    ? getLatestTransferHandoffNotice(consoleDetail.history, consoleDetail.ticket.assignedAgentName)
    : null;
  const hasConsoleWorkspaceBanner = Boolean(consoleWorkspaceReadOnlyMessage || consoleTransferHandoffNotice);
  const canTransferConsoleTicket = Boolean(consoleDetail)
    && !consoleWorkspaceReadOnly
    && !consoleDetail.ticket.pendingTransferRequest
    && consoleDetail.ticket.resolutionReview?.state !== "pending"
    && transferTargetAgents.length > 0;
  const consoleResolutionReviewPending = consoleDetail?.ticket.resolutionReview?.state === "pending";
  const isDocumentationReadOnly = Boolean(consoleDetail) && (
    consoleWorkspaceReadOnly
    || consoleDetail.ticket.status === "Closed"
  );
  const adminCanReplyToLiveChat = Boolean(consoleDetail?.ticket.liveChatRequested) && !consoleWorkspaceReadOnly;
  const activeAiThread = consoleDetail ? (aiThreads[consoleDetail.ticket.id] || []) : [];
  const documentationAutoStatusReason = !isDocumentationReadOnly
    ? getAutomaticDocumentationStatusReason(documentationTicketStatus)
    : "";
  const documentationResolvedStatusReason = documentationAutoStatusReason || documentationStatusReason;
  const documentationRequiresEscalationAssignee = documentationResolvedStatusReason === "Escalation";
  const documentationEscalationTargetAgents = sortedAgents.filter((agent) => agent.id !== consoleDetail?.ticket.assignedAgentId);
  const selectedDocumentationEscalationAgent = documentationEscalationTargetAgents.find(
    (agent) => String(agent.id) === documentationEscalationAgentId,
  ) || sortedAgents.find((agent) => String(agent.id) === documentationEscalationAgentId) || null;
  const documentationEscalationAssigneeLabel = documentationRequiresEscalationAssignee
    ? (selectedDocumentationEscalationAgent
      ? getAgentDisplayName(selectedDocumentationEscalationAgent)
      : (documentationDraft?.escalationAgentName || ""))
    : "";
  const documentationStatusReasonsForSelection = documentationTicketStatus && !documentationAutoStatusReason
    ? [...documentationStatusReasons[documentationTicketStatus]]
    : [];
  const documentationPageOneDirty = Boolean(consoleDetail && documentationDraft)
    && JSON.stringify(documentationDraft) !== JSON.stringify(normalizeDocumentationDraft(consoleDetail.ticket.documentation));
  const documentationPageTwoDirty = Boolean(consoleDetail) && (
    documentationTicketStatus !== deriveDocumentationTicketStatus(consoleDetail.ticket.status)
    || normalizeQuickTicketStatusReason(documentationResolvedStatusReason) !== normalizeQuickTicketStatusReason(consoleDetail.ticket.statusReason || "")
    || documentationEscalationAgentId !== deriveDocumentationEscalationAgentId(consoleDetail.ticket)
    || documentationEscalationNote !== deriveDocumentationEscalationNote(consoleDetail.ticket.documentation)
  );
  const documentationPageThreeDirty = Boolean(consoleDetail) && (
    documentationIssuesAddressed !== deriveDocumentationIssuesAddressed(
      consoleDetail.ticket.chatState,
      consoleDetail.ticket.documentation,
    )
  );
  const documentationWorkflowDirty = documentationPageOneDirty || documentationPageTwoDirty || documentationPageThreeDirty;
  const canMoveDocumentationForward = (
    documentationStep === 1
      ? true
      : !consoleResolutionReviewPending && (documentationStep === 2
        ? Boolean(
          documentationTicketStatus
          && documentationResolvedStatusReason
          && (!documentationRequiresEscalationAssignee || (documentationEscalationAgentId && documentationEscalationNote.trim())),
        )
        : Boolean(documentationIssuesAddressed))
  );
  const consoleDurationStart = consoleDetail ? getConsoleDurationStartInfo(consoleDetail.ticket) : null;
  const hasConsoleDetail = Boolean(consoleDetail);
  const consoleDetailTicketId = consoleDetail?.ticket.id || "";
  const consoleDetailTicketChatState = consoleDetail?.ticket.chatState || "";
  const consoleDurationStartedAt = consoleDurationStart?.startedAt || "";
  const persistedConsoleDurationMinutes = consoleDetail?.ticket.chatDurationMinutes ?? 0;
  const consoleDurationLabel = !consoleDetail
    ? ""
    : consoleDetail.ticket.chatState === "closed"
      ? formatConsoleDurationFromMinutes(persistedConsoleDurationMinutes)
      : consoleDurationStart
        ? formatConsoleDuration(
            consoleDurationStart.startedAt,
            getConsoleDurationEndTimestamp(consoleDetail.ticket, consoleTimerNow),
          )
        : "";

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  function isCurrentDashboardSession(expectedSession: AdminSession | null = sessionRef.current) {
    if (!isMountedRef.current) {
      return false;
    }

    if (!expectedSession?.username || !expectedSession.instanceId) {
      return true;
    }

    const currentSession = sessionRef.current;
    return Boolean(currentSession && isSameAdminSession(currentSession, expectedSession));
  }

  useEffect(() => {
    void loadDashboardRef.current();
  }, []);

  useEffect(() => {
    if (!session?.username || !session.instanceId) {
      return;
    }

    if (!consoleStatus) {
      return;
    }

    void syncAgentSessionHeartbeatRef.current(true);

    const intervalId = window.setInterval(() => {
      void syncAgentSessionHeartbeatRef.current(true);
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, [consoleStatus, session?.instanceId, session?.username]);

  useEffect(() => {
    if (adminView !== "console") {
      return;
    }

    if (consoleTicketId && !activeConsoleQueueTickets.some((ticket) => ticket.id === consoleTicketId)) {
      setConsoleTicketId("");
      setConsoleDetail(null);
    }
  }, [activeConsoleQueueTickets, adminView, consoleTicketId]);

  useEffect(() => {
    if (!consoleDetail) {
      setDocumentationDraft(null);
      setDocumentationStep(1);
      setDocumentationTicketStatus("");
      setDocumentationStatusReason("");
      setDocumentationEscalationAgentId("");
      setDocumentationEscalationNote("");
      setDocumentationIssuesAddressed("");
      setConsoleChatInput("");
      clearConsolePendingAttachmentsRef.current(true);
      setConsoleAiInput("");
      return;
    }

    const nextDocumentationStatusReason = consoleDetail.ticket.statusReason || "";
    setDocumentationDraft(normalizeDocumentationDraft(consoleDetail.ticket.documentation));
    setDocumentationStep(1);
    setDocumentationTicketStatus(deriveDocumentationTicketStatus(consoleDetail.ticket.status));
    setDocumentationStatusReason(nextDocumentationStatusReason);
    setDocumentationEscalationAgentId(deriveDocumentationEscalationAgentId(consoleDetail.ticket));
    setDocumentationEscalationNote(deriveDocumentationEscalationNote(consoleDetail.ticket.documentation));
    setDocumentationIssuesAddressed(
      deriveDocumentationIssuesAddressed(consoleDetail.ticket.chatState, consoleDetail.ticket.documentation),
    );
    setConsoleChatInput("");
    clearConsolePendingAttachmentsRef.current(true);
    setConsoleAiInput("");
    setAiThreads((currentThreads) => {
      if (currentThreads[consoleDetail.ticket.id]) {
        return currentThreads;
      }

      return {
        ...currentThreads,
        [consoleDetail.ticket.id]: [buildInitialAiMessage(consoleDetail.ticket, chatbotWorkflowConfigured)],
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Reset the console workspace only when the selected ticket changes.
  }, [consoleDetail?.ticket.id, chatbotWorkflowConfigured]);

  useEffect(() => {
    if (!activeDetail) {
      activeDocumentationBaselineRef.current = null;
      setActiveDocumentationDraft(null);
      return;
    }

    const nextDraft = isCoverageTicket(activeDetail.ticket)
      ? buildCoverageDocumentationDraft(activeDetail.ticket)
      : buildStandardDocumentationDraft(activeDetail.ticket);
    const nextBaseline = JSON.stringify(nextDraft);
    const previousBaseline = activeDocumentationBaselineRef.current;
    const canRestoreLocalStandardDraft = activeDetail.ticket.status === "Pending" && !activeDetail.ticket.isArchived;
    const locallySavedStandardDraft = isCoverageTicket(activeDetail.ticket) || !canRestoreLocalStandardDraft
      ? null
      : standardDocumentationDraftsRef.current[nextDraft.ticketId] || null;

    setActiveDocumentationDraft((currentDraft) => {
      const hasLocalDraftChanges = Boolean(
        currentDraft
        && currentDraft.ticketId === nextDraft.ticketId
        && previousBaseline?.ticketId === nextDraft.ticketId
        && JSON.stringify(currentDraft) !== previousBaseline.value,
      );

      if (hasLocalDraftChanges) {
        return currentDraft;
      }

      return locallySavedStandardDraft || nextDraft;
    });
    activeDocumentationBaselineRef.current = {
      ticketId: nextDraft.ticketId,
      value: nextBaseline,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Keep the active documentation draft in sync with the tracked ticket fields only.
  }, [activeDetail?.ticket.id, activeDetail?.ticket.updatedAt, activeDetail?.ticket.technicalSubcategory, activeDetail?.ticket.status, activeDetail?.ticket.isArchived]);

  useEffect(() => {
    standardDocumentationDraftsRef.current = standardDocumentationDraftsByTicketId;
  }, [standardDocumentationDraftsByTicketId]);

  useEffect(() => {
    consolePendingAttachmentsRef.current = consolePendingAttachments;
  }, [consolePendingAttachments]);

  useEffect(() => () => {
    revokeChatAttachmentPreviewUrls(consolePendingAttachmentsRef.current);
  }, []);

  useEffect(() => {
    if (adminView !== "console" || !consoleDetail) {
      previousConsoleChatStateRef.current = null;
      return;
    }

    const currentConsoleChatState = {
      ticketId: consoleDetail.ticket.id,
      chatState: consoleDetail.ticket.chatState,
    };
    const previousConsoleChatState = previousConsoleChatStateRef.current;

    if (
      previousConsoleChatState
      && previousConsoleChatState.ticketId === currentConsoleChatState.ticketId
      && previousConsoleChatState.chatState !== "closed"
      && currentConsoleChatState.chatState === "closed"
    ) {
      previousConsoleChatStateRef.current = null;
      collapseConsoleWorkspace();
      return;
    }

    previousConsoleChatStateRef.current = currentConsoleChatState;
  }, [adminView, consoleDetail]);

  useEffect(() => {
    setIsTransferMenuOpen(false);
    setTransferReason("");
  }, [consoleDetail?.ticket.id]);

  useEffect(() => {
    if (adminView !== "console") {
      return;
    }

    const intervalId = window.setInterval(() => {
      if (isBrowserTabHidden()) {
        return;
      }

      void refreshTicketsOnlyRef.current(true);

      if (consoleTicketId && !isConsoleOpening && !isSendingConsoleChat) {
        void refreshConsoleTicketDetailRef.current(consoleTicketId);
      }
    }, consolePollIntervalMs);

    return () => window.clearInterval(intervalId);
  }, [adminView, consoleTicketId, isConsoleOpening, isSendingConsoleChat]);

  // The ticket sheet is also a live conversation surface for direct tickets.
  // Poll it independently from the 10-second dashboard list refresh so a reply
  // is visible immediately when the admin returns to this browser tab.
  useEffect(() => {
    if (!activeTicketId || isOpening || isSendingActiveConversation) {
      return;
    }

    const refreshActiveConversation = () => {
      if (isBrowserTabHidden()) {
        return;
      }
      void fetchTicketDetail(activeTicketId)
        .then((detail) => syncDetailAcrossViews(detail))
        .catch(() => {
          // A transient refresh failure should not close the ticket sheet.
        });
    };

    refreshActiveConversation();
    const intervalId = window.setInterval(refreshActiveConversation, consolePollIntervalMs);
    document.addEventListener("visibilitychange", refreshActiveConversation);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refreshActiveConversation);
    };
    // fetchTicketDetail and syncDetailAcrossViews are stable function declarations in this component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTicketId, isOpening, isSendingActiveConversation]);

  useEffect(() => {
    if (!isDashboardLikeView) {
      return;
    }

    const ticketsIntervalId = window.setInterval(() => {
      // Keep polling even when the browser tab is hidden so a new ticket (or an
      // escalation / transfer notification) can trigger a desktop notification
      // while the admin is on another tab. Browsers throttle setInterval in
      // background tabs anyway, so the extra load is small.
      void loadDashboardTicketPageRef.current({ silent: true });
      void loadDashboardMetricsRef.current({ silent: true });
      void fetchNotificationLogRef.current()
        .then((nextNotificationLog) => setNotificationLog(nextNotificationLog))
        .catch(() => {
          // Notification log polling should not destabilize the visible ticket table.
        });
    }, dashboardTicketPollIntervalMs);

    const agentsIntervalId = window.setInterval(() => {
      if (isBrowserTabHidden()) {
        return;
      }

      void refreshAgentsOnlyRef.current(true);
    }, dashboardAgentPollIntervalMs);

    return () => {
      window.clearInterval(ticketsIntervalId);
      window.clearInterval(agentsIntervalId);
    };
  }, [isDashboardLikeView]);

  useEffect(() => {
    if (!isCoverageDashboardView) {
      return;
    }

    if (dashboardTicketFilter === "quickResolution" || dashboardTicketFilter === "booking" || dashboardTicketFilter === "escalation" || dashboardTicketFilter === "coverage") {
      setDashboardTicketFilter("all");
    }
  }, [dashboardTicketFilter, isCoverageDashboardView]);

  useEffect(() => {
    setDashboardPage(1);
  }, [
    adminView,
    dashboardArchiveScope,
    dashboardAssignedFilter,
    dashboardCreatedFrom,
    dashboardCreatedBefore,
    dashboardPageSize,
    dashboardSearch,
    dashboardSortOrder,
    dashboardTicketFilter,
    learningPlanTeamSection,
    selectedDashboardTeamKey,
  ]);

  useEffect(() => {
    if (!hasFullAdminAccess && dashboardAssignedFilter.startsWith("agent:")) {
      setDashboardAssignedFilter("all");
    }
  }, [dashboardAssignedFilter, hasFullAdminAccess]);

  useEffect(() => {
    if (!isDashboardLikeView || !hasCheckedTeamRoutingPolicies) {
      setServerDashboardTickets([]);
      setServerDashboardPagination(null);
      setServerDashboardRequestKey("");
      setPendingDashboardRequestKey("");
      setDashboardPageError("");
      setIsDashboardPageLoading(false);
      return;
    }

    const controller = new AbortController();
    void loadDashboardTicketPageRef.current({ signal: controller.signal });

    return () => controller.abort();
  }, [
    adminView,
    dashboardArchiveScope,
    dashboardAssignedFilter,
    dashboardCreatedFrom,
    dashboardCreatedBefore,
    dashboardPage,
    dashboardPageSize,
    dashboardSearch,
    dashboardSortOrder,
    dashboardTicketFilter,
    hasCheckedTeamRoutingPolicies,
    isDashboardLikeView,
    learningPlanTeamSection,
    selectedDashboardTeamKey,
  ]);

  useEffect(() => {
    if (!isDashboardLikeView || !hasCheckedTeamRoutingPolicies) {
      setServerDashboardMetrics(null);
      setServerDashboardMetricsRequestKey("");
      setPendingDashboardMetricsRequestKey("");
      setDashboardMetricsError("");
      setIsDashboardMetricsLoading(false);
      return;
    }

    const controller = new AbortController();
    void loadDashboardMetricsRef.current({ signal: controller.signal });

    return () => controller.abort();
  }, [
    adminView,
    dashboardArchiveScope,
    dashboardAssignedFilter,
    dashboardCreatedFrom,
    dashboardCreatedBefore,
    hasCheckedTeamRoutingPolicies,
    isDashboardLikeView,
    learningPlanTeamSection,
    selectedDashboardTeamKey,
  ]);

  useEffect(() => {
    const defaultAdminLandingView = getDefaultAdminLandingView(accessSession);
    let nextView = adminView;

    if (nextView === "dashboard" && !canViewSupportDashboard) {
      nextView = defaultAdminLandingView;
    }

    if (nextView === "console" && !canViewConsole) {
      nextView = defaultAdminLandingView;
    }

    if (nextView === "adminDashboard" && !canViewAdminDashboard) {
      nextView = defaultAdminLandingView;
    }

    if (nextView === "coverage" && !canViewLearningPlanTeam) {
      nextView = defaultAdminLandingView;
    }

    if (nextView === "management" && !canManageUsers) {
      nextView = defaultAdminLandingView;
    }

    if (isTeamDashboardView(nextView)) {
      const selectedPolicy = teamRoutingPolicies.find((policy) => policy.key === getTeamKeyFromDashboardView(nextView)) || null;
      if (!selectedPolicy && !hasCheckedTeamRoutingPolicies) {
        return;
      }
      if (!selectedPolicy || isBuiltInTeamPolicy(selectedPolicy) || (!hasFullAdminAccess && !hasTeamRoutingDashboardAccess(accessSession, selectedPolicy))) {
        nextView = defaultAdminLandingView;
      }
    }

    if (nextView !== adminView) {
      setAdminView(nextView);
      setDashboardSortOrder(getDefaultDashboardSortOrder(nextView === "coverage" && learningPlanTeamSection === "coverage"));
    }
  }, [accessSession, adminView, canManageUsers, canViewAdminDashboard, canViewConsole, canViewLearningPlanTeam, canViewSupportDashboard, hasCheckedTeamRoutingPolicies, hasFullAdminAccess, learningPlanTeamSection, teamRoutingPolicies]);

  useEffect(() => {
    const nextNotificationKeys = new Set<string>();
    const newSupportQueueTickets: TicketSummary[] = [];
    const newCoverageTickets: TicketSummary[] = [];
    const newLearningPlanTransfers: TicketSummary[] = [];
    const newTransferRequests: TicketSummary[] = [];
    const newEscalationNotifications: TicketSummary[] = [];
    const newTeamsCallNotifications: TicketSummary[] = [];
    const newWaitingLiveChatNotifications: TicketSummary[] = [];
    const newTransferDecisions: TicketSummary[] = [];
    const newEscalationClosures: TicketSummary[] = [];
    const newCoverageTutorResponses: TicketSummary[] = [];

    for (const ticket of supportQueueNotifications) {
      const pendingSupportQueueNotification = ticket.pendingSupportQueueNotification;
      if (!pendingSupportQueueNotification) {
        continue;
      }

      const notificationKey = `support-queue:${ticket.id}:${pendingSupportQueueNotification.reason}:${pendingSupportQueueNotification.createdAt}`;
      nextNotificationKeys.add(notificationKey);
      if (!seenTransferNotificationKeysRef.current.has(notificationKey)) {
        newSupportQueueTickets.push(ticket);
      }
    }

    for (const ticket of coverageTicketNotifications) {
      const pendingCoverageTicketNotification = ticket.pendingCoverageTicketNotification;
      if (!pendingCoverageTicketNotification) {
        continue;
      }

      const notificationKey = `coverage-ticket:${ticket.id}:${pendingCoverageTicketNotification.createdAt}`;
      nextNotificationKeys.add(notificationKey);
      if (!seenTransferNotificationKeysRef.current.has(notificationKey)) {
        newCoverageTickets.push(ticket);
      }
    }

    for (const ticket of learningPlanTransferNotifications) {
      const pendingLearningPlanTransferNotification = ticket.pendingLearningPlanTransferNotification;
      if (!pendingLearningPlanTransferNotification) {
        continue;
      }

      const notificationKey = `learning-plan-transfer:${ticket.id}:${pendingLearningPlanTransferNotification.transferredAt}:${pendingLearningPlanTransferNotification.fromTeam}:${pendingLearningPlanTransferNotification.toTeam}`;
      nextNotificationKeys.add(notificationKey);
      if (!seenTransferNotificationKeysRef.current.has(notificationKey)) {
        newLearningPlanTransfers.push(ticket);
      }
    }

    for (const ticket of pendingTransferRequests) {
      const pendingTransferRequest = ticket.pendingTransferRequest;
      if (!pendingTransferRequest) {
        continue;
      }

      const notificationKey = `request:${ticket.id}:${pendingTransferRequest.requestedAt}:${pendingTransferRequest.toAgentId}`;
      nextNotificationKeys.add(notificationKey);
      if (!seenTransferNotificationKeysRef.current.has(notificationKey)) {
        newTransferRequests.push(ticket);
      }
    }

    for (const ticket of pendingEscalationNotifications) {
      const pendingEscalationNotification = ticket.pendingEscalationNotification;
      if (!pendingEscalationNotification) {
        continue;
      }

      const notificationKey = `escalation:${ticket.id}:${pendingEscalationNotification.requestedAt}:${pendingEscalationNotification.toAgentId}`;
      nextNotificationKeys.add(notificationKey);
      if (!seenTransferNotificationKeysRef.current.has(notificationKey)) {
        newEscalationNotifications.push(ticket);
      }
    }

    for (const ticket of pendingTeamsCallNotifications) {
      const pendingTeamsCallNotification = ticket.pendingTeamsCallNotification;
      if (!pendingTeamsCallNotification) {
        continue;
      }

      const notificationKey = `teams-call:${ticket.id}:${pendingTeamsCallNotification.requestedAt}:${pendingTeamsCallNotification.toAgentId}`;
      nextNotificationKeys.add(notificationKey);
      if (!seenTransferNotificationKeysRef.current.has(notificationKey)) {
        newTeamsCallNotifications.push(ticket);
      }
    }

    for (const ticket of waitingLiveChatNotifications) {
      const notificationKey = `waiting-live-chat:${ticket.id}:${ticket.liveChatRequestedAt || ticket.createdAt}`;
      nextNotificationKeys.add(notificationKey);
      if (!seenTransferNotificationKeysRef.current.has(notificationKey)) {
        newWaitingLiveChatNotifications.push(ticket);
      }
    }

    for (const ticket of transferDecisionNotifications) {
      const latestTransferDecision = ticket.latestTransferDecision;
      if (!latestTransferDecision) {
        continue;
      }

      const notificationKey = `decision:${ticket.id}:${latestTransferDecision.status}:${latestTransferDecision.decidedAt}`;
      nextNotificationKeys.add(notificationKey);
      if (!seenTransferNotificationKeysRef.current.has(notificationKey)) {
        newTransferDecisions.push(ticket);
      }
    }

    for (const ticket of escalationClosureNotifications) {
      const latestEscalationClosure = ticket.latestEscalationClosure;
      if (!latestEscalationClosure) {
        continue;
      }

      const notificationKey = `escalation-closed:${ticket.id}:${latestEscalationClosure.closedAt}:${latestEscalationClosure.fromAgentId}`;
      nextNotificationKeys.add(notificationKey);
      if (!seenTransferNotificationKeysRef.current.has(notificationKey)) {
        newEscalationClosures.push(ticket);
      }
    }

    for (const ticket of coverageTutorResponseNotifications) {
      const latestCoverageTutorResponse = ticket.latestCoverageTutorResponse;
      if (!latestCoverageTutorResponse) {
        continue;
      }

      const notificationKey = `coverage-response:${ticket.id}:${latestCoverageTutorResponse.cardId}:${latestCoverageTutorResponse.respondedAt}`;
      nextNotificationKeys.add(notificationKey);
      if (!seenTransferNotificationKeysRef.current.has(notificationKey)) {
        newCoverageTutorResponses.push(ticket);
      }
    }

    if (!hasHydratedTransferNotificationsRef.current) {
      seenTransferNotificationKeysRef.current = nextNotificationKeys;
      hasHydratedTransferNotificationsRef.current = true;
      return;
    }

    // The API can surface a large backlog of unacknowledged tickets at once.
    // Only alert for the newest three, and create them oldest-to-newest so the
    // newest ticket finishes at the top of the native notification stack.
    for (const ticket of newSupportQueueTickets
      .slice(0, maximumVisibleDesktopTicketNotifications)
      .reverse()) {
      const pendingSupportQueueNotification = ticket.pendingSupportQueueNotification;
      if (!pendingSupportQueueNotification) {
        continue;
      }

      const notificationTitle = getSupportQueueNotificationTitle(pendingSupportQueueNotification);
      toast.info(`${notificationTitle} for ${ticket.id} from ${pendingSupportQueueNotification.requesterName || getRequesterDisplayName(ticket, "requester")}.`);
      showAdminDesktopNotificationRef.current(
        `support-queue:${ticket.id}:${pendingSupportQueueNotification.reason}:${pendingSupportQueueNotification.createdAt}`,
        notificationTitle,
        `${ticket.id} - ${pendingSupportQueueNotification.requesterName || getRequesterDisplayName(ticket)}`,
      );
    }

    for (const ticket of newCoverageTickets) {
      const pendingCoverageTicketNotification = ticket.pendingCoverageTicketNotification;
      if (!pendingCoverageTicketNotification) {
        continue;
      }

      toast.info(
        `New coverage ticket ${ticket.id} created for ${pendingCoverageTicketNotification.requesterName || getRequesterDisplayName(ticket, "requester")}.`,
      );
      showAdminDesktopNotificationRef.current(
        `coverage-ticket:${ticket.id}:${pendingCoverageTicketNotification.createdAt}`,
        "New Coverage Ticket",
        `${ticket.id} • ${pendingCoverageTicketNotification.requesterName || getRequesterDisplayName(ticket)}`,
      );
    }

    for (const ticket of newLearningPlanTransfers) {
      const pendingLearningPlanTransferNotification = ticket.pendingLearningPlanTransferNotification;
      if (!pendingLearningPlanTransferNotification) {
        continue;
      }

      toast.info(
        `${pendingLearningPlanTransferNotification.ticketId} moved from ${pendingLearningPlanTransferNotification.fromTeam} to ${pendingLearningPlanTransferNotification.toTeam}.`,
      );
      showAdminDesktopNotificationRef.current(
        `learning-plan-transfer:${ticket.id}:${pendingLearningPlanTransferNotification.transferredAt}:${pendingLearningPlanTransferNotification.fromTeam}:${pendingLearningPlanTransferNotification.toTeam}`,
        "Learning Plan Transfer",
        `${pendingLearningPlanTransferNotification.ticketId} • ${pendingLearningPlanTransferNotification.fromTeam} to ${pendingLearningPlanTransferNotification.toTeam}`,
      );
    }

    for (const ticket of newTransferRequests) {
      const pendingTransferRequest = ticket.pendingTransferRequest;
      if (!pendingTransferRequest) {
        continue;
      }

      toast.info(`New transfer request for ${ticket.id} from ${pendingTransferRequest.fromAgentName}.`);
      showAdminDesktopNotificationRef.current(
        `request:${ticket.id}:${pendingTransferRequest.requestedAt}:${pendingTransferRequest.toAgentId}`,
        "New Transfer Request",
        `${ticket.id} from ${pendingTransferRequest.fromAgentName}.`,
      );
    }

    for (const ticket of newEscalationNotifications) {
      const pendingEscalationNotification = ticket.pendingEscalationNotification;
      if (!pendingEscalationNotification) {
        continue;
      }

      toast.info(`Escalation notice received for ${pendingEscalationNotification.ticketId} from ${pendingEscalationNotification.fromAgentName}.`);
      showAdminDesktopNotificationRef.current(
        `escalation:${ticket.id}:${pendingEscalationNotification.requestedAt}:${pendingEscalationNotification.toAgentId}`,
        "Escalation Notice",
        `${pendingEscalationNotification.ticketId} from ${pendingEscalationNotification.fromAgentName}.`,
      );
    }

    for (const ticket of newTeamsCallNotifications) {
      const pendingTeamsCallNotification = ticket.pendingTeamsCallNotification;
      if (!pendingTeamsCallNotification) {
        continue;
      }

      toast.info(
        `Teams call request received for ${pendingTeamsCallNotification.ticketId} from ${pendingTeamsCallNotification.requesterName}.`,
      );
      showAdminDesktopNotificationRef.current(
        `teams-call:${ticket.id}:${pendingTeamsCallNotification.requestedAt}:${pendingTeamsCallNotification.toAgentId}`,
        "Teams Call Request",
        `${pendingTeamsCallNotification.ticketId} from ${pendingTeamsCallNotification.requesterName}.`,
      );
    }

    for (const ticket of newWaitingLiveChatNotifications) {
      toast.info(
        `Live chat is waiting for an available admin for ${ticket.id} (${getRequesterDisplayName(ticket)}).`,
      );
      showAdminDesktopNotificationRef.current(
        `waiting-live-chat:${ticket.id}:${ticket.liveChatRequestedAt || ticket.createdAt}`,
        "Waiting Live Chat",
        `${ticket.id} is waiting for an available admin.`,
      );
    }

    for (const ticket of newTransferDecisions) {
      const latestTransferDecision = ticket.latestTransferDecision;
      if (!latestTransferDecision) {
        continue;
      }

      toast.info(
        latestTransferDecision.status === "accepted"
          ? `Transfer accepted for ${ticket.id} by ${latestTransferDecision.decidedByName}.`
          : `Transfer declined for ${ticket.id} by ${latestTransferDecision.decidedByName}.`,
      );
      showAdminDesktopNotificationRef.current(
        `decision:${ticket.id}:${latestTransferDecision.status}:${latestTransferDecision.decidedAt}`,
        latestTransferDecision.status === "accepted" ? "Transfer Accepted" : "Transfer Declined",
        `${ticket.id} by ${latestTransferDecision.decidedByName}.`,
      );
    }

    for (const ticket of newEscalationClosures) {
      const latestEscalationClosure = ticket.latestEscalationClosure;
      if (!latestEscalationClosure) {
        continue;
      }

      toast.info(`Escalated ticket ${latestEscalationClosure.ticketId} was closed by ${latestEscalationClosure.closedByName}.`);
      showAdminDesktopNotificationRef.current(
        `escalation-closed:${ticket.id}:${latestEscalationClosure.closedAt}:${latestEscalationClosure.fromAgentId}`,
        "Escalated Ticket Closed",
        `${latestEscalationClosure.ticketId} was closed by ${latestEscalationClosure.closedByName}.`,
      );
    }

    for (const ticket of newCoverageTutorResponses) {
      const latestCoverageTutorResponse = ticket.latestCoverageTutorResponse;
      if (!latestCoverageTutorResponse) {
        continue;
      }

      const wasAccepted = latestCoverageTutorResponse.outcome === "accepted";
      toast.info(
        wasAccepted
          ? `Tutor accepted coverage session for ${ticket.id}. The ticket was closed automatically.`
          : `Tutor refused coverage session for ${ticket.id}.`,
      );
      showAdminDesktopNotificationRef.current(
        `coverage-response:${ticket.id}:${latestCoverageTutorResponse.cardId}:${latestCoverageTutorResponse.respondedAt}`,
        wasAccepted ? "Tutor Accepted • Ticket Closed" : "Tutor Refused",
        `${ticket.id} • ${latestCoverageTutorResponse.tutor}`,
      );
    }

    if (
      newSupportQueueTickets.length > 0
      || newCoverageTickets.length > 0
      || newLearningPlanTransfers.length > 0
      || newTransferRequests.length > 0
      || newEscalationNotifications.length > 0
      || newTeamsCallNotifications.length > 0
      || newWaitingLiveChatNotifications.length > 0
      || newTransferDecisions.length > 0
      || newEscalationClosures.length > 0
      || newCoverageTutorResponses.length > 0
    ) {
      playTransferNotificationSound();
    }

    seenTransferNotificationKeysRef.current = nextNotificationKeys;
  }, [coverageTicketNotifications, coverageTutorResponseNotifications, escalationClosureNotifications, learningPlanTransferNotifications, pendingEscalationNotifications, pendingTeamsCallNotifications, pendingTransferRequests, supportQueueNotifications, transferDecisionNotifications, waitingLiveChatNotifications]);

  useEffect(() => {
    if (!documentationTicketStatus) {
      if (documentationStatusReason) {
        setDocumentationStatusReason("");
      }
      return;
    }

    if (documentationAutoStatusReason) {
      if (documentationStatusReason !== documentationAutoStatusReason) {
        setDocumentationStatusReason(documentationAutoStatusReason);
      }
      return;
    }

    const allowedReasons = documentationStatusReasons[documentationTicketStatus] as readonly string[];
    if (!allowedReasons.includes(documentationStatusReason)) {
      setDocumentationStatusReason(getDefaultDocumentationStatusReason(documentationTicketStatus));
    }
  }, [documentationAutoStatusReason, documentationStatusReason, documentationTicketStatus]);

  useEffect(() => {
    if (!documentationRequiresEscalationAssignee) {
      if (documentationEscalationAgentId) {
        setDocumentationEscalationAgentId("");
      }
      if (documentationEscalationNote) {
        setDocumentationEscalationNote("");
      }
      return;
    }
  }, [
    documentationEscalationAgentId,
    documentationEscalationNote,
    documentationRequiresEscalationAssignee,
  ]);

  useEffect(() => {
    if (!isConsoleView || !hasConsoleDetail || !consoleDurationStartedAt) {
      return;
    }

    setConsoleTimerNow(Date.now());

    if (consoleDetailTicketChatState === "closed") {
      return;
    }

    const intervalId = window.setInterval(() => {
      setConsoleTimerNow(Date.now());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [
    isConsoleView,
    hasConsoleDetail,
    consoleDetailTicketId,
    consoleDetailTicketChatState,
    consoleDetail?.ticket.queueAssignedAt,
    consoleDetail?.ticket.liveChatRequestedAt,
    consoleDurationStartedAt,
  ]);

  const localDashboardMetrics: DashboardTicketMetrics = {
    total: dashboardAssignmentScopedTickets.length,
    open: dashboardAssignmentScopedTickets.filter(isDashboardOpenTicket).length,
    pending: dashboardAssignmentScopedTickets.filter(isDashboardPendingTicket).length,
    escalation: dashboardAssignmentScopedTickets.filter(isDashboardEscalationTicket).length,
    closed: dashboardAssignmentScopedTickets.filter(isDashboardClosedTicket).length,
    slaBreached: dashboardAssignmentScopedTickets.filter((ticket) => ticket.slaStatus === "Breached").length,
    coverage: dashboardAssignmentScopedTickets.filter((ticket) => isCoverageTicket(ticket)).length,
    quickResolution: quickResolutionTickets.length,
    booking: dashboardAssignmentScopedTickets.filter(isDashboardBookingTicket).length,
    sections: {
      coverage: learningPlanCoverageAssignmentScopedTickets.length,
      learningPlanOther: learningPlanOtherAssignmentScopedTickets.length,
    },
  };
  const dashboardMetricsRequestKey = buildDashboardMetricsSearchParams().toString();
  const hasCurrentServerDashboardMetrics = Boolean(
    serverDashboardMetrics && serverDashboardMetricsRequestKey === dashboardMetricsRequestKey,
  );
  const hasPendingDashboardMetricsRequest = pendingDashboardMetricsRequestKey === dashboardMetricsRequestKey;
  const shouldShowDashboardMetricsSkeleton = Boolean(
    isDashboardLikeView
    && hasCheckedTeamRoutingPolicies
    && !dashboardMetricsError
    && !hasCurrentServerDashboardMetrics
    && isDashboardMetricsLoading
    && hasPendingDashboardMetricsRequest,
  );
  const dashboardMetrics = hasCurrentServerDashboardMetrics ? serverDashboardMetrics : localDashboardMetrics;
  const kpis = [
    {
      label: "Open Tickets",
      value: dashboardMetrics.open,
      icon: TicketIcon,
      color: "text-info bg-info/10",
      filter: "open" as const,
    },
    {
      label: "Pending Tickets",
      value: dashboardMetrics.pending,
      icon: Clock,
      color: "text-warning bg-warning/10",
      filter: "pending" as const,
    },
    {
      label: "Booking Tickets",
      value: dashboardMetrics.booking,
      icon: CalendarDays,
      color: "text-primary bg-primary/10",
      filter: "booking" as const,
    },
    {
      label: "Escalation Tickets",
      value: dashboardMetrics.escalation,
      icon: AlertOctagon,
      color: "text-amber-700 bg-amber-100",
      filter: "escalation" as const,
    },
    {
      label: "Closed Tickets",
      value: dashboardMetrics.closed,
      icon: CheckCircle2,
      color: "text-success bg-success/10",
      filter: "closed" as const,
    },
    {
      label: "SLA Breaches",
      value: dashboardMetrics.slaBreached,
      icon: AlertOctagon,
      color: "bg-rose-100 text-rose-700",
      filter: "slaBreached" as const,
    },
    {
      label: "Coverage Tickets",
      value: dashboardMetrics.coverage,
      icon: FileText,
      color: "bg-primary/10 text-primary",
      filter: "coverage" as const,
    },
  ];

  function applyTeamRoutingPolicies(nextPolicies: TeamRoutingPolicy[]) {
    const safePolicies = nextPolicies.length ? nextPolicies : defaultTeamRoutingPolicies;
    setActiveTeamRoutingPolicies(safePolicies);
    setTeamRoutingPolicyState(safePolicies);
    setHasCheckedTeamRoutingPolicies(true);
  }

  async function fetchTeamRoutingPoliciesList() {
    const response = await fetch("/api/admin/teams", { cache: "no-store" });
    const payload = (await response.json().catch(() => null)) as TeamListResponse | null;

    if (!response.ok) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        throw new Error("Admin session is required.");
      }
      throw new Error(payload?.message || "We could not load support teams right now.");
    }

    return buildTeamRoutingPoliciesFromTeams(payload?.teams);
  }

  async function createTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const teamName = newTeamName.trim();
    const teamDescription = newTeamDescription.trim();
    if (!teamName) {
      toast.error("Team name is required.");
      return;
    }

    setIsCreatingTeam(true);
    try {
      const response = await fetch("/api/admin/teams", {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({
          name: teamName,
          description: teamDescription,
        }),
      });
      const payload = (await response.json().catch(() => null)) as TeamMutationResponse | null;
      if (!response.ok) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "Could not create this team.");
        return;
      }

      const createdPolicy = buildTeamRoutingPolicyFromTeam(payload?.team);
      let nextPolicies = teamRoutingPolicies;
      if (createdPolicy) {
        const policiesByKey = new Map(teamRoutingPolicies.map((policy) => [policy.key, policy]));
        policiesByKey.set(createdPolicy.key, createdPolicy);
        nextPolicies = [...policiesByKey.values()];
      }

      try {
        nextPolicies = await fetchTeamRoutingPoliciesList();
      } catch {
        // The team was created; keep the local optimistic policy until the next refresh.
      }

      applyTeamRoutingPolicies(nextPolicies);
      if (createdPolicy) {
        setManagementAccessTab(buildManagementTeamTabValue(createdPolicy.key));
      }
      setNewTeamName("");
      setNewTeamDescription("");
      toast.success(`${createdPolicy?.label || teamName} team created.`);
    } catch {
      toast.error("Could not create this team.");
    } finally {
      setIsCreatingTeam(false);
    }
  }

  async function saveTeamSettings(event: FormEvent<HTMLFormElement>, policy: TeamRoutingPolicy) {
    event.preventDefault();
    if (isBuiltInTeamPolicy(policy)) {
      return;
    }

    const draftName = (teamSettingsKey === policy.key ? teamSettingsName : policy.label).trim();
    const draftDescription = (teamSettingsKey === policy.key ? teamSettingsDescription : policy.description).trim();
    if (!draftName) {
      toast.error("Team name is required.");
      return;
    }

    setSavingTeamKey(policy.key);
    try {
      const response = await fetch(`/api/admin/teams/${encodeURIComponent(policy.key)}`, {
        method: "PATCH",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({
          name: draftName,
          description: draftDescription,
        }),
      });
      const payload = (await response.json().catch(() => null)) as TeamMutationResponse | null;
      if (!response.ok) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "Could not update this team.");
        return;
      }

      const updatedPolicy = buildTeamRoutingPolicyFromTeam(payload?.team);
      if (updatedPolicy) {
        const policiesByKey = new Map(teamRoutingPolicies.map((teamPolicy) => [teamPolicy.key, teamPolicy]));
        policiesByKey.set(updatedPolicy.key, updatedPolicy);
        applyTeamRoutingPolicies([...policiesByKey.values()]);
        setEditingTeamKey("");
        setTeamSettingsKey("");
        setTeamSettingsName("");
        setTeamSettingsDescription("");
      }

      void refreshTicketsOnly(true);
      toast.success(`${updatedPolicy?.label || draftName} team updated.`);
    } catch {
      toast.error("Could not update this team.");
    } finally {
      setSavingTeamKey("");
    }
  }

  async function disableTeam(policy: TeamRoutingPolicy) {
    if (isBuiltInTeamPolicy(policy)) {
      return;
    }

    if (typeof window !== "undefined" && !window.confirm(`Disable ${policy.label}? Active tickets must be moved or closed first.`)) {
      return;
    }

    setDisablingTeamKey(policy.key);
    try {
      const response = await fetch(`/api/admin/teams/${encodeURIComponent(policy.key)}`, {
        method: "DELETE",
        headers: buildAdminJsonHeaders(),
      });
      const payload = (await response.json().catch(() => null)) as TeamMutationResponse | null;
      if (!response.ok) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "Could not disable this team.");
        return;
      }

      const nextPolicies = teamRoutingPolicies.filter((teamPolicy) => teamPolicy.key !== policy.key);
      applyTeamRoutingPolicies(nextPolicies);
      setManagementAccessTab(buildManagementTeamTabValue(nextPolicies[0]?.key || supportTeamRoutingPolicy.key));
      setEditingTeamKey("");
      setTeamSettingsKey("");
      setTeamSettingsName("");
      setTeamSettingsDescription("");
      void refreshAgentsOnly(true);
      toast.success(`${policy.label} team disabled.`);
    } catch {
      toast.error("Could not disable this team.");
    } finally {
      setDisablingTeamKey("");
    }
  }

  // Dismissals only ever add up (a dismissed event never comes back; a new
  // event on the same ticket has a new key), so merging is always safe.
  function rememberDismissedNotificationKeys(keys: unknown) {
    if (!Array.isArray(keys)) {
      return;
    }
    const validKeys = keys.filter((key): key is string => typeof key === "string" && Boolean(key));
    if (validKeys.length === 0) {
      return;
    }
    setDismissedNotificationKeys((currentKeys) => {
      if (validKeys.every((key) => currentKeys.has(key))) {
        return currentKeys;
      }
      const nextKeys = new Set(currentKeys);
      validKeys.forEach((key) => nextKeys.add(key));
      return nextKeys;
    });
  }

  function forgetDismissedNotificationKeys(keys: string[]) {
    if (keys.length === 0) {
      return;
    }
    setDismissedNotificationKeys((currentKeys) => {
      const nextKeys = new Set(currentKeys);
      keys.forEach((key) => nextKeys.delete(key));
      return nextKeys;
    });
  }

  async function fetchTicketsList() {
    const response = await fetch("/api/admin/tickets", { cache: "no-store" });
    const payload = (await response.json().catch(() => null)) as ListResponse | null;

    if (!response.ok) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        throw new Error("Admin session is required.");
      }
      throw new Error(payload?.message || "We could not load tickets right now.");
    }

    rememberDismissedNotificationKeys(payload?.dismissedNotificationKeys);
    return payload?.tickets || [];
  }

  function getDashboardServerTeamKey() {
    if (isAdminDashboardView) {
      return "";
    }

    if (isCoverageDashboardView) {
      return getLearningPlanTeamRoutingPolicy().key;
    }

    if (isCustomTeamDashboardView) {
      return selectedDashboardTeamPolicy?.key || selectedDashboardTeamKey;
    }

    return getSupportTeamRoutingPolicy().key;
  }

  function getDashboardServerFilterParam(): AdminTicketDashboardFilterParam | "" {
    if (isCoverageDashboardView) {
      return isLearningPlanCoverageSection ? "coverage" : "learningPlanOther";
    }

    return dashboardTicketFilter === "all" ? "" : dashboardTicketFilter;
  }

  function getDashboardServerStatusParam(): DashboardStatusFilterParam | "" {
    if (!isCoverageDashboardView) {
      return "";
    }

    if (dashboardTicketFilter === "open") {
      return "Open";
    }

    if (dashboardTicketFilter === "pending") {
      return "Pending";
    }

    if (dashboardTicketFilter === "closed") {
      return "Closed";
    }

    return "";
  }

  function getDashboardServerSlaStatusParam() {
    return isCoverageDashboardView && dashboardTicketFilter === "slaBreached" ? "Breached" : "";
  }

  function buildDashboardTicketPageSearchParams() {
    const params = new URLSearchParams();
    params.set("page", String(dashboardPage));
    params.set("pageSize", String(dashboardPageSize));
    params.set("sort", dashboardSortOrder);
    params.set("archiveScope", dashboardArchiveScope);
    if (dashboardCreatedFrom && dashboardCreatedBefore) {
      params.set("createdFrom", dashboardCreatedFrom);
      params.set("createdBefore", dashboardCreatedBefore);
    }

    const teamKey = getDashboardServerTeamKey();
    if (teamKey) {
      params.set("team", teamKey);
    }

    const dashboardFilterParam = getDashboardServerFilterParam();
    if (dashboardFilterParam) {
      params.set("dashboardFilter", dashboardFilterParam);
    }

    const statusParam = getDashboardServerStatusParam();
    if (statusParam) {
      params.set("status", statusParam);
    }

    const slaStatusParam = getDashboardServerSlaStatusParam();
    if (slaStatusParam) {
      params.set("slaStatus", slaStatusParam);
    }

    const trimmedSearch = dashboardSearch.trim();
    if (trimmedSearch) {
      params.set("search", trimmedSearch);
    }

    if (dashboardAssignedFilter !== "all") {
      params.set("assigned", dashboardAssignedFilter);
    }

    return params;
  }

  async function fetchDashboardTicketPage(signal?: AbortSignal) {
    const params = buildDashboardTicketPageSearchParams();
    const requestKey = params.toString();
    const response = await fetch(`/api/admin/tickets?${requestKey}`, {
      cache: "no-store",
      signal,
    });
    const payload = (await response.json().catch(() => null)) as ListResponse | null;

    if (!response.ok) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        throw new Error("Admin session is required.");
      }
      throw new Error(payload?.message || "We could not load this ticket page right now.");
    }

    return {
      tickets: payload?.tickets || [],
      pagination: payload?.pagination || null,
      requestKey,
    };
  }

  async function loadDashboardTicketPage(options?: DashboardTicketPageLoadOptions) {
    if (!isDashboardLikeView || !hasCheckedTeamRoutingPolicies) {
      return;
    }

    const requestKey = buildDashboardTicketPageSearchParams().toString();
    if (dashboardPageLoadInFlightKeyRef.current === requestKey) {
      return;
    }
    dashboardPageLoadInFlightKeyRef.current = requestKey;

    if (!options?.silent) {
      setIsDashboardPageLoading(true);
      setDashboardPageError("");
      setPendingDashboardRequestKey(requestKey);
    }

    try {
      const result = await fetchDashboardTicketPage(options?.signal);
      if (options?.signal?.aborted || !isCurrentDashboardSession()) {
        return;
      }

      setServerDashboardTickets(result.tickets);
      setServerDashboardPagination(result.pagination);
      setServerDashboardRequestKey(result.requestKey);
      setDashboardPageError("");

      if (result.pagination?.isPaginated && result.pagination.page !== dashboardPage) {
        setDashboardPage(result.pagination.page);
      }
    } catch (fetchError) {
      if (options?.signal?.aborted) {
        return;
      }

      if (!options?.silent) {
        setServerDashboardTickets([]);
        setServerDashboardPagination(null);
        setServerDashboardRequestKey("");
        setDashboardPageError(fetchError instanceof Error ? fetchError.message : "We could not load this ticket page right now.");
      }
    } finally {
      if (dashboardPageLoadInFlightKeyRef.current === requestKey) {
        dashboardPageLoadInFlightKeyRef.current = "";
      }
      if (!options?.silent) {
        setPendingDashboardRequestKey((currentKey) => (currentKey === requestKey ? "" : currentKey));
      }
      if (!options?.silent) {
        setIsDashboardPageLoading(false);
      }
    }
  }

  function getDashboardMetricsFilterParam(): AdminTicketDashboardFilterParam | "" {
    if (!isCoverageDashboardView) {
      return "";
    }

    return isLearningPlanCoverageSection ? "coverage" : "learningPlanOther";
  }

  function buildDashboardMetricsSearchParams() {
    const params = new URLSearchParams();
    params.set("archiveScope", dashboardArchiveScope);
    if (dashboardCreatedFrom && dashboardCreatedBefore) {
      params.set("createdFrom", dashboardCreatedFrom);
      params.set("createdBefore", dashboardCreatedBefore);
    }

    const teamKey = getDashboardServerTeamKey();
    if (teamKey) {
      params.set("team", teamKey);
    }

    const dashboardFilterParam = getDashboardMetricsFilterParam();
    if (dashboardFilterParam) {
      params.set("dashboardFilter", dashboardFilterParam);
    }

    if (dashboardAssignedFilter !== "all") {
      params.set("assigned", dashboardAssignedFilter);
    }

    return params;
  }

  async function fetchDashboardMetrics(signal?: AbortSignal) {
    const params = buildDashboardMetricsSearchParams();
    const response = await fetch(`/api/admin/tickets/metrics?${params.toString()}`, {
      cache: "no-store",
      signal,
    });
    const payload = (await response.json().catch(() => null)) as DashboardMetricsResponse | null;

    if (!response.ok) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        throw new Error("Admin session is required.");
      }
      throw new Error(payload?.message || "We could not load ticket metrics right now.");
    }

    return payload?.metrics || null;
  }

  async function loadDashboardMetrics(options?: DashboardMetricsLoadOptions) {
    if (!isDashboardLikeView || !hasCheckedTeamRoutingPolicies) {
      return;
    }

    const requestKey = buildDashboardMetricsSearchParams().toString();
    if (dashboardMetricsLoadInFlightKeyRef.current === requestKey) {
      return;
    }
    dashboardMetricsLoadInFlightKeyRef.current = requestKey;

    if (!options?.silent) {
      setIsDashboardMetricsLoading(true);
      setPendingDashboardMetricsRequestKey(requestKey);
      setDashboardMetricsError("");
    }

    try {
      const nextMetrics = await fetchDashboardMetrics(options?.signal);
      if (options?.signal?.aborted || !isCurrentDashboardSession()) {
        return;
      }

      setServerDashboardMetrics(nextMetrics);
      setServerDashboardMetricsRequestKey(requestKey);
      setDashboardMetricsError("");
    } catch (fetchError) {
      if (options?.signal?.aborted) {
        return;
      }

      setServerDashboardMetrics(null);
      setServerDashboardMetricsRequestKey("");
      setDashboardMetricsError(fetchError instanceof Error ? fetchError.message : "We could not load ticket metrics right now.");
    } finally {
      if (dashboardMetricsLoadInFlightKeyRef.current === requestKey) {
        dashboardMetricsLoadInFlightKeyRef.current = "";
      }
      if (!options?.silent) {
        setPendingDashboardMetricsRequestKey((currentKey) => (currentKey === requestKey ? "" : currentKey));
      }
      if (!options?.silent) {
        setIsDashboardMetricsLoading(false);
      }
    }
  }

  async function fetchAgentsList(options: { refreshLegacy?: boolean } = {}) {
    const params = new URLSearchParams();
    if (options.refreshLegacy !== true) {
      params.set("refreshLegacy", "false");
    }
    const queryString = params.toString();
    const response = await fetch(`/api/admin/accounts${queryString ? `?${queryString}` : ""}`);
    const payload = (await response.json().catch(() => null)) as ListResponse | null;

    if (!response.ok) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        throw new Error("Admin session is required.");
      }
      throw new Error(payload?.message || "We could not load support accounts right now.");
    }

    return payload?.accounts || payload?.agents || [];
  }

  async function fetchNotificationLog() {
    const notificationSession = sessionRef.current;
    if (!notificationSession?.username || !notificationSession.instanceId) {
      return [];
    }

    const response = await fetch("/api/admin/notifications?limit=20", { cache: "no-store" });
    const payload = (await response.json().catch(() => null)) as NotificationLogResponse | null;

    if (!response.ok) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        throw new Error("Admin session is required.");
      }
      throw new Error(payload?.message || "We could not load the notification log right now.");
    }

    if (isCurrentDashboardSession(notificationSession)) {
      setResolutionReviewQueue(payload?.resolutionReviewQueue ?? null);
    }
    return payload?.notifications || [];
  }

  function syncConsoleStatusFromAgents(nextAgents: AdminAgent[]) {
    if (!isCurrentDashboardSession()) {
      return;
    }

    const signedInAgent = nextAgents.find((agent) => (
      (session?.id && agent.id === session.id)
      || (session?.username && agent.username === session.username)
    ));

    if (!signedInAgent) {
      return;
    }

    const nextStatus = signedInAgent.sessionActive
      ? normalizeAdminSelectableConsoleStatus(signedInAgent.selectedConsoleStatus || signedInAgent.consoleStatus)
      : "Off";

    if (pendingConsoleStatusRef.current && nextStatus !== pendingConsoleStatusRef.current) {
      return;
    }

    if (pendingConsoleStatusRef.current === nextStatus) {
      pendingConsoleStatusRef.current = null;
      setIsUpdatingConsoleStatus(false);
    }

    setConsoleStatus((currentStatus) => currentStatus === nextStatus ? currentStatus : nextStatus);
    if (sessionRef.current) {
      persistAdminSessionState({
        ...sessionRef.current,
        id: sessionRef.current.id || signedInAgent.id,
        username: sessionRef.current.username || signedInAgent.username,
        fullName: sessionRef.current.fullName || signedInAgent.fullName,
        email: sessionRef.current.email ?? signedInAgent.email,
        role: sessionRef.current.role || signedInAgent.role,
        instanceId: sessionRef.current.instanceId || "",
        sessionActive: signedInAgent.sessionActive,
        consoleStatus: normalizeAdminConsoleStatus(signedInAgent.consoleStatus),
        selectedConsoleStatus: nextStatus,
        teamAccess: signedInAgent.teamAccess,
        teamAccessKeys: signedInAgent.teamAccessKeys,
      });
    }
  }

  async function loadDashboard() {
    if (loadDashboardInFlightRef.current) {
      return;
    }
    loadDashboardInFlightRef.current = true;
    setIsLoading(true);
    setError("");

    try {
      const requestSession = sessionRef.current;
      const shouldTrackInitialAgentLoad = agents.length === 0;
      if (shouldTrackInitialAgentLoad) {
        setIsAgentsLoading(true);
      }

      const ticketsPromise = fetchTicketsList()
        .then((tickets) => ({ tickets, error: null as unknown }))
        .catch((fetchError) => ({ tickets: null, error: fetchError }));
      const agentsPromise = fetchAgentsList()
        .then((nextAgents) => ({ agents: nextAgents, error: null as unknown }))
        .catch((fetchError) => ({ agents: null, error: fetchError }));
      const teamsPromise = fetchTeamRoutingPoliciesList()
        .then((policies) => ({ policies, error: null as unknown }))
        .catch((fetchError) => ({ policies: null, error: fetchError }));
      const migrationStatusPromise = fetch("/api/migration-status")
        .then(async (response) => ((await response.json().catch(() => null)) as MigrationStatusResponse | null))
        .catch(() => null);
      const notificationLogPromise = fetchNotificationLog()
        .then((nextNotificationLog) => nextNotificationLog)
        .catch(() => [] as AdminNotificationLogItem[]);

      void agentsPromise
        .then((agentsResult) => {
          if (!isCurrentDashboardSession(requestSession)) {
            return;
          }

          if (!agentsResult.agents) {
            setError((currentError) => (
              currentError
              || (agentsResult.error instanceof Error
                ? agentsResult.error.message
                : "We could not load support accounts right now.")
            ));
            return;
          }

          setAgents(agentsResult.agents);
          syncConsoleStatusFromAgents(agentsResult.agents);
        })
        .finally(() => {
          if (shouldTrackInitialAgentLoad && isCurrentDashboardSession(requestSession)) {
            setIsAgentsLoading(false);
          }
        });

      void teamsPromise.then((teamsResult) => {
        if (!isCurrentDashboardSession(requestSession)) {
          return;
        }

        if (teamsResult.policies) {
          applyTeamRoutingPolicies(teamsResult.policies);
        }
        setHasCheckedTeamRoutingPolicies(true);
      });

      void migrationStatusPromise.then((migrationStatusPayload) => {
        if (!isCurrentDashboardSession(requestSession)) {
          return;
        }

        setChatbotWorkflowConfigured(
          Boolean(
            migrationStatusPayload?.nativeAssistantConfigured
            ?? migrationStatusPayload?.adminAiWebhookConfigured
            ?? migrationStatusPayload?.chatbotWebhookConfigured,
          ),
        );
      });

      void notificationLogPromise.then((nextNotificationLog) => {
        if (!isCurrentDashboardSession(requestSession)) {
          return;
        }

        setNotificationLog(nextNotificationLog);
      });

      const verifiedSession = await revalidateAdminSession({ silent: true });
      if (!verifiedSession || !isCurrentDashboardSession(requestSession)) {
        return;
      }

      const ticketsResult = await ticketsPromise;
      if (ticketsResult.error) {
        throw ticketsResult.error;
      }
      if (!ticketsResult.tickets || !isCurrentDashboardSession(requestSession)) {
        return;
      }
      setTickets(ticketsResult.tickets);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : "We could not load the dashboard right now.");
    } finally {
      loadDashboardInFlightRef.current = false;
      setIsLoading(false);
    }
  }

  async function refreshTicketsOnly(silent = false) {
    if (refreshTicketsInFlightRef.current) {
      pendingTicketsRefreshRef.current = true;
      return;
    }
    refreshTicketsInFlightRef.current = true;
    try {
      const [nextTickets, nextNotificationLog] = await Promise.all([
        fetchTicketsList(),
        fetchNotificationLog().catch(() => null),
      ]);
      setTickets(nextTickets);
      if (isDashboardLikeView) {
        void loadDashboardTicketPage({ silent: true });
        void loadDashboardMetrics({ silent: true });
      }
      if (nextNotificationLog !== null) {
        setNotificationLog(nextNotificationLog);
      }

      const currentActiveTicketId = activeDetail?.ticket.id || "";
      if (currentActiveTicketId) {
        const previousActiveTicket = activeDetail?.ticket;
        const nextActiveTicket = nextTickets.find((ticket) => ticket.id === currentActiveTicketId);
        const shouldForceCoverageDetailRefresh = Boolean(previousActiveTicket && isCoverageTicket(previousActiveTicket));
        const coverageResponseChanged = (
          (previousActiveTicket?.latestCoverageTutorResponse?.cardId || "") !== (nextActiveTicket?.latestCoverageTutorResponse?.cardId || "")
          || (previousActiveTicket?.latestCoverageTutorResponse?.respondedAt || "") !== (nextActiveTicket?.latestCoverageTutorResponse?.respondedAt || "")
          || (previousActiveTicket?.latestCoverageTutorResponse?.outcome || "") !== (nextActiveTicket?.latestCoverageTutorResponse?.outcome || "")
        );
        const activeTicketChanged = Boolean(
          nextActiveTicket
          && previousActiveTicket
          && (
            shouldForceCoverageDetailRefresh
            || (
            nextActiveTicket.updatedAt !== previousActiveTicket.updatedAt
            || nextActiveTicket.status !== previousActiveTicket.status
            || nextActiveTicket.statusReason !== previousActiveTicket.statusReason
            || coverageResponseChanged
            )
          )
        );

        if (activeTicketChanged) {
          try {
            const refreshedDetail = await fetchTicketDetail(currentActiveTicketId);
            syncDetailAcrossViews(refreshedDetail);
          } catch {
            // Keep the visible detail stable; the next successful poll will recover.
          }
        }
      }
    } catch (fetchError) {
      if (!silent) {
        setError(fetchError instanceof Error ? fetchError.message : "We could not load tickets right now.");
      }
    } finally {
      refreshTicketsInFlightRef.current = false;
      if (pendingTicketsRefreshRef.current) {
        pendingTicketsRefreshRef.current = false;
        void refreshTicketsOnly(true);
      }
    }
  }

  async function refreshAgentsOnly(silent = false) {
    if (refreshAgentsInFlightRef.current) {
      pendingAgentsRefreshRef.current = true;
      return;
    }
    refreshAgentsInFlightRef.current = true;
    try {
      const requestSession = sessionRef.current;
      const nextAgents = await fetchAgentsList();
      if (!isCurrentDashboardSession(requestSession)) {
        return;
      }
      setAgents(nextAgents);
      syncConsoleStatusFromAgents(nextAgents);
    } catch (fetchError) {
      if (!silent) {
        setError(fetchError instanceof Error ? fetchError.message : "We could not load support accounts right now.");
      }
    } finally {
      refreshAgentsInFlightRef.current = false;
      if (pendingAgentsRefreshRef.current) {
        pendingAgentsRefreshRef.current = false;
        void refreshAgentsOnly(true);
      }
    }
  }

  async function syncAgentSessionHeartbeat(silent = false, statusOverride?: AdminSelectableConsoleStatus) {
    if (!session?.username || !session.instanceId) {
      return true;
    }

    try {
      const response = await fetch("/api/admin/session-heartbeat", {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({
          consoleStatus: statusOverride || consoleStatus,
        }),
      });

      const payload = (await response.json().catch(() => null)) as AdminSessionHeartbeatResponse | null;
      const responseAdmin = payload?.admin || null;
      if (responseAdmin && !isSameAdminSession(sessionRef.current, responseAdmin)) {
        if (isSameAdminIdentity(sessionRef.current, responseAdmin)) {
          persistAdminSessionState(responseAdmin);
        } else {
          redirectForEndedAdminSession("Your admin session changed. Please sign in again.");
          return false;
        }
      }

      if (payload?.sessionReplaced) {
        redirectForEndedAdminSession("This support session was replaced by another sign-in. Please sign in again.");
        return false;
      }

      if (payload?.sessionActive === false) {
        redirectForEndedAdminSession("Your admin session ended. Please sign in again.");
        return false;
      }

      if (!response.ok && !silent) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return false;
        }
        toast.error(payload?.message || "We could not refresh the agent session right now.");
      }

      if (response.ok) {
        if (responseAdmin) {
          persistAdminSessionState(responseAdmin);
        }
        void refreshAgentsOnly(true);
      }

      return response.ok;
    } catch {
      if (!silent) {
        toast.error("We could not refresh the agent session right now.");
      }

      return false;
    }
  }

  function applyUpdatedAgentState(updatedAgent: AdminAgent) {
    setAgents((prev) => {
      const hasExistingAgent = prev.some((agent) => agent.id === updatedAgent.id);
      if (hasExistingAgent) {
        return prev.map((agent) => (agent.id === updatedAgent.id ? { ...agent, ...updatedAgent } : agent));
      }
      return [...prev, updatedAgent];
    });

    const currentSession = sessionRef.current;
    const isUpdatedSignedInAgent = (
      (currentSession?.id && updatedAgent.id === currentSession.id)
      || (currentSession?.username && updatedAgent.username === currentSession.username)
    );
    if (!isUpdatedSignedInAgent || !currentSession) {
      return;
    }

    const nextSession = {
      ...currentSession,
      role: updatedAgent.role || currentSession.role,
      fullName: updatedAgent.fullName || currentSession.fullName,
      email: updatedAgent.email ?? currentSession.email,
      legacySupportAccess: updatedAgent.legacySupportAccess,
      legacyOperationsAccess: updatedAgent.legacyOperationsAccess,
      legacyAdminAccess: updatedAgent.legacyAdminAccess,
      entraDirectoryAdmin: updatedAgent.entraDirectoryAdmin,
      teamAccess: updatedAgent.teamAccess,
      teamAccessKeys: updatedAgent.teamAccessKeys,
    };
    persistAdminSessionState(nextSession);

    const nextLandingView = getDefaultAdminLandingView(nextSession);
    if (adminView === "dashboard" && !hasSupportTeamDashboardAccess(nextSession)) {
      setAdminView(nextLandingView);
    }
    if (adminView === "console" && !hasAnyTeamRoutingDashboardAccess(nextSession)) {
      setAdminView(nextLandingView);
    }
    if (adminView === "coverage" && !hasLearningPlanTeamDashboardAccess(nextSession)) {
      setAdminView(nextLandingView);
    }
    if (isTeamDashboardView(adminView)) {
      const currentTeamKey = getTeamKeyFromDashboardView(adminView);
      const currentPolicy = teamRoutingPolicies.find((policy) => policy.key === currentTeamKey) || null;
      if (!currentPolicy || !hasTeamRoutingDashboardAccess(nextSession, currentPolicy)) {
        setAdminView(nextLandingView);
      }
    }
  }

  async function toggleTicketAccess(agent: AdminAgent, accessKind: TicketAccessKind, nextValue: boolean): Promise<boolean> {
    const payloadKey = accessKind === "support" ? "supportAccess" : "operationsAccess";
    const accessLabel = accessKind === "support" ? "Support" : "Learning Plan";
    setTogglingAccessIds((prev) => new Set(prev).add(agent.id));
    try {
      const response = await fetch(`/api/admin/accounts/${agent.id}`, {
        method: "PATCH",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({ [payloadKey]: nextValue }),
      });
      const payload = (await response.json().catch(() => null)) as { agent?: AdminAgent; message?: string } | null;
      if (!response.ok) {
        toast.error(payload?.message || `Could not update ${accessLabel.toLowerCase()} access.`);
        return false;
      }
      const updatedAgent = payload?.agent;
      if (updatedAgent) {
        applyUpdatedAgentState(updatedAgent);
      }
      void refreshAgentsOnly(true);
      toast.success(`${accessLabel} access ${nextValue ? "enabled" : "disabled"} for ${agent.fullName || agent.username}.`);
      return true;
    } catch {
      toast.error(`Could not update ${accessLabel.toLowerCase()} access.`);
      return false;
    } finally {
      setTogglingAccessIds((prev) => {
        const next = new Set(prev);
        next.delete(agent.id);
        return next;
      });
    }
  }

  async function toggleSupportAccess(agent: AdminAgent, nextValue: boolean) {
    return toggleTicketAccess(agent, "support", nextValue);
  }

  async function toggleOperationsAccess(agent: AdminAgent, nextValue: boolean) {
    return toggleTicketAccess(agent, "operations", nextValue);
  }

  // Saving access can take a few seconds (the backend also syncs the legacy
  // directory), so the switch flips immediately and rolls back if the save fails.
  async function toggleTeamAccess(agent: AdminAgent, policy: TeamRoutingPolicy, nextValue: boolean) {
    const previousAccess = pickTeamAccessFields(agent);
    setAgents((prev) => prev.map((currentAgent) => (
      currentAgent.id === agent.id ? withOptimisticTeamAccess(currentAgent, policy, nextValue) : currentAgent
    )));

    const saved = await saveTeamAccess(agent, policy, nextValue);
    if (!saved) {
      setAgents((prev) => prev.map((currentAgent) => (
        currentAgent.id === agent.id ? { ...currentAgent, ...previousAccess } : currentAgent
      )));
    }
  }

  async function saveTeamAccess(agent: AdminAgent, policy: TeamRoutingPolicy, nextValue: boolean): Promise<boolean> {
    if (policy.key === supportTeamRoutingPolicy.key) {
      return toggleSupportAccess(agent, nextValue);
    }

    if (policy.key === learningPlanTeamRoutingPolicy.key) {
      return toggleOperationsAccess(agent, nextValue);
    }

    setTogglingAccessIds((prev) => new Set(prev).add(agent.id));
    try {
      const response = await fetch(`/api/admin/accounts/${agent.id}/team-access`, {
        method: "PATCH",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({
          teamKey: policy.key,
          receiveTickets: nextValue,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { agent?: AdminAgent; message?: string } | null;
      if (!response.ok) {
        toast.error(payload?.message || `Could not update ${policy.label.toLowerCase()} access.`);
        return false;
      }

      if (payload?.agent) {
        applyUpdatedAgentState(payload.agent);
      }
      void refreshAgentsOnly(true);
      toast.success(`${policy.label} access ${nextValue ? "enabled" : "disabled"} for ${agent.fullName || agent.username}.`);
      return true;
    } catch {
      toast.error(`Could not update ${policy.label.toLowerCase()} access.`);
      return false;
    } finally {
      setTogglingAccessIds((prev) => {
        const next = new Set(prev);
        next.delete(agent.id);
        return next;
      });
    }
  }

  async function addEntraAgentToTeam(result: EntraAgentSearchResult, policy: TeamRoutingPolicy) {
    const actionKey = `${policy.key}:${result.entraId || result.email}`;
    setAddingEntraAgentKey(actionKey);
    try {
      const response = await fetch("/api/admin/agents", {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({
          entraId: result.entraId,
          displayName: result.displayName,
          email: result.email,
          username: result.username,
          teamKey: policy.key,
        }),
      });
      const payload = (await response.json().catch(() => null)) as ListResponse | null;
      if (!response.ok) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || `Could not add this person to ${policy.label}.`);
        return;
      }

      if (payload?.agent) {
        applyUpdatedAgentState(payload.agent);
        setEntraAgentSearchResults((currentResults) => currentResults.map((currentResult) => (
          (currentResult.entraId && currentResult.entraId === result.entraId)
          || (currentResult.email && currentResult.email.toLowerCase() === result.email.toLowerCase())
            ? {
                ...currentResult,
                alreadyAdded: true,
                existingAccountId: payload.agent?.id || currentResult.existingAccountId || null,
              }
            : currentResult
        )));
      }

      void refreshAgentsOnly(true);
      toast.success(`${result.displayName || result.email} can now receive ${policy.label} tickets.`);
    } catch {
      toast.error(`Could not add this person to ${policy.label}.`);
    } finally {
      setAddingEntraAgentKey("");
    }
  }

  async function fetchTicketDetail(ticketId: string) {
    const response = await fetch(`/api/admin/tickets/${encodeURIComponent(ticketId)}`, { cache: "no-store" });
    const payload = (await response.json().catch(() => null)) as DetailResponse | null;

    if (!response.ok || !payload?.ticket) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        throw new Error("Admin session is required.");
      }
      throw new Error(payload?.message || "We could not load this ticket right now.");
    }

    return payload;
  }

  async function saveTicketEvidence(ticketId: string, images: File[], note: string, forClosure: boolean) {
    const body = new FormData();
    body.append("note", note);
    images.forEach((image) => body.append(forClosure ? "closureImages" : "images", image));
    const endpoint = forClosure ? "closure-evidence" : "progress-evidence";
    const response = await fetch(`/api/admin/tickets/${encodeURIComponent(ticketId)}/${endpoint}`, {
      method: "POST", headers: buildCsrfHeaders(), body,
    });
    const payload = (await response.json().catch(() => null)) as DetailResponse | null;
    if (!response.ok || !payload?.ticket) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        throw new Error("Admin session is required.");
      }
      throw new Error(payload?.message || "Could not save evidence.");
    }
    syncDetailAcrossViews(payload);
    if (!forClosure) toast.success(`${images.length ? "Evidence" : "Internal note"} saved on ticket ${ticketId}.`);
    return payload;
  }

  async function openAttachmentPopup(ticket: TicketSummary) {
    attachmentPopupTicketIdRef.current = ticket.id;
    setAttachmentPopupTicket(ticket);
    setAttachmentPopupDetail(null);
    setAttachmentPopupTab(ticket.hasInternalNote || ticket.progressImageCount || ticket.hasResolutionEvidence || ticket.hasResolutionEmail
      ? "support"
      : "requester");
    setAttachmentPopupError("");
    setAttachmentPopupLoading(true);

    try {
      const payload = await fetchTicketDetail(ticket.id);
      if (attachmentPopupTicketIdRef.current !== ticket.id) {
        return;
      }
      setAttachmentPopupDetail(payload);
    } catch (error) {
      if (attachmentPopupTicketIdRef.current !== ticket.id) {
        return;
      }
      setAttachmentPopupError(error instanceof Error ? error.message : "We could not load the attachments right now.");
    } finally {
      if (attachmentPopupTicketIdRef.current === ticket.id) {
        setAttachmentPopupLoading(false);
      }
    }
  }

  function closeAttachmentPopup() {
    attachmentPopupTicketIdRef.current = "";
    setAttachmentPopupTicket(null);
    setAttachmentPopupDetail(null);
    setAttachmentPopupError("");
    setAttachmentPopupLoading(false);
    setAttachmentPopupPreview(null);
  }

  async function openChatbotHistoryDialog(ticketId: string) {
    setChatbotHistoryOpen(true);
    setChatbotHistoryLoading(true);
    setChatbotHistoryError(null);
    setChatbotHistoryMessages([]);
    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(ticketId)}/chatbot-history`, { cache: "no-store" });
      const payload = (await response.json().catch(() => null)) as { messages?: Array<{ sender: string; text: string; route?: string; escalated?: boolean; createdAt?: string | null }>; message?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.message || "We could not load the chatbot history right now.");
      }
      setChatbotHistoryMessages(Array.isArray(payload?.messages) ? payload!.messages : []);
    } catch (error) {
      setChatbotHistoryError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setChatbotHistoryLoading(false);
    }
  }

  function shouldAutoAcknowledgeCoverageTutorResponse(ticket: TicketSummary) {
    const latestCoverageTutorResponse = ticket.latestCoverageTutorResponse;
    if (!latestCoverageTutorResponse || latestCoverageTutorResponse.requesterAcknowledged || !session?.username) {
      return false;
    }

    if (resolvedSessionAgentId) {
      return latestCoverageTutorResponse.toAgentId === resolvedSessionAgentId;
    }

    return sanitizeAssignedAgentName(latestCoverageTutorResponse.toAgentUsername) === sanitizeAssignedAgentName(session.username);
  }

  function shouldAutoAcknowledgeCoverageTicketNotification(ticket: TicketSummary) {
    return Boolean(ticket.pendingCoverageTicketNotification && session?.username);
  }

  function shouldAutoAcknowledgeLearningPlanTransferNotification(ticket: TicketSummary) {
    return Boolean(ticket.pendingLearningPlanTransferNotification && session?.username);
  }

  function shouldAutoAcknowledgeSupportQueueNotification(ticket: TicketSummary) {
    return Boolean(ticket.pendingSupportQueueNotification && session?.username);
  }

  async function acknowledgeSupportQueueNotificationSilently(ticket: TicketSummary) {
    if (!shouldAutoAcknowledgeSupportQueueNotification(ticket)) {
      return null;
    }

    const response = await fetch(
      `/api/admin/tickets/${encodeURIComponent(ticket.id)}/support-queue-notification/acknowledge`,
      {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({}),
      },
    );

    const payload = (await response.json().catch(() => null)) as DetailResponse | null;
    if (!response.ok || !payload?.ticket) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        return null;
      }
      return null;
    }

    rememberDismissedNotificationKeys(payload.dismissedNotificationKeys);
    return payload;
  }

  async function acknowledgeCoverageTutorResponseSilently(ticket: TicketSummary) {
    if (!shouldAutoAcknowledgeCoverageTutorResponse(ticket)) {
      return null;
    }

    const response = await fetch(
      `/api/admin/tickets/${encodeURIComponent(ticket.id)}/coverage-tutor-response/acknowledge`,
      {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({}),
      },
    );

    const payload = (await response.json().catch(() => null)) as DetailResponse | null;
    if (!response.ok || !payload?.ticket) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        return null;
      }
      return null;
    }

    return payload;
  }

  async function acknowledgeCoverageTicketNotificationSilently(ticket: TicketSummary) {
    if (!shouldAutoAcknowledgeCoverageTicketNotification(ticket)) {
      return null;
    }

    const response = await fetch(
      `/api/admin/tickets/${encodeURIComponent(ticket.id)}/coverage-ticket-notification/acknowledge`,
      {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({}),
      },
    );

    const payload = (await response.json().catch(() => null)) as DetailResponse | null;
    if (!response.ok || !payload?.ticket) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        return null;
      }
      return null;
    }

    rememberDismissedNotificationKeys(payload.dismissedNotificationKeys);
    return payload;
  }

  async function acknowledgeLearningPlanTransferNotificationSilently(ticket: TicketSummary) {
    if (!shouldAutoAcknowledgeLearningPlanTransferNotification(ticket)) {
      return null;
    }

    const response = await fetch(
      `/api/admin/tickets/${encodeURIComponent(ticket.id)}/learning-plan-transfer-notification/acknowledge`,
      {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({}),
      },
    );

    const payload = (await response.json().catch(() => null)) as DetailResponse | null;
    if (!response.ok || !payload?.ticket) {
      if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
        return null;
      }
      return null;
    }

    rememberDismissedNotificationKeys(payload.dismissedNotificationKeys);
    return payload;
  }

  async function acknowledgeTicketNotificationsInBackground(
    initialPayload: TicketDetailResponse,
    options: { includeLearningPlanTransfer?: boolean } = {},
  ) {
    let latestPayload = initialPayload;
    const acknowledgers = [
      acknowledgeSupportQueueNotificationSilently,
      acknowledgeCoverageTicketNotificationSilently,
      ...(options.includeLearningPlanTransfer ? [acknowledgeLearningPlanTransferNotificationSilently] : []),
      acknowledgeCoverageTutorResponseSilently,
    ];

    try {
      for (const acknowledgeTicketNotification of acknowledgers) {
        const acknowledgedPayload = await acknowledgeTicketNotification(latestPayload.ticket);
        if (acknowledgedPayload?.ticket) {
          latestPayload = acknowledgedPayload;
          syncDetailAcrossViews(acknowledgedPayload);
        }
      }
    } catch {
      // The ticket is already visible; notification cleanup can recover on the next refresh.
    }
  }

  async function openTicket(ticketId: string, initialTab: TicketDetailTab = "conversation") {
    const requestId = activeTicketDetailRequestRef.current + 1;
    activeTicketDetailRequestRef.current = requestId;
    setActiveTicketId(ticketId);
    setActiveTicketTab(initialTab);
    setActiveDetail(null);
    setStandardCloseDialogOpen(false);
    setCloseResolutionReviewId(undefined);
    setNotes("");
    setIsOpening(true);

    try {
      const payload = await fetchTicketDetail(ticketId);
      if (activeTicketDetailRequestRef.current !== requestId) {
        return;
      }

      if (!canShowTicketConversation(payload.ticket) && initialTab === "conversation") {
        setActiveTicketTab("documentation");
      }

      setActiveDetail(payload);
      syncDetailAcrossViews(payload);
      syncDrafts(payload);
      void acknowledgeTicketNotificationsInBackground(payload, { includeLearningPlanTransfer: true });
    } catch (fetchError) {
      if (activeTicketDetailRequestRef.current !== requestId) {
        return;
      }
      closePanel();
      toast.error(fetchError instanceof Error ? fetchError.message : "We could not connect to the server. Please try again.");
    } finally {
      if (activeTicketDetailRequestRef.current === requestId) {
        setIsOpening(false);
      }
    }
  }

  async function openConsoleChat(ticketId: string) {
    if (consoleTicketId === ticketId && consoleDetail?.ticket.id === ticketId) {
      consoleTicketDetailRequestRef.current += 1;
      setIsConsoleOpening(false);
      setConsoleTicketId("");
      setConsoleDetail(null);
      return;
    }

    const requestId = consoleTicketDetailRequestRef.current + 1;
    consoleTicketDetailRequestRef.current = requestId;
    setConsoleTicketId(ticketId);
    setConsoleDetail(null);
    setIsConsoleOpening(true);

    try {
      const payload = await fetchTicketDetail(ticketId);
      if (consoleTicketDetailRequestRef.current !== requestId) {
        return;
      }

      if (shouldRouteConsoleChatToMyOpenQueue({
        currentScope: consoleCaseScope,
        currentQueueTab: consoleQueueTab,
        ticket: payload.ticket,
        sessionAgentId: resolvedSessionAgentId,
      })) {
        setConsoleCaseScope("my");
        setConsoleQueueTab("open");
      }
      setConsoleDetail(payload);
      syncDetailAcrossViews(payload);
      void acknowledgeTicketNotificationsInBackground(payload);
    } catch (fetchError) {
      if (consoleTicketDetailRequestRef.current !== requestId) {
        return;
      }
      setConsoleTicketId("");
      setConsoleDetail(null);
      toast.error(fetchError instanceof Error ? fetchError.message : "We could not open this chat right now.");
    } finally {
      if (consoleTicketDetailRequestRef.current === requestId) {
        setIsConsoleOpening(false);
      }
    }
  }

  async function openConsoleSearchResult(ticket: TicketSummary) {
    if (!session || typeof window === "undefined") {
      toast.error("Admin session is required before opening this chat in a new tab.");
      return;
    }

    const nextQueueTab = ticket.chatState === "closed" ? "closed" : "open";
    const nextUrl = buildConsoleSearchResultUrl({
      pathname: location.pathname,
      ticketId: ticket.id,
      scope: consoleCaseScope,
      queueTab: nextQueueTab,
    });
    const nextWindow = window.open("", "_blank");

    if (!nextWindow) {
      toast.error("Please allow pop-ups for this site so the chat can open in a new tab.");
      return;
    }

    setAdminSessionOnWindow(nextWindow, session);
    nextWindow.location.href = nextUrl;
  }

  async function openNotificationLogTicket(ticketId: string) {
    setIsTransferNotificationsOpen(false);
    await openTicket(ticketId, "documentation");
  }

  useEffect(() => {
    if (isLoading) {
      return;
    }

    // Only sync the dashboard view from the URL when the URL changes.
    // Otherwise a local tab switch to the console view gets forced back to
    // dashboard whenever the current route has no query string.
    if (!location.search) {
      processedConsoleDeepLinkRef.current = "";
      setAdminView((currentView) => {
        if (currentView !== "console") {
          return currentView;
        }
        const defaultAdminLandingView = getDefaultAdminLandingView(sessionRef.current);
        setDashboardSortOrder(getDefaultDashboardSortOrder(defaultAdminLandingView === "coverage"));
        return defaultAdminLandingView;
      });
      return;
    }

    if (processedConsoleDeepLinkRef.current === location.search) {
      return;
    }

    const nextConsoleDeepLink = parseAdminDeepLink(location.search);

    if (nextConsoleDeepLink.view !== "console" && !nextConsoleDeepLink.ticketId) {
      return;
    }

    processedConsoleDeepLinkRef.current = location.search;

    if (nextConsoleDeepLink.view === "console") {
      setAdminView("console");
    }

    setConsoleCaseScope(nextConsoleDeepLink.scope);
    setConsoleQueueTab(nextConsoleDeepLink.queueTab);

    if (nextConsoleDeepLink.ticketId) {
      void openConsoleChatRef.current(nextConsoleDeepLink.ticketId);
    }
  }, [isLoading, location.search]);

  async function refreshConsoleTicketDetail(ticketId: string) {
    try {
      const payload = await fetchTicketDetail(ticketId);
      syncDetailAcrossViews(payload);
    } catch {
      // Keep the current view stable; the next successful poll will recover automatically.
    }
  }

  function syncDetailAcrossViews(detail: TicketDetailResponse) {
    setTickets((currentTickets) => currentTickets.map((ticket) => (
      ticket.id === detail.ticket.id ? detail.ticket : ticket
    )));
    setServerDashboardTickets((currentTickets) => currentTickets.map((ticket) => (
      ticket.id === detail.ticket.id ? detail.ticket : ticket
    )));
    setConsoleDetail((currentDetail) => (
      currentDetail?.ticket.id === detail.ticket.id ? detail : currentDetail
    ));
    setActiveDetail((currentDetail) => (
      currentDetail?.ticket.id === detail.ticket.id ? detail : currentDetail
    ));
  }

  function removeTicketAcrossViews(ticketId: string) {
    setTickets((currentTickets) => currentTickets.filter((ticket) => ticket.id !== ticketId));
    setServerDashboardTickets((currentTickets) => currentTickets.filter((ticket) => ticket.id !== ticketId));

    if (activeDetail?.ticket.id === ticketId || activeTicketId === ticketId) {
      closePanel();
    }
    if (consoleDetail?.ticket.id === ticketId || consoleTicketId === ticketId) {
      collapseConsoleWorkspace();
    }
  }

  function handleTeamTransfer(
    ticket: PendingTeamTransfer["ticket"],
    nextAssignedTeam: string,
  ) {
    if (!canTransferTicketToTeam(ticket)) {
      toast.error("You do not have permission to transfer this ticket to another team.");
      return;
    }

    if (ticket.isArchived) {
      toast.error("Restore this ticket before transferring it to another team.");
      return;
    }

    if (isCoverageTicket(ticket)) {
      toast.error("Coverage tickets must stay in the Learning Plan Team workflow.");
      return;
    }

    if (normalizeAssignedTeamName(ticket.assignedTeam) === normalizeAssignedTeamName(nextAssignedTeam)) {
      toast.info(`This ticket is already in ${nextAssignedTeam}.`);
      return;
    }

    setPendingTeamTransfer({ ticket, nextAssignedTeam });
    setTeamTransferNote("");
  }

  function dismissPendingTeamTransfer() {
    if (teamTransferTicketId) {
      return;
    }

    setPendingTeamTransfer(null);
    setTeamTransferNote("");
  }

  async function submitPendingTeamTransfer() {
    const pendingTransfer = pendingTeamTransfer;
    const trimmedNote = teamTransferNote.trim();

    if (!pendingTransfer) {
      return;
    }

    if (!trimmedNote) {
      toast.error("Add a transfer note before moving this ticket to another team.");
      return;
    }

    setTeamTransferTicketId(pendingTransfer.ticket.id);

    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(pendingTransfer.ticket.id)}`, {
        method: "PATCH",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({
          assignedTeam: pendingTransfer.nextAssignedTeam,
          note: trimmedNote,
        }),
      });
      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not transfer this ticket to another team right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      void loadDashboardTicketPage({ silent: true });
      void loadDashboardMetrics({ silent: true });
      if (activeDetail?.ticket.id === payload.ticket.id) {
        syncDrafts(payload);
      }
      setPendingTeamTransfer(null);
      setTeamTransferNote("");
      toast.success(`Ticket moved to ${pendingTransfer.nextAssignedTeam}.`);
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setTeamTransferTicketId("");
    }
  }

  async function updateTicketArchiveState(
    ticket: TicketSummary,
    shouldArchive: boolean,
    options: { confirmedActiveArchive?: boolean } = {},
  ) {
    if (
      shouldArchive
      && ticket.status !== "Closed"
      && !options.confirmedActiveArchive
    ) {
      setTicketPendingArchive(ticket);
      return;
    }

    setArchiveActionTicketId(ticket.id);

    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(ticket.id)}/archive`, {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({ archived: shouldArchive }),
      });
      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not update the ticket archive right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      void loadDashboardTicketPage({ silent: true });
      void loadDashboardMetrics({ silent: true });
      if (activeDetail?.ticket.id === payload.ticket.id) {
        syncDrafts(payload);
      }
      if (shouldArchive) {
        setTicketPendingArchive(null);
      }
      toast.success(shouldArchive ? "Ticket archived" : "Ticket restored");
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setArchiveActionTicketId("");
    }
  }

  function openPermanentDeleteDialog(ticket: TicketSummary) {
    if (!isArchivedTicket(ticket)) {
      toast.error("Archive this ticket before deleting it permanently.");
      return;
    }
    if (!isSuperadminSession) {
      toast.error("Only superadmins can permanently delete archived tickets.");
      return;
    }

    setTicketPendingPermanentDelete(ticket);
  }

  function dismissPermanentDeleteDialog() {
    if (deleteActionTicketId) {
      return;
    }

    setTicketPendingPermanentDelete(null);
  }

  async function permanentlyDeleteSelectedTicket() {
    const selectedTicket = ticketPendingPermanentDelete;
    if (!selectedTicket) {
      return;
    }
    setDeleteActionTicketId(selectedTicket.id);

    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(selectedTicket.id)}/delete-permanently`, {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({ confirmDelete: true }),
      });
      const payload = (await response.json().catch(() => null)) as PermanentDeleteResponse | null;

      if (!response.ok || !payload?.ok) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not permanently delete this ticket right now.");
        return;
      }

      removeTicketAcrossViews(selectedTicket.id);
      setTicketPendingPermanentDelete(null);
      toast.success("Ticket deleted permanently");
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setDeleteActionTicketId("");
    }
  }

  function updateDocumentationField(field: keyof AdminDocumentation, value: string) {
    setDocumentationDraft((currentDraft) => {
      if (!currentDraft) {
        return currentDraft;
      }

      return {
        ...currentDraft,
        [field]: value,
      };
    });
  }

  function updateActiveDocumentationField(field: keyof AdminDocumentation, value: string) {
    setActiveDocumentationDraft((currentDraft) => {
      if (!currentDraft) {
        return currentDraft;
      }

      return {
        ...currentDraft,
        [field]: value,
      };
    });
  }

  function updateActiveCoverageDocumentation(updater: (draft: AdminDocumentation) => AdminDocumentation) {
    setActiveDocumentationDraft((currentDraft) => {
      const baseDraft = currentDraft || activeCoverageDocumentationBaseline;
      if (!baseDraft) {
        return currentDraft;
      }

      return updater(baseDraft);
    });
  }

  function updateActiveStandardDocumentation(updater: (draft: AdminDocumentation) => AdminDocumentation) {
    setActiveDocumentationDraft((currentDraft) => {
      const baseDraft = currentDraft || activeStandardDocumentationBaseline;
      if (!baseDraft) {
        return currentDraft;
      }

      const nextDraft = updater(baseDraft);
      if (nextDraft.ticketId) {
        setStandardDocumentationDraftsByTicketId((currentDrafts) => ({
          ...currentDrafts,
          [nextDraft.ticketId]: nextDraft,
        }));
      }
      return nextDraft;
    });
  }

  async function handleDocumentationImagesAdded(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (files.length === 0) {
      return;
    }

    const nonImageCount = files.filter((file) => !file.type.startsWith("image/")).length;
    if (nonImageCount > 0) {
      toast.error("Only image attachments are allowed in the Errors section.");
    }

    const imageFiles = files.filter((file) => file.type.startsWith("image/"));
    if (imageFiles.length === 0) {
      return;
    }

    try {
      const nextImages = await Promise.all(imageFiles.map(readImageFileAsDocumentationImage));
      setDocumentationDraft((currentDraft) => {
        if (!currentDraft) {
          return currentDraft;
        }

        return {
          ...currentDraft,
          errorImages: [...currentDraft.errorImages, ...nextImages],
        };
      });
    } catch {
      toast.error("We could not read one or more images right now.");
    }
  }

  function removeDocumentationImage(index: number) {
    setDocumentationDraft((currentDraft) => {
      if (!currentDraft) {
        return currentDraft;
      }

      return {
        ...currentDraft,
        errorImages: currentDraft.errorImages.filter((_, imageIndex) => imageIndex !== index),
      };
    });
  }

  async function persistActiveCoverageDocumentation(options?: {
    documentation?: AdminDocumentation;
    status?: TicketSummary["status"];
    statusReason?: string;
    note?: string;
    assignedAgentId?: number | null;
    slaStatus?: TicketSummary["slaStatus"];
    successMessage?: string;
    errorMessage?: string;
    showSuccessToast?: boolean;
    closureNotification?: ClosureNotificationInput;
  }) {
    if (!activeDetail || !isCoverageTicket(activeDetail.ticket)) {
      return null;
    }
    if (activeDetail.ticket.isArchived) {
      toast.error("Restore this ticket before editing it.");
      return null;
    }

    const documentationToSave = options?.documentation || activeDocumentationDraft || buildCoverageDocumentationDraft(activeDetail.ticket);

    setIsSavingActiveDocumentation(true);

    try {
      const requestBody: Record<string, unknown> = {
        documentation: documentationToSave,
        ...(options?.status ? { status: options.status } : {}),
        ...(options?.statusReason ? { statusReason: options.statusReason } : {}),
        ...(options?.note ? { note: options.note } : {}),
        ...(options?.slaStatus ? { slaStatus: options.slaStatus } : {}),
        ...(options?.closureNotification ? { closureNotification: options.closureNotification } : {}),
      };
      if (options && "assignedAgentId" in options) {
        requestBody.assignedAgentId = options.assignedAgentId;
      }

      const response = await submitAdminTicketUpdate(activeDetail.ticket.id, requestBody);

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return null;
        }
        toast.error(payload?.message || options?.errorMessage || "We could not save the coverage ticket right now.");
        return null;
      }

      syncDetailAcrossViews(payload);
      syncDrafts(payload);
      setActiveDocumentationDraft(buildCoverageDocumentationDraft(payload.ticket));
      if (options?.showSuccessToast !== false) {
        toast.success(options?.successMessage || "Coverage ticket saved.");
      }
      return payload;
    } catch {
      toast.error(options?.errorMessage || "We could not connect to the server. Please try again.");
      return null;
    } finally {
      setIsSavingActiveDocumentation(false);
    }
  }

  async function saveActiveCoverageDocumentation() {
    if (!activeDetail || !isCoverageTicket(activeDetail.ticket)) {
      return;
    }

    await persistActiveCoverageDocumentation({
      documentation: serializeCoverageDocumentationForRequest(
        activeDocumentationDraft || buildCoverageDocumentationDraft(activeDetail.ticket),
      ),
      note: trimmedNotes,
      successMessage: "Coverage ticket saved.",
      errorMessage: "We could not save the coverage ticket right now.",
    });
  }

  async function closeActiveCoverageTicket(closureNotification: ClosureNotificationInput) {
    if (!activeDetail || !isCoverageTicket(activeDetail.ticket)) {
      return false;
    }

    const currentAssignedAgentId = activeDetail.ticket.assignedAgentId ? String(activeDetail.ticket.assignedAgentId) : "unassigned";
    const nextAssignedAgentId = canAssignActiveTicket
      && draftAgentId !== currentAssignedAgentId
      ? (draftAgentId === "unassigned" ? null : Number(draftAgentId))
      : undefined;
    const documentationToSave = serializeCoverageDocumentationForRequest(
      activeDocumentationDraft || buildCoverageDocumentationDraft(activeDetail.ticket),
    );
    const payload = await persistActiveCoverageDocumentation({
      documentation: documentationToSave,
      status: "Closed",
      statusReason: "Closed via Agent",
      note: notes.trim(),
      assignedAgentId: nextAssignedAgentId,
      slaStatus: effectiveDraftSlaStatus,
      closureNotification,
      successMessage: closureNotification.send ? "Ticket closed. Email queued." : "Ticket closed without email.",
      errorMessage: "We could not close the coverage ticket right now.",
    });

    return Boolean(payload?.ticket);
  }

  async function submitActiveCoverageTutorChoiceCard(cardId: string) {
    if (!activeDetail || !isCoverageTicket(activeDetail.ticket)) {
      return;
    }

    const currentDraft = activeDocumentationDraft || buildCoverageDocumentationDraft(activeDetail.ticket);
    const targetCard = currentDraft.coverageCards.find((card) => card.id === cardId && card.type === "tutor_choice");

    if (!targetCard) {
      return;
    }

    if (targetCard.presentationFiles.some(isCoverageAttachmentUploadInProgress)) {
      toast.error("Please wait until presentation files finish uploading.");
      return;
    }

    if (targetCard.presentationFiles.some((file) => !isCoverageAttachmentReadyForSubmit(file))) {
      toast.error("One or more presentation files are not ready. Remove them and try again.");
      return;
    }

    const allTargetSessionFiles = buildCoverageSessionFileGroups(currentDraft.inquiry, targetCard.sessionFiles);
    const targetSessionFiles = filterCoverageSessionGroupsByCardSelection(targetCard, allTargetSessionFiles);
    const selectedSessionIds = getCoverageCardSelectedSessionIds(targetCard, allTargetSessionFiles);
    const targetSessionAttachments = targetSessionFiles.flatMap((group) => group.attachments);

    if (targetSessionAttachments.some(isCoverageAttachmentUploadInProgress)) {
      toast.error("Please wait until session files finish uploading.");
      return;
    }

    if (targetSessionAttachments.some((file) => !isCoverageAttachmentReadyForSubmit(file))) {
      toast.error("One or more session files are not ready. Remove them and try again.");
      return;
    }

    const presentationFileMetadata = targetCard.presentationFiles
      .filter((file) => !file.file)
      .map(serializeCoverageCardAttachmentForRequest);
    const sessionFileMetadata = serializeCoverageSessionFileGroupsForRequest(targetSessionFiles);
    const syncedSessionDetails = buildCoverageTutorSessionDetailsFromGroups(
      currentDraft.inquiry,
      targetCard.sessionDetails,
      targetSessionFiles,
    );
    const compactTargetCard: CoverageWorkflowCard = {
      ...targetCard,
      sessionDetails: syncedSessionDetails,
      presentationFiles: presentationFileMetadata,
      selectedSessionIds,
      sessionFiles: sessionFileMetadata,
    };
    const lightweightDocumentation: AdminDocumentation = {
      ...currentDraft,
      coverageCards: currentDraft.coverageCards.map((card) => ({
        ...card,
        sessionDetails: card.id === cardId ? syncedSessionDetails : card.sessionDetails,
        presentationFiles: card.id === cardId ? presentationFileMetadata : [],
        selectedSessionIds: card.id === cardId ? selectedSessionIds : card.selectedSessionIds,
        sessionFiles: card.id === cardId
          ? sessionFileMetadata
          : serializeCoverageSessionFileGroupsForRequest(card.sessionFiles),
      })),
    };

    if (!targetCard.tutor.trim()) {
      toast.error("Choose a tutor or coach before submitting the request.");
      return;
    }

    if (!syncedSessionDetails.trim()) {
      toast.error("Add the session details before submitting the request.");
      return;
    }

    if (!targetCard.tutorEmail.trim()) {
      toast.error("Add the recipient e-mail before submitting the request.");
      return;
    }

    if (!isValidCoverageTutorEmail(targetCard.tutorEmail)) {
      toast.error("Please enter a valid recipient e-mail before submitting the request.");
      return;
    }

    if (targetCard.coach.trim() && !targetCard.coachEmail.trim()) {
      toast.error("Add the coach e-mail before submitting the request.");
      return;
    }

    if (targetCard.coach.trim() && !isValidCoverageTutorEmail(targetCard.coachEmail)) {
      toast.error("Please enter a valid coach e-mail before submitting the request.");
      return;
    }

    setIsSavingActiveDocumentation(true);
    try {
      const formData = new FormData();
      formData.append("cardId", cardId);
      formData.append("origin", window.location.origin);
      formData.append("card", JSON.stringify(compactTargetCard));
      formData.append("documentation", JSON.stringify(lightweightDocumentation));
      targetCard.presentationFiles.forEach((file) => {
        if (file.file) {
          formData.append("presentationFiles", file.file, file.name || "attachment");
        }
      });
      const sessionPresentationFileMetadata: Array<{
        sessionId: string;
        fileId: string;
        label: string;
        date: string;
        number: string;
        subject: string;
        name: string;
      }> = [];
      targetSessionFiles.forEach((sessionGroup) => {
        sessionGroup.attachments.forEach((file) => {
          if (!file.file) {
            return;
          }

          formData.append("sessionPresentationFiles", file.file, file.name || "attachment");
          sessionPresentationFileMetadata.push({
            sessionId: sessionGroup.id,
            fileId: file.id,
            label: sessionGroup.label,
            date: sessionGroup.date,
            number: sessionGroup.number,
            subject: sessionGroup.subject,
            name: file.name || "attachment",
          });
        });
      });
      if (sessionPresentationFileMetadata.length > 0) {
        formData.append("sessionPresentationFileMetadata", JSON.stringify(sessionPresentationFileMetadata));
      }

      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(activeDetail.ticket.id)}/coverage-tutor-request`,
        {
          method: "POST",
          headers: buildCsrfHeaders(),
          body: formData,
        },
      );

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not submit this coverage request right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      syncDrafts(payload);
      setActiveDocumentationDraft(buildCoverageDocumentationDraft(payload.ticket));
      toast.success("Tutor request sent.");
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setIsSavingActiveDocumentation(false);
    }
  }

  async function uploadActiveCoveragePresentationFiles(
    cardId: string,
    files: File[],
    source: CoveragePresentationUploadSource,
    onProgress: (progress: number) => void,
    sessionId?: string,
  ) {
    if (!activeDetail || !isCoverageTicket(activeDetail.ticket)) {
      throw new Error("Coverage ticket is not available right now.");
    }

    return uploadCoveragePresentationFilesWithProgress({
      ticketId: activeDetail.ticket.id,
      cardId,
      source,
      files,
      onProgress,
      sessionId,
    });
  }

  async function sendActiveCoverageTutorFollowUpFiles(
    cardId: string,
    presentationFiles: CoverageCardAttachment[],
  ): Promise<boolean> {
    if (!activeDetail || !isCoverageTicket(activeDetail.ticket)) {
      return false;
    }

    if (presentationFiles.length === 0) {
      toast.error("Add at least one presentation file before sending the follow-up.");
      return false;
    }

    if (presentationFiles.some(isCoverageAttachmentUploadInProgress)) {
      toast.error("Please wait until follow-up files finish uploading.");
      return false;
    }

    if (presentationFiles.some((file) => !isCoverageAttachmentReadyForSubmit(file))) {
      toast.error("One or more follow-up files are not ready. Remove them and try again.");
      return false;
    }

    setIsSavingActiveDocumentation(true);
    try {
      const formData = new FormData();
      const metadataOnlyFiles: CoverageCardAttachment[] = [];
      formData.append("cardId", cardId);
      presentationFiles.forEach((file) => {
        if (file.file) {
          formData.append("presentationFiles", file.file, file.name || "attachment");
          return;
        }

        metadataOnlyFiles.push({
          id: file.id,
          name: file.name,
          mimeType: file.mimeType,
          size: file.size,
          dataUrl: file.dataUrl,
          storageUrl: file.storageUrl,
          storageKey: file.storageKey,
          attachmentId: file.attachmentId,
        });
      });
      if (metadataOnlyFiles.length > 0) {
        formData.append("presentationFileMetadata", JSON.stringify(metadataOnlyFiles));
      }

      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(activeDetail.ticket.id)}/coverage-tutor-follow-up`,
        {
          method: "POST",
          headers: buildCsrfHeaders(),
          body: formData,
        },
      );

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return false;
        }
        toast.error(payload?.message || "We could not send these presentation files right now.");
        return false;
      }

      syncDetailAcrossViews(payload);
      syncDrafts(payload);
      setActiveDocumentationDraft(buildCoverageDocumentationDraft(payload.ticket));
      toast.success("Presentation files sent to tutor.");
      return true;
    } catch {
      toast.error("We could not connect to the server. Please try again.");
      return false;
    } finally {
      setIsSavingActiveDocumentation(false);
    }
  }

  async function retryActiveCoverageTutorRequestEmail(cardId: string) {
    if (!activeDetail || !isCoverageTicket(activeDetail.ticket)) {
      return;
    }

    setIsSavingActiveDocumentation(true);
    try {
      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(activeDetail.ticket.id)}/coverage-tutor-request/retry-email`,
        {
          method: "POST",
          headers: buildAdminJsonHeaders(),
          body: JSON.stringify({
            cardId,
            origin: window.location.origin,
          }),
        },
      );

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not retry this tutor request e-mail right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      syncDrafts(payload);
      setActiveDocumentationDraft(buildCoverageDocumentationDraft(payload.ticket));
      toast.success("Tutor request e-mail retry started.");
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setIsSavingActiveDocumentation(false);
    }
  }

  async function confirmActiveCoverageTutorSession(cardId: string) {
    if (!activeDetail || !isCoverageTicket(activeDetail.ticket)) {
      return;
    }

    setIsSavingActiveDocumentation(true);

    try {
      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(activeDetail.ticket.id)}/coverage-confirm-session`,
        {
          method: "POST",
          headers: buildAdminJsonHeaders(),
          body: JSON.stringify({ cardId }),
        },
      );

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not confirm this coverage session right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      syncDrafts(payload);
      setActiveDocumentationDraft(buildCoverageDocumentationDraft(payload.ticket));
      toast.success("Session confirmed and ticket closed.");
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setIsSavingActiveDocumentation(false);
    }
  }

  async function saveDocumentation() {
    if (!consoleDetail || !documentationDraft || consoleWorkspaceReadOnly) {
      return;
    }

    setIsSavingDocumentation(true);

    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(consoleDetail.ticket.id)}`, {
        method: "PATCH",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({
          documentation: documentationDraft,
        }),
      });

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not save the documentation right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      setDocumentationDraft(normalizeDocumentationDraft(payload.ticket.documentation));
      toast.success("Documentation saved.");
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setIsSavingDocumentation(false);
    }
  }

  async function runDocumentationWorkflow() {
    if (
      !consoleDetail
      || !documentationDraft
      || consoleWorkspaceReadOnly
      || consoleResolutionReviewPending
      || !documentationTicketStatus
      || !documentationResolvedStatusReason
      || (documentationRequiresEscalationAssignee && !documentationEscalationAgentId)
      || (documentationRequiresEscalationAssignee && !documentationEscalationNote.trim())
      || (!documentationRequiresEscalationAssignee && !documentationIssuesAddressed)
    ) {
      return;
    }

    if (documentationRequiresEscalationAssignee && !selectedDocumentationEscalationAgent) {
      toast.error("Select an admin to receive this escalation.");
      return;
    }

    if (documentationRequiresEscalationAssignee && !documentationEscalationNote.trim()) {
      toast.error("Add an escalation note before notifying another admin.");
      return;
    }

    setIsSavingDocumentation(true);

    try {
      const shouldCreateFollowUpTicket = documentationIssuesAddressed === "no";
      const escalationAssigneeName = selectedDocumentationEscalationAgent
        ? getAgentDisplayName(selectedDocumentationEscalationAgent)
        : "";
      const workflowDocumentation: AdminDocumentation = {
        ...documentationDraft,
        ticketStatus: documentationTicketStatus,
        statusReason: documentationResolvedStatusReason,
        issuesAddressed: documentationIssuesAddressed,
        escalationAgentId: documentationRequiresEscalationAssignee
          ? Number(documentationEscalationAgentId)
          : null,
        escalationAgentName: documentationRequiresEscalationAssignee
          ? escalationAssigneeName
          : "",
        escalationNote: documentationRequiresEscalationAssignee
          ? documentationEscalationNote.trim()
          : "",
      };
      const workflowNote = buildDocumentationWorkflowNote(
        consoleDetail.ticket,
        documentationTicketStatus,
        documentationResolvedStatusReason,
        documentationIssuesAddressed,
        escalationAssigneeName,
        documentationEscalationNote.trim(),
      );

      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(consoleDetail.ticket.id)}`, {
        method: "PATCH",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({
          status: documentationTicketStatus,
          statusReason: documentationResolvedStatusReason,
          ...(documentationRequiresEscalationAssignee ? {
            escalationAgentId: Number(documentationEscalationAgentId),
            escalationNote: documentationEscalationNote.trim(),
          } : {}),
          chatState: documentationIssuesAddressed === "yes" ? "closed" : "open",
          ...(shouldCreateFollowUpTicket ? {
            createFollowUpTicket: true,
            followUpInquiry: workflowDocumentation.inquiry || consoleDetail.ticket.inquiry,
          } : {}),
          documentation: workflowDocumentation,
          note: workflowNote,
        }),
      });

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not save the documentation workflow right now.");
        return;
      }

      if (shouldCreateFollowUpTicket) {
        await refreshTicketsOnly(true);
        setConsoleTicketId(payload.ticket.id);
        setConsoleDetail(payload);
        toast.success(
          documentationRequiresEscalationAssignee
            ? `Escalation notification sent. Follow-up ticket ${payload.ticket.id} is now continuing this chat.`
            : `Workflow saved. Follow-up ticket ${payload.ticket.id} is now continuing this chat.`,
        );
        return;
      }

      syncDetailAcrossViews(payload);
      setDocumentationDraft(normalizeDocumentationDraft(payload.ticket.documentation));
      setDocumentationTicketStatus(deriveDocumentationTicketStatus(payload.ticket.status));
      setDocumentationStatusReason(payload.ticket.statusReason || "");
      setDocumentationEscalationAgentId(deriveDocumentationEscalationAgentId(payload.ticket));
      setDocumentationEscalationNote(deriveDocumentationEscalationNote(payload.ticket.documentation));
      setDocumentationIssuesAddressed(
        deriveDocumentationIssuesAddressed(payload.ticket.chatState, payload.ticket.documentation),
      );
      setDocumentationStep(1);

      if (documentationRequiresEscalationAssignee && documentationIssuesAddressed === "yes") {
        await refreshTicketsOnly(true);
        toast.success(`Escalation notification sent to ${escalationAssigneeName || "the selected admin"} and the chat was closed.`);
        return;
      }

      await refreshTicketsOnly(true);
      toast.success("Workflow saved and chat closed.");
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setIsSavingDocumentation(false);
    }
  }

  const clearConsolePendingAttachments = (revokePreviewUrls = false) => {
    if (revokePreviewUrls) {
      if (chatPreviewAttachment && consolePendingAttachmentsRef.current.some((attachment) => attachment.id === chatPreviewAttachment.id)) {
        setChatPreviewAttachment(null);
      }
      revokeChatAttachmentPreviewUrls(consolePendingAttachmentsRef.current);
    }
    setConsolePendingAttachments([]);
    if (consoleAttachmentInputRef.current) {
      consoleAttachmentInputRef.current.value = "";
    }
  };

  const openConsoleAttachmentPicker = () => {
    consoleAttachmentInputRef.current?.click();
  };

  const handleConsoleAttachmentInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (files.length === 0) {
      return;
    }

    setConsolePendingAttachments((currentAttachments) => [
      ...currentAttachments,
      ...files.map(createPendingChatAttachment),
    ]);
  };

  const removeConsolePendingAttachment = (attachmentId: string) => {
    setConsolePendingAttachments((currentAttachments) => {
      const attachmentToRemove = currentAttachments.find((attachment) => attachment.id === attachmentId);
      if (attachmentToRemove) {
        if (chatPreviewAttachment?.id === attachmentToRemove.id) {
          setChatPreviewAttachment(null);
        }
        revokeChatAttachmentPreviewUrl(attachmentToRemove);
      }
      return currentAttachments.filter((attachment) => attachment.id !== attachmentId);
    });
  };

  async function handleConsoleChatSend() {
    const attachmentsToSend = consolePendingAttachments;
    if ((!consoleChatInput.trim() && attachmentsToSend.length === 0) || !consoleDetail || !adminCanReplyToLiveChat || isSendingConsoleChat) {
      return;
    }

    const messageText = consoleChatInput.trim();
    const clientMessageId = crypto.randomUUID();
    const outgoingMessage: ChatHistoryItem = {
      id: clientMessageId,
      clientMessageId,
      role: "agent",
      senderLabel: session?.fullName || session?.username || "Support Agent",
      text: messageText,
      createdAt: new Date().toISOString(),
      attachments: attachmentsToSend,
    };
    const optimisticDetail: TicketDetailResponse = {
      ...consoleDetail,
      chatHistory: [...consoleDetail.chatHistory, outgoingMessage],
    };
    const requestBody = buildChatRequestBody(
      {
        status: consoleDetail.ticket.status,
        statusReason: consoleDetail.ticket.statusReason,
      },
      serializeConsoleChatHistory(optimisticDetail.chatHistory),
    );
    const requestHeaders = requestBody.headers ? buildCsrfHeaders(requestBody.headers) : buildCsrfHeaders();

    setConsoleChatInput("");
    clearConsolePendingAttachments();
    setIsSendingConsoleChat(true);
    setConsoleDetail(optimisticDetail);

    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(consoleDetail.ticket.id)}/chat-history`, {
        method: "POST",
        headers: requestHeaders,
        body: requestBody.body,
      });

      const payload = (await response.json().catch(() => null)) as { message?: string } | null;

      if (!response.ok) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        setConsoleDetail(consoleDetail);
        setConsoleChatInput(messageText);
        setConsolePendingAttachments(attachmentsToSend);
        toast.error(payload?.message || "We could not send the chat message right now.");
        return;
      }

      const refreshedDetail = await fetchTicketDetail(consoleDetail.ticket.id);
      syncDetailAcrossViews(refreshedDetail);
    } catch {
      setConsoleDetail(consoleDetail);
      setConsoleChatInput(messageText);
      setConsolePendingAttachments(attachmentsToSend);
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setIsSendingConsoleChat(false);
    }
  }

  async function handleActiveConversationSend() {
    if (!activeDetail || !activeConversationInput.trim() || isSendingActiveConversation) {
      return;
    }

    const messageText = activeConversationInput.trim();
    const outgoingMessage: ChatHistoryItem = {
      id: crypto.randomUUID(),
      clientMessageId: crypto.randomUUID(),
      role: "agent",
      senderLabel: session?.fullName || session?.username || "Support team",
      text: messageText,
      createdAt: new Date().toISOString(),
      attachments: [],
    };
    const previousDetail = activeDetail;
    const optimisticDetail: TicketDetailResponse = {
      ...previousDetail,
      chatHistory: [...previousDetail.chatHistory, outgoingMessage],
    };
    setActiveDetail(optimisticDetail);
    setActiveConversationInput("");
    setIsSendingActiveConversation(true);

    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(previousDetail.ticket.id)}/chat-history`, {
        method: "POST",
        headers: buildCsrfHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          status: previousDetail.ticket.status,
          statusReason: previousDetail.ticket.statusReason,
          appendMessage: {
            sender: "agent",
            text: outgoingMessage.text,
            timestamp: outgoingMessage.createdAt,
            clientMessageId: outgoingMessage.clientMessageId,
          },
        }),
      });
      const payload = (await response.json().catch(() => null)) as { message?: string } | null;
      if (!response.ok) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        setActiveDetail(previousDetail);
        setActiveConversationInput(messageText);
        toast.error(payload?.message || "We could not send the message right now.");
        return;
      }

      const refreshedDetail = await fetchTicketDetail(previousDetail.ticket.id);
      syncDetailAcrossViews(refreshedDetail);
    } catch {
      setActiveDetail(previousDetail);
      setActiveConversationInput(messageText);
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setIsSendingActiveConversation(false);
    }
  }

  async function handleForceCloseConsoleChat() {
    if (!consoleDetail || !canForceCloseConsoleChat || isForceClosingConsoleChat) {
      return;
    }

    setIsForceClosingConsoleChat(true);

    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(consoleDetail.ticket.id)}`, {
        method: "PATCH",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({
          chatState: "closed",
        }),
      });

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not force-close the chat right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      toast.success("Chat force-closed.");
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setIsForceClosingConsoleChat(false);
    }
  }

  async function handleTransferConsoleTicket(agent: AdminAgent) {
    if (!consoleDetail || consoleWorkspaceReadOnly || isTransferringConsoleTicket) {
      return;
    }

    const trimmedTransferReason = transferReason.trim();
    if (agent.id === consoleDetail.ticket.assignedAgentId) {
      setIsTransferMenuOpen(false);
      return;
    }
    if (!trimmedTransferReason) {
      toast.error("Add a transfer reason before reassigning this ticket.");
      return;
    }

    setIsTransferMenuOpen(false);
    setIsTransferringConsoleTicket(true);

    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(consoleDetail.ticket.id)}/transfer-request`, {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({
          targetAgentId: agent.id,
          reason: trimmedTransferReason,
        }),
      });

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not transfer the ticket right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      setTransferReason("");
      toast.success(`Transfer request sent to ${getAgentDisplayName(agent)}.`);
      await refreshTicketsOnly(true);
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setIsTransferringConsoleTicket(false);
    }
  }

  async function handleTransferRequestDecision(ticket: TicketSummary, action: "accept" | "reject") {
    if (!ticket.pendingTransferRequest || !session?.username || activeTransferRequestTicketId) {
      return;
    }

    if (action === "accept" && myActualConsoleStatus === "Off") {
      void updateConsoleStatus("Available");
    }

    setActiveTransferRequestTicketId(ticket.id);

    try {
      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(ticket.id)}/transfer-request/${action}`,
        {
          method: "POST",
          headers: buildAdminJsonHeaders(),
          body: JSON.stringify({}),
        },
      );

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure({
          mismatchMessage: "Your admin session changed before this transfer decision could be completed. Please sign in again.",
        })) {
          return;
        }
        toast.error(payload?.message || `We could not ${action} this transfer request right now.`);
        return;
      }

      syncDetailAcrossViews(payload);
      if (activeDetail?.ticket.id === ticket.id) {
        syncDrafts(payload);
      }
      await refreshTicketsOnly(true);
      if (action === "accept") {
        await refreshAgentsOnly(true);
        setConsoleCaseScope("my");
        setConsoleQueueTab("open");
        setIsTransferNotificationsOpen(false);
      }

      if (action === "accept") {
        toast.success(`Transfer accepted for ${ticket.id}.`);
      } else {
        toast.success(`Transfer declined for ${ticket.id}.`);
      }
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setActiveTransferRequestTicketId("");
    }
  }

  async function handleTransferDecisionAcknowledge(ticket: TicketSummary) {
    if (!ticket.latestTransferDecision || !session?.username || activeTransferRequestTicketId) {
      return;
    }

    setActiveTransferRequestTicketId(ticket.id);

    try {
      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(ticket.id)}/transfer-decision/acknowledge`,
        {
          method: "POST",
          headers: buildAdminJsonHeaders(),
          body: JSON.stringify({}),
        },
      );

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not clear this transfer update right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      if (activeDetail?.ticket.id === ticket.id) {
        syncDrafts(payload);
      }
      await refreshTicketsOnly(true);
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setActiveTransferRequestTicketId("");
    }
  }

  async function handleEscalationClosureAcknowledge(ticket: TicketSummary) {
    if (!ticket.latestEscalationClosure || !session?.username || activeTransferRequestTicketId) {
      return;
    }

    setActiveTransferRequestTicketId(ticket.id);

    try {
      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(ticket.id)}/escalation-closure/acknowledge`,
        {
          method: "POST",
          headers: buildAdminJsonHeaders(),
          body: JSON.stringify({}),
        },
      );

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not clear this escalation update right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      if (activeDetail?.ticket.id === ticket.id) {
        syncDrafts(payload);
      }
      await refreshTicketsOnly(true);
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setActiveTransferRequestTicketId("");
    }
  }

  async function handleCoverageTutorResponseAcknowledge(ticket: TicketSummary) {
    if (!ticket.latestCoverageTutorResponse || !session?.username || activeTransferRequestTicketId) {
      return;
    }

    setActiveTransferRequestTicketId(ticket.id);

    try {
      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(ticket.id)}/coverage-tutor-response/acknowledge`,
        {
          method: "POST",
          headers: buildAdminJsonHeaders(),
          body: JSON.stringify({}),
        },
      );

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not clear this coverage update right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      if (activeDetail?.ticket.id === ticket.id) {
        syncDrafts(payload);
      }
      await refreshTicketsOnly(true);
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setActiveTransferRequestTicketId("");
    }
  }

  async function handleDismissAllAdminNotifications() {
    if (!session?.username || isDismissingAllNotifications || activeTransferRequestTicketId) {
      return;
    }

    // Shared alerts: one personal dismissal per alert, owned by the signed-in
    // admin (the server takes the owner from the session, not from this body).
    const sharedNotifications = [
      ...supportQueueNotifications.map((ticket) => ({ ticketId: ticket.id, kind: "support-queue", key: getSupportQueueNotificationKey(ticket) })),
      ...coverageTicketNotifications.map((ticket) => ({ ticketId: ticket.id, kind: "coverage-ticket", key: getCoverageTicketNotificationKey(ticket) })),
      ...learningPlanTransferNotifications.map((ticket) => ({ ticketId: ticket.id, kind: "learning-plan-transfer", key: getLearningPlanTransferNotificationKey(ticket) })),
    ];
    // Alerts already addressed to this admin alone keep their own endpoints.
    const personalJobs: Array<[string, string]> = [
      ...transferDecisionNotifications.map((ticket): [string, string] => [ticket.id, "transfer-decision"]),
      ...escalationClosureNotifications.map((ticket): [string, string] => [ticket.id, "escalation-closure"]),
      ...coverageTutorResponseNotifications.map((ticket): [string, string] => [ticket.id, "coverage-tutor-response"]),
    ];
    const totalCount = sharedNotifications.length + personalJobs.length;
    if (totalCount === 0) {
      return;
    }

    setIsDismissingAllNotifications(true);
    // Clear them from this admin's list and bell right away.
    rememberDismissedNotificationKeys(sharedNotifications.map((item) => item.key));
    let failedCount = 0;

    try {
      for (let index = 0; index < sharedNotifications.length; index += 500) {
        const chunk = sharedNotifications.slice(index, index + 500);
        const chunkKeys = chunk.map((item) => item.key);
        try {
          const response = await fetch("/api/admin/notifications/dismiss", {
            method: "POST",
            headers: buildAdminJsonHeaders(),
            body: JSON.stringify({ notifications: chunk.map(({ ticketId, kind }) => ({ ticketId, kind })), clearAll: true }),
          });
          const payload = (await response.json().catch(() => null)) as { dismissedNotificationKeys?: string[]; message?: string } | null;
          if (!response.ok) {
            forgetDismissedNotificationKeys(chunkKeys);
            if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
              return;
            }
            failedCount += chunk.length;
            continue;
          }
          rememberDismissedNotificationKeys(payload?.dismissedNotificationKeys);
        } catch {
          forgetDismissedNotificationKeys(chunkKeys);
          failedCount += chunk.length;
        }
      }

      for (let index = 0; index < personalJobs.length; index += 6) {
        const results = await Promise.all(personalJobs.slice(index, index + 6).map(async ([ticketId, endpoint]) => {
          try {
            const response = await fetch(
              `/api/admin/tickets/${encodeURIComponent(ticketId)}/${endpoint}/acknowledge`,
              {
                method: "POST",
                headers: buildAdminJsonHeaders(),
                body: JSON.stringify({}),
              },
            );
            return response.ok;
          } catch {
            return false;
          }
        }));
        failedCount += results.filter((ok) => !ok).length;
      }

      // Picks up the personal alerts cleared above; not awaited so the panel
      // does not stay disabled while the full ticket list reloads.
      void refreshTicketsOnly(true);
    } finally {
      setIsDismissingAllNotifications(false);
    }

    if (failedCount > 0) {
      toast.error(`${failedCount} notification${failedCount === 1 ? "" : "s"} could not be dismissed. Please try again.`);
    } else {
      toast.success("All notifications dismissed.");
    }
  }

  // Dismiss one shared notification for the signed-in admin only. It leaves
  // this admin's list and bell count at once; the server saves it in the
  // background, and if that fails the notification comes back with an error.
  async function dismissSharedTicketNotification(ticket: TicketSummary, notificationKey: string, endpoint: string) {
    if (!notificationKey || !session?.username) {
      return;
    }

    rememberDismissedNotificationKeys([notificationKey]);
    let saved = false;

    try {
      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(ticket.id)}/${endpoint}/acknowledge`,
        {
          method: "POST",
          headers: buildAdminJsonHeaders(),
          body: JSON.stringify({}),
        },
      );
      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not dismiss this notification right now.");
        return;
      }

      saved = true;
      rememberDismissedNotificationKeys(payload.dismissedNotificationKeys);
      syncDetailAcrossViews(payload);
      if (activeDetail?.ticket.id === ticket.id) {
        syncDrafts(payload);
      }
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      if (!saved) {
        forgetDismissedNotificationKeys([notificationKey]);
      }
    }
  }

  // Hide one Recent Log item for the signed-in admin only (saved on the server).
  async function handleDismissNotificationLogItem(item: AdminNotificationLogItem) {
    const logKey = `log:${item.id}`;
    if (!session?.username) {
      return;
    }

    rememberDismissedNotificationKeys([logKey]);
    let saved = false;
    try {
      const response = await fetch("/api/admin/notifications/dismiss", {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({ logIds: [item.id] }),
      });
      const payload = (await response.json().catch(() => null)) as { dismissedNotificationKeys?: string[]; message?: string } | null;
      if (!response.ok) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not dismiss this notification right now.");
        return;
      }
      saved = true;
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      if (!saved) {
        forgetDismissedNotificationKeys([logKey]);
      }
    }
  }

  async function handleSupportQueueNotificationAcknowledge(ticket: TicketSummary) {
    await dismissSharedTicketNotification(ticket, getSupportQueueNotificationKey(ticket), "support-queue-notification");
  }

  async function handleCoverageTicketNotificationAcknowledge(ticket: TicketSummary) {
    await dismissSharedTicketNotification(ticket, getCoverageTicketNotificationKey(ticket), "coverage-ticket-notification");
  }

  async function handleLearningPlanTransferNotificationAcknowledge(ticket: TicketSummary) {
    await dismissSharedTicketNotification(ticket, getLearningPlanTransferNotificationKey(ticket), "learning-plan-transfer-notification");
  }

  async function handleTeamsCallNotificationOpen(ticket: TicketSummary) {
    if (!ticket.pendingTeamsCallNotification || !session?.username || activeTransferRequestTicketId) {
      return;
    }

    setActiveTransferRequestTicketId(ticket.id);

    try {
      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(ticket.id)}/teams-call-notification/acknowledge`,
        {
          method: "POST",
          headers: buildAdminJsonHeaders(),
          body: JSON.stringify({}),
        },
      );

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if (response.status === 409) {
          setIsTransferNotificationsOpen(false);
          await openTicket(ticket.id, "documentation");
          return;
        }
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }

        toast.error(payload?.message || "We could not open this Teams call request right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      if (activeDetail?.ticket.id === ticket.id) {
        syncDrafts(payload);
      }
      await refreshTicketsOnly(true);
      setIsTransferNotificationsOpen(false);
      await openTicket(ticket.id, "documentation");
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setActiveTransferRequestTicketId("");
    }
  }

  async function handleEscalationNotificationAcknowledge(ticket: TicketSummary, openChat = false) {
    if (!ticket.pendingEscalationNotification || !session?.username || activeTransferRequestTicketId) {
      return;
    }

    setActiveTransferRequestTicketId(ticket.id);

    try {
      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(ticket.id)}/escalation-notification/acknowledge`,
        {
          method: "POST",
          headers: buildAdminJsonHeaders(),
          body: JSON.stringify({}),
        },
      );

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        toast.error(payload?.message || "We could not clear this escalation notification right now.");
        return;
      }

      syncDetailAcrossViews(payload);
      if (activeDetail?.ticket.id === ticket.id) {
        syncDrafts(payload);
      }
      await refreshTicketsOnly(true);

      if (openChat) {
        await openConsoleChat(ticket.id);
      }
    } catch {
      toast.error("We could not connect to the server. Please try again.");
    } finally {
      setActiveTransferRequestTicketId("");
    }
  }

  async function handleAiMessageSend() {
    if (!consoleDetail || !consoleAiInput.trim() || consoleWorkspaceReadOnly || isSendingAiMessage) {
      return;
    }

    const ticketId = consoleDetail.ticket.id;
    const messageText = consoleAiInput.trim();
    const outgoingMessage = createAiThreadMessage("user", messageText);
    const nextThread = [...activeAiThread, outgoingMessage];

    setConsoleAiInput("");
    setIsSendingAiMessage(true);
    setAiThreads((currentThreads) => ({
      ...currentThreads,
      [ticketId]: nextThread,
    }));

    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(ticketId)}/ai-agent-message`, {
        method: "POST",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({
          message: messageText,
          messages: nextThread.map((message) => ({
            role: message.role,
            text: message.text,
            timestamp: message.createdAt,
          })),
        }),
      });

      const payload = (await response.json().catch(() => null)) as AdminAiMessageResponse | null;

      if (!response.ok || !payload?.ok) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return;
        }
        setAiThreads((currentThreads) => ({
          ...currentThreads,
          [ticketId]: activeAiThread,
        }));
        setConsoleAiInput(messageText);
        toast.error(payload?.message || "We could not reach the AI agent right now.");
        return;
      }

      const fallbackReply = payload?.webhookConfigured === false
        ? "The AI workflow is not configured yet. You can still continue documenting the case and reply manually."
        : "The AI workflow did not return a text reply for this message.";

      setAiThreads((currentThreads) => ({
        ...currentThreads,
        [ticketId]: [...nextThread, createAiThreadMessage("assistant", payload?.reply || fallbackReply)],
      }));
    } catch {
      setAiThreads((currentThreads) => ({
        ...currentThreads,
        [ticketId]: activeAiThread,
      }));
      setConsoleAiInput(messageText);
      toast.error("We could not connect to the AI workflow right now.");
    } finally {
      setIsSendingAiMessage(false);
    }
  }

  function syncDrafts(detail: TicketDetailResponse) {
    setDraftStatus(detail.ticket.status);
    setDraftAgentId(detail.ticket.assignedAgentId ? String(detail.ticket.assignedAgentId) : "unassigned");
    setDraftSlaStatus(detail.ticket.slaStatus);
    setNotes("");
  }

  function closePanel() {
    activeTicketDetailRequestRef.current += 1;
    setIsOpening(false);
    setActiveTicketId("");
    setActiveTicketTab("conversation");
    setActiveDetail(null);
    setActiveDocumentationDraft(null);
    setNotes("");
  }

  function collapseConsoleWorkspace() {
    consoleTicketDetailRequestRef.current += 1;
    setIsConsoleOpening(false);
    setIsTransferMenuOpen(false);
    setTransferReason("");
    setConsoleTicketId("");
    setConsoleDetail(null);
    setDocumentationDraft(null);
    setDocumentationStep(1);
    setDocumentationTicketStatus("");
    setDocumentationStatusReason("");
    setDocumentationEscalationAgentId("");
    setDocumentationEscalationNote("");
    setDocumentationIssuesAddressed("");
    setConsoleChatInput("");
    setConsoleAiInput("");
  }

  async function updateConsoleStatus(nextStatus: AdminSelectableConsoleStatus) {
    const previousStatus = consoleStatus || "Off";
    if (nextStatus === previousStatus && !pendingConsoleStatusRef.current) {
      return;
    }

    pendingConsoleStatusRef.current = nextStatus;
    setIsUpdatingConsoleStatus(true);
    setConsoleStatus(nextStatus);
    setAgents((currentAgents) => currentAgents.map((agent) => {
      const isSignedInAgent = (
        (session?.id && agent.id === session.id)
        || (session?.username && agent.username === session.username)
      );

      if (!isSignedInAgent) {
        return agent;
      }

      return {
        ...agent,
        consoleStatus: hasCurrentAdminOpenConsoleQueue ? "Busy" : nextStatus,
        selectedConsoleStatus: nextStatus,
        sessionActive: true,
      };
    }));

    if (!session?.username || !session.instanceId) {
      return;
    }

    persistAdminSessionState({
      ...session,
      consoleStatus: nextStatus,
    });

    const synced = await syncAgentSessionHeartbeat(false, nextStatus);
    if (synced) {
      void refreshTicketsOnly(true);
      setIsUpdatingConsoleStatus(false);
      return;
    }

    pendingConsoleStatusRef.current = null;
    setIsUpdatingConsoleStatus(false);
    setConsoleStatus(previousStatus);
    void refreshAgentsOnly(true);
    persistAdminSessionState({
      ...session,
      consoleStatus: previousStatus,
    });
  }

  function canMarkTicketFixed(ticket: TicketSummary) {
    return Boolean(accessSession && ticket.canRequestResolutionReview && !ticket.isArchived);
  }

  function getTicketStatusReviewActions(ticket: TicketSummary) {
    const review = ticket.resolutionReview?.state === "pending" ? ticket.resolutionReview : null;
    return {
      pendingReviewerName: review?.reviewerName,
      onMarkFixed: canMarkTicketFixed(ticket) ? () => setResolutionReviewDialog({ ticket, action: "request" }) : undefined,
      onViewReview: review ? () => void openTicket(ticket.id, "details") : undefined,
    };
  }

  async function submitResolutionReview(note: string, images: File[]) {
    if (!resolutionReviewDialog) return;
    const { ticket, action } = resolutionReviewDialog;
    const response = await submitAdminTicketUpdate(ticket.id, {
      resolutionReviewAction: action,
      resolutionReviewId: ticket.resolutionReview?.id,
      note,
    }, [], images);
    const result = (await response.json().catch(() => null)) as DetailResponse | null;
    if (!response.ok || !result?.ticket) {
      if (response.status === 401 || response.status === 403) await reconcileAdminAuthorizationFailure();
      throw new Error(result?.message || "Could not update the review.");
    }
    syncDetailAcrossViews(result);
    if (action === "return") {
      setResolutionReviewQueue((items) => items?.filter((item) => item.ticketId !== ticket.id) ?? null);
    }
    if (action === "return" || ticket.resolutionReview?.state === "returned" || result.ticket.resolutionReview?.reviewerId === accessSession?.id) {
      const reviewSession = sessionRef.current;
      void fetchNotificationLog().then((items) => {
        if (isCurrentDashboardSession(reviewSession)) setNotificationLog(items);
      }).catch(() => {});
    }
    void loadDashboardTicketPage({ silent: true });
    void loadDashboardMetrics({ silent: true });
    toast.success(action === "request" ? "Ticket marked fixed and sent for review." : "Fix rejected. The ticket needs rework.");
  }

  async function updateDashboardTicketStatus(ticket: TicketSummary, status: TicketSummary["status"], note: string, closureNotification?: ClosureNotificationInput, reviewId?: string) {
    if (!hasFullAdminAccess || ticket.isArchived) {
      throw new Error("This ticket cannot be edited here.");
    }
    const response = await submitAdminTicketUpdate(ticket.id, {
      status, note, ...(status === "Closed" ? { statusReason: "Closed via Agent", closureNotification } : {}),
      ...(reviewId ? { resolutionReviewAction: "approve", resolutionReviewId: reviewId } : {}),
    });
    const payload = (await response.json().catch(() => null)) as DetailResponse | null;
    if (!response.ok || !payload?.ticket) {
      if (response.status === 401 || response.status === 403) {
        await reconcileAdminAuthorizationFailure();
      }
      throw new Error(payload?.message || "We could not update the ticket right now.");
    }
    syncDetailAcrossViews(payload);
    if (reviewId) setResolutionReviewQueue((items) => items?.filter((item) => item.ticketId !== ticket.id) ?? null);
    void loadDashboardTicketPage({ silent: true });
    void loadDashboardMetrics({ silent: true });
    toast.success(reviewId ? "Fix approved and ticket closed." : `Ticket ${ticket.id} changed to ${getDisplayedTicketStatus(payload.ticket)}`);
  }

  async function approveActiveResolution(closureNotification: ClosureNotificationInput) {
    if (!activeDetail || !closeResolutionReviewId) return false;
    setIsSaving(true);
    try {
      await updateDashboardTicketStatus(activeDetail.ticket, "Closed", notes.trim(), closureNotification, closeResolutionReviewId);
      setNotes("");
      setDraftStatus("Closed");
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not approve this resolution.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function assignDashboardTicket(ticket: TicketSummary, assignedAgentId: number | null) {
    if (!canAssignTickets || ticket.isArchived || ticket.status === "Closed" || assigningTicketId) return;
    if (ticket.assignedAgentId === assignedAgentId) return;

    setAssigningTicketId(ticket.id);
    try {
      const response = await submitAdminTicketUpdate(ticket.id, { assignedAgentId });
      const payload = (await response.json().catch(() => null)) as DetailResponse | null;
      if (!response.ok || !payload?.ticket) {
        if (response.status === 401 || response.status === 403) await reconcileAdminAuthorizationFailure();
        throw new Error(payload?.message || "Could not assign this ticket.");
      }
      syncDetailAcrossViews(payload);
      void loadDashboardTicketPage({ silent: true });
      void loadDashboardMetrics({ silent: true });
      toast.success(assignedAgentId
        ? `Ticket ${ticket.id} assigned to ${payload.ticket.assignedAgentName}.`
        : `Ticket ${ticket.id} is unassigned.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not assign this ticket.");
      void loadDashboardTicketPage({ silent: true });
    } finally {
      setAssigningTicketId("");
    }
  }

  async function claimTicket(ticket: TicketSummary) {
    if (claimingTicketId || ticket.assignedAgentId || ticket.status === "Closed" || ticket.isArchived) return;
    setClaimingTicketId(ticket.id);
    try {
      const response = await fetch(`/api/admin/tickets/${encodeURIComponent(ticket.id)}`, {
        method: "PATCH",
        headers: buildAdminJsonHeaders(),
        body: JSON.stringify({ claim: true }),
      });
      const payload = (await response.json().catch(() => null)) as DetailResponse | null;
      if (!response.ok || !payload?.ticket) {
        if (response.status === 401 || response.status === 403) await reconcileAdminAuthorizationFailure();
        throw new Error(payload?.message || "Could not claim this ticket.");
      }
      syncDetailAcrossViews(payload);
      void loadDashboardTicketPage({ silent: true });
      void loadDashboardMetrics({ silent: true });
      toast.success(`You claimed ${ticket.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not claim this ticket.");
      void loadDashboardTicketPage({ silent: true });
    } finally {
      setClaimingTicketId("");
    }
  }

  async function saveTicket(overrides?: {
    status?: TicketSummary["status"];
    statusReason?: string;
    slaStatus?: TicketSummary["slaStatus"];
    note?: string;
    successMessage?: string;
    closureNotification?: ClosureNotificationInput;
  }) {
    if (!activeDetail) {
      return false;
    }
    if (activeDetail.ticket.isArchived) {
      toast.error("Restore this ticket before editing it.");
      return false;
    }

    const previousStatus = activeDetail.ticket.status;
    const nextStatus = overrides?.status ?? draftStatus;
    const nextNote = (overrides?.note ?? notes).trim();
    const standardDocumentationToSave = isActiveStandardDocumentationTicket
      && activeStandardDocumentationDraft
      && activeStandardDocumentationDirty
      ? freezeDocumentationCardsForSave(activeStandardDocumentationDraft)
      : null;
    const serializedStandardDocumentationToSave = standardDocumentationToSave
      ? serializeStandardDocumentationForRequest(standardDocumentationToSave)
      : null;
    const documentationUploadFiles = getDocumentationUploadFiles(standardDocumentationToSave);

    if (nextStatus !== previousStatus) {
      const closing = nextStatus === "Closed";
      const canChangeStatus = closing
        ? meetsClosureEvidenceRequirement(nextNote, overrides?.closureNotification?.images)
        : Boolean(nextNote);
      if (!canChangeStatus) {
        standardActionNoteRef.current?.focus();
        toast.error(closing ? closureEvidenceRequirement : "Add an internal note before changing the ticket status.");
        return false;
      }
    }

    setIsSaving(true);

    try {
      const requestBody: Record<string, unknown> = {
        status: nextStatus,
        ...(overrides?.statusReason ? { statusReason: overrides.statusReason } : {}),
        slaStatus: overrides?.slaStatus ?? effectiveDraftSlaStatus,
        note: nextNote,
        ...(overrides?.closureNotification ? { closureNotification: overrides.closureNotification } : {}),
        ...(serializedStandardDocumentationToSave ? { documentation: serializedStandardDocumentationToSave } : {}),
      };

      if (canAssignActiveTicket) {
        const currentAssignedAgentId = activeDetail.ticket.assignedAgentId ? String(activeDetail.ticket.assignedAgentId) : "unassigned";
        if (draftAgentId !== currentAssignedAgentId) {
          requestBody.assignedAgentId = draftAgentId === "unassigned" ? null : Number(draftAgentId);
        }
      }

      const response = await submitAdminTicketUpdate(activeDetail.ticket.id, requestBody, documentationUploadFiles);

      const payload = (await response.json().catch(() => null)) as DetailResponse | null;

      if (!response.ok || !payload?.ticket) {
        if ((response.status === 401 || response.status === 403) && await reconcileAdminAuthorizationFailure()) {
          return false;
        }
        toast.error(payload?.message || "We could not update the ticket right now.");
        return false;
      }

      setActiveDetail(payload);
      syncDrafts(payload);
      // A plain "Save Changes" (no status change) keeps the internal note the
      // agent just typed, so they can Close the ticket right after without
      // retyping it. syncDrafts clears the note, so restore it here.
      if (nextStatus === previousStatus && nextNote) {
        setNotes(nextNote);
      }
      if (standardDocumentationToSave) {
        revokeDocumentationDraftObjectUrls(standardDocumentationToSave);
        setStandardDocumentationDraftsByTicketId((currentDrafts) => {
          const nextDrafts = { ...currentDrafts };
          delete nextDrafts[activeDetail.ticket.id];
          return nextDrafts;
        });
        setActiveDocumentationDraft(buildStandardDocumentationDraft(payload.ticket));
      }
      setTickets((currentTickets) => currentTickets.map((ticket) => (
        ticket.id === payload.ticket.id ? payload.ticket : ticket
      )));
      toast.success(overrides?.successMessage || "Changes saved");
      return true;
    } catch {
      toast.error("We could not connect to the server. Please try again.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  loadDashboardRef.current = loadDashboard;
  fetchNotificationLogRef.current = fetchNotificationLog;
  syncAgentSessionHeartbeatRef.current = syncAgentSessionHeartbeat;
  refreshTicketsOnlyRef.current = refreshTicketsOnly;
  loadDashboardTicketPageRef.current = loadDashboardTicketPage;
  loadDashboardMetricsRef.current = loadDashboardMetrics;
  refreshAgentsOnlyRef.current = refreshAgentsOnly;
  refreshConsoleTicketDetailRef.current = refreshConsoleTicketDetail;
  clearConsolePendingAttachmentsRef.current = clearConsolePendingAttachments;
  showAdminDesktopNotificationRef.current = showAdminDesktopNotification;
  openConsoleChatRef.current = openConsoleChat;

  function renderDashboardWorkspace() {
    const coverageDashboardKpiFilters: DashboardTicketFilter[] = ["open", "pending", "closed", "slaBreached"];
    const visibleKpis = isCoverageDashboardView
      ? kpis.filter((kpi) => coverageDashboardKpiFilters.includes(kpi.filter))
      : isAdminDashboardView
        ? kpis
        : kpis.filter((kpi) => kpi.filter !== "coverage");

    return (
      <div className="space-y-5">
        {resolutionReviewQueue && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant={resolutionReviewQueue.length ? "default" : "outline"}>
                Awaiting my review ({resolutionReviewQueue.length})
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-80 w-[min(90vw,26rem)] overflow-y-auto">
              {resolutionReviewQueue.length === 0 && <DropdownMenuItem disabled>No tickets awaiting review</DropdownMenuItem>}
              {resolutionReviewQueue.map((item) => (
                <DropdownMenuItem key={item.reviewId} onSelect={() => void openTicket(item.ticketId, "details")}>
                  <span className="font-mono">{item.ticketId}</span>
                  <span className="truncate">{item.subject || "Fixed · Awaiting your review"}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {isCoverageDashboardView ? (
          <div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" role="group" aria-label="Learning Plan Team sections">
              {([
                {
                  value: "coverage" as LearningPlanTeamSection,
                  label: "Coverage",
                  description: "Standard coverage tickets.",
                  count: dashboardMetrics.sections.coverage,
                },
                {
                  value: "others" as LearningPlanTeamSection,
                  label: "Others",
                  description: "Tickets transferred to Learning Plan Team.",
                  count: dashboardMetrics.sections.learningPlanOther,
                },
              ]).map((section) => (
                <button
                  key={section.value}
                  type="button"
                  onClick={() => {
                    setLearningPlanTeamSection(section.value);
                    setDashboardSortOrder(getDefaultDashboardSortOrder(section.value === "coverage"));
                    if (section.value === "others" && dashboardTicketFilter === "coverage") {
                      setDashboardTicketFilter("all");
                    }
                  }}
                  aria-pressed={learningPlanTeamSection === section.value}
                  className={cn(
                    "rounded-2xl border bg-card px-5 py-4 text-left shadow-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                    learningPlanTeamSection === section.value
                      ? "border-primary/45 ring-1 ring-primary/10"
                      : "border-border hover:border-primary/25",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-foreground">{section.label}</div>
                    <div className="rounded-full border bg-secondary px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                      {shouldShowDashboardMetricsSkeleton ? (
                        <Skeleton className="h-3.5 w-6 rounded-full" />
                      ) : (
                        section.count
                      )}
                    </div>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{section.description}</div>
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className={cn(
          "grid grid-cols-1 gap-3 sm:grid-cols-2",
          dashboardKpiGridColumnsClassName(visibleKpis.length + (isCoverageDashboardView ? 0 : 1)),
        )}>
          {visibleKpis.map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => setDashboardTicketFilter((currentFilter) => (
                currentFilter === kpi.filter ? "all" : kpi.filter
              ))}
              className={cn(
                "flex flex-col justify-start rounded-[14px] border bg-card p-4 text-left shadow-[0_2px_8px_rgba(40,20,100,0.04)] transition-colors",
                dashboardTicketFilter === kpi.filter
                  ? "border-[#C4B5FD] bg-[#FBFAFF] ring-1 ring-primary/15"
                  : "hover:border-[#C4B5FD] hover:bg-[#FBFAFF]",
              )}
            >
              <div className={cn("mb-2.5 flex h-8 w-8 items-center justify-center rounded-lg", kpi.color)}>
                <kpi.icon className="h-[17px] w-[17px]" strokeWidth={1.75} />
              </div>
              <div className="flex items-center gap-2 text-[22px] font-semibold leading-7 text-foreground">
                {shouldShowDashboardMetricsSkeleton ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  kpi.value
                )}
              </div>
              <div className="mt-0.5 text-[13px] font-medium text-muted-foreground">{kpi.label}</div>
              <div className="mt-1.5 text-[11px] font-medium text-primary">
                {dashboardTicketFilter === kpi.filter ? `Showing ${kpi.label.toLowerCase()}` : `Click to view ${kpi.label.toLowerCase()}`}
              </div>
            </button>
          ))}
          {!isCoverageDashboardView ? (
            <button
              type="button"
              onClick={() => setDashboardTicketFilter((currentFilter) => (
                currentFilter === "quickResolution" ? "all" : "quickResolution"
              ))}
              className={cn(
                "flex flex-col justify-start rounded-[14px] border bg-card p-4 text-left shadow-[0_2px_8px_rgba(40,20,100,0.04)] transition-colors",
                dashboardTicketFilter === "quickResolution"
                  ? "border-[#C4B5FD] bg-[#FBFAFF] ring-1 ring-primary/15"
                  : "hover:border-[#C4B5FD] hover:bg-[#FBFAFF]",
              )}
            >
              <div className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3EEFF] text-primary">
                <FileText className="h-[17px] w-[17px]" strokeWidth={1.75} />
              </div>
              <div className="flex items-center gap-2 text-[22px] font-semibold leading-7 text-foreground">
                {shouldShowDashboardMetricsSkeleton ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  dashboardMetrics.quickResolution
                )}
              </div>
              <div className="mt-0.5 text-[13px] font-medium text-muted-foreground">Quick Tickets</div>
              <div className="mt-1.5 text-[11px] font-medium text-primary">
                {dashboardTicketFilter === "quickResolution" ? "Showing only quick tickets" : "Click to view quick tickets"}
              </div>
            </button>
          ) : null}
        </div>
        {dashboardMetricsError ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
            {dashboardMetricsError} Showing locally cached dashboard counts until the next successful refresh.
          </div>
        ) : null}

        <div
          className={cn(
          "bg-card overflow-hidden rounded-2xl border shadow-card transition-colors",
          isArchiveMode && "border-amber-200/80",
          )}
        >
          <div className="border-b px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold">{dashboardTableTitle}</h2>
                    {isArchiveMode ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                        <Archive className="h-3.5 w-3.5" />
                        Archived View
                      </span>
                    ) : null}
                  </div>
                  {isArchiveMode ? (
                    <div className="mt-2 inline-flex max-w-full items-start gap-2 rounded-xl border border-[#DDD6FE] bg-[#F5F2FF] px-3 py-2 text-xs font-normal leading-5 text-[#33265A]">
                      <Archive className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>Archived tickets are retained for 3 months from their archive date and are automatically deleted afterwards.</span>
                    </div>
                  ) : isCoverageDashboardView ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {isLearningPlanCoverageSection
                        ? "Standard coverage tickets are grouped here."
                        : "Tickets manually transferred to Learning Plan Team appear here."}
                    </p>
                  ) : isCustomTeamDashboardView ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Tickets routed to {selectedDashboardTeamPolicy?.label || "this team"} appear here for eligible receivers.
                    </p>
                  ) : dashboardTicketFilter === "quickResolution" ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      These tickets skip the chat console and stay available from the dashboard only.
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-3 lg:shrink-0">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    {(isDashboardPageLoading || isDashboardMetricsLoading) ? (
                      <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                    ) : null}
                    {dashboardDisplayedTableCountLabel}
                  </span>
                  {hasDashboardViewOverrides ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className={cn(
                        isArchiveMode && "border-amber-200 bg-white text-amber-900 hover:bg-amber-50 hover:text-amber-950",
                      )}
                      onClick={() => {
                        setDashboardTicketFilter("all");
                        setDashboardDateFilter("all");
                        setDashboardSortOrder(defaultDashboardSortOrder);
                        setDashboardArchiveScope("active");
                      }}
                    >
                      {dashboardResetActionLabel}
                    </Button>
                  ) : null}
                </div>
              </div>
              <div className="admin-dashboard-filters flex w-full flex-col gap-2.5 xl:flex-row xl:flex-wrap xl:items-center">
                  <div className={cn(
                    "inline-flex rounded-xl border p-1 transition-colors",
                    isArchiveMode
                      ? "border-amber-200 bg-amber-50/80"
                      : "bg-secondary/40",
                  )}>
                    {(["active", "archived"] as const).map((scope) => (
                      <button
                        key={scope}
                        type="button"
                        onClick={() => setDashboardArchiveScope(scope)}
                        className={cn(
                          "rounded-lg px-3 py-2 text-xs font-semibold transition",
                          dashboardArchiveScope === scope
                            ? scope === "archived"
                              ? "bg-amber-500 text-white shadow-sm"
                              : "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:bg-background hover:text-foreground",
                        )}
                      >
                        {scope === "active" ? "Active" : "Archived"}
                      </button>
                    ))}
                  </div>
                  {!isCoverageDashboardView && canUseTicketReceiving ? (
                    <div className="w-full sm:w-[170px]">
                      <Select
                        value={consoleStatus || "Off"}
                        onValueChange={(value) => void updateConsoleStatus(value as AdminSelectableConsoleStatus)}
                        disabled={isUpdatingConsoleStatus}
                      >
                        <SelectTrigger
                          aria-label="Set your console status"
                          className={cn(
                            (consoleStatus || "Off") === "Available"
                              ? "border-emerald-200 bg-emerald-50/80 text-emerald-700"
                              : "border-slate-200 bg-slate-50/80 text-slate-600",
                          )}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {adminSelectableConsoleStatuses.map((status) => (
                            <SelectItem key={status} value={status}>{status}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}
                  <div className="w-full sm:w-[200px]">
                    <SearchableDashboardAssignedFilter
                      value={dashboardAssignedFilter}
                      options={dashboardAgentFilterOptions}
                      onChange={setDashboardAssignedFilter}
                    />
                  </div>
                  <div className="w-full sm:w-[190px]">
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          aria-label="Filter tickets by creation date"
                          title="Ticket creation date in your local time"
                          className={cn(
                            "flex h-10 w-full items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                            dashboardDateFilter !== "all" && "border-primary/50 bg-primary/5 text-primary",
                          )}
                        >
                          <CalendarDays className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          <span className="flex-1 truncate text-left">{dashboardDateFilterLabel}</span>
                          <ChevronDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="w-72 p-3">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                          Quick ranges
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-1.5">
                          {DASHBOARD_DATE_PRESETS.map((preset) => (
                            <button
                              key={preset.value}
                              type="button"
                              onClick={() => setDashboardDateFilter(preset.value)}
                              className={cn(
                                "rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors hover:border-primary/50 hover:bg-primary/5",
                                dashboardDateFilter === preset.value
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-border text-foreground",
                              )}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                        <div className="mt-3 border-t pt-3">
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                              Custom range
                            </div>
                            {dashboardDateFilter === "custom" ? (
                              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                                {dashboardDateFilterLabel}
                              </span>
                            ) : null}
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Last</span>
                            <div className="flex items-center rounded-md border">
                              <button
                                type="button"
                                aria-label="Decrease amount"
                                onClick={() => applyDashboardCustomRange({ amount: dashboardCustomRange.amount - 1 })}
                                className="px-2.5 py-1 text-base leading-none text-muted-foreground transition-colors hover:text-primary"
                              >
                                −
                              </button>
                              <input
                                type="number"
                                min={1}
                                max={999}
                                value={dashboardCustomRange.amount}
                                onChange={(event) => applyDashboardCustomRange({ amount: Number(event.target.value) })}
                                className="w-12 border-x bg-transparent px-1 py-1 text-center text-sm outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                              />
                              <button
                                type="button"
                                aria-label="Increase amount"
                                onClick={() => applyDashboardCustomRange({ amount: dashboardCustomRange.amount + 1 })}
                                className="px-2.5 py-1 text-base leading-none text-muted-foreground transition-colors hover:text-primary"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <div className="mt-2 grid grid-cols-4 gap-1">
                            {DASHBOARD_TIME_UNITS.map((unit) => (
                              <button
                                key={unit.value}
                                type="button"
                                onClick={() => applyDashboardCustomRange({ unit: unit.value })}
                                className={cn(
                                  "rounded-md border px-1.5 py-1 text-xs font-medium transition-colors hover:border-primary/50 hover:bg-primary/5",
                                  dashboardDateFilter === "custom" && dashboardCustomRange.unit === unit.value
                                    ? "border-primary bg-primary/10 text-primary"
                                    : "border-border text-foreground",
                                )}
                              >
                                {unit.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="w-full sm:w-[170px]">
                    <Select
                      value={dashboardSortOrder}
                      onValueChange={(value) => setDashboardSortOrder(value as DashboardSortOrder)}
                    >
                      <SelectTrigger aria-label="Sort tickets">
                        <SelectValue placeholder="Sort by" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="newest">Newest First</SelectItem>
                        <SelectItem value="oldest">Oldest First</SelectItem>
                        <SelectItem value="priorityDesc">Highest Priority</SelectItem>
                        <SelectItem value="priorityAsc">Lowest Priority</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {canUseTicketReceiving ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="w-full max-w-full justify-between gap-3 sm:w-[300px]">
                          <span className="inline-flex items-center gap-2">
                            <UserRound className="h-4 w-4 text-primary" />
                            Team Status
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {teamStatusAgentCountLabel}
                          </span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-[min(92vw,340px)] p-0">
                      <div className="border-b px-4 py-3">
                        <div className="text-sm font-semibold">Receiver Status</div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {teamStatusDescription}
                        </div>
                        <div className="mt-2 text-xs font-medium text-foreground">
                          {teamStatusAgentCountLabel} enabled
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {([
                            { label: "Available", count: availableAgentCount },
                            { label: "Busy", count: busyAgentCount },
                            { label: "Off", count: offAgentCount },
                          ] as const).map((item) => (
                            <div
                              key={item.label}
                              className="inline-flex items-center gap-2 rounded-full border bg-background/80 px-2.5 py-1 text-[11px] text-muted-foreground"
                            >
                              <span className={cn("h-2 w-2 rounded-full", presenceDotClassName(item.label))} />
                              <span>{item.label}</span>
                              <span className="font-semibold text-foreground">{item.count}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="max-h-[320px] overflow-y-auto p-2">
                        {teamStatusAgents.length === 0 ? (
                          <div className="rounded-xl border border-dashed px-3 py-4 text-sm text-muted-foreground">
                            {teamStatusEmptyMessage}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {teamStatusAgents.map((agent) => {
                              const agentStatus = normalizeAdminConsoleStatus(agent.consoleStatus);

                              return (
                                <div
                                  key={agent.id}
                                  className="rounded-xl border bg-background/80 px-3 py-3 shadow-soft"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <div className="truncate font-medium text-foreground">
                                        {getAgentDisplayName(agent)}
                                      </div>
                                      <div className="mt-1 truncate text-xs text-muted-foreground">
                                        @{agent.username}
                                        {agent.role ? ` - ${formatAdminRoleLabel(agent.role)}` : ""}
                                      </div>
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-2 rounded-full border bg-background px-2.5 py-1 text-[11px] text-muted-foreground">
                                      <span className={cn("h-2 w-2 rounded-full", presenceDotClassName(agentStatus))} />
                                      {agentStatus}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : null}
                  <div className="relative w-full xl:ml-auto xl:max-w-[360px]">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={dashboardSearch}
                      onChange={(event) => setDashboardSearch(event.target.value)}
                      placeholder={dashboardSearchPlaceholder}
                      className="pl-10"
                      aria-label={dashboardSearchPlaceholder}
                    />
                  </div>
                </div>
              </div>
            </div>

          {error ? (
            <div className="p-5 text-sm text-destructive bg-destructive/5 border-b border-destructive/10">
              {error}
            </div>
          ) : dashboardPageError ? (
            <div className="border-b border-amber-200 bg-amber-50/80 p-5 text-sm text-amber-900">
              {dashboardPageError} Showing the locally cached ticket list until the next successful refresh.
            </div>
          ) : null}

          {isDashboardTableLoading ? (
            <div className="overflow-x-auto" aria-busy="true" aria-live="polite">
              <table className={cn("w-full table-fixed text-[13px] text-foreground", dashboardTableMinWidthClassName)}>
                {useCompactDashboardTable ? (
                  <colgroup>
                    {dashboardCompactColumnWidths.map((width, columnIndex) => (
                      <col key={`dashboard-loading-column-${columnIndex}`} style={{ width }} />
                    ))}
                  </colgroup>
                ) : null}
                <thead className="border-b border-[#EEEAF8] bg-[#F5F2FF] text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                  <tr className="text-left">
                    {dashboardTableHeadings.map((heading) => (
                      <th
                        key={heading}
                        title={heading}
                        className={cn(
                          dashboardCellClassName,
                          "py-3 align-middle font-semibold leading-4",
                        )}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEAF8]">
                  {Array.from({ length: 7 }).map((_, rowIndex) => (
                    <tr key={`dashboard-skeleton-${rowIndex}`} className="bg-background/70">
                      {dashboardTableHeadings.map((heading, columnIndex) => (
                        <td key={`${heading}-${rowIndex}`} className={dashboardCellClassName}>
                          <div className="space-y-2">
                            <Skeleton className={cn("h-4", columnIndex === 0 ? "w-24" : columnIndex === dashboardTableHeadings.length - 1 ? "w-20" : "w-3/4")} />
                            {columnIndex < 5 ? (
                              <Skeleton className="h-3 w-1/2" />
                            ) : null}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : dashboardDisplayedTickets.length === 0 ? (
            <div className="p-10 text-sm text-muted-foreground text-center">
              {dashboardEmptyMessage}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className={cn("w-full table-fixed text-[13px] text-foreground", dashboardTableMinWidthClassName)}>
                {useCompactDashboardTable ? (
                  <colgroup>
                    {dashboardCompactColumnWidths.map((width, columnIndex) => (
                      <col key={`dashboard-column-${columnIndex}`} style={{ width }} />
                    ))}
                  </colgroup>
                ) : null}
                <thead className="border-b border-[#EEEAF8] bg-[#F5F2FF] text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                  <tr className="text-left">
                    {dashboardTableHeadings.map((heading) => (
                      <th
                        key={heading}
                        title={heading}
                        className={cn(
                          dashboardCellClassName,
                          "py-3 align-middle font-semibold leading-4",
                        )}
                      >
                        {(() => {
                          const sortKey = DASHBOARD_COLUMN_SORT_KEYS[heading];
                          if (!sortKey) {
                            return heading;
                          }
                          const isActive = dashboardColumnSort?.key === sortKey;
                          const activeDir = isActive && dashboardColumnSort?.value == null
                            ? dashboardColumnSort?.dir
                            : undefined;
                          const SortIcon = !isActive
                            ? ChevronsUpDown
                            : activeDir === "asc"
                              ? ChevronUp
                              : ChevronDown;
                          const valueOptions = sortKey === "category"
                            ? dashboardCategoryTeamOptions
                            : DASHBOARD_COLUMN_VALUE_OPTIONS[sortKey];
                          const labels = getDashboardColumnSortLabels(sortKey);
                          return (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  title={`Sort by ${heading}`}
                                  className={cn(
                                    "inline-flex max-w-full items-center gap-1 text-left font-semibold uppercase leading-4 transition-colors hover:text-foreground focus-visible:outline-none",
                                    isActive && "text-primary",
                                  )}
                                >
                                  <span className="min-w-0">{heading}</span>
                                  <SortIcon className={cn("h-3 w-3 shrink-0", isActive ? "opacity-90" : "opacity-40")} aria-hidden />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="start" className="w-52">
                                {valueOptions ? (
                                  valueOptions.map((option) => {
                                    const optionActive = isActive && dashboardColumnSort?.value === option.value;
                                    return (
                                      <DropdownMenuItem
                                        key={option.value}
                                        onClick={() => setDashboardColumnSort({ key: sortKey, dir: "asc", value: option.value })}
                                        className="flex items-center justify-between gap-2"
                                      >
                                        <span>{option.label}</span>
                                        {optionActive ? <Check className="h-4 w-4 text-primary" aria-hidden /> : null}
                                      </DropdownMenuItem>
                                    );
                                  })
                                ) : (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() => setDashboardColumnSort({ key: sortKey, dir: "asc" })}
                                      className="flex items-center justify-between gap-2"
                                    >
                                      <span className="inline-flex items-center gap-1.5">
                                        <ChevronUp className="h-3.5 w-3.5 opacity-70" aria-hidden />
                                        {labels.asc}
                                      </span>
                                      {activeDir === "asc" ? <Check className="h-4 w-4 text-primary" aria-hidden /> : null}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => setDashboardColumnSort({ key: sortKey, dir: "desc" })}
                                      className="flex items-center justify-between gap-2"
                                    >
                                      <span className="inline-flex items-center gap-1.5">
                                        <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden />
                                        {labels.desc}
                                      </span>
                                      {activeDir === "desc" ? <Check className="h-4 w-4 text-primary" aria-hidden /> : null}
                                    </DropdownMenuItem>
                                  </>
                                )}
                                <DropdownMenuItem
                                  onClick={() => setDashboardColumnSort(null)}
                                  className="flex items-center justify-between gap-2"
                                >
                                  <span className="text-muted-foreground">Default order</span>
                                  {!isActive ? <Check className="h-4 w-4 text-primary" aria-hidden /> : null}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          );
                        })()}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEAF8]">
                  {dashboardSortedDisplayedTickets.map((ticket) => {
                    const requesterColumnSummary = getDashboardRequesterColumnSummary(
                      ticket,
                      { preferCoverageInquiry: isLearningPlanCoverageSection },
                    );
                    const relatedPersonSummary = getDashboardRelatedPersonSummary(ticket);
                    const createdAtLabel = formatDateTime(ticket.createdAt);
                    const createdDateLabel = formatDateShort(ticket.createdAt);
                    const createdTimeLabel = formatTimeShort(ticket.createdAt);
                    const coverageSessionDateLabel = isLearningPlanCoverageSection
                      ? getCoverageTicketNextSessionDateInfo(ticket, coveragePriorityReferenceDate)?.label || ""
                      : "";
                    const slaContextLabel = getTicketSlaContextLabel(ticket);
                    const ticketRowSubtitle = getDashboardTicketRowSubtitle(ticket);
                    const isAiTeamTicketRowSubtitle = Boolean(
                      ticket.technicalSubcategory === "AI Team"
                      && (ticket.aiTeamRequest?.personName || ticket.aiTeamPersonName || "").trim(),
                    );

                    return (
                      <tr
                        key={ticket.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => void openTicket(ticket.id)}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") {
                            return;
                          }

                          event.preventDefault();
                          void openTicket(ticket.id);
                        }}
                        className={cn(
                          "cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-inset hover:bg-[#F7F4FF]",
                          getTicketTransferRowClassName(ticket),
                        )}
                      >
                        {useCompactDashboardTable ? (
                          <td className={dashboardCellClassName}>
                            <div className="whitespace-nowrap font-medium tabular-nums text-foreground">{ticket.id}</div>
                            <div
                              className={cn(
                                "mt-1 truncate text-xs text-muted-foreground",
                                isAiTeamTicketRowSubtitle && "hidden",
                              )}
                              title={ticketRowSubtitle}
                            >
                              {ticketRowSubtitle}
                            </div>
                            {isLearningPlanCoverageSection ? (
                              <div
                                className="mt-2 grid max-w-full grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-x-1.5 gap-y-0.5 text-[11px] leading-4 text-muted-foreground"
                                aria-label={coverageSessionDateLabel ? `Date ${coverageSessionDateLabel}` : "Date not set"}
                                title={coverageSessionDateLabel ? `Date ${coverageSessionDateLabel}` : "Date not set"}
                              >
                                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                                <span className="shrink-0 font-medium text-foreground/75">Date</span>
                                <span className="min-w-0 whitespace-normal break-words">
                                  {coverageSessionDateLabel || "Not set"}
                                </span>
                              </div>
                            ) : null}
                          </td>
                        ) : (
                          <>
                            <td className={cn(dashboardCellClassName, "font-mono font-medium whitespace-nowrap")}>{getDisplayedChatReference(ticket)}</td>
                            <td className={cn(dashboardCellClassName, "font-mono font-medium whitespace-nowrap")}>{ticket.id}</td>
                          </>
                        )}
                        <td className={cn(dashboardCellClassName, !useCompactDashboardTable && "min-w-[240px]")}>
                          <div className="min-w-0 overflow-hidden">
                            <div className="truncate font-medium" title={requesterColumnSummary.primaryText}>
                              {requesterColumnSummary.primaryText}
                            </div>
                            <div className="mt-1 truncate text-xs text-muted-foreground" title={requesterColumnSummary.secondaryText}>
                              {requesterColumnSummary.secondaryText}
                            </div>
                          </div>
                          <div className="mt-2 overflow-hidden">
                            <RequesterRoleBadge
                              role={ticket.requesterRole}
                              source={ticket.requesterSource}
                              className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap"
                            />
                          </div>
                        </td>
                        {shouldShowDashboardRelatedPersonColumn ? (
                          <td className={dashboardCellClassName}>
                            {relatedPersonSummary ? (
                              <div className="min-w-0 overflow-hidden">
                                <div
                                  className={cn(
                                    "truncate font-medium",
                                    relatedPersonSummary.isMuted ? "text-muted-foreground" : "text-foreground",
                                  )}
                                  title={relatedPersonSummary.primaryTooltip || relatedPersonSummary.primaryText}
                                >
                                  {relatedPersonSummary.primaryText}
                                </div>
                                {relatedPersonSummary.detailLines.length > 0 ? (
                                  relatedPersonSummary.detailLines.map((detailLine, detailLineIndex) => (
                                    <div
                                      key={`${detailLine}-${detailLineIndex}`}
                                      className="mt-1 truncate text-xs text-muted-foreground"
                                      title={detailLine}
                                    >
                                      {detailLine}
                                    </div>
                                  ))
                                ) : relatedPersonSummary.secondaryText ? (
                                  <div
                                    className="mt-1 truncate text-xs text-muted-foreground"
                                    title={relatedPersonSummary.secondaryText}
                                  >
                                    {relatedPersonSummary.secondaryText}
                                  </div>
                                ) : null}
                                {relatedPersonSummary.tertiaryText ? (
                                  <div
                                    className="mt-1 truncate text-xs text-muted-foreground"
                                    title={relatedPersonSummary.tertiaryText}
                                  >
                                    {relatedPersonSummary.tertiaryText}
                                  </div>
                                ) : null}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">-</span>
                            )}
                          </td>
                        ) : null}
                        <td className={dashboardCellClassName}>
                          {useCompactDashboardTable ? (
                            <div className="min-w-0 overflow-hidden">
                              <div className="truncate font-medium" title={ticket.category || "-"}>
                                {ticket.category || "-"}
                              </div>
                              {ticket.technicalSubcategory ? (
                                <div className="mt-1 truncate text-xs text-muted-foreground" title={ticket.technicalSubcategory}>
                                  {ticket.technicalSubcategory}
                                </div>
                              ) : null}
                            </div>
                          ) : (
                            formatCategoryLabel(ticket.category, ticket.technicalSubcategory)
                          )}
                        </td>
                        {useCompactDashboardTable ? (
                          <td className={dashboardCellClassName}>
                            <div className="flex flex-wrap items-center gap-2">
                              <TicketStatusEditor key={ticket.resolutionReview?.id} ticketId={ticket.id} status={ticket.status} label={getDisplayedTicketStatus(ticket)}
                                disabled={!hasFullAdminAccess || Boolean(ticket.isArchived)}
                                {...getTicketStatusReviewActions(ticket)}
                                onSaveEvidence={async (images, note) => { await saveTicketEvidence(ticket.id, images, note, false); }}
                                onConfirm={(status, note, closureNotification) => updateDashboardTicketStatus(ticket, status, note, closureNotification)} />
                            </div>
                            <div className="mt-2 text-xs text-muted-foreground">
                              {getDisplayedTicketStatusReason(ticket)}
                            </div>
                          </td>
                        ) : (
                          <>
                            <td className={dashboardCellClassName}>
                              <div className="flex flex-wrap items-center gap-2">
                                <TicketStatusEditor key={ticket.resolutionReview?.id} ticketId={ticket.id} status={ticket.status} label={getDisplayedTicketStatus(ticket)}
                                  disabled={!hasFullAdminAccess || Boolean(ticket.isArchived)}
                                  {...getTicketStatusReviewActions(ticket)}
                                  onSaveEvidence={async (images, note) => { await saveTicketEvidence(ticket.id, images, note, false); }}
                                  onConfirm={(status, note, closureNotification) => updateDashboardTicketStatus(ticket, status, note, closureNotification)} />
                              </div>
                            </td>
                            <td className={cn(dashboardCellClassName, "text-muted-foreground")}>{getDisplayedTicketStatusReason(ticket)}</td>
                          </>
                        )}
                        <td className={dashboardCellClassName}>
                            <AssignedAgentBadge
                              assignedAgentId={ticket.assignedAgentId}
                              assignedAgentName={ticket.assignedAgentName}
                              statusReason={ticket.statusReason}
                              documentation={ticket.documentation}
                              pendingEscalationNotification={ticket.pendingEscalationNotification}
                              latestEscalationClosure={ticket.latestEscalationClosure}
                              latestTransferDecision={ticket.latestTransferDecision}
                            />
                            {canAssignTickets && ticket.status !== "Closed" && !ticket.isArchived ? (
                              <div className="mt-1" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                                <SearchableTicketAssignee
                                  ticketId={ticket.id}
                                  assignedAgentId={ticket.assignedAgentId}
                                  assignedAgentName={ticket.assignedAgentName}
                                  teamLabel={getTicketRoutingPolicy(ticket).label}
                                  agents={sortedAgents.filter((agent) => canReceiveTicketAssignment(agent, ticket))}
                                  disabled={Boolean(assigningTicketId)}
                                  onAssign={(agentId) => void assignDashboardTicket(ticket, agentId)}
                                />
                              </div>
                            ) : null}
                            {!ticket.assignedAgentId && ticket.status !== "Closed" && !ticket.isArchived
                              && (!canAssignTickets || !isCustomTeamDashboardView)
                              && signedInAgent && canReceiveTicketAssignment(signedInAgent, ticket) ? (
                              <div className="mt-1" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                                <Button type="button" size="sm" variant="outline" disabled={Boolean(claimingTicketId)}
                                  aria-label={`Claim ticket ${ticket.id}`} onClick={() => void claimTicket(ticket)}>
                                  {claimingTicketId === ticket.id ? "Claiming..." : "Claim ticket"}
                                </Button>
                              </div>
                            ) : null}
                            {ticket.status === "Closed" && ticket.resolvedBy?.name ? (
                              <div className="mt-1 text-xs text-muted-foreground">Resolved by {ticket.resolvedBy.name}</div>
                            ) : null}
                        </td>
                        <td className={cn(dashboardCellClassName, useCompactDashboardTable ? "text-xs align-middle" : "whitespace-nowrap")}>
                          {useCompactDashboardTable ? (
                            <>
                              <div className="whitespace-nowrap">{createdDateLabel}</div>
                              <div className="mt-1 whitespace-nowrap text-muted-foreground">{createdTimeLabel}</div>
                            </>
                          ) : (
                            createdAtLabel
                          )}
                          {ticket.isArchived ? (
                            <div className="mt-1.5 space-y-0.5 whitespace-nowrap text-[11px] font-normal leading-4 text-muted-foreground">
                              <div>Archived {ticket.archivedAt ? formatDateTime(ticket.archivedAt) : "date unknown"}</div>
                              <div>{ticket.scheduledDeletionAt ? `Deletes ${formatDateTime(ticket.scheduledDeletionAt)}` : "Not scheduled for deletion"}</div>
                            </div>
                          ) : null}
                        </td>
                        <td className={dashboardCellClassName}>
                          <div className="min-w-0">
                            <span className={cn("text-xs font-medium", slaStatusClassName(ticket.slaStatus))}>
                              {ticket.slaStatus}
                            </span>
                            {slaContextLabel ? (
                              <div
                                className="mt-1 max-w-[7rem] truncate text-[11px] text-muted-foreground"
                                title={slaContextLabel}
                              >
                                {slaContextLabel}
                              </div>
                            ) : null}
                          </div>
                        </td>
                        <td className={dashboardCellClassName} onClick={(event) => event.stopPropagation()}>
                          <TicketAttachmentButton ticket={ticket} onOpen={() => void openAttachmentPopup(ticket)} />
                        </td>
                        <td className={dashboardCellClassName} onClick={(event) => event.stopPropagation()}>
                          <div className={cn("flex items-center justify-end gap-2", useCompactDashboardTable && "flex-col items-stretch")}>
                            {canTransferTicketToTeam(ticket) ? (
                              <TeamTransferMenu
                                ticketId={ticket.id}
                                assignedTeam={ticket.assignedTeam}
                                teamOptions={dashboardTeamTransferOptions}
                                disabled={archiveActionTicketId === ticket.id || deleteActionTicketId === ticket.id}
                                isLoading={teamTransferTicketId === ticket.id}
                                onTransfer={(nextAssignedTeam) => void handleTeamTransfer(ticket, nextAssignedTeam)}
                                className={useCompactDashboardTable ? "w-full justify-center rounded-[9px] px-2.5 text-xs font-medium" : undefined}
                              />
                            ) : null}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className={getArchiveActionButtonClassName(
                                isArchivedTicket(ticket),
                                cn(
                                  "h-8 rounded-full",
                                  useCompactDashboardTable ? "w-full justify-center rounded-[9px] px-2.5 text-xs font-medium" : "whitespace-nowrap",
                                ),
                              )}
                              onClick={(event) => {
                                event.stopPropagation();
                                void updateTicketArchiveState(ticket, !isArchivedTicket(ticket));
                              }}
                              disabled={archiveActionTicketId === ticket.id || deleteActionTicketId === ticket.id || teamTransferTicketId === ticket.id}
                            >
                              {archiveActionTicketId === ticket.id ? (
                                <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              ) : isArchivedTicket(ticket) ? (
                                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                              ) : (
                                <Archive className="mr-1.5 h-3.5 w-3.5" />
                              )}
                              {isArchivedTicket(ticket) ? "Restore" : "Archive"}
                            </Button>
                            {isArchivedTicket(ticket) && isSuperadminSession ? (
                              <Button
                                type="button"
                                size="icon"
                                variant="destructive"
                                className="h-8 w-8 rounded-full"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  openPermanentDeleteDialog(ticket);
                                }}
                                disabled={archiveActionTicketId === ticket.id || deleteActionTicketId === ticket.id || teamTransferTicketId === ticket.id}
                                title="Delete Permanently"
                                aria-label={`Delete ticket ${ticket.id} permanently`}
                              >
                                {deleteActionTicketId === ticket.id ? (
                                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {shouldShowDashboardPagination && activeServerDashboardPagination ? (
            <div className="flex flex-col gap-3 border-t bg-secondary/20 px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  Page {activeServerDashboardPagination.page} of {dashboardPaginationTotalPages}
                </span>
                <span className="hidden sm:inline">-</span>
                <span>{dashboardPaginationRangeLabel}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setDashboardPage((currentPage) => Math.max(1, currentPage - 1))}
                  disabled={!activeServerDashboardPagination.hasPrevious || isDashboardPageLoading}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setDashboardPage((currentPage) => currentPage + 1)}
                  disabled={!activeServerDashboardPagination.hasNext || isDashboardPageLoading}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  const normalizedManagementSearch = managementSearch.trim().toLowerCase();
  const filteredManagementAgents = managementAgents.filter((agent) => {
    if (!normalizedManagementSearch) return true;
    return (
      (agent.fullName || "").toLowerCase().includes(normalizedManagementSearch) ||
      agent.username.toLowerCase().includes(normalizedManagementSearch) ||
      (agent.email || "").toLowerCase().includes(normalizedManagementSearch)
    );
  });
  const adminAccessCount = managementAgents.filter((agent) => (
    agent.legacyAdminAccess === true ||
    agent.entraDirectoryAdmin === true ||
    getNormalizedAdminRole(agent) === "admin" ||
    getNormalizedAdminRole(agent) === "superadmin"
  )).length;
  const managementTeamAccessCounts = new Map(
    teamRoutingPolicies.map((policy) => [
      policy.key,
      managementAgents.filter((agent) => canReceiveTeamTickets(agent, policy)).length,
    ]),
  );

  function findManagementAgentForEntraResult(result: EntraAgentSearchResult) {
    const resultEmail = (result.email || "").trim().toLowerCase();
    const resultUsername = (result.username || "").trim().toLowerCase();
    return managementAgents.find((agent) => (
      (resultEmail && (agent.email || "").trim().toLowerCase() === resultEmail)
      || (resultUsername && agent.username.trim().toLowerCase() === resultUsername)
    )) || null;
  }

  function getAdminAccessLabel(agent: AdminAgent) {
    const normalizedRole = getNormalizedAdminRole(agent);
    if (normalizedRole === "superadmin") return "Super Admin";
    if (agent.entraDirectoryAdmin) return "Directory admin";
    if (agent.legacyAdminAccess || normalizedRole === "admin") return "Admin access";
    return "No admin access";
  }

  function getManagementTeamTabLabel(policy: TeamRoutingPolicy) {
    if (policy.key === supportTeamRoutingPolicy.key) {
      return "Support Agents";
    }

    return policy.label;
  }

  function getManagementTeamIcon(policy: TeamRoutingPolicy) {
    if (policy.key === supportTeamRoutingPolicy.key) {
      return Headphones;
    }
    if (policy.key === learningPlanTeamRoutingPolicy.key) {
      return FileText;
    }
    return Users;
  }

  function getManagementTeamIconClassName(policy: TeamRoutingPolicy) {
    if (policy.key === supportTeamRoutingPolicy.key) {
      return "bg-primary/10 text-primary";
    }
    if (policy.key === learningPlanTeamRoutingPolicy.key) {
      return "bg-amber-100 text-amber-700";
    }
    return "bg-sky-100 text-sky-700";
  }

  function renderManagementTeamSettings(policy: TeamRoutingPolicy): ReactNode {
    if (isBuiltInTeamPolicy(policy)) {
      return null;
    }

    const isEditingTeam = editingTeamKey === policy.key;
    const draftName = isEditingTeam && teamSettingsKey === policy.key ? teamSettingsName : policy.label;
    const draftDescription = isEditingTeam && teamSettingsKey === policy.key ? teamSettingsDescription : policy.description;
    const isSavingTeam = savingTeamKey === policy.key;
    const isDisablingTeam = disablingTeamKey === policy.key;
    const hasChanges = (
      draftName.trim() !== policy.label
      || draftDescription.trim() !== policy.description
    );

    return (
      <form
        onSubmit={(event) => void saveTeamSettings(event, policy)}
        className="border-b bg-sky-50/45 px-4 py-4 sm:px-5"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1">
            <Label htmlFor={`team-name-${policy.key}`} className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Team Name
            </Label>
            <Input
              id={`team-name-${policy.key}`}
              value={draftName}
              onChange={(event) => {
                setTeamSettingsKey(policy.key);
                setTeamSettingsName(event.target.value);
                if (teamSettingsKey !== policy.key) {
                  setTeamSettingsDescription(policy.description);
                }
              }}
              className="mt-1 bg-background"
              disabled={!isEditingTeam || isSavingTeam || isDisablingTeam}
            />
          </div>
          <div className="min-w-0 flex-[1.4]">
            <Label htmlFor={`team-description-${policy.key}`} className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Transfer Description
            </Label>
            <Input
              id={`team-description-${policy.key}`}
              value={draftDescription}
              onChange={(event) => {
                setTeamSettingsKey(policy.key);
                if (teamSettingsKey !== policy.key) {
                  setTeamSettingsName(policy.label);
                }
                setTeamSettingsDescription(event.target.value);
              }}
              className="mt-1 bg-background"
              disabled={!isEditingTeam || isSavingTeam || isDisablingTeam}
            />
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            {isEditingTeam ? (
              <>
                <Button
                  type="submit"
                  disabled={isSavingTeam || isDisablingTeam || !draftName.trim() || !hasChanges}
                >
                  {isSavingTeam ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save Team
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSavingTeam || isDisablingTeam}
                  onClick={() => {
                    setEditingTeamKey("");
                    setTeamSettingsKey("");
                    setTeamSettingsName("");
                    setTeamSettingsDescription("");
                  }}
                >
                  <X className="mr-2 h-4 w-4" />
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isDisablingTeam}
                  onClick={() => {
                    setEditingTeamKey(policy.key);
                    setTeamSettingsKey(policy.key);
                    setTeamSettingsName(policy.label);
                    setTeamSettingsDescription(policy.description);
                  }}
                >
                  <Settings2 className="mr-2 h-4 w-4" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="border-rose-200 bg-white text-rose-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800"
                  disabled={isDisablingTeam}
                  onClick={() => void disableTeam(policy)}
                >
                  {isDisablingTeam ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Archive className="mr-2 h-4 w-4" />}
                  Disable
                </Button>
              </>
            )}
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {isEditingTeam
            ? "Renaming a team also updates tickets currently assigned to the old team name."
            : "Press Edit before changing team details."}
        </p>
      </form>
    );
  }

  function renderManagementEntraSearch(policy: TeamRoutingPolicy | null): ReactNode {
    if (!policy || managementAccessTab === "admins") {
      return null;
    }

    const query = managementSearch.trim();
    if (query.length < 2) {
      return null;
    }

    return (
      <div className="border-b bg-background px-4 py-3 sm:px-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Microsoft Entra Results
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              Add people from Entra directly to {policy.label} ticket access.
            </div>
          </div>
          {isSearchingEntraAgents ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
              Searching Entra...
            </span>
          ) : null}
        </div>

        {entraAgentSearchError ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {entraAgentSearchError}
          </div>
        ) : null}

        {!entraAgentSearchError && !isSearchingEntraAgents && entraAgentSearchResults.length === 0 ? (
          <div className="rounded-xl border border-dashed px-3 py-3 text-sm text-muted-foreground">
            No Entra users matched "{query}".
          </div>
        ) : null}

        {entraAgentSearchResults.length > 0 ? (
          <div className="space-y-2">
            {entraAgentSearchResults.map((result) => {
              const localAgent = findManagementAgentForEntraResult(result);
              const localHasTeamAccess = Boolean(localAgent && canReceiveTeamTickets(localAgent, policy));
              const actionKey = `${policy.key}:${result.entraId || result.email}`;
              const isAdding = addingEntraAgentKey === actionKey;
              const displayName = result.displayName || result.email || result.username;
              const statusLabel = localHasTeamAccess
                ? `Already receives ${policy.label} tickets`
                : localAgent || result.alreadyAdded
                  ? "Existing support account"
                  : "Not added yet";

              return (
                <div key={`${result.entraId || result.email}-${policy.key}`} className="flex flex-col gap-3 rounded-2xl border bg-secondary/20 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-foreground">{displayName}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {result.email || result.username}
                    </div>
                    <div className={cn(
                      "mt-1 text-xs font-medium",
                      localHasTeamAccess ? "text-emerald-600" : "text-muted-foreground",
                    )}>
                      {statusLabel}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={localHasTeamAccess || isAdding}
                    onClick={() => void addEntraAgentToTeam(result, policy)}
                  >
                    {isAdding ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Users className="mr-2 h-4 w-4" />}
                    {localHasTeamAccess
                      ? "Enabled"
                      : localAgent || result.alreadyAdded
                        ? `Enable ${policy.label}`
                        : `Add to ${policy.label}`}
                  </Button>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  }

  function renderManagementAccessRows(tab: ManagementAccessTab): ReactNode {
    const selectedTeamPolicy = tab === "admins"
      ? null
      : teamRoutingPolicies.find((policy) => policy.key === getManagementTeamKeyFromTab(tab)) || null;
    const visibleAgents = tab === "admins"
      ? filteredManagementAgents.filter((agent) => (
          agent.legacyAdminAccess === true ||
          agent.entraDirectoryAdmin === true ||
          getNormalizedAdminRole(agent) === "admin" ||
          getNormalizedAdminRole(agent) === "superadmin"
        ))
      : filteredManagementAgents;

    if (isAgentsLoading) {
      return (
        <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          Loading accounts...
        </div>
      );
    }

    if (visibleAgents.length === 0) {
      const emptyMessage = tab === "admins"
        ? "No matching admin accounts found. Admin access is managed separately from ticket access."
        : `No matching staff accounts found. Add or sync users before enabling ${selectedTeamPolicy?.label || "team"} access.`;
      return (
        <div className="p-10 text-center text-sm text-muted-foreground">
          {emptyMessage}
        </div>
      );
    }

    return visibleAgents.map((agent) => {
      const isToggling = togglingAccessIds.has(agent.id);
      const isCurrentUser = session?.id === agent.id;
      const hasTabAccess = selectedTeamPolicy ? canReceiveTeamTickets(agent, selectedTeamPolicy) : false;
      const statusLabel = selectedTeamPolicy?.key === supportTeamRoutingPolicy.key
        ? hasTabAccess ? "Receives support tickets" : "No support access"
        : selectedTeamPolicy?.key === learningPlanTeamRoutingPolicy.key
          ? hasTabAccess ? "Learning Plan access" : "No Learning Plan access"
          : selectedTeamPolicy
            ? hasTabAccess ? `Receives ${selectedTeamPolicy.label} tickets` : `No ${selectedTeamPolicy.label} access`
            : getAdminAccessLabel(agent);
      const Icon = selectedTeamPolicy ? getManagementTeamIcon(selectedTeamPolicy) : Settings2;

      return (
        <div key={`${tab}-${agent.id}`} className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-secondary/50 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
              selectedTeamPolicy ? getManagementTeamIconClassName(selectedTeamPolicy) : "bg-slate-100 text-slate-600",
            )}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-foreground">
                {agent.fullName || agent.username}
                {isCurrentUser ? <span className="ml-1.5 text-xs text-muted-foreground">(You)</span> : null}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                @{agent.username}{agent.email ? ` - ${agent.email}` : ""}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className={cn(
              "hidden text-xs font-medium sm:block",
              hasTabAccess || tab === "admins" ? "text-emerald-600" : "text-muted-foreground",
            )}>
              {statusLabel}
            </span>
            {selectedTeamPolicy ? (
              <Switch
                checked={hasTabAccess}
                disabled={isToggling}
                aria-busy={isToggling || undefined}
                className="disabled:cursor-progress disabled:opacity-100"
                onCheckedChange={(checked) => void toggleTeamAccess(agent, selectedTeamPolicy, checked)}
                aria-label={`Toggle ${selectedTeamPolicy.label} access for ${agent.fullName || agent.username}`}
              />
            ) : (
              <span className="rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
                Read only
              </span>
            )}
          </div>
        </div>
      );
    });
  }

  return (
    <SupportLayout
      fullWidth
      right={undefined}
      mainClassName={!isStackedAdminLayout
        ? "h-[calc(100dvh-var(--support-banner-header-h))] overflow-hidden py-4 md:px-6 md:py-4 xl:px-6"
        : isConsoleView
          // Stacked (tablet/mobile): the header scrolls away and the console fills the screen below it.
          ? "h-[100dvh] overflow-hidden px-0 py-0 md:px-0 md:py-0"
          : "pb-6 pt-4 md:pb-8 md:pt-4"}
    >
      <Tabs
        value={adminView}
        onValueChange={(value) => {
          const nextView = value as AdminView;
          if (nextView === "dashboard" && !canViewSupportDashboard) {
            return;
          }
          if (nextView === "console" && !canViewConsole) {
            return;
          }
          if (nextView === "adminDashboard" && !canViewAdminDashboard) {
            return;
          }
          if (nextView === "coverage" && !canViewLearningPlanTeam) {
            return;
          }
          if (nextView === "management" && !canManageUsers) {
            return;
          }
          if (isTeamDashboardView(nextView)) {
            const selectedPolicy = teamRoutingPolicies.find((policy) => policy.key === getTeamKeyFromDashboardView(nextView)) || null;
            if (!selectedPolicy || isBuiltInTeamPolicy(selectedPolicy) || (!hasFullAdminAccess && !hasTeamRoutingDashboardAccess(accessSession, selectedPolicy))) {
              return;
            }
          }
          if (nextView !== adminView) {
            closePanel();
          }
          setAdminView(nextView);
          if (nextView !== "coverage" && dashboardTicketFilter === "coverage") {
            setDashboardTicketFilter("all");
          }
          setDashboardSortOrder(getDefaultDashboardSortOrder(nextView === "coverage" && learningPlanTeamSection === "coverage"));
        }}
        className={cn(
          "min-h-0",
          isConsoleView && isStackedAdminLayout
            ? "h-full min-h-[100dvh]"
            : isStackedAdminLayout
              ? "h-auto"
              : "h-full",
        )}
      >
        <div className={cn("flex min-h-0 gap-4", isStackedAdminLayout ? "h-auto flex-col" : "h-full flex-row")}>
          <aside
            className={cn(
              "flex shrink-0 flex-col overflow-hidden rounded-[14px] border bg-card shadow-[0_2px_8px_rgba(40,20,100,0.04)] transition-all duration-300",
              isStackedAdminLayout
                ? "w-full p-3"
                : useCompactAdminSidebar
                  ? "h-full w-[88px] p-3"
                  : "h-full w-[320px] p-3",
            )}
          >
            <div className={cn(
              "gap-3",
              useCompactAdminSidebar ? "flex flex-col items-center" : "relative",
            )}>
              {useCompactAdminSidebar ? (
                <div className="flex w-full flex-col items-center gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <LayoutDashboard className="h-5 w-5" />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsAdminSidebarCollapsed(false)}
                    aria-label="Expand sidebar"
                    className="h-11 w-11 rounded-2xl border bg-background/90 text-muted-foreground shadow-sm hover:bg-background hover:text-foreground"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <DropdownMenu open={isTransferNotificationsOpen} onOpenChange={setIsTransferNotificationsOpen}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="relative h-11 w-11 rounded-2xl border bg-background/90">
                        <Bell className="h-4 w-4" />
                        {totalAdminNotificationCount > 0 ? (
                          <span className="absolute -right-1 -top-1 inline-flex min-w-[1.2rem] items-center justify-center rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-semibold text-destructive-foreground">
                            {totalAdminNotificationCount}
                          </span>
                        ) : null}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" sideOffset={8} className="w-[min(92vw,380px)] rounded-2xl p-2">
                      <AdminNotificationsPanel
                        supportQueueTickets={supportQueueNotifications}
                        coverageTickets={coverageTicketNotifications}
                        learningPlanTransfers={learningPlanTransferNotifications}
                        requests={pendingTransferRequests}
                        escalations={pendingEscalationNotifications}
                        teamsCalls={pendingTeamsCallNotifications}
                        waitingLiveChats={waitingLiveChatNotifications}
                        currentConsoleStatus={myActualConsoleStatus}
                        isUpdatingConsoleStatus={isUpdatingConsoleStatus}
                        coverageResponses={coverageTutorResponseNotifications}
                        escalationUpdates={escalationClosureNotifications}
                        decisionUpdates={transferDecisionNotifications}
                        notificationLog={archivedNotificationLog}
                        reworkNotifications={reworkNotifications}
                        resolutionReviewQueue={resolutionReviewQueue ?? []}
                        activeTicketId={activeTransferRequestTicketId}
                        onDecision={handleTransferRequestDecision}
                        onOpenTeamsCall={handleTeamsCallNotificationOpen}
                        onAcknowledgeSupportQueueTicket={handleSupportQueueNotificationAcknowledge}
                        onAcknowledgeCoverageTicket={handleCoverageTicketNotificationAcknowledge}
                        onAcknowledgeLearningPlanTransfer={handleLearningPlanTransferNotificationAcknowledge}
                        onAcknowledgeEscalation={handleEscalationNotificationAcknowledge}
                        onAcknowledgeEscalationUpdate={handleEscalationClosureAcknowledge}
                        onAcknowledgeCoverageResponse={handleCoverageTutorResponseAcknowledge}
                        onAcknowledgeDecision={handleTransferDecisionAcknowledge}
                        onOpenTicket={openNotificationLogTicket}
                        onSetAvailable={() => void updateConsoleStatus("Available")}
                        dismissAllCount={dismissibleAdminNotificationCount}
                        isDismissingAll={isDismissingAllNotifications}
                        onDismissAll={handleDismissAllAdminNotifications}
                        onDismissLogItem={handleDismissNotificationLogItem}
                      />
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : (
                <div className="relative w-full min-w-0">
                  <div className="rounded-[26px] border border-primary/12 bg-gradient-to-br from-primary/[0.08] via-white to-slate-50 p-4 pr-24 shadow-soft">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/10">
                        <UserRound className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary/65">
                          {formatAdminRoleLabel(session?.role)}
                        </div>
                        <div className="truncate text-[15px] font-semibold text-foreground">
                          {session?.fullName || session?.username || "Support Admin"}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
                    <DropdownMenu open={isTransferNotificationsOpen} onOpenChange={setIsTransferNotificationsOpen}>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Transfer requests"
                          className="relative h-8 w-8 rounded-full border border-primary/10 bg-background/90 text-muted-foreground shadow-sm hover:bg-background hover:text-foreground"
                        >
                          <Bell className="h-4 w-4" />
                          {totalAdminNotificationCount > 0 ? (
                            <span className="absolute -right-1 -top-1 inline-flex min-w-[1.1rem] items-center justify-center rounded-full bg-destructive px-1 py-0.5 text-[10px] font-semibold leading-none text-destructive-foreground">
                              {totalAdminNotificationCount}
                            </span>
                          ) : null}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" sideOffset={8} className="w-[min(92vw,380px)] rounded-2xl p-2">
                        <AdminNotificationsPanel
                          supportQueueTickets={supportQueueNotifications}
                          coverageTickets={coverageTicketNotifications}
                          learningPlanTransfers={learningPlanTransferNotifications}
                          requests={pendingTransferRequests}
                          escalations={pendingEscalationNotifications}
                          teamsCalls={pendingTeamsCallNotifications}
                          waitingLiveChats={waitingLiveChatNotifications}
                          currentConsoleStatus={myActualConsoleStatus}
                          isUpdatingConsoleStatus={isUpdatingConsoleStatus}
                          coverageResponses={coverageTutorResponseNotifications}
                          escalationUpdates={escalationClosureNotifications}
                          decisionUpdates={transferDecisionNotifications}
                          notificationLog={archivedNotificationLog}
                          reworkNotifications={reworkNotifications}
                          resolutionReviewQueue={resolutionReviewQueue ?? []}
                          activeTicketId={activeTransferRequestTicketId}
                          onDecision={handleTransferRequestDecision}
                          onOpenTeamsCall={handleTeamsCallNotificationOpen}
                          onAcknowledgeSupportQueueTicket={handleSupportQueueNotificationAcknowledge}
                          onAcknowledgeCoverageTicket={handleCoverageTicketNotificationAcknowledge}
                          onAcknowledgeLearningPlanTransfer={handleLearningPlanTransferNotificationAcknowledge}
                          onAcknowledgeEscalation={handleEscalationNotificationAcknowledge}
                          onAcknowledgeEscalationUpdate={handleEscalationClosureAcknowledge}
                          onAcknowledgeCoverageResponse={handleCoverageTutorResponseAcknowledge}
                          onAcknowledgeDecision={handleTransferDecisionAcknowledge}
                          onOpenTicket={openNotificationLogTicket}
                          onSetAvailable={() => void updateConsoleStatus("Available")}
                          dismissAllCount={dismissibleAdminNotificationCount}
                          isDismissingAll={isDismissingAllNotifications}
                          onDismissAll={handleDismissAllAdminNotifications}
                        onDismissLogItem={handleDismissNotificationLogItem}
                        />
                      </DropdownMenuContent>
                    </DropdownMenu>
                    {!isStackedAdminLayout ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsAdminSidebarCollapsed((currentState) => !currentState)}
                        aria-label={useCompactAdminSidebar ? "Expand sidebar" : "Collapse sidebar"}
                        className="h-8 w-8 rounded-full border border-primary/10 bg-background/90 text-muted-foreground shadow-sm hover:bg-background hover:text-foreground"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex min-h-0 flex-1 flex-col gap-3">
              <div className={cn(
                "min-h-0 flex-1 space-y-3 overflow-y-auto [scrollbar-color:hsl(var(--border))_transparent] [scrollbar-width:thin]",
                useCompactAdminSidebar ? "pr-0" : "pr-1",
              )}>
              <div className={cn(
                "rounded-2xl border bg-secondary/40",
                useCompactAdminSidebar ? "p-2" : "p-3",
              )}>
                {useCompactAdminSidebar ? (
                    <div className="space-y-2 text-center text-[11px] font-medium text-muted-foreground">
                      <div className="rounded-xl border bg-background px-2 py-2">
                        <div className="text-base font-semibold text-foreground">{overviewTicketCount}</div>
                        <div>{overviewTicketCountLabel}</div>
                        {overviewTicketBreakdownItems.length ? (
                          <div className="mt-1 text-[10px] leading-tight text-muted-foreground">
                            <span className="font-bold text-primary">{overviewTicketBreakdownItems[0].value}</span>
                            <span className="ml-0.5">Cov</span>
                            <span className="mx-1 text-muted-foreground/60">/</span>
                            <span className="font-bold text-primary">{overviewTicketBreakdownItems[1].value}</span>
                            <span className="ml-0.5">Oth</span>
                          </div>
                        ) : null}
                      </div>
                      <div className={cn("rounded-xl border px-2 py-2", myOpenChatCardToneClassName)}>
                        <div className="text-base font-semibold text-foreground">{myOpenChatCount}</div>
                        <div>My Chats</div>
                      </div>
                    </div>
                  ) : (
                  <>
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Overview</div>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div className="min-w-0 rounded-xl border bg-background px-3 py-3">
                        <div className="text-2xl font-bold">{overviewTicketCount}</div>
                        <div className="max-w-full text-xs leading-snug text-muted-foreground">
                          {overviewTicketCountLabel}
                        </div>
                        {overviewTicketBreakdownItems.length ? (
                          <div className="mt-1 max-w-full truncate text-[11px] leading-tight text-muted-foreground">
                            <span className="font-bold text-primary">{overviewTicketBreakdownItems[0].value}</span>
                            <span className="ml-0.5">Cov</span>
                            <span className="mx-1.5 text-muted-foreground/60">/</span>
                            <span className="font-bold text-primary">{overviewTicketBreakdownItems[1].value}</span>
                            <span className="ml-0.5">Oth</span>
                          </div>
                        ) : null}
                      </div>
                      <div className={cn("rounded-xl border px-3 py-3", myOpenChatCardToneClassName)}>
                        <div className="text-2xl font-bold text-foreground">{myOpenChatCount}</div>
                        <div className="text-xs text-muted-foreground">My Open Chats</div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {canUseTicketReceiving ? (
                <div className={cn(
                  "rounded-2xl border bg-secondary/35",
                  useCompactAdminSidebar ? "p-2" : "p-2.5",
                )}>
                  {useCompactAdminSidebar ? (
                    <div className="flex flex-col items-center gap-1 text-center">
                      <span className={cn("h-2.5 w-2.5 rounded-full", presenceDotClassName(myActualConsoleStatus))} />
                      <span className="text-[11px] font-semibold text-foreground">{myActualConsoleStatus}</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          My Status:
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <Select
                            value={consoleStatus || "Off"}
                            onValueChange={(value) => void updateConsoleStatus(value as AdminSelectableConsoleStatus)}
                            disabled={isUpdatingConsoleStatus}
                          >
                            <SelectTrigger
                              aria-label="Set your console status"
                              className={cn(
                                "h-8 w-full text-sm sm:w-[150px]",
                                (consoleStatus || "Off") === "Available"
                                  ? "border-emerald-200 bg-emerald-50/80 text-emerald-700"
                                  : "border-slate-200 bg-slate-50/80 text-slate-600",
                              )}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {adminSelectableConsoleStatuses.map((status) => (
                                <SelectItem key={status} value={status}>{status}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {isUpdatingConsoleStatus ? (
                            <span className="text-[11px] text-muted-foreground">Saving...</span>
                          ) : null}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : null}

              <TabsList className={cn(
                "grid h-auto w-full grid-cols-1 gap-1.5 bg-transparent p-0",
                useCompactAdminSidebar && "justify-items-center",
              )}>
                {canViewAdminDashboard ? (
                  <TabsTrigger
                    value="adminDashboard"
                    className={cn(
                      ADMIN_SIDEBAR_TRIGGER_CLASS_NAME,
                      useCompactAdminSidebar ? "w-9 justify-center px-0" : "justify-start gap-3",
                    )}
                  >
                    <LayoutDashboard className="h-4 w-4 shrink-0" />
                    {!useCompactAdminSidebar ? <span>Admin Dashboard</span> : null}
                  </TabsTrigger>
                ) : null}
                {canViewSupportDashboard ? (
                  <TabsTrigger
                    value="dashboard"
                    className={cn(
                      ADMIN_SIDEBAR_TRIGGER_CLASS_NAME,
                      useCompactAdminSidebar ? "w-9 justify-center px-0" : "justify-start gap-3",
                    )}
                  >
                    <Headphones className="h-4 w-4 shrink-0" />
                    {!useCompactAdminSidebar ? <span>Support Dashboard</span> : null}
                  </TabsTrigger>
                ) : null}
                {canViewLearningPlanTeam ? (
                  <TabsTrigger
                    value="coverage"
                    className={cn(
                      ADMIN_SIDEBAR_TRIGGER_CLASS_NAME,
                      useCompactAdminSidebar ? "w-9 justify-center px-0" : "justify-start gap-3",
                    )}
                  >
                    <FileText className="h-4 w-4 shrink-0" />
                    {!useCompactAdminSidebar ? <span>Learning Plan Team</span> : null}
                  </TabsTrigger>
                ) : null}
                {customDashboardTeamTabs.map(({ value, policy }) => (
                  <TabsTrigger
                    key={value}
                    value={value}
                    className={cn(
                      ADMIN_SIDEBAR_TRIGGER_CLASS_NAME,
                      useCompactAdminSidebar ? "w-9 justify-center px-0" : "justify-start gap-3",
                    )}
                  >
                    <Users className="h-4 w-4 shrink-0" />
                    {!useCompactAdminSidebar ? <span className="truncate">{policy.label}</span> : null}
                  </TabsTrigger>
                ))}
                {canViewConsole ? (
                  <TabsTrigger
                    value="console"
                    className={cn(
                      ADMIN_SIDEBAR_TRIGGER_CLASS_NAME,
                      useCompactAdminSidebar ? "w-9 justify-center px-0" : "justify-start gap-3",
                    )}
                  >
                    <MessageSquareText className="h-4 w-4 shrink-0" />
                    {!useCompactAdminSidebar ? <span>Chat Console</span> : null}
                  </TabsTrigger>
                ) : null}
              </TabsList>

              {!useCompactAdminSidebar && adminView === "console" ? (
                <div className="rounded-2xl border bg-secondary/35 p-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Search Queue</div>
                  <div className="mt-3 relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={consoleSearch}
                      onChange={(event) => setConsoleSearch(event.target.value)}
                      onFocus={() => setIsConsoleSearchOptionsVisible(true)}
                      placeholder="Search by learner name or chat ID"
                      className="pl-9"
                    />
                  </div>
                  {isConsoleSearchOptionsVisible || normalizedConsoleSearch ? (
                    <>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {([
                          { value: "all", label: "All" },
                          { value: "open", label: "Open" },
                          { value: "closed", label: "Closed" },
                        ] as const).map((filterOption) => (
                          <Button
                            key={filterOption.value}
                            type="button"
                            size="sm"
                            variant={consoleSearchStatusFilter === filterOption.value ? "default" : "outline"}
                            onClick={() => setConsoleSearchStatusFilter(filterOption.value)}
                            className={cn(
                              "rounded-full",
                              consoleSearchStatusFilter === filterOption.value && "border-0 gradient-primary",
                            )}
                          >
                            {filterOption.label}
                          </Button>
                        ))}
                      </div>
                      <div className="mt-2 text-[11px] text-muted-foreground">
                        {normalizedConsoleSearch
                          ? consoleSearchStatusFilter === "all"
                            ? "Search is checking both open and closed chats in the current case scope."
                            : `Search is limited to ${consoleSearchStatusFilter} chats in the current case scope.`
                          : "Choose All, Open, or Closed before browsing matching chats."}
                      </div>
                      {normalizedConsoleSearch ? (
                        <div className="mt-3 border-t pt-3">
                          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                            <span>Results</span>
                            <span>{searchResultConsoleTickets.length}</span>
                          </div>
                          <div className="max-h-72 overflow-y-auto pr-1">
                            <ConsoleQueueList
                              tickets={searchResultConsoleTickets}
                              selectedTicketId={consoleTicketId}
                              onSelectTicket={openConsoleSearchResult}
                              emptyTone="success"
                              emptyMessage="No matching chats found."
                            />
                          </div>
                        </div>
                      ) : null}
                    </>
                  ) : null}
                </div>
              ) : null}

              {canManageUsers ? (
                <TabsList className={cn(
                  "grid h-auto w-full grid-cols-1 bg-transparent p-0",
                  useCompactAdminSidebar && "justify-items-center",
                )}>
                  <TabsTrigger
                    value="management"
                    className={cn(
                      ADMIN_SIDEBAR_TRIGGER_CLASS_NAME,
                      useCompactAdminSidebar ? "w-9 justify-center px-0" : "justify-start gap-3",
                    )}
                  >
                    <Settings2 className="h-4 w-4 shrink-0" />
                    {!useCompactAdminSidebar ? <span>Team Management</span> : null}
                  </TabsTrigger>
                </TabsList>
              ) : null}
              </div>

              <div className={cn(
                "shrink-0 border-t border-border/70 pt-3 flex gap-2",
                isStackedAdminLayout ? "flex-row flex-wrap" : "flex-col",
              )}>
                <Button asChild variant="outline" size={useCompactAdminSidebar ? "icon" : "sm"} className={cn(!useCompactAdminSidebar && "justify-start")}>
                  <Link to="/">
                    <ArrowLeft className={cn("h-4 w-4", !useCompactAdminSidebar && "mr-2")} />
                    {!useCompactAdminSidebar ? "Back" : null}
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size={useCompactAdminSidebar ? "icon" : "sm"}
                  onClick={() => void loadDashboard()}
                  disabled={isLoading}
                  className={cn(!useCompactAdminSidebar && "justify-start")}
                >
                  <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin", !useCompactAdminSidebar && "mr-2")} />
                  {!useCompactAdminSidebar ? "Refresh" : null}
                </Button>
                <LogoutButton collapsed={useCompactAdminSidebar} />
              </div>
            </div>
          </aside>

          <div className={cn("flex min-w-0 w-full flex-1 flex-col", isStackedAdminLayout ? "overflow-visible" : "overflow-hidden")}>

          {canViewAdminDashboard ? (
            <TabsContent value="adminDashboard" className="mt-0 min-h-0 w-full flex-1 space-y-4 overflow-y-auto pr-1">
              {renderDashboardWorkspace()}
            </TabsContent>
          ) : null}

          {canViewSupportDashboard ? (
            <TabsContent value="dashboard" className="mt-0 min-h-0 w-full flex-1 space-y-4 overflow-y-auto pr-1">
              {renderDashboardWorkspace()}
            </TabsContent>
          ) : null}

          {canViewLearningPlanTeam ? (
            <TabsContent value="coverage" className="mt-0 min-h-0 w-full flex-1 space-y-4 overflow-y-auto pr-1">
              {renderDashboardWorkspace()}
            </TabsContent>
          ) : null}

          {customDashboardTeamTabs.map(({ value }) => (
            <TabsContent key={value} value={value} className="mt-0 min-h-0 w-full flex-1 space-y-4 overflow-y-auto pr-1">
              {renderDashboardWorkspace()}
            </TabsContent>
          ))}

          {canManageUsers ? (
            <TabsContent value="management" className="mt-0 min-h-0 w-full flex-1 overflow-y-auto pr-1">
            <div className="space-y-6">
              <div className="rounded-3xl border bg-card shadow-card">
                <div className="border-b px-4 py-4 sm:px-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">Team Management</h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Manage ticket access by team. Admin access is shown for visibility only.
                      </p>
                    </div>
                    <div className="relative w-full sm:w-[280px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={managementSearch}
                        onChange={(e) => setManagementSearch(e.target.value)}
                        placeholder="Search local or Entra agents..."
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <form
                    onSubmit={createTeam}
                    className="mt-4 grid gap-2 rounded-2xl border bg-secondary/25 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]"
                  >
                    <Input
                      value={newTeamName}
                      onChange={(event) => setNewTeamName(event.target.value)}
                      placeholder="New team name"
                      aria-label="New team name"
                      disabled={isCreatingTeam}
                    />
                    <Input
                      value={newTeamDescription}
                      onChange={(event) => setNewTeamDescription(event.target.value)}
                      placeholder="Optional transfer menu description"
                      aria-label="New team description"
                      disabled={isCreatingTeam}
                    />
                    <Button
                      type="submit"
                      className="whitespace-nowrap"
                      disabled={isCreatingTeam || !newTeamName.trim()}
                    >
                      {isCreatingTeam ? (
                        <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Users className="mr-2 h-4 w-4" />
                      )}
                      Add Team
                    </Button>
                  </form>
                  <p className="mt-2 text-xs text-muted-foreground">
                    New teams appear as ticket transfer targets after creation. Use the tab below to enable receivers.
                  </p>
                </div>

                <Tabs value={managementAccessTab} onValueChange={(value) => setManagementAccessTab(value as ManagementAccessTab)}>
                  <div className="border-b px-4 sm:px-5">
                    <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto rounded-none bg-transparent p-0 [scrollbar-width:thin]">
                      {managementTeamTabs.map(({ value, policy }) => (
                        <TabsTrigger key={value} value={value} className={MANAGEMENT_TAB_TRIGGER_CLASS_NAME}>
                          <span className="whitespace-nowrap">{getManagementTeamTabLabel(policy)}</span>
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-normal text-muted-foreground">
                            {managementTeamAccessCounts.get(policy.key) || 0}
                          </span>
                        </TabsTrigger>
                      ))}
                      <TabsTrigger value="admins" className={MANAGEMENT_TAB_TRIGGER_CLASS_NAME}>
                        <span className="whitespace-nowrap">Admins</span>
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-normal text-muted-foreground">{adminAccessCount}</span>
                      </TabsTrigger>
                    </TabsList>
                  </div>
                  {managementTeamTabs.map(({ value, policy }) => (
                    <TabsContent key={value} value={value} className="m-0">
                      {renderManagementTeamSettings(policy)}
                      {renderManagementEntraSearch(policy)}
                      <div className="divide-y">{renderManagementAccessRows(value)}</div>
                    </TabsContent>
                  ))}
                  <TabsContent value="admins" className="m-0">
                    <div className="divide-y">{renderManagementAccessRows("admins")}</div>
                  </TabsContent>
                </Tabs>

                {managementAgents.length < 0 ? (
                <div className="divide-y">
                  {isAgentsLoading ? (
                    <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                      Loading agents...
                    </div>
                  ) : managementAgents.filter((agent) => {
                    if (!managementSearch.trim()) return true;
                    const q = managementSearch.toLowerCase();
                    return (
                      (agent.fullName || "").toLowerCase().includes(q) ||
                      agent.username.toLowerCase().includes(q) ||
                      (agent.email || "").toLowerCase().includes(q)
                    );
                  }).length === 0 ? (
                    <div className="p-10 text-center text-sm text-muted-foreground">
                      No matching support accounts found. Manage Support Access and Operations Access from Communication Centre.
                    </div>
                  ) : (
                    managementAgents
                      .filter((agent) => {
                        if (!managementSearch.trim()) return true;
                        const q = managementSearch.toLowerCase();
                        return (
                          (agent.fullName || "").toLowerCase().includes(q) ||
                          agent.username.toLowerCase().includes(q) ||
                          (agent.email || "").toLowerCase().includes(q)
                        );
                      })
                      .map((agent) => {
                        const isToggling = togglingAccessIds.has(agent.id);
                        const hasSupportAccess = agent.legacySupportAccess === true;
                        const hasOperationsAccess = agent.legacyOperationsAccess === true;
                        const isCurrentUser = session?.id === agent.id;
                        return (
                          <div key={agent.id} className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <Users className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-foreground">
                                  {agent.fullName || agent.username}
                                  {isCurrentUser ? <span className="ml-1.5 text-xs text-muted-foreground">(You)</span> : null}
                                </div>
                                <div className="truncate text-xs text-muted-foreground">
                                  @{agent.username}{agent.email ? ` · ${agent.email}` : ""}
                                </div>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-3">
                              <span className={cn(
                                "hidden text-xs font-medium sm:block",
                                hasSupportAccess || hasOperationsAccess ? "text-emerald-600" : "text-muted-foreground",
                              )}>
                                {hasSupportAccess ? "Receives tickets" : hasOperationsAccess ? "Operations access" : "No ticket access"}
                              </span>
                              <Switch
                                checked={hasSupportAccess}
                                disabled={isToggling}
                                onCheckedChange={(checked) => void toggleSupportAccess(agent, checked)}
                                aria-label={`Toggle support access for ${agent.fullName || agent.username}`}
                              />
                              {isCurrentUser ? (
                                <span className="hidden w-8 text-center text-[10px] font-medium uppercase tracking-wide text-muted-foreground sm:inline">
                                  You
                                </span>
                              ) : null}
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
                ) : null}
              </div>
            </div>

            </TabsContent>
          ) : null}

          {canViewConsole ? (
            <TabsContent value="console" className="mt-0 min-h-0 flex-1">
            <div className="h-full min-h-0 overflow-hidden rounded-3xl border bg-card p-3 shadow-card md:p-4">
              <div className="flex h-full flex-col">
                <div className="flex flex-wrap items-center gap-3">
                  <div className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs font-medium",
                    hasCurrentAdminOpenConsoleQueue ? "border-red-200 bg-red-50 text-red-700" : "border-[#C9E8D2] bg-[#E8F6EC] text-[#237A45]",
                  )}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
                    {hasCurrentAdminOpenConsoleQueue ? "Cases Available" : "No case available"}
                  </div>
                  {consoleDurationStart && consoleDurationLabel ? (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/[0.06] px-4 py-2">
                      <Clock className="h-4 w-4 text-primary" />
                      <div className="leading-none">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                          {consoleDurationStart.sourceLabel}
                        </div>
                        <div className="mt-1 font-mono text-sm font-semibold text-foreground">
                          {consoleDurationLabel}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 grid min-h-0 flex-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
                  <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-secondary/40 shadow-soft">
                    <div className="border-b bg-card px-4 py-4">
                      <div className="text-[15px] font-medium text-foreground">Cases</div>
                      <div className="text-xs text-muted-foreground">
                        Review all cases, and work from your own queue in My Cases.
                      </div>
                    </div>
                    <Tabs
                      value={consoleCaseScope}
                      onValueChange={(value) => setConsoleCaseScope(value as "my" | "all")}
                      className="flex min-h-0 flex-1 flex-col"
                    >
                      <TabsList className="mx-4 mt-4 grid w-[calc(100%-2rem)] grid-cols-2">
                        <TabsTrigger value="my">My Cases</TabsTrigger>
                        <TabsTrigger value="all">All Cases</TabsTrigger>
                      </TabsList>

                      {(["my", "all"] as const).map((scopeValue) => (
                        <TabsContent key={scopeValue} value={scopeValue} className="mt-0 min-h-0 flex-1">
                          <Tabs
                            value={consoleQueueTab}
                            onValueChange={(value) => setConsoleQueueTab(value as "open" | "closed")}
                            className="flex min-h-0 h-full flex-1 flex-col"
                          >
                            <TabsList className="mx-4 mt-4 grid w-[calc(100%-2rem)] grid-cols-2">
                              <TabsTrigger value="open">Open</TabsTrigger>
                              <TabsTrigger value="closed">Closed</TabsTrigger>
                            </TabsList>
                            <TabsContent value="open" className="mt-4 min-h-0 flex-1 overflow-y-auto px-4 pb-4">
                              <ConsoleQueueList
                                tickets={visibleOpenConsoleTickets}
                                selectedTicketId={consoleTicketId}
                                onSelect={openConsoleChat}
                                emptyTone="success"
                              />
                            </TabsContent>
                            <TabsContent value="closed" className="mt-4 min-h-0 flex-1 overflow-y-auto px-4 pb-4">
                              <ConsoleQueueList
                                tickets={visibleClosedConsoleTickets}
                                selectedTicketId={consoleTicketId}
                                onSelect={openConsoleChat}
                                emptyTone="success"
                              />
                            </TabsContent>
                          </Tabs>
                        </TabsContent>
                      ))}
                    </Tabs>
                  </section>

                  {isConsoleOpening ? (
                    <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-slate-300/80 bg-slate-50/50 text-sm text-muted-foreground">
                      <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Opening chat console...
                    </div>
                  ) : consoleDetail && documentationDraft ? (
                    <div className="relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-300/80 bg-background/75 shadow-soft">
                      <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
                        <DropdownMenu
                          open={isTransferMenuOpen}
                          onOpenChange={(open) => {
                            setIsTransferMenuOpen(open);
                            if (!open) {
                              setTransferReason("");
                            }
                          }}
                        >
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={!canTransferConsoleTicket || isTransferringConsoleTicket}
                              title={
                                !consoleDetail
                                  ? "Open a ticket first."
                                  : consoleWorkspaceReadOnly
                                    ? "Transfer is available only while editing your assigned case."
                                    : consoleDetail.ticket.pendingTransferRequest
                                      ? "A transfer request is already pending for this ticket."
                                    : transferTargetAgents.length === 0
                                      ? "No other admins are available to receive this ticket."
                                      : "Send a transfer request to another admin."
                              }
                              className={cn(
                                "h-8 rounded-full px-3 shadow-sm",
                                "bg-background/80 backdrop-blur hover:bg-background",
                              )}
                            >
                              {isTransferringConsoleTicket ? (
                                <LoaderCircle className="h-4 w-4 animate-spin" />
                              ) : null}
                              {consoleDetail?.ticket.pendingTransferRequest ? "Transfer Pending" : "Transfer"}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" sideOffset={8} className="w-80 rounded-2xl p-2">
                            <div className="px-2 pb-2 pt-1">
                              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                Transfer Chat
                              </div>
                            </div>
                            <div className="px-2 pb-3">
                              <Label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                                Transfer Reason
                              </Label>
                              <Textarea
                                value={transferReason}
                                onChange={(event) => setTransferReason(event.target.value)}
                                rows={3}
                                placeholder="Add a short handoff note for the next admin..."
                                className="min-h-[88px] resize-none rounded-xl bg-background"
                              />
                              <div className="mt-1 text-[11px] text-muted-foreground">
                                This note will be saved in the ticket activity log with the transfer.
                              </div>
                            </div>
                            <div className="space-y-1">
                              {transferTargetAgents.length === 0 ? (
                                <div className="rounded-xl px-3 py-3 text-sm text-muted-foreground">
                                  No other admins are available to receive this ticket right now.
                                </div>
                              ) : (
                                transferTargetAgents.map((agent) => (
                                  <button
                                    key={agent.id}
                                    type="button"
                                    onClick={() => void handleTransferConsoleTicket(agent)}
                                    className="flex w-full rounded-xl px-3 py-2 text-left transition-colors hover:bg-secondary/70"
                                  >
                                    <AgentStatusLabel agent={agent} />
                                  </button>
                                ))
                              )}
                            </div>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <Button
                          type="button"
                          variant={canForceCloseConsoleChat ? "destructive" : "outline"}
                          size="sm"
                          onClick={() => void handleForceCloseConsoleChat()}
                          disabled={!canForceCloseConsoleChat || isForceClosingConsoleChat}
                          title={
                            canForceCloseConsoleChat
                              ? "Force-close this still-open chat under a closed ticket."
                              : "Available only when the ticket is closed and the chat is still open."
                          }
                          className={cn(
                            "h-8 rounded-full px-3 shadow-sm",
                            !canForceCloseConsoleChat && "bg-background/80 backdrop-blur hover:bg-background",
                          )}
                        >
                          <AlertOctagon className="h-4 w-4" />
                          {isForceClosingConsoleChat ? "Closing..." : "Force Close Chat"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={collapseConsoleWorkspace}
                          aria-label="Retract workspace"
                          className={cn(
                            "h-8 w-8 rounded-full",
                            consoleWorkspaceReadOnlyMessage
                              ? "text-amber-700 hover:bg-amber-100 hover:text-amber-900"
                              : "bg-background/80 text-muted-foreground shadow-sm backdrop-blur hover:bg-background",
                          )}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      {consoleWorkspaceReadOnlyMessage ? (
                        <div className="border-b bg-amber-50 px-4 py-3 pr-56 text-sm text-amber-800 sm:pr-72">
                          {consoleWorkspaceReadOnlyMessage}
                        </div>
                      ) : null}
                      {consoleTransferHandoffNotice ? (
                        <div className="border-b bg-sky-50/90 px-4 py-3 pr-56 text-sm text-sky-900 sm:pr-72">
                          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-700">
                            Transfer Note
                          </div>
                          <div className="mt-1 font-medium">
                            Transferred from {consoleTransferHandoffNotice.transferredFrom}
                          </div>
                          <div className="mt-1 text-sky-900/85">
                            {consoleTransferHandoffNotice.reason}
                          </div>
                          <div className="mt-2 text-xs text-sky-700/80">
                            {formatDateTime(consoleTransferHandoffNotice.createdAt)}
                          </div>
                        </div>
                      ) : null}
                      <div className={cn(
                        "grid min-h-0 flex-1 gap-4 p-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.95fr)_minmax(320px,0.95fr)] xl:grid-rows-1 xl:items-stretch",
                        !hasConsoleWorkspaceBanner && "pt-14",
                      )}>
                        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto pr-1 xl:h-full xl:overflow-hidden xl:pr-0">
                          <ConsoleSectionCard
                            title="Learner Information"
                            description={consoleWorkspaceReadOnly ? "This case is open for review only in the current tab." : "This case is assigned to you and ready for live handling."}
                            className="shrink-0 border-blue-200/80 bg-blue-50/30"
                            headerClassName="border-blue-200/80 bg-blue-50/55"
                            contentClassName="min-h-0 flex-1 overflow-y-auto p-4"
                            resizable
                            defaultHeight={250}
                            minHeight={180}
                            resizeHandlePosition="bottom"
                          >
                            <div className="grid gap-3 sm:grid-cols-2">
                              <ConsoleField label="Name" icon={UserRound} value={getRequesterDisplayName(consoleDetail.ticket, "-")} />
                              <ConsoleField label="E-mail" icon={Mail} value={consoleDetail.ticket.email || "-"} />
                              <ConsoleField label="Requester Role" icon={UserRound} value={formatRequesterRoleLabel(consoleDetail.ticket.requesterRole)} />
                              <ConsoleField label="Phone" icon={Phone} value={consoleDetail.ticket.learnerPhone || "-"} />
                              <ConsoleField label="Category / Subcategory" icon={TicketIcon} value={formatCategoryLabel(consoleDetail.ticket.category, consoleDetail.ticket.technicalSubcategory)} />
                              <ConsoleField label="Chat ID" icon={Hash} value={getDisplayedChatReference(consoleDetail.ticket)} />
                              <ConsoleField label="Ticket ID" icon={Hash} value={consoleDetail.ticket.id} />
                              <ConsoleField label="Inquiry" icon={MessageSquareText} value={consoleDetail.ticket.inquiry || "-"} className="sm:col-span-2" />
                            </div>
                          </ConsoleSectionCard>

                          <ConsoleChatPanel
                            className="min-h-0 flex-1 border-indigo-200/80 bg-white"
                            headerClassName="border-indigo-200/80 bg-indigo-50/55"
                            title="Kent Chatbot"
                            subtitle={`Assigned to ${consoleDetail.ticket.assignedAgentName || "Unassigned"}`}
                            statusLabel={
                              consoleDetail.ticket.chatState === "closed"
                                ? "Closed"
                                : consoleDetail.ticket.liveChatRequested
                                  ? "Live chat requested"
                                  : "Chatbot only"
                            }
                            statusTone={
                              consoleDetail.ticket.chatState === "closed"
                                ? "muted"
                                : consoleDetail.ticket.liveChatRequested
                                  ? "success"
                                  : "warning"
                            }
                            messages={consoleDetail.chatHistory.map((message) => ({
                              id: String(message.id),
                              role: message.role === "user" ? "user" : "assistant",
                              title: message.senderLabel,
                              text: message.text,
                              createdAt: message.createdAt,
                              attachments: message.attachments || [],
                            }))}
                            composerValue={consoleChatInput}
                            onComposerChange={setConsoleChatInput}
                            composerAttachments={consolePendingAttachments}
                            attachmentInputRef={consoleAttachmentInputRef}
                            onAttachmentOpen={setChatPreviewAttachment}
                            onAttachmentButtonClick={openConsoleAttachmentPicker}
                            onAttachmentInputChange={handleConsoleAttachmentInputChange}
                            onAttachmentRemove={removeConsolePendingAttachment}
                            onSend={handleConsoleChatSend}
                            sendDisabled={!adminCanReplyToLiveChat || isSendingConsoleChat}
                            sendLabel={isSendingConsoleChat ? "Sending..." : "Send"}
                            placeholder={
                              consoleWorkspaceReadOnly
                                ? "This case is read-only in the current tab."
                                : liveChatLocked
                                ? "This chat is closed."
                                : consoleDetail.ticket.liveChatRequested
                                  ? "Type your message or attach files..."
                                  : "The learner must choose Live Chat before admin replies are enabled."
                            }
                            emptyMessage="No live chat messages are available for this conversation yet."
                            headerMeta={consoleDetail.ticket.liveChatRequested ? `Chat ID: ${consoleDetail.ticket.chatId || "No chat ID"}` : "Waiting for learner live chat request"}
                            icon={Headphones}
                          />
                        </div>

                      <ConsoleSectionCard
                        title="Documentation"
                        description="Step through case notes, ticket outcome, and learner resolution before finalizing the chat."
                        className="min-h-0 h-full border-violet-200/80 bg-violet-50/30"
                        headerClassName="border-violet-200/80 bg-violet-50/55"
                        contentClassName="min-h-0 flex-1 overflow-hidden"
                      >
                        {consoleResolutionReviewPending ? (
                          <Button type="button" size="sm" variant="outline"
                            onClick={() => void openTicket(consoleDetail.ticket.id, "details")}>
                            Fixed · View review
                          </Button>
                        ) : canMarkTicketFixed(consoleDetail.ticket) ? (
                          <Button type="button" size="sm"
                            onClick={() => setResolutionReviewDialog({ ticket: consoleDetail.ticket, action: "request" })}>
                            Mark as fixed
                          </Button>
                        ) : null}
                        <DocumentationWorkflowPanel
                          ticket={consoleDetail.ticket}
                          draft={documentationDraft}
                          step={documentationStep}
                          ticketStatus={documentationTicketStatus}
                          statusReason={documentationStatusReason}
                          issuesAddressed={documentationIssuesAddressed}
                          statusReasonOptions={documentationStatusReasonsForSelection}
                          isSaving={isSavingDocumentation}
                          isDirty={documentationWorkflowDirty}
                          readOnly={isDocumentationReadOnly}
                          attachments={consoleDetail.attachments}
                          sessionRequests={consoleDetail.sessionRequests}
                          onFieldChange={updateDocumentationField}
                          onImagesAdded={handleDocumentationImagesAdded}
                          onRemoveImage={removeDocumentationImage}
                          onTicketStatusChange={setDocumentationTicketStatus}
                          onStatusReasonChange={setDocumentationStatusReason}
                          escalationTargetAgents={documentationEscalationTargetAgents}
                          escalationAgentId={documentationEscalationAgentId}
                          escalationNote={documentationEscalationNote}
                          escalationAssigneeLabel={documentationEscalationAssigneeLabel}
                          selectedEscalationAgent={selectedDocumentationEscalationAgent}
                          onEscalationAgentChange={setDocumentationEscalationAgentId}
                          onEscalationNoteChange={setDocumentationEscalationNote}
                          onIssuesAddressedChange={setDocumentationIssuesAddressed}
                          onBack={() => setDocumentationStep((currentStep) => Math.max(1, currentStep - 1))}
                          onNext={() => setDocumentationStep((currentStep) => Math.min(3, currentStep + 1))}
                          onSaveOnly={() => void saveDocumentation()}
                          onSubmit={() => void runDocumentationWorkflow()}
                          canMoveForward={canMoveDocumentationForward}
                        />
                      </ConsoleSectionCard>

                      <ConsoleChatPanel
                        className="min-h-0 h-full border-emerald-200/80 bg-emerald-50/25"
                        headerClassName="border-emerald-200/80 bg-emerald-50/55"
                        title="AI Agent"
                        subtitle={`Admin status: ${consoleStatus || "Off"}`}
                        statusLabel={chatbotWorkflowConfigured ? "Connected" : "Offline"}
                        statusTone={chatbotWorkflowConfigured ? "success" : "warning"}
                        messages={activeAiThread.map((message) => ({
                          id: message.id,
                          role: message.role,
                          title: message.role === "assistant" ? "AI Agent" : (session?.fullName || session?.username || "Admin"),
                          text: message.text,
                          createdAt: message.createdAt,
                        }))}
                        composerValue={consoleAiInput}
                        onComposerChange={setConsoleAiInput}
                        onSend={handleAiMessageSend}
                        sendDisabled={consoleWorkspaceReadOnly || isSendingAiMessage}
                        sendLabel={isSendingAiMessage ? "Sending..." : "Send"}
                        placeholder={consoleWorkspaceReadOnly ? "Switch to My Cases to use the AI assistant on your assigned case." : "Ask the AI agent for the next step..."}
                        emptyMessage="Start an AI handoff to capture workflow guidance for this ticket."
                        headerMeta={getSuggestedAiAction(consoleDetail.ticket, consoleDetail.attachments.length)}
                        icon={Bot}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-[420px] items-center justify-center rounded-2xl border bg-secondary/30 px-8 text-center">
                    <div className="max-w-xl">
                      {hasCurrentAdminOpenConsoleQueue ? (
                        <div className="mx-auto max-w-sm rounded-2xl border border-t-2 border-t-red-400 bg-card px-8 py-7 shadow-soft">
                          <div className="text-2xl font-semibold text-foreground">Chats Available</div>
                          <div className="mt-2 text-sm leading-6 text-muted-foreground">
                            Open a chat from the sidebar to start working on the next available learner case.
                          </div>
                        </div>
                      ) : (
                        <div className="mx-auto max-w-sm rounded-2xl border border-t-2 border-t-[#5DBB7F] bg-card px-8 py-7 shadow-soft">
                          <div className="text-2xl font-semibold text-foreground">No Chats</div>
                          <div className="mt-2 text-sm leading-6 text-muted-foreground">
                            {consoleAvailabilityEmptyMessage}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                </div>
              </div>
            </div>
            </TabsContent>
          ) : null}
          </div>
        </div>
      </Tabs>

      {resolutionReviewDialog && (
        <ResolutionReviewDialog ticketId={resolutionReviewDialog.ticket.id} action={resolutionReviewDialog.action}
          onClose={() => setResolutionReviewDialog(null)} onConfirm={submitResolutionReview} />
      )}
      <Sheet open={!!activeTicketId} onOpenChange={(open) => !open && closePanel()}>
        <SheetContent className={cn(
          "w-full overflow-y-auto",
          isActiveCoverageTicket || isActiveStandardDocumentationTicket ? "sm:max-w-6xl" : "sm:max-w-5xl",
        )}>
          {isOpening ? (
            <div className="h-full min-h-[300px] flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Loading ticket...
            </div>
          ) : activeDetail ? (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  Ticket <span className="font-mono">{activeDetail.ticket.id}</span>
                  {activeTicketIsArchived ? (
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                      Archived
                    </span>
                  ) : null}
                </SheetTitle>
                <SheetDescription className="flex flex-wrap items-center gap-2">
                  {getRequesterDisplayName(activeDetail.ticket, activeDetail.ticket.email || "-")} - {formatTicketHeaderCategoryLabel(activeDetail.ticket.category, activeDetail.ticket.technicalSubcategory)}
                  {activeTicketIsReopened && <StatusBadge status="Reopened" />}
                </SheetDescription>
              </SheetHeader>

              {activeDetail.ticket.resolutionReview && (
                <section className="space-y-2 rounded-xl border border-primary/20 bg-primary/5 p-4">
                  <h3 className="text-sm font-semibold">
                    {activeResolutionReview ? `Fixed · Awaiting review by ${activeResolutionReview.reviewerName}` : "Needs rework"}
                  </h3>
                  {activeResolutionReview ? (
                    <>
                      <p className="text-xs text-muted-foreground">
                        Fixed by {activeResolutionReview.fixedByName} · {formatDateTime(activeResolutionReview.fixedAt)}
                      </p>
                      {activeResolutionReview.note && <p className="whitespace-pre-wrap break-words text-sm">{activeResolutionReview.note}</p>}
                      <TicketEvidenceList title="Fix evidence"
                        files={activeDetail.attachments.filter((file) => activeResolutionReview.attachmentIds.includes(file.id))} />
                    </>
                  ) : <p className="whitespace-pre-wrap break-words text-sm">{activeDetail.ticket.resolutionReview.returnReason}</p>}
                  {activeResolutionReview && isActiveResolutionReviewer && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button type="button" variant="outline" className="text-destructive" disabled={isSaving || activeTicketIsArchived}
                        onClick={() => setResolutionReviewDialog({ ticket: activeDetail.ticket, action: "return" })}>Reject fix</Button>
                      <Button type="button" disabled={isSaving || activeTicketIsArchived}
                        onClick={() => { setCloseResolutionReviewId(activeResolutionReview.id); setStandardCloseDialogOpen(true); }}>
                        Approve &amp; close
                      </Button>
                    </div>
                  )}
                </section>
              )}

              {isActiveCoverageTicket && activeCoverageDocumentationDraft ? (
                <CoverageTicketWorkspace
                  ticket={activeDetail.ticket}
                  attachments={activeDetail.attachments}
                  history={activeDetail.history}
                  draft={activeCoverageDocumentationDraft}
                  currentAdmin={session}
                  readOnly={activeCoverageDocumentationReadOnly}
                  isSaving={isSavingActiveDocumentation}
                  isSavingDetails={isSaving || isSavingActiveDocumentation}
                  isArchived={activeTicketIsArchived}
                  isArchiving={archiveActionTicketId === activeDetail.ticket.id}
                  isDirty={activeCoverageDocumentationDirty}
                  notes={notes}
                  onNotesChange={setNotes}
                  draftStatus={draftStatus}
                  canAssignActiveTicket={canAssignActiveTicket}
                  draftAgentId={draftAgentId}
                  onDraftAgentChange={setDraftAgentId}
                  selectedDraftAgent={selectedDraftAgent}
                  assignableTicketAgents={activeTicketAssignableAgents}
                  isActiveTicketAlreadyAssigned={isActiveTicketAlreadyAssigned}
                  isSlaAutoManaged={isSlaAutoManaged}
                  effectiveDraftSlaStatus={effectiveDraftSlaStatus}
                  onDraftSlaStatusChange={setDraftSlaStatus}
                  slaStatuses={slaStatuses}
                  isStatusChanging={isStatusChanging}
                  canSubmitStatusChange={canSubmitStatusChange}
                  onFieldChange={updateActiveDocumentationField}
                  onDraftUpdate={updateActiveCoverageDocumentation}
                  onCancel={closePanel}
                  onSave={() => void saveActiveCoverageDocumentation()}
                  onSaveDetails={() => void saveTicket({ successMessage: "Changes saved" })}
                  onCloseTicket={closeActiveCoverageTicket}
                  onArchiveToggle={() => void updateTicketArchiveState(activeDetail.ticket, !activeTicketIsArchived)}
                  onSubmitTutorChoiceCard={(cardId) => void submitActiveCoverageTutorChoiceCard(cardId)}
                  onUploadPresentationFiles={uploadActiveCoveragePresentationFiles}
                  onSendTutorFollowUpFiles={sendActiveCoverageTutorFollowUpFiles}
                  onRetryTutorRequestEmail={(cardId) => void retryActiveCoverageTutorRequestEmail(cardId)}
                  onConfirmTutorSession={(cardId) => void confirmActiveCoverageTutorSession(cardId)}
                />
              ) : (
                <>
                  <div className="space-y-5 py-5">
                    <Tabs
                      value={effectiveActiveTicketTab}
                      onValueChange={(value) => setActiveTicketTab(value as TicketDetailTab)}
                      className="space-y-4"
                    >
                  <TabsList className={cn("grid w-full", canShowActiveTicketConversation ? "grid-cols-4" : "grid-cols-3")}>
                    {canShowActiveTicketConversation ? (
                      <TabsTrigger value="conversation">
                        <MessageSquareText className="mr-2 h-4 w-4" /> Conversation
                      </TabsTrigger>
                    ) : null}
                    <TabsTrigger value="documentation">
                      <FileText className="mr-2 h-4 w-4" /> Documentation
                    </TabsTrigger>
                    <TabsTrigger value="activity">
                      <Clock className="mr-2 h-4 w-4" /> History
                    </TabsTrigger>
                    <TabsTrigger value="details">
                      <TicketIcon className="mr-2 h-4 w-4" /> Ticket Details
                    </TabsTrigger>
                  </TabsList>

                  {canShowActiveTicketConversation ? (
                    <TabsContent value="conversation" className="space-y-5">
                    <section>
                      <Label className="mb-1.5 block">Inquiry details</Label>
                      <div className="rounded-xl border bg-secondary/40 p-3 text-sm leading-6">
                        {activeDetail.ticket.inquiry}
                      </div>
                    </section>

                    <section>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <Label className="block">Chatbot conversation</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openChatbotHistoryDialog(activeDetail.ticket.id)}
                        >
                          <MessageSquareText className="mr-1.5 h-3.5 w-3.5" />
                          Chatbot History
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Review the conversation the learner had with the assistant before this ticket was opened.
                      </p>
                    </section>

                    <section>
                      <Label className="mb-1.5 block">Support session requests</Label>
                      <div className="rounded-xl border p-3 space-y-3">
                        {activeDetail.sessionRequests.length === 0 ? (
                          <div className="text-sm text-muted-foreground">No session requests for this ticket yet.</div>
                        ) : (
                          activeDetail.sessionRequests.map((request) => (
                            <div key={request.id} className="rounded-lg bg-secondary/40 p-3 text-sm">
                              <div className="font-medium">
                                {request.requestedDate} at {request.requestedTime}
                              </div>
                              <div className="text-muted-foreground text-xs mt-1">
                                Status: {request.status} - Requested by: {request.createdBy} - {formatDateTime(request.createdAt)}
                              </div>
                              {typeof request.metadata?.meeting_join_url === "string" && request.metadata.meeting_join_url ? (
                                <a
                                  href={request.metadata.meeting_join_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
                                >
                                  Open Teams meeting
                                </a>
                              ) : null}
                            </div>
                          ))
                        )}
                      </div>
                    </section>

                    <section>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div>
                          <Label className="block text-sm font-semibold">Ticket conversation</Label>
                          <p className="mt-0.5 text-xs text-muted-foreground">Messages shared with {getRequesterDisplayName(activeDetail.ticket, activeDetail.ticket.email || "the requester")}</p>
                        </div>
                        <span className="rounded-full border border-primary/15 bg-primary/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">{activeDetail.ticket.id}</span>
                      </div>
                      <div className="max-h-[28rem] min-h-[18rem] space-y-4 overflow-y-auto rounded-2xl border border-primary/15 bg-gradient-to-b from-primary/[0.045] via-background to-background p-4 shadow-inner">
                        {activeDetail.chatHistory.length === 0 ? (
                          <div className="flex min-h-48 flex-col items-center justify-center text-center">
                            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary"><MessageSquareText className="h-5 w-5" /></div>
                            <p className="text-sm font-semibold">No messages yet</p>
                            <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">Your reply will be delivered to the requester in their ticket conversation.</p>
                          </div>
                        ) : (
                          activeDetail.chatHistory.map((message) => (
                            <div key={message.id} className={message.role === "agent" ? "ml-auto flex max-w-[88%] flex-col items-end" : "mr-auto flex max-w-[88%] flex-col items-start"}>
                              <div className="mb-1 flex items-center gap-2 px-1 text-[11px] text-muted-foreground">
                                {message.role !== "agent" ? <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[9px] font-bold text-primary">{message.senderLabel.trim().slice(0, 1).toUpperCase() || "R"}</span> : null}
                                <span className="font-medium text-foreground/80">{message.role === "agent" ? "You" : message.senderLabel}</span>
                                <span>{formatTimeShort(message.createdAt)}</span>
                              </div>
                              {message.text ? <div className={message.role === "agent" ? "rounded-2xl rounded-tr-md bg-gradient-to-br from-primary to-primary/85 px-4 py-3 text-sm leading-6 text-primary-foreground shadow-[0_10px_24px_rgba(98,73,238,0.22)]" : "rounded-2xl rounded-tl-md border border-border/80 bg-background px-4 py-3 text-sm leading-6 text-foreground shadow-sm"}>{message.text}</div> : null}
                              {message.attachments?.length ? (
                                <div className="mt-2 flex w-full flex-col gap-2">
                                  {message.attachments.map((attachment) => (
                                    getChatAttachmentOpenUrl(attachment) ? (
                                      <button
                                        type="button"
                                        key={attachment.id}
                                        onClick={() => setChatPreviewAttachment(attachment)}
                                        className="inline-flex max-w-full items-center gap-2 rounded-xl border border-primary/10 bg-white px-3 py-2 text-xs shadow-sm transition hover:border-primary/25"
                                      >
                                        <Paperclip className="h-3.5 w-3.5 shrink-0" />
                                        <span className="truncate font-medium text-foreground">{attachment.name}</span>
                                        <span className="shrink-0 text-muted-foreground">{formatBytes(attachment.size)}</span>
                                      </button>
                                    ) : (
                                      <div
                                        key={attachment.id}
                                        className="inline-flex max-w-full items-center gap-2 rounded-xl border border-border bg-white px-3 py-2 text-xs shadow-sm"
                                      >
                                        <Paperclip className="h-3.5 w-3.5 shrink-0" />
                                        <span className="truncate font-medium text-foreground">{attachment.name}</span>
                                        <span className="shrink-0 text-muted-foreground">{formatBytes(attachment.size)}</span>
                                      </div>
                                    )
                                  ))}
                                </div>
                              ) : null}
                            </div>
                          ))
                        )}
                      </div>
                      {!activeDetail.ticket.liveChatRequested ? (
                        <div className="mt-3 rounded-2xl border border-primary/15 bg-muted/[0.3] p-2 shadow-inner transition focus-within:border-primary/40 focus-within:ring-4 focus-within:ring-primary/10">
                          <div className="flex items-end gap-2">
                          <Textarea
                            value={activeConversationInput}
                            onChange={(event) => setActiveConversationInput(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                void handleActiveConversationSend();
                              }
                            }}
                            placeholder="Write a reply to the requester..."
                            disabled={isSendingActiveConversation}
                            className="min-h-12 max-h-28 flex-1 resize-y border-0 bg-transparent shadow-none focus-visible:ring-0"
                          />
                          <Button
                            type="button"
                            onClick={() => void handleActiveConversationSend()}
                            disabled={!activeConversationInput.trim() || isSendingActiveConversation}
                            className="h-11 rounded-xl border-0 gradient-primary px-4 shadow-lg shadow-primary/20"
                          >
                            <SendHorizontal className="mr-1.5 h-4 w-4" /> {isSendingActiveConversation ? "Sending" : "Send"}
                          </Button>
                          </div>
                          <p className="mt-1.5 px-1 text-[11px] text-muted-foreground">Enter sends the message</p>
                        </div>
                      ) : null}
                    </section>
                    </TabsContent>
                  ) : null}

                  <TabsContent value="documentation" className="space-y-5">
                    {shouldRenderStandardDocumentationWorkspace && standardDocumentationWorkspaceDraft ? (
                      <StandardDocumentationWorkspace
                        ticket={activeDetail.ticket}
                        draft={standardDocumentationWorkspaceDraft}
                        currentAdmin={session}
                        attachments={activeDetail.attachments}
                        readOnly={!isActiveStandardDocumentationTicket}
                        isSaving={isSaving}
                        isDirty={isActiveStandardDocumentationTicket && activeStandardDocumentationDirty}
                        onDraftUpdate={updateActiveStandardDocumentation}
                      />
                    ) : (
                      <section>
                        <Label className="mb-1.5 block">Documentation</Label>
                        <div className="rounded-xl border p-3">
                          <DocumentationAccordionReadOnly
                            draft={activeDetail.ticket.documentation}
                            attachments={activeDetail.attachments}
                            sessionRequests={activeDetail.sessionRequests}
                          />
                        </div>
                      </section>
                    )}
                  </TabsContent>

                  <TabsContent value="activity">
                    <TicketHistory history={activeDetail.history} />
                  </TabsContent>

                  <TabsContent value="details" className="space-y-5">
                    <div className="grid gap-3 md:grid-cols-3">
                      <div>
                        <Label className="mb-1.5 block">Status</Label>
                        <Select
                          value={draftStatus}
                          onValueChange={(value) => setDraftStatus(value as TicketSummary["status"])}
                          disabled={activeTicketIsArchived || isSaving}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {statuses.map((status) => (
                              <SelectItem key={status} value={status}>
                                {status === "Open" ? openStatusOptionLabel : status}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="mb-1.5 block">Assign Agent</Label>
                        {!activeDetail.ticket.assignedAgentId && activeDetail.ticket.status !== "Closed" && signedInAgent && canReceiveTicketAssignment(signedInAgent, activeDetail.ticket) && !activeTicketIsArchived ? (
                          <Button type="button" size="sm" className="mb-2" disabled={Boolean(claimingTicketId)}
                            onClick={() => void claimTicket(activeDetail.ticket)}>
                            {claimingTicketId === activeDetail.ticket.id ? "Claiming..." : "Claim this ticket"}
                          </Button>
                        ) : null}
                        {canAssignActiveTicket ? (
                          <>
                            <Select value={draftAgentId} onValueChange={setDraftAgentId}>
                              <SelectTrigger>
                                {selectedDraftAgent ? (
                                  <AgentStatusLabel agent={selectedDraftAgent} />
                                ) : (
                                  <span className="text-sm text-foreground">Select agent</span>
                                )}
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="unassigned">Unassigned</SelectItem>
                                {activeTicketAssignableAgents.map((agent) => (
                                  <SelectItem key={agent.id} value={String(agent.id)} className="py-2">
                                    <AgentStatusLabel agent={agent} />
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Admins and superadmins can assign tickets to staff who receive tickets.
                            </p>
                          </>
                        ) : (
                          <>
                            <div className="rounded-xl border bg-secondary/20 px-3 py-2.5">
                              {selectedDraftAgent ? (
                                <AgentStatusLabel agent={selectedDraftAgent} />
                              ) : (
                                <span className="text-sm text-foreground">Unassigned</span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {isActiveTicketAlreadyAssigned
                                ? "Only admins and superadmins can reassign this ticket."
                                : "Only admins and superadmins can assign or reassign tickets to staff who receive tickets."}
                            </p>
                          </>
                        )}
                      </div>
                      <div>
                        <Label className="mb-1.5 block">{isSlaAutoManaged ? "SLA (Automatic)" : "SLA"}</Label>
                        <Select
                          value={effectiveDraftSlaStatus}
                          onValueChange={(value) => setDraftSlaStatus(value as TicketSummary["slaStatus"])}
                          disabled={activeTicketIsArchived || isSlaAutoManaged || isSaving}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {slaStatuses.map((status) => (
                              <SelectItem key={status} value={status}>{status}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {isSlaAutoManaged ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Managed automatically from the current ticket status and age.
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid gap-4 text-sm sm:grid-cols-2">
                      <InfoCard label="Requester E-mail" value={activeDetail.ticket.email} />
                      {activeDetail.ticket.submittedForLearner ? (
                        <InfoCard
                          label="Submitted For"
                          value={`${activeDetail.ticket.submittedForLearner.fullName || activeDetail.ticket.submittedForLearner.email} (${activeDetail.ticket.submittedForLearner.email})`}
                        />
                      ) : null}
                      {activeDetail.ticket.subject ? (
                        <InfoCard label="Subject" value={activeDetail.ticket.subject} />
                      ) : null}
                      {activeDetail.ticket.aiTeamRequest ? (
                        <>
                          <InfoCard label="Tech team Person" value={activeDetail.ticket.aiTeamRequest.personName || "-"} />
                          <InfoCard label="Tech team E-mail" value={activeDetail.ticket.aiTeamRequest.personEmail || "-"} />
                        </>
                      ) : null}
                      <InfoCard label="Requester Role" value={formatRequesterRoleLabel(activeDetail.ticket.requesterRole)} />
                      <InfoCard label="Assigned Team" value={activeDetail.ticket.assignedTeam} />
                      <InfoCard label="Current owner" value={activeDetail.ticket.assignedAgentId ? activeDetail.ticket.assignedAgentName : "Awaiting pickup"} />
                      {activeDetail.ticket.assignedAgentEmail ? <InfoCard label="Owner e-mail" value={activeDetail.ticket.assignedAgentEmail} /> : null}
                      {activeDetail.ticket.assignedAt ? <InfoCard label="Picked up at" value={formatDateTime(activeDetail.ticket.assignedAt)} /> : null}
                      {activeDetail.ticket.status === "Closed" && activeDetail.ticket.resolvedBy?.name ? (
                        <>
                          <InfoCard label="Resolved by" value={activeDetail.ticket.resolvedBy.name} />
                          {activeDetail.ticket.resolvedBy.email ? <InfoCard label="Resolver e-mail" value={activeDetail.ticket.resolvedBy.email} /> : null}
                          {activeDetail.ticket.resolvedBy.resolvedAt ? <InfoCard label="Resolved at" value={formatDateTime(activeDetail.ticket.resolvedBy.resolvedAt)} /> : null}
                        </>
                      ) : null}
                      <InfoCard label="Category" value={formatCategoryLabel(activeDetail.ticket.category, activeDetail.ticket.technicalSubcategory)} />
                      <InfoCard label="Status Reason" value={getDisplayedTicketStatusReason(activeDetail.ticket)} />
                      <InfoCard label="Created" value={formatDateTime(activeDetail.ticket.createdAt)} />
                      <InfoCard label="Updated" value={formatDateTime(activeDetail.ticket.updatedAt)} />
                      <InfoCard label="Priority" value={activeDetail.ticket.priority} />
                      <InfoCard label="SLA Summary" value={getTicketSlaDetailSummary(activeDetail.ticket)} />
                      {activeDetail.ticket.slaDueAt ? (
                        <InfoCard label="SLA Due" value={formatDateTime(activeDetail.ticket.slaDueAt)} />
                      ) : null}
                      {activeDetail.ticket.slaBreachedAt ? (
                        <InfoCard label="SLA Breached" value={formatDateTime(activeDetail.ticket.slaBreachedAt)} />
                      ) : null}
                      {activeDetail.ticket.slaResolvedAt ? (
                        <InfoCard label="SLA Resolved" value={formatDateTime(activeDetail.ticket.slaResolvedAt)} />
                      ) : null}
                      <InfoCard label="Evidence Count" value={String(activeDetail.ticket.evidenceCount)} />
                      {activeTicketIsArchived ? (
                        <InfoCard
                          label="Archived"
                          value={formatArchivedTicketLabel(activeDetail.ticket)}
                        />
                      ) : null}
                      {activeTicketIsArchived ? (
                        <InfoCard
                          label="Scheduled Deletion"
                          value={activeDetail.ticket.scheduledDeletionAt
                            ? formatDateTime(activeDetail.ticket.scheduledDeletionAt)
                            : "Not scheduled (archive date unknown)"}
                        />
                      ) : null}
                    </div>

                    <TicketEvidenceList title="Progress evidence"
                      files={getProgressEvidenceAttachments(activeDetail.attachments)} />
                    <TicketEvidenceList title="Closure evidence" files={getClosureEvidenceAttachments(activeDetail.attachments)} />

                  </TabsContent>
                </Tabs>
              </div>

              {!activeTicketIsArchived ? (
                <section className={cn(
                  "rounded-2xl border bg-card/95 p-4 shadow-sm",
                  !canSubmitStatusChange && "border-destructive/40 bg-destructive/[0.03]",
                )}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor="standard-action-note" className="text-sm font-semibold">
                      Internal note
                    </Label>
                    <span className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                      isStatusChanging
                        ? "border-amber-200 bg-amber-50 text-amber-700"
                        : "border-slate-200 bg-slate-50 text-slate-600",
                    )}>
                      {isStatusChanging ? "Required for this status change" : "Optional"}
                    </span>
                  </div>
                  <Textarea
                    id="standard-action-note"
                    ref={standardActionNoteRef}
                    rows={3}
                    className="mt-2 rounded-2xl bg-white"
                    placeholder="Describe what you fixed or verified..."
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                  />
                  <p className={cn("mt-2 text-xs", !canSubmitStatusChange ? "text-destructive" : "text-muted-foreground")}>
                    {isStatusChanging
                      ? draftStatus === "Closed" ? closureEvidenceRequirement : "A note is required before changing this ticket status."
                      : activeDetail.ticket.status !== "Closed"
                        ? closureEvidenceRequirement
                        : "This note is visible to support staff only and will be saved in the activity log."}
                  </p>
                </section>
              ) : null}

              <SheetFooter className="flex-col gap-2 sm:flex-row sm:justify-end">
                {canTransferActiveTicketToTeam ? (
                  <TeamTransferMenu
                    ticketId={activeDetail.ticket.id}
                    assignedTeam={activeDetail.ticket.assignedTeam}
                    teamOptions={dashboardTeamTransferOptions}
                    disabled={isSaving || archiveActionTicketId === activeDetail.ticket.id || deleteActionTicketId === activeDetail.ticket.id}
                    isLoading={teamTransferTicketId === activeDetail.ticket.id}
                    onTransfer={(nextAssignedTeam) => void handleTeamTransfer(activeDetail.ticket, nextAssignedTeam)}
                  />
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  className={getArchiveActionButtonClassName(activeTicketIsArchived, "w-full sm:w-auto")}
                  onClick={() => void updateTicketArchiveState(activeDetail.ticket, !activeTicketIsArchived)}
                  disabled={isSaving || Boolean(activeResolutionReview) || archiveActionTicketId === activeDetail.ticket.id || deleteActionTicketId === activeDetail.ticket.id || teamTransferTicketId === activeDetail.ticket.id}
                >
                  {archiveActionTicketId === activeDetail.ticket.id ? (
                    <LoaderCircle className="h-4 w-4 mr-2 animate-spin" />
                  ) : activeTicketIsArchived ? (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  ) : (
                    <Archive className="h-4 w-4 mr-2" />
                  )}
                  {activeTicketIsArchived ? "Restore Ticket" : "Archive Ticket"}
                </Button>
                {activeTicketCanBePermanentlyDeleted ? (
                  <Button
                    type="button"
                    variant="destructive"
                    className="w-full sm:w-auto"
                    onClick={() => openPermanentDeleteDialog(activeDetail.ticket)}
                    disabled={isSaving || archiveActionTicketId === activeDetail.ticket.id || deleteActionTicketId === activeDetail.ticket.id || teamTransferTicketId === activeDetail.ticket.id}
                  >
                    {deleteActionTicketId === activeDetail.ticket.id ? (
                      <LoaderCircle className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4 mr-2" />
                    )}
                    Delete Permanently
                  </Button>
                ) : null}
                {canMarkTicketFixed(activeDetail.ticket) && (
                  <Button type="button" disabled={isSaving} onClick={() => setResolutionReviewDialog({ ticket: activeDetail.ticket, action: "request" })}>Mark as fixed</Button>
                )}
                {!activeResolutionReview && (
                  <Button
                    variant="outline"
                    className="w-full sm:w-auto"
                    onClick={() => { setCloseResolutionReviewId(undefined); setStandardCloseDialogOpen(true); }}
                    disabled={isSaving || activeTicketIsArchived}
                  >
                    <X className="h-4 w-4 mr-2" /> Close
                  </Button>
                )}
                <CloseTicketDialog
                  open={standardCloseDialogOpen}
                  onOpenChange={setStandardCloseDialogOpen}
                  ticketId={activeDetail.ticket.id}
                  note={notes}
                  onNoteChange={setNotes}
                  isSaving={isSaving}
                  approvingReview={Boolean(closeResolutionReviewId)}
                  onConfirm={(closureNotification) => closeResolutionReviewId ? approveActiveResolution(closureNotification) : saveTicket({
                    status: "Closed",
                    statusReason: "Closed via Agent",
                    successMessage: closureNotification.send ? "Ticket closed. Email queued." : "Ticket closed without email.",
                    closureNotification,
                  })}
                />
                <Button
                  className="w-full gradient-primary border-0 sm:w-auto"
                  onClick={() => void saveTicket({ successMessage: "Changes saved" })}
                  disabled={isSaving || activeTicketIsArchived || !canSubmitStatusChange}
                >
                  {isSaving ? <LoaderCircle className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                  Save Changes
                </Button>
              </SheetFooter>
                </>
              )}
            </>
          ) : (
            <div className="h-full min-h-[300px] flex items-center justify-center text-sm text-muted-foreground">
              Select a ticket to view its details.
            </div>
          )}
        </SheetContent>
      </Sheet>

      {closureDetailsTicketId ? (
        <TicketClosureDetailsDialog
          key={closureDetailsTicketId}
          ticketId={closureDetailsTicketId}
          onClose={() => setClosureDetailsTicketId("")}
          loadTicket={fetchTicketDetail}
          onAddEvidence={(ticketId, images, note) => saveTicketEvidence(ticketId, images, note, true)}
          onViewActivity={(ticketId) => void openTicket(ticketId, "activity")}
        />
      ) : null}

      <Dialog open={Boolean(attachmentPopupTicket)} onOpenChange={(open) => !open && closeAttachmentPopup()}>
        <DialogContent className="max-w-2xl gap-3">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Ticket attachments
              <span className="font-mono text-xs font-normal text-muted-foreground">{attachmentPopupTicket?.id}</span>
            </DialogTitle>
            <DialogDescription className="sr-only">Notes and files for this ticket.</DialogDescription>
          </DialogHeader>

          {attachmentPopupLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Loading attachments...
            </div>
          ) : attachmentPopupError ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {attachmentPopupError}
            </div>
          ) : attachmentPopupDetail ? (
            (() => {
              const { ticket, attachments, history } = attachmentPopupDetail;
              const requesterFiles = getRequesterEvidenceAttachments(attachments);
              const closureFiles = getClosureEvidenceAttachments(attachments);
              const progressFiles = getProgressEvidenceAttachments(attachments);
              const internalNote = history.find((item) => (
                ["internal_note", "progress_evidence_added", "resolution_review_requested", "resolution_review_returned"].includes(item.eventType)
                && getActivityPayloadTextValue(item.payload.note)
              ));
              const requesterNote = ticket.inquiry?.trim();
              return (
                <Tabs value={attachmentPopupTab} onValueChange={setAttachmentPopupTab}>
                  <TabsList aria-label="Attachment source" className="grid h-10 w-full grid-cols-2">
                    <TabsTrigger value="requester">Requester</TabsTrigger>
                    <TabsTrigger value="support">Support</TabsTrigger>
                  </TabsList>
                  <TabsContent value="requester" className="max-h-[65dvh] space-y-5 overflow-y-auto px-1 pb-1 pt-2">
                    {requesterNote && (
                      <section className="space-y-2">
                        <h3 className="text-sm font-semibold">Requester note</h3>
                        <p className="whitespace-pre-wrap break-words rounded-lg border bg-muted/40 p-3 text-sm leading-6">
                          {requesterNote}
                        </p>
                      </section>
                    )}
                    <AttachmentGallery title="Requester files" files={requesterFiles} onPreview={setAttachmentPopupPreview} />
                    {!requesterNote && !requesterFiles.length && (
                      <p className="py-6 text-center text-sm text-muted-foreground">The requester left no note or files.</p>
                    )}
                  </TabsContent>
                  <TabsContent value="support" className="max-h-[65dvh] space-y-5 overflow-y-auto px-1 pb-1 pt-2">
                    {internalNote && (
                      <section className="space-y-2">
                        <h3 className="text-sm font-semibold">Latest internal note</h3>
                        <div className="rounded-lg border bg-muted/40 p-3">
                          <p className="whitespace-pre-wrap break-words text-sm leading-6">
                            {getActivityPayloadTextValue(internalNote.payload.note)}
                          </p>
                          <p className="mt-2 text-xs text-muted-foreground">
                            {[internalNote.actorLabel, formatDateTime(internalNote.createdAt)].filter(Boolean).join(" ? ")}
                          </p>
                        </div>
                      </section>
                    )}
                    <AttachmentGallery title="Progress evidence" files={progressFiles} onPreview={setAttachmentPopupPreview} />
                    <AttachmentGallery title="Closure evidence" files={closureFiles} onPreview={setAttachmentPopupPreview} />
                    {!internalNote && !progressFiles.length && !closureFiles.length && (
                      <p className="py-6 text-center text-sm text-muted-foreground">No internal notes or evidence have been saved.</p>
                    )}
                    {ticket.status === "Closed" && (
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                        <div className="inline-flex items-center gap-2 text-sm font-medium">
                          <Mail className="size-4 text-muted-foreground" aria-hidden="true" />
                          {getClosureEmailStatus(history).label}
                        </div>
                        <Button type="button" size="sm" variant="outline" onClick={() => {
                          setClosureDetailsTicketId(ticket.id);
                          closeAttachmentPopup();
                        }}>
                          Closure details
                        </Button>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              );
            })()
          ) : null}
        </DialogContent>
      </Dialog>

      <AttachmentPreviewDialog
        attachment={attachmentPopupPreview}
        imageAttachments={getNavigableEvidenceImages(attachmentPopupDetail?.attachments || [], attachmentPopupTab)}
        onNavigate={setAttachmentPopupPreview}
        onClose={() => setAttachmentPopupPreview(null)}
      />

      <AlertDialog
        open={Boolean(ticketPendingArchive)}
        onOpenChange={(open) => {
          if (!open && !archiveActionTicketId) {
            setTicketPendingArchive(null);
          }
        }}
      >
        <AlertDialogContent className="overflow-hidden border-0 bg-white p-0 shadow-2xl sm:max-w-lg">
          <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-6 py-5 text-white">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <Archive className="h-5 w-5" />
              </div>
              <AlertDialogHeader className="space-y-1 text-left">
                <AlertDialogTitle className="text-xl font-semibold tracking-tight text-white">
                  Archive Active Ticket?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-sm leading-6 text-slate-200">
                  This ticket will leave the active queue, but it can still be restored from the archived view.
                </AlertDialogDescription>
              </AlertDialogHeader>
            </div>
          </div>

          <div className="space-y-4 px-6 py-5">
            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-sm sm:grid-cols-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Ticket ID</div>
                <div className="mt-1 font-semibold text-slate-950">{ticketPendingArchive?.id || "Selected ticket"}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Requester</div>
                <div className="mt-1 font-semibold text-slate-950">
                  {ticketPendingArchive ? getRequesterDisplayName(ticketPendingArchive) : "Requester"}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Category</div>
                <div className="mt-1 font-semibold text-slate-950">
                  {ticketPendingArchive
                    ? formatCategoryLabel(ticketPendingArchive.category, ticketPendingArchive.technicalSubcategory)
                    : "Support request"}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Status</div>
                <div className="mt-1 font-semibold text-slate-950">{ticketPendingArchive?.status || "Active"}</div>
              </div>
            </div>

            <AlertDialogFooter className="gap-2 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setTicketPendingArchive(null)}
                disabled={Boolean(archiveActionTicketId)}
                className="rounded-xl"
              >
                Keep Active
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (ticketPendingArchive) {
                    void updateTicketArchiveState(ticketPendingArchive, true, { confirmedActiveArchive: true });
                  }
                }}
                disabled={!ticketPendingArchive || Boolean(archiveActionTicketId)}
                className="rounded-xl bg-slate-950 text-white hover:bg-slate-800"
              >
                {archiveActionTicketId === ticketPendingArchive?.id ? (
                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Archive className="mr-2 h-4 w-4" />
                )}
                Archive Ticket
              </Button>
            </AlertDialogFooter>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={Boolean(pendingTeamTransfer)}
        onOpenChange={(open) => {
          if (!open) {
            dismissPendingTeamTransfer();
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Transfer Ticket To Team</DialogTitle>
            <DialogDescription>
              Add a handoff note so the receiving team understands why this ticket is moving.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-2xl border bg-secondary/20 p-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-foreground">
                    {pendingTeamTransfer?.ticket.id || "Selected ticket"}
                  </div>
                  <div className="mt-1 text-muted-foreground">
                    {pendingTeamTransfer ? getRequesterDisplayName(pendingTeamTransfer.ticket) : "Requester"}
                  </div>
                </div>
                <div className="rounded-full border bg-background px-3 py-1 text-xs font-medium text-primary">
                  {pendingTeamTransfer?.nextAssignedTeam || "Target team"}
                </div>
              </div>
              <div className="mt-3 text-xs leading-5 text-muted-foreground">
                Current team: {pendingTeamTransfer?.ticket.assignedTeam || "Unassigned"}. The current assigned agent will be cleared so the receiving team can assign an eligible receiver.
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="team-transfer-note">Handoff note</Label>
              <Textarea
                id="team-transfer-note"
                rows={4}
                value={teamTransferNote}
                onChange={(event) => setTeamTransferNote(event.target.value)}
                placeholder="Explain why this ticket is moving and what the receiving team should check next..."
                disabled={Boolean(teamTransferTicketId)}
                className="rounded-2xl bg-white"
              />
              <p className={cn("text-xs", teamTransferNote.trim() ? "text-muted-foreground" : "text-destructive")}>
                {teamTransferNote.trim()
                  ? "This note will be saved in the activity log."
                  : "A handoff note is required before the ticket can be moved."}
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={dismissPendingTeamTransfer}
              disabled={Boolean(teamTransferTicketId)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void submitPendingTeamTransfer()}
              disabled={!pendingTeamTransfer || !teamTransferNote.trim() || Boolean(teamTransferTicketId)}
              className="border-0 gradient-primary"
            >
              {teamTransferTicketId ? (
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ArrowRightLeft className="mr-2 h-4 w-4" />
              )}
              Transfer Ticket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(ticketPendingPermanentDelete)}
        onOpenChange={(open) => {
          if (!open) {
            dismissPermanentDeleteDialog();
          }
        }}
      >
        <DialogContent className="sm:max-w-md" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete Ticket Permanently</DialogTitle>
            <DialogDescription>
              This permanently removes the archived ticket, its attachments, its history, and any linked session requests.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm font-medium text-foreground">
              {ticketPendingPermanentDelete ? `${ticketPendingPermanentDelete.id} - ${getRequesterDisplayName(ticketPendingPermanentDelete)}` : "Selected ticket"}
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={dismissPermanentDeleteDialog}
                disabled={Boolean(deleteActionTicketId)}
              >
                Go Back
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => void permanentlyDeleteSelectedTicket()}
                disabled={Boolean(deleteActionTicketId)}
              >
                {deleteActionTicketId === ticketPendingPermanentDelete?.id ? (
                  <LoaderCircle className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                Confirm Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showNotificationBlockedDialog} onOpenChange={setShowNotificationBlockedDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Browser notifications are blocked</DialogTitle>
            <DialogDescription>
              Your browser is set to block notifications for this site, so new-ticket alerts cannot pop up while you are on another tab. Follow these steps to re-enable them.
            </DialogDescription>
          </DialogHeader>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-foreground">
            <li>
              Click the <strong>padlock icon</strong> <span className="inline-block align-middle">🔒</span> on the left of the URL bar (next to <code className="rounded bg-muted px-1 py-0.5 text-xs">{typeof window !== "undefined" ? window.location.origin : ""}</code>).
            </li>
            <li>
              Open <strong>Site settings</strong> (Chrome / Edge) or <strong>Permissions</strong>.
            </li>
            <li>
              Find <strong>Notifications</strong> in the list and change it from <strong>Block</strong> to <strong>Allow</strong>.
            </li>
            <li>
              Come back here and press <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[11px] font-semibold">Ctrl</kbd> + <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[11px] font-semibold">Shift</kbd> + <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[11px] font-semibold">R</kbd> to reload — the warning icon will disappear and you will get a test notification.
            </li>
          </ol>
          <p className="text-xs text-muted-foreground">
            On deployment, the help-desk must be served over HTTPS for notifications to work; <code className="rounded bg-muted px-1 py-0.5 text-xs">http://</code> is only allowed on <code className="rounded bg-muted px-1 py-0.5 text-xs">localhost</code>.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNotificationBlockedDialog(false)}>
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={chatbotHistoryOpen} onOpenChange={(open) => !open && setChatbotHistoryOpen(false)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-hidden">
          <DialogHeader>
            <DialogTitle>Chatbot conversation</DialogTitle>
            <DialogDescription>
              Messages exchanged between the learner and the assistant before this ticket was opened.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] space-y-3 overflow-y-auto rounded-xl border bg-secondary/20 p-4">
            {chatbotHistoryLoading ? (
              <div className="py-10 text-center text-sm text-muted-foreground">Loading chatbot history...</div>
            ) : chatbotHistoryError ? (
              <div className="py-10 text-center text-sm text-destructive">{chatbotHistoryError}</div>
            ) : chatbotHistoryMessages.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                No chatbot messages were recorded for this ticket.
              </div>
            ) : (
              chatbotHistoryMessages.map((message, index) => (
                <div
                  key={`${message.createdAt || "msg"}-${index}`}
                  className={message.sender === "user" ? "ml-auto flex max-w-[85%] flex-col items-end" : "mr-auto flex max-w-[85%] flex-col items-start"}
                >
                  <div className="mb-1 px-1 text-[11px] text-muted-foreground">
                    {message.sender === "user" ? "Learner" : "Assistant"}
                    {message.createdAt ? ` - ${formatTimeShort(message.createdAt)}` : ""}
                  </div>
                  <div
                    className={
                      message.sender === "user"
                        ? "rounded-2xl rounded-tr-md bg-primary px-4 py-2.5 text-sm leading-6 text-primary-foreground"
                        : "rounded-2xl rounded-tl-md border bg-background px-4 py-2.5 text-sm leading-6 text-foreground"
                    }
                  >
                    {message.text}
                  </div>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setChatbotHistoryOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(chatPreviewAttachment)} onOpenChange={(open) => !open && setChatPreviewAttachment(null)}>
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-hidden">
          <DialogHeader>
            <DialogTitle className="truncate pr-8">{chatPreviewAttachment?.name || "Attachment Preview"}</DialogTitle>
            <DialogDescription>
              {chatPreviewAttachment?.mimeType || "Attachment"} {chatPreviewAttachment ? `- ${formatBytes(chatPreviewAttachment.size)}` : ""}
            </DialogDescription>
          </DialogHeader>

          {chatPreviewAttachment && chatPreviewAttachmentUrl ? (
            chatPreviewAttachmentKind === "image" ? (
              <AttachmentImagePreview
                src={chatPreviewAttachmentUrl}
                alt={chatPreviewAttachment.name}
              />
            ) : chatPreviewAttachmentKind === "pdf" ? (
              <div className="overflow-hidden rounded-2xl border bg-secondary/10">
                <iframe
                  src={chatPreviewAttachmentUrl}
                  title={chatPreviewAttachment.name}
                  className="h-[70vh] w-full border-0"
                />
              </div>
            ) : chatPreviewAttachmentKind === "video" ? (
              <div className="overflow-hidden rounded-2xl border bg-secondary/10 p-3">
                <video
                  src={chatPreviewAttachmentUrl}
                  controls
                  className="mx-auto max-h-[70vh] w-full rounded-xl bg-black"
                />
              </div>
            ) : (
              <div className="rounded-2xl border bg-secondary/10 p-5">
                <div className="text-sm text-foreground">
                  Preview is not available for this file type yet.
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                  You can still download the file from here without leaving the page.
                </div>
                <div className="mt-4">
                  <a
                    href={chatPreviewAttachmentUrl}
                    download={chatPreviewAttachment.name}
                    className="inline-flex items-center rounded-full border px-4 py-2 text-sm font-medium text-primary transition hover:bg-secondary/40"
                  >
                    Download File
                  </a>
                </div>
              </div>
            )
          ) : (
            <div className="rounded-2xl border bg-secondary/10 p-5 text-sm text-muted-foreground">
              This attachment is not available for preview right now.
            </div>
          )}
        </DialogContent>
      </Dialog>

    </SupportLayout>
  );
};

function useVerticalPanelResize({
  enabled,
  defaultHeight,
  minHeight,
  handlePosition,
}: {
  enabled: boolean;
  defaultHeight: number;
  minHeight: number;
  handlePosition: "top" | "bottom";
}) {
  const [height, setHeight] = useState(defaultHeight);
  const resizeStateRef = useRef<{ startY: number; startHeight: number } | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const handleMouseMove = (event: MouseEvent) => {
      if (!resizeStateRef.current) {
        return;
      }

      const deltaY = event.clientY - resizeStateRef.current.startY;
      const nextHeight = handlePosition === "top"
        ? resizeStateRef.current.startHeight - deltaY
        : resizeStateRef.current.startHeight + deltaY;

      setHeight(Math.max(minHeight, nextHeight));
    };

    const handleMouseUp = () => {
      resizeStateRef.current = null;
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
  }, [enabled, handlePosition, minHeight]);

  const startResize = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!enabled) {
      return;
    }

    event.preventDefault();
    resizeStateRef.current = {
      startY: event.clientY,
      startHeight: height,
    };
    document.body.style.userSelect = "none";
    document.body.style.cursor = "row-resize";
  };

  return { height, startResize };
}

const VerticalResizeHandle = ({
  position,
  onMouseDown,
}: {
  position: "top" | "bottom";
  onMouseDown: (event: ReactMouseEvent<HTMLDivElement>) => void;
}) => (
  <div
    className={cn(
      "group flex h-3 shrink-0 cursor-row-resize items-center justify-center bg-secondary/20 transition-colors hover:bg-secondary/40",
      position === "top" ? "border-b" : "border-t",
    )}
    onMouseDown={onMouseDown}
    role="separator"
    aria-orientation="horizontal"
  >
    <GripHorizontal className="h-3.5 w-3.5 text-muted-foreground transition-colors group-hover:text-foreground" />
  </div>
);

const ConsoleQueueList = ({
  tickets,
  selectedTicketId,
  onSelect,
  onSelectTicket,
  emptyTone,
  emptyMessage = "No case available",
}: {
  tickets: TicketSummary[];
  selectedTicketId: string;
  onSelect?: (ticketId: string) => Promise<void>;
  onSelectTicket?: (ticket: TicketSummary) => Promise<void>;
  emptyTone: "success" | "destructive";
  emptyMessage?: string;
}) => {
  if (tickets.length === 0) {
    return (
      <div className={cn(
        "rounded-xl border px-3 py-2.5 text-xs font-medium",
        emptyTone === "success" ? "border-[#C9E8D2] bg-[#E8F6EC]/60 text-[#237A45]" : "border-red-200 bg-red-50/70 text-red-700",
      )}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tickets.map((ticket) => {
        const assignedAgentAccent = getAssignedAgentAccent(ticket.assignedAgentId, ticket.assignedAgentName);

        return (
          <button
            key={ticket.id}
            type="button"
            onClick={() => {
              if (onSelectTicket) {
                void onSelectTicket(ticket);
                return;
              }
              if (onSelect) {
                void onSelect(ticket.id);
              }
            }}
            className={cn(
              "relative w-full overflow-hidden rounded-2xl border px-3 py-3 text-left transition-all",
              selectedTicketId === ticket.id
                ? "border-primary bg-primary/6 shadow-soft"
                : "border-border bg-background hover:bg-secondary/40",
            )}
          >
            <span
              aria-hidden="true"
              className={cn("absolute inset-y-0 left-0 w-1 rounded-l-2xl", assignedAgentAccent.stripeClassName)}
            />
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs font-semibold">{getDisplayedChatReference(ticket, true)}</span>
              <span className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-medium",
                ticket.chatState === "closed"
                  ? "bg-muted text-muted-foreground"
                  : "bg-info/10 text-info",
              )}>
                {humanizeChatState(ticket.chatState)}
              </span>
            </div>
            <div className="mt-2 font-medium">{getRequesterDisplayName(ticket)}</div>
            <div className="mt-2">
              <RequesterRoleBadge role={ticket.requesterRole} source={ticket.requesterSource} />
            </div>
            <div className="mt-1 text-xs text-muted-foreground">{formatCategoryLabel(ticket.category, ticket.technicalSubcategory)}</div>
            <div className="mt-2">
              <AssignedAgentBadge
                assignedAgentId={ticket.assignedAgentId}
                assignedAgentName={ticket.assignedAgentName}
                statusReason={ticket.statusReason}
                documentation={ticket.documentation}
                pendingEscalationNotification={ticket.pendingEscalationNotification}
                latestEscalationClosure={ticket.latestEscalationClosure}
                latestTransferDecision={ticket.latestTransferDecision}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
};

const AssignedAgentBadge = ({
  assignedAgentId,
  assignedAgentName,
  statusReason,
  documentation,
  pendingEscalationNotification,
  latestEscalationClosure,
  latestTransferDecision,
}: {
  assignedAgentId: number | null;
  assignedAgentName: string;
  statusReason: string;
  documentation?: Pick<AdminDocumentation, "escalationAgentId" | "escalationAgentName"> | null;
  pendingEscalationNotification?: PendingEscalationNotification | null;
  latestEscalationClosure?: LatestEscalationClosure | null;
  latestTransferDecision?: LatestTransferDecision | null;
}) => {
  const accent = getAssignedAgentAccent(assignedAgentId, assignedAgentName);
  const label = getAssignedAgentBadgeLabel(
    assignedAgentName,
    statusReason,
    documentation,
    pendingEscalationNotification,
    latestEscalationClosure,
    latestTransferDecision,
  );

  return (
    <span className={cn(
      "inline-flex max-w-full items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-medium",
      accent.badgeClassName,
    )} title={label}>
      <span className={cn("h-2 w-2 shrink-0 rounded-full", accent.dotClassName)} />
      <span className="truncate">{label}</span>
    </span>
  );
};

const AgentStatusLabel = ({
  agent,
}: {
  agent: Pick<AdminAgent, "fullName" | "username" | "consoleStatus">;
}) => {
  const agentStatus = normalizeAdminConsoleStatus(agent.consoleStatus);

  return (
    <div className="flex w-full items-center justify-between gap-3">
      <span className="truncate font-medium">{getAgentDisplayName(agent)}</span>
      <span className="inline-flex shrink-0 items-center gap-2 rounded-full border bg-background/70 px-2 py-0.5 text-[11px] text-muted-foreground">
        <span className={cn("h-2 w-2 rounded-full", presenceDotClassName(agentStatus))} />
        {agentStatus}
      </span>
    </div>
  );
};

const SearchableDashboardAssignedFilter = ({
  value,
  options,
  onChange,
}: {
  value: DashboardAssignedFilter;
  options: Array<{ value: DashboardAssignedFilter; label: string; searchText?: string }>;
  onChange: (value: DashboardAssignedFilter) => void;
}) => {
  const [open, setOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const selectedLabel = options.find((option) => option.value === value)?.label || "Assigned To";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-label="Filter tickets by assigned agent"
          className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          <span className="truncate">{selectedLabel}</span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(22rem,calc(100vw-2rem))] p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          searchInputRef.current?.focus();
        }}
      >
        <Command label="Search assigned-agent filter">
          <CommandInput
            ref={searchInputRef}
            placeholder="Search agent by name or email..."
            aria-label="Search assigned-agent filter"
          />
          <CommandList>
            <CommandEmpty>No matching agent.</CommandEmpty>
            {options.map((option) => (
              <CommandItem
                key={option.value}
                value={`${option.label} ${option.searchText || ""} ${option.value}`}
                onSelect={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                <Check className={cn("mr-2 h-4 w-4", value === option.value ? "opacity-100" : "opacity-0")} aria-hidden />
                <span className="min-w-0 truncate">{option.label}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

const SearchableTicketAssignee = ({
  ticketId,
  assignedAgentId,
  assignedAgentName,
  teamLabel,
  agents,
  disabled,
  onAssign,
}: {
  ticketId: string;
  assignedAgentId: number | null;
  assignedAgentName: string;
  teamLabel: string;
  agents: AdminAgent[];
  disabled: boolean;
  onAssign: (agentId: number | null) => void;
}) => {
  const [open, setOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  function selectAssignee(agentId: number | null) {
    setOpen(false);
    onAssign(agentId);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={`Assign ticket ${ticketId}`}
          disabled={disabled}
          className="h-8 w-full min-w-[140px] justify-between gap-2 rounded-xl px-2.5 text-xs font-normal"
        >
          <span className="truncate">{assignedAgentId ? (assignedAgentName || "Assigned") : "Unassigned"}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(22rem,calc(100vw-2rem))] p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          searchInputRef.current?.focus();
        }}
      >
        <Command>
          <CommandInput
            ref={searchInputRef}
            placeholder="Search name or email..."
            aria-label={`Search assignee for ${ticketId}`}
          />
          <CommandList>
            <CommandEmpty>No matching {teamLabel} member.</CommandEmpty>
            <CommandItem value="Unassigned" onSelect={() => selectAssignee(null)}>
              <Check className={cn("mr-2 h-4 w-4", assignedAgentId === null ? "opacity-100" : "opacity-0")} aria-hidden />
              Unassigned
            </CommandItem>
            {agents.map((agent) => (
              <CommandItem
                key={agent.id}
                value={`${getAgentDisplayName(agent)} ${agent.username} ${agent.email || ""} ${agent.id}`}
                onSelect={() => selectAssignee(agent.id)}
              >
                <Check className={cn("mr-2 h-4 w-4", assignedAgentId === agent.id ? "opacity-100" : "opacity-0")} aria-hidden />
                <span className="min-w-0 truncate">{getAgentDisplayName(agent)}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

const AdminNotificationsPanel = ({
  supportQueueTickets,
  coverageTickets,
  learningPlanTransfers,
  requests,
  escalations,
  teamsCalls,
  waitingLiveChats,
  currentConsoleStatus,
  isUpdatingConsoleStatus,
  coverageResponses,
  escalationUpdates,
  decisionUpdates,
  notificationLog,
  reworkNotifications,
  resolutionReviewQueue,
  activeTicketId,
  onDecision,
  onOpenTeamsCall,
  onAcknowledgeSupportQueueTicket,
  onAcknowledgeCoverageTicket,
  onAcknowledgeLearningPlanTransfer,
  onAcknowledgeEscalation,
  onAcknowledgeEscalationUpdate,
  onAcknowledgeCoverageResponse,
  onAcknowledgeDecision,
  onOpenTicket,
  onSetAvailable,
  dismissAllCount,
  isDismissingAll,
  onDismissAll,
  onDismissLogItem,
}: {
  supportQueueTickets: TicketSummary[];
  coverageTickets: TicketSummary[];
  learningPlanTransfers: TicketSummary[];
  requests: TicketSummary[];
  escalations: TicketSummary[];
  teamsCalls: TicketSummary[];
  waitingLiveChats: TicketSummary[];
  currentConsoleStatus: AdminConsoleStatus;
  isUpdatingConsoleStatus: boolean;
  coverageResponses: TicketSummary[];
  escalationUpdates: TicketSummary[];
  decisionUpdates: TicketSummary[];
  notificationLog: AdminNotificationLogItem[];
  reworkNotifications: AdminNotificationLogItem[];
  resolutionReviewQueue: ResolutionReviewQueueItem[];
  activeTicketId: string;
  onDecision: (ticket: TicketSummary, action: "accept" | "reject") => Promise<void>;
  onOpenTeamsCall: (ticket: TicketSummary) => Promise<void>;
  onAcknowledgeSupportQueueTicket: (ticket: TicketSummary) => Promise<void>;
  onAcknowledgeCoverageTicket: (ticket: TicketSummary) => Promise<void>;
  onAcknowledgeLearningPlanTransfer: (ticket: TicketSummary) => Promise<void>;
  onAcknowledgeEscalation: (ticket: TicketSummary, openChat?: boolean) => Promise<void>;
  onAcknowledgeEscalationUpdate: (ticket: TicketSummary) => Promise<void>;
  onAcknowledgeCoverageResponse: (ticket: TicketSummary) => Promise<void>;
  onAcknowledgeDecision: (ticket: TicketSummary) => Promise<void>;
  onOpenTicket: (ticketId: string) => Promise<void>;
  onSetAvailable: () => void;
  dismissAllCount: number;
  isDismissingAll: boolean;
  onDismissAll: () => Promise<void>;
  onDismissLogItem: (item: AdminNotificationLogItem) => Promise<void>;
}) => {
  // Header and "Dismiss all" stay visible even when nothing is outstanding.
  const notificationsHeader = (
    <div className="border-b px-3 pb-3 pt-2">
      <div className="flex items-center justify-between gap-3">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Admin Notifications
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={dismissAllCount === 0 || isDismissingAll || Boolean(activeTicketId)}
          onClick={() => void onDismissAll()}
          className="h-7 rounded-full border-[#DDD6FE] bg-[#F7F5FF] px-3 text-xs font-medium text-[#33265A] hover:border-[#C4B5FD] hover:bg-[#F0E9FF] hover:text-primary"
        >
          {isDismissingAll ? <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
          Dismiss all
        </Button>
      </div>
    </div>
  );

  if (
    supportQueueTickets.length === 0
    && coverageTickets.length === 0
    && learningPlanTransfers.length === 0
    && requests.length === 0
    && escalations.length === 0
    && teamsCalls.length === 0
    && waitingLiveChats.length === 0
    && coverageResponses.length === 0
    && escalationUpdates.length === 0
    && decisionUpdates.length === 0
    && notificationLog.length === 0
    && reworkNotifications.length === 0
    && resolutionReviewQueue.length === 0
  ) {
    return (
      <div>
        {notificationsHeader}
        <div className="rounded-2xl px-3 py-4 text-sm text-muted-foreground">
          No admin notifications right now. New notifications will appear here.
        </div>
      </div>
    );
  }

  return (
    <div>
      {notificationsHeader}
      <div className="max-h-[420px] space-y-2 overflow-y-auto p-2">
        {resolutionReviewQueue.map((item) => (
          <Button key={item.reviewId} type="button" variant="outline" className="h-auto w-full justify-start"
            onClick={() => void onOpenTicket(item.ticketId)}>
            <span className="text-left">
              <span className="block font-mono">{item.ticketId}</span>
              <span className="block">Fixed · Awaiting your review</span>
            </span>
          </Button>
        ))}
        {reworkNotifications.map((item) => (
          <AdminNotificationLogCard key={item.id} item={item} onOpenTicket={onOpenTicket} onDismiss={onDismissLogItem} />
        ))}
        {supportQueueTickets.length > 0 ? (
          <div className="px-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            New Support Queue
          </div>
        ) : null}
        {supportQueueTickets.map((ticket) => {
          const pendingSupportQueueNotification = ticket.pendingSupportQueueNotification;
          if (!pendingSupportQueueNotification) {
            return null;
          }

          const isBusy = activeTicketId === ticket.id;

          return (
            <div key={`${ticket.id}-${pendingSupportQueueNotification.reason}-${pendingSupportQueueNotification.createdAt}`} className="rounded-2xl border border-sky-200 bg-sky-50/70 px-3 py-3 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-sky-700">Ticket {pendingSupportQueueNotification.ticketId}</div>
                  <div className="mt-1 truncate text-sm font-semibold text-foreground">
                    {pendingSupportQueueNotification.requesterName || getRequesterDisplayName(ticket)}
                  </div>
                  <div className="mt-2">
                    <RequesterRoleBadge
                      role={pendingSupportQueueNotification.requesterRole || ticket.requesterRole}
                      source={ticket.requesterSource}
                      className="border-sky-200 bg-white/80 text-sky-700"
                    />
                  </div>
                  <div className="mt-1 text-xs text-sky-700/80">
                    {getSupportQueueNotificationTitle(pendingSupportQueueNotification)} - {formatDateTime(pendingSupportQueueNotification.createdAt)}
                  </div>
                </div>
                <StatusBadge status={ticket.status} label={getDisplayedTicketStatus(ticket)} />
              </div>
              {ticket.inquiryPreview ? (
                <div className="mt-3 rounded-xl border border-sky-200/80 bg-background px-3 py-2 text-sm leading-6 text-foreground">
                  {ticket.inquiryPreview}
                </div>
              ) : null}
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  className="border-0 bg-sky-600 text-white hover:bg-sky-700"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onOpenTicket(ticket.id)}
                >
                  {isBusy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Open Ticket
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onAcknowledgeSupportQueueTicket(ticket)}
                >
                  Dismiss
                </Button>
              </div>
            </div>
          );
        })}
        {coverageTickets.length > 0 ? (
          <div className="px-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            New Coverage Tickets
          </div>
        ) : null}
        {coverageTickets.map((ticket) => {
          const pendingCoverageTicketNotification = ticket.pendingCoverageTicketNotification;
          if (!pendingCoverageTicketNotification) {
            return null;
          }

          const isBusy = activeTicketId === ticket.id;

          return (
            <div key={`${ticket.id}-${pendingCoverageTicketNotification.createdAt}`} className="rounded-2xl border border-primary/20 bg-primary/5 px-3 py-3 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-primary">Ticket {pendingCoverageTicketNotification.ticketId}</div>
                  <div className="mt-1 truncate text-sm font-semibold text-foreground">
                    {pendingCoverageTicketNotification.requesterName || getRequesterDisplayName(ticket)}
                  </div>
                  <div className="mt-2">
                    <RequesterRoleBadge
                      role={pendingCoverageTicketNotification.requesterRole || ticket.requesterRole}
                      source={ticket.requesterSource}
                      className="border-primary/20 bg-white/80 text-primary"
                    />
                  </div>
                  <div className="mt-1 text-xs text-primary/75">
                    Coverage ticket created • {formatDateTime(pendingCoverageTicketNotification.createdAt)}
                  </div>
                </div>
                <StatusBadge status={ticket.status} label={getDisplayedTicketStatus(ticket)} />
              </div>
              {ticket.inquiryPreview ? (
                <div className="mt-3 rounded-xl border border-primary/15 bg-background px-3 py-2 text-sm leading-6 text-foreground">
                  {ticket.inquiryPreview}
                </div>
              ) : null}
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  className="border-0 gradient-primary"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onOpenTicket(ticket.id)}
                >
                  {isBusy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Open Ticket
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onAcknowledgeCoverageTicket(ticket)}
                >
                  Dismiss
                </Button>
              </div>
            </div>
          );
        })}
        {learningPlanTransfers.length > 0 ? (
          <div className="px-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Learning Plan Transfers
          </div>
        ) : null}
        {learningPlanTransfers.map((ticket) => {
          const pendingLearningPlanTransferNotification = ticket.pendingLearningPlanTransferNotification;
          if (!pendingLearningPlanTransferNotification) {
            return null;
          }

          const isBusy = activeTicketId === ticket.id;

          return (
            <div key={`${ticket.id}-${pendingLearningPlanTransferNotification.transferredAt}`} className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3 py-3 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-emerald-700">Ticket {pendingLearningPlanTransferNotification.ticketId}</div>
                  <div className="mt-1 truncate text-sm font-semibold text-foreground">
                    {pendingLearningPlanTransferNotification.requesterName || getRequesterDisplayName(ticket)}
                  </div>
                  <div className="mt-2">
                    <RequesterRoleBadge
                      role={pendingLearningPlanTransferNotification.requesterRole || ticket.requesterRole}
                      source={ticket.requesterSource}
                      className="border-emerald-200 bg-white/80 text-emerald-700"
                    />
                  </div>
                  <div className="mt-1 text-xs text-emerald-700/80">
                    {pendingLearningPlanTransferNotification.fromTeam} to {pendingLearningPlanTransferNotification.toTeam} • {formatDateTime(pendingLearningPlanTransferNotification.transferredAt)}
                  </div>
                  {pendingLearningPlanTransferNotification.transferredByName ? (
                    <div className="mt-1 text-xs text-emerald-700/80">
                      Transferred by {pendingLearningPlanTransferNotification.transferredByName}
                    </div>
                  ) : null}
                </div>
                <StatusBadge status={ticket.status} label={getDisplayedTicketStatus(ticket)} />
              </div>
              {ticket.inquiryPreview ? (
                <div className="mt-3 rounded-xl border border-emerald-200/80 bg-background px-3 py-2 text-sm leading-6 text-foreground">
                  {ticket.inquiryPreview}
                </div>
              ) : null}
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  className="border-0 bg-emerald-600 text-white hover:bg-emerald-700"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onOpenTicket(ticket.id)}
                >
                  {isBusy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Open Ticket
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onAcknowledgeLearningPlanTransfer(ticket)}
                >
                  Dismiss
                </Button>
              </div>
            </div>
          );
        })}
        {requests.length > 0 ? (
          <div className="px-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Incoming Requests
          </div>
        ) : null}
        {requests.map((ticket) => {
          const pendingTransferRequest = ticket.pendingTransferRequest;
          if (!pendingTransferRequest) {
            return null;
          }

          const isBusy = activeTicketId === ticket.id;

          return (
            <div key={ticket.id} className="rounded-2xl border bg-background px-3 py-3 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-primary">{ticket.id}</div>
                  <div className="mt-1 truncate text-sm font-semibold text-foreground">
                    {getRequesterDisplayName(ticket)}
                  </div>
                  <div className="mt-2">
                    <RequesterRoleBadge role={ticket.requesterRole} source={ticket.requesterSource} className="border-primary/20 bg-primary/5 text-primary" />
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    From {pendingTransferRequest.fromAgentName} • {formatDateTime(pendingTransferRequest.requestedAt)}
                  </div>
                </div>
                <StatusBadge status={ticket.status} label={getDisplayedTicketStatus(ticket)} />
              </div>
              <div className="mt-3 rounded-xl border bg-secondary/30 px-3 py-2 text-sm leading-6 text-foreground">
                {pendingTransferRequest.reason}
              </div>
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  className="border-0 gradient-primary"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onDecision(ticket, "accept")}
                >
                  {isBusy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onDecision(ticket, "reject")}
                >
                  Decline
                </Button>
              </div>
            </div>
          );
        })}
        {escalations.length > 0 ? (
          <div className="px-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Escalation Notices
          </div>
        ) : null}
        {escalations.map((ticket) => {
          const pendingEscalationNotification = ticket.pendingEscalationNotification;
          if (!pendingEscalationNotification) {
            return null;
          }

          const isBusy = activeTicketId === ticket.id;

          return (
            <div key={`${ticket.id}-${pendingEscalationNotification.requestedAt}`} className="rounded-2xl border border-amber-200 bg-amber-50/60 px-3 py-3 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-amber-900">Ticket {pendingEscalationNotification.ticketId}</div>
                  <div className="mt-1 truncate text-sm font-semibold text-foreground">
                    {getRequesterDisplayName(ticket)}
                  </div>
                  <div className="mt-2">
                    <RequesterRoleBadge role={ticket.requesterRole} source={ticket.requesterSource} className="border-amber-300 bg-white/70 text-amber-900" />
                  </div>
                  <div className="mt-1 text-xs text-amber-900/75">
                    From {pendingEscalationNotification.fromAgentName} to {pendingEscalationNotification.toAgentName}
                  </div>
                </div>
                <StatusBadge status={ticket.status} label={getDisplayedTicketStatus(ticket)} />
              </div>
              <div className="mt-3 rounded-xl border border-amber-200 bg-background px-3 py-2 text-sm leading-6 text-foreground">
                {pendingEscalationNotification.note}
              </div>
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onAcknowledgeEscalation(ticket)}
                >
                  {isBusy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Dismiss
                </Button>
              </div>
            </div>
          );
        })}
        {teamsCalls.length > 0 ? (
          <div className="px-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Teams Call Requests
          </div>
        ) : null}
        {teamsCalls.map((ticket) => {
          const pendingTeamsCallNotification = ticket.pendingTeamsCallNotification;
          if (!pendingTeamsCallNotification) {
            return null;
          }

          const isBusy = activeTicketId === ticket.id;

          return (
            <div key={`${ticket.id}-${pendingTeamsCallNotification.requestedAt}`} className="rounded-2xl border border-primary/20 bg-primary/5 px-3 py-3 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-primary">Ticket {pendingTeamsCallNotification.ticketId}</div>
                  <div className="mt-1 truncate text-sm font-semibold text-foreground">
                    {pendingTeamsCallNotification.requesterName || getRequesterDisplayName(ticket)}
                  </div>
                  <div className="mt-2">
                    <RequesterRoleBadge role={pendingTeamsCallNotification.requesterRole || ticket.requesterRole} source={ticket.requesterSource} className="border-primary/20 bg-white/80 text-primary" />
                  </div>
                  <div className="mt-1 text-xs text-primary/75">
                    Direct Teams call requested for {pendingTeamsCallNotification.toAgentName} • {formatDateTime(pendingTeamsCallNotification.requestedAt)}
                  </div>
                </div>
                <StatusBadge status={ticket.status} label={getDisplayedTicketStatus(ticket)} />
              </div>
              <div className="mt-3 rounded-xl border border-primary/15 bg-background px-3 py-2 text-sm leading-6 text-foreground">
                {pendingTeamsCallNotification.note}
              </div>
              {ticket.inquiryPreview ? (
                <div className="mt-2 rounded-xl border bg-secondary/30 px-3 py-2 text-sm leading-6 text-foreground">
                  {ticket.inquiryPreview}
                </div>
              ) : null}
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  className="border-0 gradient-primary"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onOpenTeamsCall(ticket)}
                >
                  {isBusy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Open Documentation
                </Button>
              </div>
            </div>
          );
        })}
        {waitingLiveChats.length > 0 ? (
          <div className="px-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Waiting Live Chats
          </div>
        ) : null}
        {waitingLiveChats.map((ticket) => {
          const isBusy = activeTicketId === ticket.id;
          const canSetAvailable = currentConsoleStatus === "Off";

          return (
            <div key={`${ticket.id}-${ticket.liveChatRequestedAt || ticket.createdAt}`} className="rounded-2xl border border-amber-200 bg-amber-50/60 px-3 py-3 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-amber-900">{ticket.id}</div>
                  <div className="mt-1 truncate text-sm font-semibold text-foreground">
                    {getRequesterDisplayName(ticket)}
                  </div>
                  <div className="mt-2">
                    <RequesterRoleBadge role={ticket.requesterRole} source={ticket.requesterSource} className="border-amber-300 bg-white/70 text-amber-900" />
                  </div>
                  <div className="mt-1 text-xs text-amber-900/75">
                    Live chat requested • {formatDateTime(ticket.liveChatRequestedAt || ticket.createdAt)}
                  </div>
                </div>
                <StatusBadge status={ticket.status} label={getDisplayedTicketStatus(ticket)} />
              </div>
              <div className="mt-3 rounded-xl border border-amber-200 bg-background px-3 py-2 text-sm leading-6 text-foreground">
                A learner is waiting for a live agent, but no admin was available at the time of the request.
              </div>
              {ticket.inquiryPreview ? (
                <div className="mt-2 rounded-xl border bg-secondary/30 px-3 py-2 text-sm leading-6 text-foreground">
                  {ticket.inquiryPreview}
                </div>
              ) : null}
              <div className="mt-3 flex gap-2">
                {canSetAvailable ? (
                  <Button
                    size="sm"
                    disabled={isUpdatingConsoleStatus}
                    onClick={onSetAvailable}
                  >
                    {isUpdatingConsoleStatus ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Set Available
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  variant={canSetAvailable ? "outline" : "default"}
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onOpenTicket(ticket.id)}
                >
                  {isBusy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Open Ticket
                </Button>
              </div>
            </div>
          );
        })}
        {coverageResponses.length > 0 ? (
          <div className="px-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Coverage Tutor Replies
          </div>
        ) : null}
        {coverageResponses.map((ticket) => {
          const latestCoverageTutorResponse = ticket.latestCoverageTutorResponse;
          if (!latestCoverageTutorResponse) {
            return null;
          }

          const isBusy = activeTicketId === ticket.id;
          const wasAccepted = latestCoverageTutorResponse.outcome === "accepted";

          return (
            <div
              key={`${ticket.id}-${latestCoverageTutorResponse.cardId}-${latestCoverageTutorResponse.respondedAt}`}
              className={cn(
                "rounded-2xl border px-3 py-3 shadow-soft",
                wasAccepted
                  ? "border-emerald-200 bg-emerald-50/60"
                  : "border-rose-200 bg-rose-50/60",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className={cn(
                    "font-mono text-xs font-semibold",
                    wasAccepted ? "text-emerald-900" : "text-rose-900",
                  )}>
                    Ticket {latestCoverageTutorResponse.ticketId}
                  </div>
                  <div className="mt-1 truncate text-sm font-semibold text-foreground">
                    {getRequesterDisplayName(ticket)}
                  </div>
                  <div className="mt-2">
                    <RequesterRoleBadge
                      role={ticket.requesterRole}
                      source={ticket.requesterSource}
                      className={cn(
                        wasAccepted
                          ? "border-emerald-300 bg-white/70 text-emerald-900"
                          : "border-rose-300 bg-white/70 text-rose-900",
                      )}
                    />
                  </div>
                  <div className={cn(
                    "mt-1 text-xs",
                    wasAccepted ? "text-emerald-900/75" : "text-rose-900/75",
                  )}>
                    {wasAccepted ? "Accepted" : "Rejected"} by {latestCoverageTutorResponse.tutor} • {formatDateTime(latestCoverageTutorResponse.respondedAt)}
                  </div>
                </div>
                <StatusBadge status={ticket.status} label={getDisplayedTicketStatus(ticket)} />
              </div>
              {latestCoverageTutorResponse.sessionDetails ? (
                <div className="mt-3 rounded-xl border bg-background px-3 py-2 text-sm leading-6 text-foreground">
                  {latestCoverageTutorResponse.sessionDetails}
                </div>
              ) : null}
              {latestCoverageTutorResponse.replyText ? (
                <div className="mt-2 rounded-xl border bg-secondary/30 px-3 py-2 text-sm leading-6 text-foreground">
                  {latestCoverageTutorResponse.replyText}
                </div>
              ) : null}
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onOpenTicket(ticket.id)}
                >
                  {isBusy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Open Ticket
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onAcknowledgeCoverageResponse(ticket)}
                >
                  Dismiss
                </Button>
              </div>
            </div>
          );
        })}
        {escalationUpdates.length > 0 ? (
          <div className="px-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Escalation Updates
          </div>
        ) : null}
        {escalationUpdates.map((ticket) => {
          const latestEscalationClosure = ticket.latestEscalationClosure;
          if (!latestEscalationClosure) {
            return null;
          }

          const isBusy = activeTicketId === ticket.id;

          return (
            <div key={`${ticket.id}-${latestEscalationClosure.closedAt}`} className="rounded-2xl border border-emerald-200 bg-emerald-50/60 px-3 py-3 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-emerald-900">Ticket {latestEscalationClosure.ticketId}</div>
                  <div className="mt-1 truncate text-sm font-semibold text-foreground">
                    {getRequesterDisplayName(ticket)}
                  </div>
                  <div className="mt-2">
                    <RequesterRoleBadge role={ticket.requesterRole} source={ticket.requesterSource} className="border-emerald-300 bg-white/70 text-emerald-900" />
                  </div>
                  <div className="mt-1 text-xs text-emerald-900/75">
                    From {latestEscalationClosure.fromAgentName} to {latestEscalationClosure.toAgentName}
                  </div>
                  <div className="mt-1 text-xs text-emerald-900/75">
                    Closed by {latestEscalationClosure.closedByName} • {formatDateTime(latestEscalationClosure.closedAt)}
                  </div>
                </div>
                <StatusBadge status={ticket.status} label={getDisplayedTicketStatus(ticket)} />
              </div>
              <div className="mt-3 rounded-xl border border-emerald-200 bg-background px-3 py-2 text-sm leading-6 text-foreground">
                {latestEscalationClosure.note}
              </div>
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onAcknowledgeEscalationUpdate(ticket)}
                >
                  {isBusy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Dismiss
                </Button>
              </div>
            </div>
          );
        })}
        {decisionUpdates.length > 0 ? (
          <div className="px-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Transfer Updates
          </div>
        ) : null}
        {decisionUpdates.map((ticket) => {
          const latestTransferDecision = ticket.latestTransferDecision;
          if (!latestTransferDecision) {
            return null;
          }

          const isBusy = activeTicketId === ticket.id;
          const wasAccepted = latestTransferDecision.status === "accepted";

          return (
            <div key={`${ticket.id}-${latestTransferDecision.decidedAt}`} className="rounded-2xl border bg-background px-3 py-3 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-primary">{ticket.id}</div>
                  <div className="mt-1 truncate text-sm font-semibold text-foreground">
                    {getRequesterDisplayName(ticket)}
                  </div>
                  <div className="mt-2">
                    <RequesterRoleBadge role={ticket.requesterRole} source={ticket.requesterSource} className="border-primary/20 bg-primary/5 text-primary" />
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {wasAccepted ? "Accepted" : "Declined"} by {latestTransferDecision.decidedByName} • {formatDateTime(latestTransferDecision.decidedAt)}
                  </div>
                </div>
                <span className={cn(
                  "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
                  wasAccepted
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-100 text-slate-700",
                )}>
                  {wasAccepted ? "Accepted" : "Declined"}
                </span>
              </div>
              <div className={cn(
                "mt-3 rounded-xl border px-3 py-2 text-sm leading-6",
                wasAccepted
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-slate-200 bg-slate-50 text-slate-900",
              )}>
                {wasAccepted
                  ? `Transferred to ${latestTransferDecision.toAgentName}.`
                  : `${latestTransferDecision.decidedByName} declined this transfer request.`}
              </div>
              <div className="mt-2 rounded-xl border bg-secondary/30 px-3 py-2 text-sm leading-6 text-foreground">
                {latestTransferDecision.reason}
              </div>
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={Boolean(activeTicketId)}
                  onClick={() => void onAcknowledgeDecision(ticket)}
                >
                  {isBusy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Dismiss
                </Button>
              </div>
            </div>
          );
        })}
        {notificationLog.length > 0 ? (
          <div className="px-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Recent Log
          </div>
        ) : null}
        {notificationLog.map((item) => (
          <AdminNotificationLogCard
            key={`notification-log-${item.id}`}
            item={item}
            onOpenTicket={onOpenTicket}
            onDismiss={onDismissLogItem}
          />
        ))}
      </div>
    </div>
  );
};

const AdminNotificationLogCard = ({
  item,
  onOpenTicket,
  onDismiss,
}: {
  item: AdminNotificationLogItem;
  onOpenTicket: (ticketId: string) => Promise<void>;
  onDismiss: (item: AdminNotificationLogItem) => Promise<void>;
}) => {
  const tone = getActivityEventTone(item.eventType);
  const detail = getAdminNotificationLogDetail(item);
  const canOpenTicket = Boolean(item.ticketId);
  const isReworkNotification = item.eventType === "resolution_review_returned";

  return (
    <div
      role={canOpenTicket ? "button" : undefined}
      tabIndex={canOpenTicket ? 0 : undefined}
      onClick={canOpenTicket ? () => void onOpenTicket(item.ticketId) : undefined}
      onKeyDown={canOpenTicket ? (event) => {
        if (event.key !== "Enter" && event.key !== " ") {
          return;
        }
        event.preventDefault();
        void onOpenTicket(item.ticketId);
      } : undefined}
      className={cn(
        "rounded-2xl border bg-background px-3 py-3 shadow-soft",
        canOpenTicket && "cursor-pointer transition-colors hover:bg-secondary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className={cn(
            "inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]",
            tone.badgeClassName,
          )}>
            {getActivityEventLabel(item.eventType)}
          </span>
          <div className="mt-2 font-mono text-xs font-semibold text-primary">
            {getDisplayedChatReference(item, true)}
          </div>
          <div className="mt-1 truncate text-sm font-semibold text-foreground">
            {getRequesterDisplayName(item)}
          </div>
          <div className="mt-2">
            <RequesterRoleBadge role={item.requesterRole} source={item.requesterSource} className="border-primary/20 bg-primary/5 text-primary" />
          </div>
          {!isReworkNotification && (
            <div className="mt-2 text-sm font-medium text-foreground">
              {getActivityEventSummary(item)}
            </div>
          )}
          {detail ? (
            <div className="mt-2 whitespace-pre-wrap break-words rounded-xl border bg-secondary/30 px-3 py-2 text-sm leading-6 text-foreground">
              {detail}
            </div>
          ) : null}
          <div className="mt-2 text-xs text-muted-foreground">
            {formatDateTime(item.createdAt)}
          </div>
        </div>
        <StatusBadge status={item.status} label={item.isCurrent && isReworkNotification ? "Needs rework" : getDisplayedTicketStatus(item)} />
      </div>
      <div className="mt-3 flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={(event) => {
            event.stopPropagation();
            void onOpenTicket(item.ticketId);
          }}
        >
          Open Ticket
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={(event) => {
            event.stopPropagation();
            void onDismiss(item);
          }}
        >
          Dismiss
        </Button>
      </div>
    </div>
  );
};

const ConsoleSectionCard = ({
  title,
  description,
  children,
  className,
  headerClassName,
  contentClassName,
  footer,
  resizable = false,
  defaultHeight = 320,
  minHeight = 180,
  resizeHandlePosition = "bottom",
}: {
  title: string;
  description: string;
  children: ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  footer?: ReactNode;
  resizable?: boolean;
  defaultHeight?: number;
  minHeight?: number;
  resizeHandlePosition?: "top" | "bottom";
}) => {
  const { height, startResize } = useVerticalPanelResize({
    enabled: resizable,
    defaultHeight,
    minHeight,
    handlePosition: resizeHandlePosition,
  });

  return (
    <section
      className={cn("flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background/80 shadow-soft", className)}
      style={resizable ? { height: `${height}px` } : undefined}
    >
      {resizable && resizeHandlePosition === "top" ? <VerticalResizeHandle position="top" onMouseDown={startResize} /> : null}
      <div className={cn("border-b px-4 py-4", headerClassName)}>
        <div className="font-semibold">{title}</div>
        <div className="text-xs text-muted-foreground">{description}</div>
      </div>
      <div className={cn("min-h-0 p-4", contentClassName)}>{children}</div>
      {footer}
      {resizable && resizeHandlePosition === "bottom" ? <VerticalResizeHandle position="bottom" onMouseDown={startResize} /> : null}
    </section>
  );
};

const ConsoleChatPanel = ({
  title,
  subtitle,
  statusLabel,
  statusTone,
  messages,
  composerValue,
  onComposerChange,
  composerAttachments = [],
  onAttachmentOpen,
  attachmentInputRef,
  onAttachmentButtonClick,
  onAttachmentInputChange,
  onAttachmentRemove,
  onSend,
  sendDisabled,
  sendLabel,
  placeholder,
  emptyMessage,
  headerMeta,
  icon: Icon,
  className,
  headerClassName,
  resizable = false,
  defaultHeight = 420,
  minHeight = 240,
  resizeHandlePosition = "bottom",
}: {
  title: string;
  subtitle: string;
  statusLabel: string;
  statusTone: "info" | "success" | "warning" | "muted";
  messages: Array<{
    id: string;
    role: "assistant" | "user" | "system";
    title: string;
    text: string;
    createdAt: string;
    attachments?: ChatAttachment[];
  }>;
  composerValue: string;
  onComposerChange: (value: string) => void;
  composerAttachments?: ChatAttachment[];
  onAttachmentOpen?: (attachment: ChatAttachment) => void;
  attachmentInputRef?: RefObject<HTMLInputElement | null>;
  onAttachmentButtonClick?: () => void;
  onAttachmentInputChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  onAttachmentRemove?: (attachmentId: string) => void;
  onSend: () => Promise<void>;
  sendDisabled: boolean;
  sendLabel: string;
  placeholder: string;
  emptyMessage: string;
  headerMeta: string;
  icon: typeof Bot;
  className?: string;
  headerClassName?: string;
  resizable?: boolean;
  defaultHeight?: number;
  minHeight?: number;
  resizeHandlePosition?: "top" | "bottom";
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const shouldStickToBottomRef = useRef(true);
  const attachmentsEnabled = Boolean(attachmentInputRef && onAttachmentButtonClick && onAttachmentInputChange && onAttachmentRemove);
  const composerSendDisabled = sendDisabled || (!composerValue.trim() && composerAttachments.length === 0);
  const { height, startResize } = useVerticalPanelResize({
    enabled: resizable,
    defaultHeight,
    minHeight,
    handlePosition: resizeHandlePosition,
  });

  useEffect(() => {
    shouldStickToBottomRef.current = true;

    if (!scrollRef.current) {
      return;
    }

    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [headerMeta]);

  useEffect(() => {
    if (!scrollRef.current) {
      return;
    }

    if (!shouldStickToBottomRef.current) {
      return;
    }

    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleScroll = () => {
    if (!scrollRef.current) {
      return;
    }

    const distanceFromBottom = scrollRef.current.scrollHeight - scrollRef.current.scrollTop - scrollRef.current.clientHeight;
    shouldStickToBottomRef.current = distanceFromBottom <= 80;
  };

  return (
    <section
      className={cn("flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-soft", className)}
      style={resizable ? { height: `${height}px` } : undefined}
    >
      {resizable && resizeHandlePosition === "top" ? <VerticalResizeHandle position="top" onMouseDown={startResize} /> : null}
      <div className={cn("border-b bg-card px-4 py-3.5", headerClassName)}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{title}</div>
              <div className="truncate text-xs text-muted-foreground">{subtitle}</div>
            </div>
          </div>
          <span className={cn(
            "shrink-0 rounded-full border px-3 py-1 text-xs font-medium",
            statusTone === "success" && "border-emerald-200 bg-emerald-50 text-emerald-700",
            statusTone === "warning" && "border-amber-200 bg-amber-50 text-amber-700",
            statusTone === "muted" && "border-border bg-secondary text-muted-foreground",
            statusTone === "info" && "border-info/20 bg-info/10 text-info",
          )}>
            {statusLabel}
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2 pl-10">
          <div className="truncate text-xs text-muted-foreground">{headerMeta}</div>
        </div>
      </div>

      <div className="min-h-0 flex-1 bg-gradient-to-b from-background to-card">
        <div ref={scrollRef} onScroll={handleScroll} className="h-full space-y-4 overflow-y-auto px-4 py-5">
          {messages.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-background/70 px-4 py-6 text-sm text-muted-foreground">
              {emptyMessage}
            </div>
          ) : (
            messages.map((message) => (
              <ConsoleChatBubble key={message.id} message={message} onAttachmentOpen={onAttachmentOpen} />
            ))
          )}
        </div>
      </div>

      <div className="border-t bg-card p-3 md:p-4">
        {attachmentsEnabled ? (
          <input
            ref={attachmentInputRef}
            type="file"
            multiple
            accept={supportChatAttachmentAccept}
            onChange={onAttachmentInputChange}
            className="sr-only"
          />
        ) : null}
        {attachmentsEnabled && composerAttachments.length > 0 ? (
          <div className="mb-3 flex flex-wrap gap-2">
            {composerAttachments.map((attachment) => (
              <div
                key={attachment.id}
                className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-primary/12 bg-primary/[0.04] px-3 py-1.5 text-xs shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => onAttachmentOpen?.(attachment)}
                  className="truncate font-medium text-foreground underline-offset-4 hover:underline"
                >
                  {attachment.name}
                </button>
                <span className="shrink-0 text-muted-foreground">{formatBytes(attachment.size)}</span>
                <button
                  type="button"
                  onClick={() => onAttachmentRemove(attachment.id)}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition hover:bg-primary/10 hover:text-foreground"
                  aria-label={`Remove ${attachment.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        ) : null}
        <div className="flex items-end gap-2">
          {attachmentsEnabled ? (
            <Button type="button" variant="ghost" size="icon" onClick={onAttachmentButtonClick} disabled={sendDisabled}>
              <Paperclip className="h-4 w-4" />
            </Button>
          ) : null}
          <Input
            value={composerValue}
            onChange={(event) => onComposerChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void onSend();
              }
            }}
            placeholder={placeholder}
            className="h-11"
            disabled={sendDisabled}
          />
          <Button onClick={() => void onSend()} className="h-11 shrink-0" disabled={composerSendDisabled}>
            <SendHorizontal className="mr-2 h-4 w-4" />
            {sendLabel}
          </Button>
        </div>
      </div>
      {resizable && resizeHandlePosition === "bottom" ? <VerticalResizeHandle position="bottom" onMouseDown={startResize} /> : null}
    </section>
  );
};

const ConsoleChatBubble = ({
  message,
  onAttachmentOpen,
}: {
  message: {
    role: "assistant" | "user" | "system";
    title: string;
    text: string;
    createdAt: string;
    attachments?: ChatAttachment[];
  };
  onAttachmentOpen?: (attachment: ChatAttachment) => void;
}) => {
  const isUser = message.role === "user";
  const attachments = Array.isArray(message.attachments) ? message.attachments : [];

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[88%]", isUser ? "items-end" : "items-start")}>
        <div className={cn("mb-1 flex items-center gap-2 text-xs text-muted-foreground", isUser ? "justify-end" : "justify-start")}>
          <span>{message.title}</span>
          <span>{formatDateTime(message.createdAt)}</span>
        </div>
        <div className={cn(
          "rounded-2xl border px-4 py-3 text-sm leading-6 shadow-soft",
          isUser
            ? "border-primary/10 bg-primary text-primary-foreground"
            : "border-border bg-background text-foreground",
        )}>
          <div className="space-y-3">
            {message.text ? <div>{message.text}</div> : null}
            {attachments.length > 0 ? (
              <div className="flex flex-col gap-2">
                {attachments.map((attachment) => (
                  getChatAttachmentOpenUrl(attachment) ? (
                    <button
                      type="button"
                      key={attachment.id}
                      onClick={() => onAttachmentOpen?.(attachment)}
                      className="inline-flex max-w-full items-center gap-2 rounded-xl border border-primary/12 bg-background/90 px-3 py-2 text-xs shadow-sm transition hover:border-primary/25"
                    >
                      <Paperclip className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate font-medium text-foreground">{attachment.name}</span>
                      <span className="shrink-0 text-muted-foreground">{formatBytes(attachment.size)}</span>
                    </button>
                  ) : (
                    <div
                      key={attachment.id}
                      className="inline-flex max-w-full items-center gap-2 rounded-xl border border-border/80 bg-background/80 px-3 py-2 text-xs shadow-sm"
                    >
                      <Paperclip className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate font-medium text-foreground">{attachment.name}</span>
                      <span className="shrink-0 text-muted-foreground">{formatBytes(attachment.size)}</span>
                    </div>
                  )
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

const CoverageCloseTicketButton = ({
  ticketId,
  note,
  onNoteChange,
  onCloseTicket,
  isSaving,
  disabled = false,
  className,
}: {
  ticketId: string;
  note: string;
  onNoteChange: (value: string) => void;
  onCloseTicket: (notification: ClosureNotificationInput) => Promise<boolean>;
  isSaving: boolean;
  disabled?: boolean;
  className?: string;
}) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className={className}
        onClick={() => setIsDialogOpen(true)}
        disabled={disabled || isSaving}
      >
        <X className="h-4 w-4 mr-2" /> Close
      </Button>
      <CloseTicketDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}
        ticketId={ticketId} note={note} onNoteChange={onNoteChange}
        isSaving={isSaving} onConfirm={onCloseTicket} />
    </>
  );
};

const CoverageTicketDetailsPanel = ({
  ticket,
  readOnly,
  isSaving,
  notes,
  onNotesChange,
  draftStatus,
  canAssignActiveTicket,
  draftAgentId,
  onDraftAgentChange,
  selectedDraftAgent,
  assignableTicketAgents,
  isActiveTicketAlreadyAssigned,
  isSlaAutoManaged,
  effectiveDraftSlaStatus,
  onDraftSlaStatusChange,
  slaStatuses,
  canSubmitStatusChange,
  onCancel,
  onCloseTicket,
  onSaveDetails,
}: {
  ticket: TicketDetail;
  readOnly: boolean;
  isSaving: boolean;
  notes: string;
  onNotesChange: (value: string) => void;
  draftStatus: TicketSummary["status"];
  canAssignActiveTicket: boolean;
  draftAgentId: string;
  onDraftAgentChange: (value: string) => void;
  selectedDraftAgent: AdminAgent | null;
  assignableTicketAgents: AdminAgent[];
  isActiveTicketAlreadyAssigned: boolean;
  isSlaAutoManaged: boolean;
  effectiveDraftSlaStatus: TicketSummary["slaStatus"];
  onDraftSlaStatusChange: (value: TicketSummary["slaStatus"]) => void;
  slaStatuses: TicketSummary["slaStatus"][];
  canSubmitStatusChange: boolean;
  onCancel: () => void;
  onCloseTicket: (notification: ClosureNotificationInput) => Promise<boolean>;
  onSaveDetails: () => void;
}) => (
  <div className="space-y-5">
    <div className="grid gap-3 md:grid-cols-3">
      <div>
        <Label className="mb-1.5 block">Status</Label>
        <div className="rounded-xl border bg-secondary/20 px-3 py-2.5 text-sm text-foreground">
          {draftStatus}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Coverage tickets usually close through the tutor workflow. Admins can also close them manually.
        </p>
      </div>
      <div>
        <Label className="mb-1.5 block">Assign Agent</Label>
        {canAssignActiveTicket && !readOnly ? (
          <>
            <Select value={draftAgentId} onValueChange={onDraftAgentChange}>
              <SelectTrigger>
                {selectedDraftAgent ? (
                  <AgentStatusLabel agent={selectedDraftAgent} />
                ) : (
                  <span className="text-sm text-foreground">Select agent</span>
                )}
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {assignableTicketAgents.map((agent) => (
                  <SelectItem key={agent.id} value={String(agent.id)} className="py-2">
                    <AgentStatusLabel agent={agent} />
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-1 text-xs text-muted-foreground">
              Admins and superadmins can assign tickets to staff who receive tickets.
            </p>
          </>
        ) : (
          <>
            <div className="rounded-xl border bg-secondary/20 px-3 py-2.5">
              {selectedDraftAgent ? (
                <AgentStatusLabel agent={selectedDraftAgent} />
              ) : (
                <span className="text-sm text-foreground">Unassigned</span>
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {isActiveTicketAlreadyAssigned
                ? "Only admins and superadmins can reassign this ticket."
                : "Only admins and superadmins can assign or reassign tickets to staff who receive tickets."}
            </p>
          </>
        )}
      </div>
      <div>
        <Label className="mb-1.5 block">{isSlaAutoManaged ? "SLA (Automatic)" : "SLA"}</Label>
        <Select
          value={effectiveDraftSlaStatus}
          onValueChange={(value) => onDraftSlaStatusChange(value as TicketSummary["slaStatus"])}
          disabled={readOnly || isSaving || isSlaAutoManaged}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {slaStatuses.map((status) => (
              <SelectItem key={status} value={status}>{status}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isSlaAutoManaged ? (
          <p className="mt-1 text-xs text-muted-foreground">
            Managed automatically from the current ticket status and age.
          </p>
        ) : null}
      </div>
    </div>

    <div className="grid gap-4 text-sm sm:grid-cols-2">
      <InfoCard label="Requester E-mail" value={ticket.email} />
      {ticket.submittedForLearner ? (
        <InfoCard
          label="Submitted For"
          value={`${ticket.submittedForLearner.fullName || ticket.submittedForLearner.email} (${ticket.submittedForLearner.email})`}
        />
      ) : null}
      {ticket.subject ? (
        <InfoCard label="Subject" value={ticket.subject} />
      ) : null}
      {ticket.aiTeamRequest ? (
        <>
          <InfoCard label="Tech team Person" value={ticket.aiTeamRequest.personName || "-"} />
          <InfoCard label="Tech team E-mail" value={ticket.aiTeamRequest.personEmail || "-"} />
        </>
      ) : null}
      <InfoCard label="Requester Role" value={formatRequesterRoleLabel(ticket.requesterRole)} />
      <InfoCard label="Assigned Team" value={ticket.assignedTeam} />
      <InfoCard label="Category" value={formatCategoryLabel(ticket.category, ticket.technicalSubcategory)} />
      <InfoCard label="Status Reason" value={getDisplayedTicketStatusReason(ticket)} />
      <InfoCard label="Created" value={formatDateTime(ticket.createdAt)} />
      <InfoCard label="Updated" value={formatDateTime(ticket.updatedAt)} />
      <InfoCard label="Priority" value={ticket.priority} />
      <InfoCard label="Evidence Count" value={String(ticket.evidenceCount)} />
    </div>

    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <div className="text-xs text-muted-foreground">
        {readOnly ? "Closed tickets are view-only." : closureEvidenceRequirement}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        {!readOnly ? (
          <>
            <CoverageCloseTicketButton
              ticketId={ticket.id}
              note={notes}
              onNoteChange={onNotesChange}
              onCloseTicket={onCloseTicket}
              isSaving={isSaving}
            />
            <Button onClick={onSaveDetails} className="border-0 gradient-primary" disabled={isSaving || !canSubmitStatusChange}>
              {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Changes
            </Button>
          </>
        ) : null}
      </div>
    </div>
  </div>
);

const CoverageTicketWorkspace = ({
  ticket,
  attachments,
  history,
  draft,
  currentAdmin,
  readOnly,
  isSaving,
  isSavingDetails,
  isArchived,
  isArchiving,
  isDirty,
  notes,
  onNotesChange,
  draftStatus,
  canAssignActiveTicket,
  draftAgentId,
  onDraftAgentChange,
  selectedDraftAgent,
  assignableTicketAgents,
  isActiveTicketAlreadyAssigned,
  isSlaAutoManaged,
  effectiveDraftSlaStatus,
  onDraftSlaStatusChange,
  slaStatuses,
  isStatusChanging,
  canSubmitStatusChange,
  onFieldChange,
  onDraftUpdate,
  onCancel,
  onSave,
  onSaveDetails,
  onCloseTicket,
  onArchiveToggle,
  onSubmitTutorChoiceCard,
  onUploadPresentationFiles,
  onSendTutorFollowUpFiles,
  onRetryTutorRequestEmail,
  onConfirmTutorSession,
}: {
  ticket: TicketDetail;
  attachments: AttachmentItem[];
  history: HistoryItem[];
  draft: AdminDocumentation;
  currentAdmin: AdminSession | null;
  readOnly: boolean;
  isSaving: boolean;
  isSavingDetails: boolean;
  isArchived: boolean;
  isArchiving: boolean;
  isDirty: boolean;
  notes: string;
  onNotesChange: (value: string) => void;
  draftStatus: TicketSummary["status"];
  canAssignActiveTicket: boolean;
  draftAgentId: string;
  onDraftAgentChange: (value: string) => void;
  selectedDraftAgent: AdminAgent | null;
  assignableTicketAgents: AdminAgent[];
  isActiveTicketAlreadyAssigned: boolean;
  isSlaAutoManaged: boolean;
  effectiveDraftSlaStatus: TicketSummary["slaStatus"];
  onDraftSlaStatusChange: (value: TicketSummary["slaStatus"]) => void;
  slaStatuses: TicketSummary["slaStatus"][];
  isStatusChanging: boolean;
  canSubmitStatusChange: boolean;
  onFieldChange: (field: keyof AdminDocumentation, value: string) => void;
  onDraftUpdate: (updater: (draft: AdminDocumentation) => AdminDocumentation) => void;
  onCancel: () => void;
  onSave: () => void;
  onSaveDetails: () => void;
  onCloseTicket: (notification: ClosureNotificationInput) => Promise<boolean>;
  onArchiveToggle: () => void;
  onSubmitTutorChoiceCard: (cardId: string) => void;
  onUploadPresentationFiles: (
    cardId: string,
    files: File[],
    source: CoveragePresentationUploadSource,
    onProgress: (progress: number) => void,
    sessionId?: string,
  ) => Promise<CoverageCardAttachment[]>;
  onSendTutorFollowUpFiles: (cardId: string, presentationFiles: CoverageCardAttachment[]) => Promise<boolean>;
  onRetryTutorRequestEmail: (cardId: string) => void;
  onConfirmTutorSession: (cardId: string) => void;
}) => {
  const [tutorOptions, setTutorOptions] = useState<string[]>([]);
  const [coachOptions, setCoachOptions] = useState<string[]>([]);
  const [sameModuleTutorOptions, setSameModuleTutorOptions] = useState<string[]>([]);
  const [tutorAvailabilityItems, setTutorAvailabilityItems] = useState<CoverageTutorAvailabilityItem[]>([]);
  const [coverageTutorError, setCoverageTutorError] = useState("");
  const [isLoadingTutorOptions, setIsLoadingTutorOptions] = useState(false);
  const [isLoadingCoachOptions, setIsLoadingCoachOptions] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<CoverageCardAttachment | null>(null);
  const [editingTutorEmailCardIds, setEditingTutorEmailCardIds] = useState<Set<string>>(new Set());
  const [loadingTutorEmailCardIds, setLoadingTutorEmailCardIds] = useState<Set<string>>(new Set());
  const [editingCoachEmailCardIds, setEditingCoachEmailCardIds] = useState<Set<string>>(new Set());
  const [loadingCoachEmailCardIds, setLoadingCoachEmailCardIds] = useState<Set<string>>(new Set());
  const [collapsedCoverageCardIds, setCollapsedCoverageCardIds] = useState<Set<string>>(new Set());
  const [expandedSessionDetailsCardIds, setExpandedSessionDetailsCardIds] = useState<Set<string>>(new Set());
  const [pendingFollowUpFilesByCardId, setPendingFollowUpFilesByCardId] = useState<Record<string, CoverageCardAttachment[]>>({});
  const pendingFollowUpFilesRef = useRef<Record<string, CoverageCardAttachment[]>>({});
  const [workspaceTab, setWorkspaceTab] = useState<CoverageWorkspaceTab>("documentation");
  const hasSavedCoverageSnapshot = Boolean(ticket.documentation?.coverageCards?.length || ticket.documentation?.coverageNotes?.trim());
  const previewAttachmentKind = getCoverageAttachmentPreviewKind(previewAttachment);
  const previewAttachmentSource = getCoverageAttachmentSource(previewAttachment);
  const parsedCoverageInquiry = useMemo(
    () => parseCoverageInquiry(draft.inquiry),
    [draft.inquiry],
  );
  const coverageInquiryModule = parsedCoverageInquiry?.module?.trim() || "";
  const coverageInquiryTime = parsedCoverageInquiry?.time?.trim() || "";
  const coverageInquirySessionDates = useMemo(
    () => parsedCoverageInquiry?.sessionDates || [],
    [parsedCoverageInquiry],
  );
  const tutorAvailabilityByKey = new Map(
    tutorAvailabilityItems.map((item) => [normalizeCoverageTutorOptionKey(item.tutor), item]),
  );
  const draftRef = useRef(draft);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    pendingFollowUpFilesRef.current = pendingFollowUpFilesByCardId;
  }, [pendingFollowUpFilesByCardId]);

  useEffect(() => (
    () => {
      Object.values(pendingFollowUpFilesRef.current)
        .flat()
        .forEach(revokeCoverageAttachmentObjectUrl);
    }
  ), []);

  useEffect(() => {
    setWorkspaceTab("documentation");
  }, [ticket.id]);

  useEffect(() => {
    setCollapsedCoverageCardIds(new Set());
    setExpandedSessionDetailsCardIds(new Set());
  }, [ticket.id]);

  useEffect(() => {
    setPendingFollowUpFilesByCardId({});
  }, [ticket.id]);

  useEffect(() => {
    let cancelled = false;
    setIsLoadingTutorOptions(true);
    setIsLoadingCoachOptions(true);
    setCoverageTutorError("");

    const allTutorsRequest = fetchCoverageOptions("tutors");
    const sameModuleTutorsRequest = coverageInquiryModule
      ? fetchCoverageOptions("tutors", { module: coverageInquiryModule })
      : Promise.resolve<string[]>([]);
    const coachOptionsRequest = fetchCoverageOptions("coaches");

    void Promise.all([allTutorsRequest, sameModuleTutorsRequest, coachOptionsRequest])
      .then(([allTutorOptions, sameModuleOptions, allCoachOptions]) => {
        if (cancelled) {
          return;
        }

        setTutorOptions(allTutorOptions);
        setSameModuleTutorOptions(sameModuleOptions);
        setCoachOptions(allCoachOptions);
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }

        setTutorOptions([]);
        setSameModuleTutorOptions([]);
        setCoachOptions([]);
        setCoverageTutorError(error instanceof Error ? error.message : "We could not load the coverage options right now.");
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingTutorOptions(false);
          setIsLoadingCoachOptions(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [coverageInquiryModule, ticket.id]);

  useEffect(() => {
    let cancelled = false;
    const sessionDates = coverageInquirySessionDates;

    if (!coverageInquiryTime || sessionDates.length === 0) {
      setTutorAvailabilityItems([]);
      return () => {
        cancelled = true;
      };
    }

    void fetchCoverageTutorAvailability({
      time: coverageInquiryTime,
      sessionDates,
    })
      .then((items) => {
        if (!cancelled) {
          setTutorAvailabilityItems(items);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTutorAvailabilityItems([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [coverageInquiryTime, coverageInquirySessionDates, ticket.id]);

  const expandCoverageHistoryCards = () => {
    setCollapsedCoverageCardIds(new Set());
  };

  const updateCoverageCard = (cardId: string, updates: Partial<CoverageWorkflowCard>) => {
    const timestamp = new Date().toISOString();
    expandCoverageHistoryCards();
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      coverageCards: currentDraft.coverageCards.map((card) => (
        card.id === cardId
          ? {
              ...card,
              ...updates,
              updatedAt: timestamp,
              ...buildCoverageCardActorFields(currentAdmin, "updated"),
            }
          : card
      )),
    }));
  };

  const addTutorChoiceCard = () => {
    expandCoverageHistoryCards();
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      coverageCards: currentDraft.coverageCards.some(isOpenCoverageTutorChoiceDraft)
        ? currentDraft.coverageCards
        : [...currentDraft.coverageCards, createCoverageTutorChoiceCard(currentDraft.inquiry, currentAdmin)],
    }));
  };

  const addNoteCard = () => {
    expandCoverageHistoryCards();
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      coverageCards: [...currentDraft.coverageCards, createCoverageNoteCard(currentAdmin)],
    }));
  };

  const removeCoverageCard = (cardId: string) => {
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      coverageCards: currentDraft.coverageCards.filter((card) => card.id !== cardId),
    }));
    setEditingTutorEmailCardIds((currentIds) => {
      if (!currentIds.has(cardId)) {
        return currentIds;
      }

      const nextIds = new Set(currentIds);
      nextIds.delete(cardId);
      return nextIds;
    });
    setEditingCoachEmailCardIds((currentIds) => {
      if (!currentIds.has(cardId)) {
        return currentIds;
      }

      const nextIds = new Set(currentIds);
      nextIds.delete(cardId);
      return nextIds;
    });
    setLoadingTutorEmailCardIds((currentIds) => {
      if (!currentIds.has(cardId)) {
        return currentIds;
      }

      const nextIds = new Set(currentIds);
      nextIds.delete(cardId);
      return nextIds;
    });
    setLoadingCoachEmailCardIds((currentIds) => {
      if (!currentIds.has(cardId)) {
        return currentIds;
      }

      const nextIds = new Set(currentIds);
      nextIds.delete(cardId);
      return nextIds;
    });
  };

  const setTutorEmailEditing = (cardId: string, isEditing: boolean) => {
    setEditingTutorEmailCardIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (isEditing) {
        nextIds.add(cardId);
      } else {
        nextIds.delete(cardId);
      }
      return nextIds;
    });
  };

  const setTutorEmailLoading = (cardId: string, isLoading: boolean) => {
    setLoadingTutorEmailCardIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (isLoading) {
        nextIds.add(cardId);
      } else {
        nextIds.delete(cardId);
      }
      return nextIds;
    });
  };

  const setCoachEmailEditing = (cardId: string, isEditing: boolean) => {
    setEditingCoachEmailCardIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (isEditing) {
        nextIds.add(cardId);
      } else {
        nextIds.delete(cardId);
      }
      return nextIds;
    });
  };

  const setCoachEmailLoading = (cardId: string, isLoading: boolean) => {
    setLoadingCoachEmailCardIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (isLoading) {
        nextIds.add(cardId);
      } else {
        nextIds.delete(cardId);
      }
      return nextIds;
    });
  };

  const updateCoveragePresentationFiles = (
    cardId: string,
    updater: (files: CoverageCardAttachment[]) => CoverageCardAttachment[],
  ) => {
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      coverageCards: currentDraft.coverageCards.map((card) => (
        card.id === cardId
          ? {
              ...card,
              presentationFiles: updater(card.presentationFiles),
              updatedAt: new Date().toISOString(),
              ...buildCoverageCardActorFields(currentAdmin, "updated"),
            }
          : card
      )),
    }));
  };

  const updateCoverageSessionFiles = (
    cardId: string,
    updater: (groups: CoverageSessionAttachmentGroup[]) => CoverageSessionAttachmentGroup[],
  ) => {
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      coverageCards: currentDraft.coverageCards.map((card) => (
        card.id === cardId
          ? {
              ...card,
              sessionFiles: updater(buildCoverageSessionFileGroups(currentDraft.inquiry, card.sessionFiles)),
              updatedAt: new Date().toISOString(),
              ...buildCoverageCardActorFields(currentAdmin, "updated"),
            }
          : card
      )),
    }));
  };

  const updateCoverageSessionGroupDetails = (
    cardId: string,
    sessionId: string,
    updates: Partial<Pick<CoverageSessionAttachmentGroup, "date" | "number" | "subject">>,
  ) => {
    const timestamp = new Date().toISOString();
    expandCoverageHistoryCards();
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      coverageCards: currentDraft.coverageCards.map((card) => {
        if (card.id !== cardId) {
          return card;
        }

        const currentGroups = buildCoverageSessionFileGroups(currentDraft.inquiry, card.sessionFiles);
        const nextGroups = currentGroups.map((group) => (
          group.id === sessionId
            ? {
                ...group,
                ...(updates.date !== undefined ? { date: updates.date } : {}),
                ...(updates.number !== undefined ? { number: normalizeCoverageSessionNumberValue(updates.number) } : {}),
                ...(updates.subject !== undefined ? { subject: updates.subject } : {}),
              }
            : group
        ));

        return {
          ...card,
          sessionFiles: nextGroups,
          sessionDetails: buildCoverageTutorSessionDetailsFromGroups(
            currentDraft.inquiry,
            card.sessionDetails,
            filterCoverageSessionGroupsByCardSelection(card, nextGroups),
          ),
          updatedAt: timestamp,
          ...buildCoverageCardActorFields(currentAdmin, "updated"),
        };
      }),
    }));
  };

  const updateCoverageSessionSelection = (
    cardId: string,
    sessionId: string,
    isSelected: boolean,
  ) => {
    const timestamp = new Date().toISOString();
    expandCoverageHistoryCards();
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      coverageCards: currentDraft.coverageCards.map((card) => {
        if (card.id !== cardId) {
          return card;
        }

        const currentGroups = buildCoverageSessionFileGroups(currentDraft.inquiry, card.sessionFiles);
        const currentSelectedIds = getCoverageCardSelectedSessionIds(card, currentGroups);
        const nextSelectedIds = isSelected
          ? Array.from(new Set([...currentSelectedIds, sessionId]))
          : currentSelectedIds.filter((currentSessionId) => currentSessionId !== sessionId);

        if (nextSelectedIds.length === 0) {
          toast.error("Choose at least one session for this tutor request.");
          return card;
        }

        const nextCard = {
          ...card,
          selectedSessionIds: nextSelectedIds,
          updatedAt: timestamp,
          ...buildCoverageCardActorFields(currentAdmin, "updated"),
        };

        return {
          ...nextCard,
          sessionDetails: buildCoverageTutorSessionDetailsFromGroups(
            currentDraft.inquiry,
            card.sessionDetails,
            filterCoverageSessionGroupsByCardSelection(nextCard, currentGroups),
          ),
        };
      }),
    }));
  };

  const updatePendingFollowUpFiles = (
    cardId: string,
    updater: (files: CoverageCardAttachment[]) => CoverageCardAttachment[],
  ) => {
    setPendingFollowUpFilesByCardId((current) => ({
      ...current,
      [cardId]: updater(current[cardId] || []),
    }));
  };

  const applyCoverageUploadProgress = (
    files: CoverageCardAttachment[],
    pendingIds: Set<string>,
    progress: number,
  ) => files.map((file) => (
    pendingIds.has(file.id)
      ? {
          ...file,
          uploadStatus: "uploading" as const,
          uploadProgress: progress,
          uploadError: "",
        }
      : file
  ));

  const applyCoverageUploadSuccess = (
    files: CoverageCardAttachment[],
    pendingFiles: CoverageCardAttachment[],
    uploadedFiles: CoverageCardAttachment[],
  ) => {
    const uploadedFilesByPendingId = new Map(
      pendingFiles.map((pendingFile, index) => [pendingFile.id, uploadedFiles[index]]),
    );

    return files.map((file) => {
      const uploadedFile = uploadedFilesByPendingId.get(file.id);
      if (!uploadedFile) {
        return file;
      }

      return {
        ...uploadedFile,
        id: file.id,
        objectUrl: file.objectUrl,
        uploadStatus: "uploaded" as const,
        uploadProgress: 100,
        uploadError: "",
      };
    });
  };

  const applyCoverageUploadFailure = (
    files: CoverageCardAttachment[],
    pendingIds: Set<string>,
    error: unknown,
  ) => files.map((file) => (
    pendingIds.has(file.id)
      ? {
          ...file,
          uploadStatus: "failed" as const,
          uploadProgress: 0,
          uploadError: error instanceof Error ? error.message : "Upload failed. Remove and try again.",
        }
      : file
  ));

  const handleTutorEmailChange = (cardId: string, tutorEmail: string) => {
    setTutorEmailEditing(cardId, true);
    updateCoverageCard(cardId, { tutorEmail });
  };

  const handleCoachEmailChange = (cardId: string, coachEmail: string) => {
    setCoachEmailEditing(cardId, true);
    updateCoverageCard(cardId, { coachEmail });
  };

  const handleTutorChange = (cardId: string, tutor: string) => {
    expandCoverageHistoryCards();
    updateCoverageCard(cardId, {
      tutor,
      tutorEmail: "",
    });
    setTutorEmailEditing(cardId, false);
    setTutorEmailLoading(cardId, false);

    if (!tutor.trim()) {
      return;
    }

    setTutorEmailLoading(cardId, true);
    void fetchCoverageTutorEmail(tutor)
      .then(async (email) => {
        if (email.trim()) {
          return email;
        }

        return fetchCoverageCoachEmail(tutor).catch(() => "");
      })
      .then((email) => {
        const currentCard = draftRef.current.coverageCards.find((card) => card.id === cardId);
        if (!currentCard || currentCard.tutor !== tutor || currentCard.tutorEmail.trim()) {
          return;
        }

        updateCoverageCard(cardId, { tutorEmail: email });
        setTutorEmailEditing(cardId, !email.trim());
      })
      .catch((error: unknown) => {
        setTutorEmailEditing(cardId, true);
        toast.error(error instanceof Error ? error.message : "We could not load the recipient e-mail right now.");
      })
      .finally(() => {
        setTutorEmailLoading(cardId, false);
      });
  };

  const handleCoachChange = (cardId: string, coach: string) => {
    expandCoverageHistoryCards();
    updateCoverageCard(cardId, {
      coach,
      coachEmail: "",
    });
    setCoachEmailEditing(cardId, false);
    setCoachEmailLoading(cardId, false);

    if (!coach.trim()) {
      return;
    }

    setCoachEmailLoading(cardId, true);
    void fetchCoverageCoachEmail(coach)
      .then((email) => {
        const currentCard = draftRef.current.coverageCards.find((card) => card.id === cardId);
        if (!currentCard || currentCard.coach !== coach || currentCard.coachEmail.trim()) {
          return;
        }

        updateCoverageCard(cardId, { coachEmail: email });
        setCoachEmailEditing(cardId, !email.trim());
      })
      .catch((error: unknown) => {
        setCoachEmailEditing(cardId, true);
        toast.error(error instanceof Error ? error.message : "We could not load the coach e-mail right now.");
      })
      .finally(() => {
        setCoachEmailLoading(cardId, false);
      });
  };

  const handlePresentationFilesAdded = async (cardId: string, event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (files.length === 0) {
      return;
    }

    const oversizedFiles = getOversizedCoveragePresentationFiles(files);
    if (oversizedFiles.length > 0) {
      toast.error(`Each presentation file must be ${formatBytes(coveragePresentationMaxFileBytes)} or smaller.`);
      return;
    }

    const nextFiles = files.map((file) => ({
      ...createPendingCoverageCardAttachment(file),
      uploadStatus: "uploading" as const,
      uploadProgress: 1,
    }));
    const pendingIds = new Set(nextFiles.map((file) => file.id));

    try {
      expandCoverageHistoryCards();
      updateCoveragePresentationFiles(cardId, (currentFiles) => [...currentFiles, ...nextFiles]);

      const uploadedFiles = await onUploadPresentationFiles(
        cardId,
        files,
        "coverage_tutor_request",
        (progress) => updateCoveragePresentationFiles(
          cardId,
          (currentFiles) => applyCoverageUploadProgress(currentFiles, pendingIds, progress),
        ),
      );

      updateCoveragePresentationFiles(
        cardId,
        (currentFiles) => applyCoverageUploadSuccess(currentFiles, nextFiles, uploadedFiles),
      );
      toast.success(`${files.length} presentation file${files.length === 1 ? "" : "s"} uploaded.`);
    } catch (error) {
      updateCoveragePresentationFiles(cardId, (currentFiles) => applyCoverageUploadFailure(currentFiles, pendingIds, error));
      toast.info("Pre-upload could not finish. The file will upload when you submit the request.");
    }
  };

  const removePresentationFile = (cardId: string, fileId: string) => {
    expandCoverageHistoryCards();
    draftRef.current.coverageCards
      .find((card) => card.id === cardId)
      ?.presentationFiles
      .filter((file) => file.id === fileId)
      .forEach(revokeCoverageAttachmentObjectUrl);
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      coverageCards: currentDraft.coverageCards.map((card) => (
        card.id === cardId
          ? {
              ...card,
              presentationFiles: card.presentationFiles.filter((file) => file.id !== fileId),
              updatedAt: new Date().toISOString(),
              ...buildCoverageCardActorFields(currentAdmin, "updated"),
            }
          : card
      )),
    }));
  };

  const handleSessionFilesAdded = async (
    cardId: string,
    sessionId: string,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (files.length === 0) {
      return;
    }

    const oversizedFiles = getOversizedCoveragePresentationFiles(files);
    if (oversizedFiles.length > 0) {
      toast.error(`Each session file must be ${formatBytes(coveragePresentationMaxFileBytes)} or smaller.`);
      return;
    }

    const nextFiles = files.map((file) => ({
      ...createPendingCoverageCardAttachment(file),
      uploadStatus: "uploading" as const,
      uploadProgress: 1,
    }));
    const pendingIds = new Set(nextFiles.map((file) => file.id));
    const updateSessionAttachments = (
      updater: (files: CoverageCardAttachment[]) => CoverageCardAttachment[],
    ) => updateCoverageSessionFiles(cardId, (groups) => groups.map((group) => (
      group.id === sessionId
        ? { ...group, attachments: updater(group.attachments) }
        : group
    )));

    try {
      expandCoverageHistoryCards();
      updateSessionAttachments((currentFiles) => [...currentFiles, ...nextFiles]);

      const uploadedFiles = await onUploadPresentationFiles(
        cardId,
        files,
        "coverage_tutor_request",
        (progress) => updateSessionAttachments(
          (currentFiles) => applyCoverageUploadProgress(currentFiles, pendingIds, progress),
        ),
        sessionId,
      );

      updateSessionAttachments((currentFiles) => applyCoverageUploadSuccess(currentFiles, nextFiles, uploadedFiles));
      toast.success(`${files.length} session file${files.length === 1 ? "" : "s"} uploaded.`);
    } catch (error) {
      updateSessionAttachments((currentFiles) => applyCoverageUploadFailure(currentFiles, pendingIds, error));
      toast.info("Pre-upload could not finish. The session file will upload when you submit the request.");
    }
  };

  const removeSessionFile = (cardId: string, sessionId: string, fileId: string) => {
    expandCoverageHistoryCards();
    const currentCard = draftRef.current.coverageCards.find((card) => card.id === cardId);
    buildCoverageSessionFileGroups(draftRef.current.inquiry, currentCard?.sessionFiles || [])
      .find((group) => group.id === sessionId)
      ?.attachments
      .filter((file) => file.id === fileId)
      .forEach(revokeCoverageAttachmentObjectUrl);

    updateCoverageSessionFiles(cardId, (groups) => groups.map((group) => (
      group.id === sessionId
        ? {
            ...group,
            attachments: group.attachments.filter((file) => file.id !== fileId),
          }
        : group
    )));
  };

  const handleFollowUpFilesAdded = async (cardId: string, event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (files.length === 0) {
      return;
    }

    const oversizedFiles = getOversizedCoveragePresentationFiles(files);
    if (oversizedFiles.length > 0) {
      toast.error(`Each follow-up file must be ${formatBytes(coveragePresentationMaxFileBytes)} or smaller.`);
      return;
    }

    const nextFiles = files.map((file) => ({
      ...createPendingCoverageCardAttachment(file),
      uploadStatus: "uploading" as const,
      uploadProgress: 1,
    }));
    const pendingIds = new Set(nextFiles.map((file) => file.id));

    try {
      updatePendingFollowUpFiles(cardId, (currentFiles) => [...currentFiles, ...nextFiles]);

      const uploadedFiles = await onUploadPresentationFiles(
        cardId,
        files,
        "coverage_tutor_follow_up",
        (progress) => updatePendingFollowUpFiles(
          cardId,
          (currentFiles) => applyCoverageUploadProgress(currentFiles, pendingIds, progress),
        ),
      );

      updatePendingFollowUpFiles(
        cardId,
        (currentFiles) => applyCoverageUploadSuccess(currentFiles, nextFiles, uploadedFiles),
      );
      toast.success(`${files.length} follow-up file${files.length === 1 ? "" : "s"} uploaded.`);
    } catch (error) {
      updatePendingFollowUpFiles(cardId, (currentFiles) => applyCoverageUploadFailure(currentFiles, pendingIds, error));
      toast.info("Pre-upload could not finish. The file will upload when you send the follow-up.");
    }
  };

  const removePendingFollowUpFile = (cardId: string, fileId: string) => {
    setPendingFollowUpFilesByCardId((currentFiles) => {
      const currentCardFiles = currentFiles[cardId] || [];
      currentCardFiles
        .filter((file) => file.id === fileId)
        .forEach(revokeCoverageAttachmentObjectUrl);
      const nextFiles = currentCardFiles.filter((file) => file.id !== fileId);
      if (nextFiles.length === 0) {
        const remainingFiles = { ...currentFiles };
        delete remainingFiles[cardId];
        return remainingFiles;
      }

      return {
        ...currentFiles,
        [cardId]: nextFiles,
      };
    });
  };

  const clearPendingFollowUpFiles = (cardId: string) => {
    setPendingFollowUpFilesByCardId((currentFiles) => {
      if (!(cardId in currentFiles)) {
        return currentFiles;
      }

      (currentFiles[cardId] || []).forEach(revokeCoverageAttachmentObjectUrl);
      const remainingFiles = { ...currentFiles };
      delete remainingFiles[cardId];
      return remainingFiles;
    });
  };

  const renderCoverageTutorFollowUpSection = (
    cardId: string,
    requestStatus: CoverageTutorRequestStatus,
    pendingFollowUpFiles: CoverageCardAttachment[],
  ) => (
    <div className="mt-3 rounded-2xl border border-amber-200/80 bg-amber-50/55 px-4 py-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-700">
            Follow-Up Files
          </div>
          <p className="mt-2 text-sm text-amber-900/80">
            {requestStatus === "accepted"
              ? "The tutor already accepted this request. You can still forward presentation files without reopening the ticket."
              : "The tutor request is already sent. You can forward extra presentation files any time from here."}
          </p>
        </div>
        <input
          id={`coverage-follow-up-${cardId}`}
          type="file"
          multiple
          accept=".pdf,.ppt,.pptx,.odp,.key,image/*"
          disabled={isSaving}
          onChange={(event) => void handleFollowUpFilesAdded(cardId, event)}
          className="sr-only"
        />
        <label
          htmlFor={`coverage-follow-up-${cardId}`}
          className={cn(
            "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-amber-700 shadow-sm transition hover:border-amber-400 hover:bg-amber-50/70",
            isSaving && "cursor-not-allowed opacity-60",
          )}
        >
          <Paperclip className="h-4 w-4" />
          Add Follow-Up Files
        </label>
      </div>
      {pendingFollowUpFiles.length > 0 ? (
        <div className="mt-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-700">
            Ready To Send
          </div>
          <div className="flex min-w-0 flex-wrap gap-2">
            {pendingFollowUpFiles.map((file) => (
              <div
                key={file.id}
                className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-amber-200 bg-white px-3 py-1.5 text-xs shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setPreviewAttachment(file)}
                  className="truncate font-medium text-amber-700 underline-offset-4 hover:underline"
                >
                  {file.name}
                </button>
                <span className="shrink-0 text-muted-foreground">{formatBytes(file.size)}</span>
                {getCoverageAttachmentUploadLabel(file) ? (
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      file.uploadStatus === "failed" && !file.file
                        ? "bg-red-50 text-red-700"
                        : isCoverageAttachmentUploadInProgress(file)
                          ? "bg-amber-100 text-amber-800"
                          : file.uploadStatus === "failed"
                            ? "bg-amber-50 text-amber-700"
                          : "bg-emerald-50 text-emerald-700",
                    )}
                  >
                    {getCoverageAttachmentUploadLabel(file)}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => removePendingFollowUpFile(cardId, file.id)}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition hover:bg-amber-100 hover:text-foreground"
                  aria-label={`Remove ${file.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-3 text-sm text-muted-foreground">
          PDF, PPT, PPTX, ODP, Keynote, or image files up to {formatBytes(coveragePresentationMaxFileBytes)} each
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-amber-200/80 pt-3">
        <div className="text-xs text-amber-900/75">
          Sending follow-up files does not change the tutor request status or SLA.
        </div>
        <Button
          onClick={() => {
            void onSendTutorFollowUpFiles(cardId, pendingFollowUpFiles).then((wasSent) => {
              if (wasSent) {
                clearPendingFollowUpFiles(cardId);
              }
            });
          }}
          disabled={
            isSaving
            || pendingFollowUpFiles.length === 0
            || pendingFollowUpFiles.some(isCoverageAttachmentUploadInProgress)
          }
          className="border-0 bg-amber-500 text-white hover:bg-amber-600"
        >
          {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
          Send Presentation Files
        </Button>
      </div>
    </div>
  );

  const toggleCoverageCardCollapsed = (cardId: string) => {
    setCollapsedCoverageCardIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (nextIds.has(cardId)) {
        nextIds.delete(cardId);
      } else {
        nextIds.add(cardId);
      }
      return nextIds;
    });
  };

  const toggleSessionDetailsExpanded = (cardId: string) => {
    setExpandedSessionDetailsCardIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (nextIds.has(cardId)) {
        nextIds.delete(cardId);
      } else {
        nextIds.add(cardId);
      }
      return nextIds;
    });
  };

  const renderCoverageSessionMeta = (sessionGroup: CoverageSessionAttachmentGroup) => {
    const detailItems = [
      { label: "Date", value: sessionGroup.date },
      { label: "Session number", value: sessionGroup.number },
      { label: "Topic", value: sessionGroup.subject },
    ].filter((item) => item.value.trim());

    if (detailItems.length === 0) {
      return <p className="mt-2 text-xs text-muted-foreground">Session-specific files</p>;
    }

    return (
      <div className="mt-2 space-y-1.5 text-sm leading-6 text-foreground">
        {detailItems.map((item) => (
          <div key={item.label} className="whitespace-normal break-words">
            <span className="font-semibold text-muted-foreground">{item.label}: </span>
            <span className="font-medium">{item.value}</span>
          </div>
        ))}
      </div>
    );
  };

  const renderCoverageTutorEmailDeliveryBadge = (card: CoverageWorkflowCard) => {
    const status = normalizeCoverageTutorEmailDeliveryStatus(card.emailDeliveryStatus);
    if (!card.submittedAt || !status) {
      return null;
    }

    const badgeMeta = {
      pending: {
        label: "Email pending",
        className: "border-amber-200 bg-amber-50 text-amber-800",
      },
      sent: {
        label: "Email sent",
        className: "border-emerald-200 bg-emerald-50 text-emerald-700",
      },
      failed: {
        label: "Email failed",
        className: "border-destructive/20 bg-destructive/10 text-destructive",
      },
    }[status];

    return (
      <div className="flex flex-col items-start gap-1 sm:items-end">
        <span className={cn("inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold", badgeMeta.className)}>
          {badgeMeta.label}
        </span>
        {status === "failed" && card.emailDeliveryError ? (
          <span className="max-w-[260px] text-xs leading-5 text-destructive sm:text-right">
            {card.emailDeliveryError}
          </span>
        ) : card.emailDeliveryUpdatedAt ? (
          <span className="text-xs text-muted-foreground">
            {formatDateTime(card.emailDeliveryUpdatedAt)}
          </span>
        ) : null}
      </div>
    );
  };

  const coverageCardsForDisplay = sortCoverageWorkflowCardsForDisplay(draft.coverageCards);
  const hasOpenTutorChoiceDraft = draft.coverageCards.some(isOpenCoverageTutorChoiceDraft);
  const hasCoverageFollowUpOpportunity = !isArchived && draft.coverageCards.some(canSendCoverageTutorFollowUp);

  return (
    <div className="space-y-4 py-4">
      <Tabs value={workspaceTab} onValueChange={(value) => setWorkspaceTab(value as CoverageWorkspaceTab)} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 rounded-2xl border border-primary/10 bg-white/80 p-1 shadow-soft">
          <TabsTrigger value="documentation" className="h-11 rounded-xl border border-transparent bg-transparent text-sm font-semibold data-[state=active]:border-primary/15 data-[state=active]:bg-primary/[0.08] data-[state=active]:text-primary">
            <FileText className="mr-2 h-4 w-4" /> Documentation
          </TabsTrigger>
          <TabsTrigger value="activity" className="h-11 rounded-xl border border-transparent bg-transparent text-sm font-semibold data-[state=active]:border-primary/15 data-[state=active]:bg-primary/[0.08] data-[state=active]:text-primary">
            <Clock className="mr-2 h-4 w-4" /> History
          </TabsTrigger>
          <TabsTrigger value="details" className="h-11 rounded-xl border border-transparent bg-transparent text-sm font-semibold data-[state=active]:border-primary/15 data-[state=active]:bg-primary/[0.08] data-[state=active]:text-primary">
            <TicketIcon className="mr-2 h-4 w-4" /> Ticket Details
          </TabsTrigger>
        </TabsList>

        <TabsContent value="documentation" className="space-y-5">
          <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.9fr)]">
            <div className="h-full rounded-[30px] border border-primary/12 bg-gradient-to-br from-white via-primary/[0.025] to-violet-50/70 p-5 shadow-[0_22px_45px_rgba(82,54,188,0.08)]">
              <div className="flex h-full flex-col space-y-3">
                <div className="inline-flex items-center rounded-full border border-primary/15 bg-primary/[0.08] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                  Inquiry
                </div>
                {parseCoverageInquiry(draft.inquiry) ? (
                  <CoverageInquirySummary inquiry={draft.inquiry} />
                ) : (
                  <Textarea
                    value={draft.inquiry}
                    onChange={(event) => onFieldChange("inquiry", event.target.value)}
                    readOnly={readOnly || hasSavedCoverageSnapshot}
                    placeholder="Document the learner inquiry..."
                    className="min-h-[220px] rounded-2xl border-primary/12 bg-background"
                  />
                )}
                {!readOnly && hasSavedCoverageSnapshot ? (
                  <p className="text-xs text-muted-foreground">
                    Saved inquiry details are frozen and kept as the original submitted request.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="h-full rounded-[30px] border border-primary/12 bg-gradient-to-br from-white via-violet-50/80 to-primary/[0.06] p-5 shadow-[0_22px_45px_rgba(82,54,188,0.08)]">
              <div className="flex h-full flex-col space-y-3">
                <div className="inline-flex items-center rounded-full border border-primary/15 bg-white/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                  Ticket Note
                </div>
                <Textarea
                  rows={7}
                  placeholder="Add an internal note for the ticket..."
                  value={notes}
                  onChange={(event) => onNotesChange(event.target.value)}
                  readOnly={readOnly}
                  className="min-h-[230px] flex-1 rounded-2xl border-primary/12 bg-white/90 shadow-none xl:min-h-0"
                />
                {isStatusChanging ? (
                  <p className={cn("text-xs", canSubmitStatusChange ? "text-muted-foreground" : "text-destructive")}>
                    {draftStatus === "Closed" ? closureEvidenceRequirement : "A note is required before changing this ticket status."}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    This note belongs to the ticket itself and is visible to support staff only.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-[30px] border border-primary/12 bg-gradient-to-br from-white via-white to-primary/[0.04] p-5 shadow-[0_22px_45px_rgba(82,54,188,0.08)]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center rounded-full border border-primary/15 bg-primary/[0.08] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                  Coverage Cards
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  Track tutor or coach outreach, responses, and follow-up actions in one place.
                </p>
              </div>
              {!readOnly ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="border-0 gradient-primary text-white shadow-[0_16px_30px_rgba(82,54,188,0.22)]"
                    onClick={addTutorChoiceCard}
                    disabled={isSaving || hasOpenTutorChoiceDraft}
                    title={hasOpenTutorChoiceDraft ? "Submit or remove the current recipient card first." : undefined}
                  >
                    Add Tutor / Coach Card
                  </Button>
                  <Button className="border-0 bg-violet-600 text-white shadow-[0_16px_30px_rgba(109,40,217,0.18)] hover:bg-violet-700" onClick={addNoteCard} disabled={isSaving}>
                    Add Note Card
                  </Button>
                </div>
              ) : null}
            </div>

            <div className="mt-5 space-y-3">
          {coverageCardsForDisplay.map((card) => {
            const cardReadOnly = readOnly || card.locked;
            const isTutorEmailEditable = editingTutorEmailCardIds.has(card.id) || !card.tutorEmail.trim();
            const isTutorEmailLoading = loadingTutorEmailCardIds.has(card.id);
            const isCoachEmailEditable = editingCoachEmailCardIds.has(card.id) || !card.coachEmail.trim();
            const isCoachEmailLoading = loadingCoachEmailCardIds.has(card.id);
            const canRemoveCard = !readOnly && !card.locked;
            const canCollapseCard = cardReadOnly;
            const isCardCollapsed = canCollapseCard && collapsedCoverageCardIds.has(card.id);

            if (card.type === "tutor_reply") {
              const canConfirmSession = canConfirmCoverageReplyCard(card);
              const wasAccepted = card.replyOutcome === "accepted";
              const relatedTutorChoiceCard = draft.coverageCards.find((candidate) => (
                candidate.type === "tutor_choice" && candidate.id === card.relatedTutorChoiceCardId
              ));
              const relatedTutorRequestSummary = summarizeCoverageTutorRequestDetails(
                relatedTutorChoiceCard?.sessionDetails || "",
              );
              const replyAccentClassName = wasAccepted
                ? "border-emerald-200/70 bg-emerald-50/50"
                : "border-rose-200/70 bg-rose-50/50";
              const replyTextClassName = wasAccepted ? "text-emerald-900" : "text-rose-900";
              const replyMutedTextClassName = wasAccepted ? "text-emerald-900/70" : "text-rose-900/70";
              const replyBorderClassName = wasAccepted ? "border-emerald-200" : "border-rose-200";
              const replySeparatorClassName = wasAccepted ? "border-emerald-200/80" : "border-rose-200/80";
              const replyStatusLabel = getCoverageReplyOutcomeLabel(card.replyOutcome);
              const responseSummary = card.sessionDetails.trim();
              const requestSummary = relatedTutorChoiceCard?.sessionDetails.trim() || "";
              const hasUpdatedSessionDetails = Boolean(responseSummary && responseSummary !== requestSummary);
              const replyText = card.replyText.trim();
              const tutorEmail = card.tutorEmail.trim();
              const requestTutorEmail = relatedTutorChoiceCard?.tutorEmail.trim().toLowerCase() || "";
              const hasUpdatedTutorEmail = Boolean(tutorEmail && tutorEmail.toLowerCase() !== requestTutorEmail);
              const canSendFollowUpFiles = !isArchived && wasAccepted && Boolean(relatedTutorChoiceCard && canSendCoverageTutorFollowUp(relatedTutorChoiceCard));
              const pendingFollowUpFiles = relatedTutorChoiceCard
                ? pendingFollowUpFilesByCardId[relatedTutorChoiceCard.id] || []
                : [];

              return (
                <div key={card.id} className={cn("rounded-[26px] border px-4 py-3.5 shadow-soft", replyAccentClassName)}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <div className={cn("truncate text-sm font-semibold", replyTextClassName)}>
                        Tutor Response
                      </div>
                      {card.replyOutcome ? (
                        <div className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium", replyBorderClassName, replyMutedTextClassName)}>
                          {replyStatusLabel}
                        </div>
                      ) : null}
                      {card.tutor ? (
                        <div className={cn("truncate text-sm", replyMutedTextClassName)}>
                          {card.tutor}
                        </div>
                      ) : null}
                    </div>
                    <div className={cn("rounded-full border bg-white px-3 py-1 text-xs font-medium", replyBorderClassName, replyMutedTextClassName)}>
                      {buildCoverageCardMetaLabel(card)}
                    </div>
                    {canCollapseCard ? (
                      <button
                        type="button"
                        onClick={() => toggleCoverageCardCollapsed(card.id)}
                        className={cn(
                          "inline-flex h-8 w-8 items-center justify-center rounded-full border bg-white transition",
                          replyBorderClassName,
                          replyMutedTextClassName,
                        )}
                        aria-label={isCardCollapsed ? "Expand tutor response" : "Collapse tutor response"}
                      >
                        <ChevronDown className={cn("h-4 w-4 transition-transform", isCardCollapsed && "-rotate-90")} />
                      </button>
                    ) : null}
                  </div>

                  {!isCardCollapsed ? (
                    <div className="mt-3 space-y-2 text-sm">
                    {hasUpdatedTutorEmail ? (
                      <div className={cn("flex flex-wrap gap-x-2 gap-y-1", replyMutedTextClassName)}>
                        <span className="font-medium">Recipient E-mail:</span>
                        <span className="text-foreground break-all">{tutorEmail}</span>
                      </div>
                    ) : null}
                    <div className={cn("rounded-xl bg-white/80 px-3 py-2", replyMutedTextClassName)}>
                      <div className="font-medium">{wasAccepted ? "Tutor accepted this request." : "Tutor refused this request."}</div>
                      {replyText ? (
                        <div className="mt-1 whitespace-pre-wrap leading-7 text-foreground">
                          {replyText}
                        </div>
                      ) : null}
                    </div>
                    {hasUpdatedSessionDetails ? (
                      <div className={cn("space-y-1", replyMutedTextClassName)}>
                        <div className="font-medium">Updated Session Details:</div>
                        <div className="whitespace-pre-wrap rounded-xl bg-white/80 px-3 py-2 leading-7 text-foreground">
                          {card.sessionDetails}
                        </div>
                        </div>
                      ) : null}
                      {relatedTutorChoiceCard ? (
                        <div className="space-y-2 pt-1">
                          <div className={cn("text-[11px] font-semibold uppercase tracking-[0.14em]", replyMutedTextClassName)}>
                            Original Request
                          </div>
                          <div className="rounded-xl border border-white/70 bg-white/85 px-3 py-3">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foreground">
                                  <span className="font-medium">{relatedTutorChoiceCard.tutor || "Tutor"}</span>
                                  {relatedTutorChoiceCard.tutorEmail ? (
                                    <span className="break-all text-muted-foreground">{relatedTutorChoiceCard.tutorEmail}</span>
                                  ) : null}
                                </div>
                                {relatedTutorChoiceCard.coach ? (
                                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                                    <span className="font-medium text-foreground">{relatedTutorChoiceCard.coach}</span>
                                    {relatedTutorChoiceCard.coachEmail ? (
                                      <span className="break-all">{relatedTutorChoiceCard.coachEmail}</span>
                                    ) : (
                                      <span>Coach e-mail pending</span>
                                    )}
                                  </div>
                                ) : null}
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {relatedTutorRequestSummary.moduleLine ? (
                                    <div className="rounded-full border border-primary/10 bg-white px-3 py-1 text-xs font-medium text-foreground">
                                      {relatedTutorRequestSummary.moduleLine}
                                    </div>
                                  ) : null}
                                  {relatedTutorRequestSummary.sessionCount > 0 ? (
                                    <div className="rounded-full border border-primary/10 bg-white px-3 py-1 text-xs font-medium text-foreground">
                                      {relatedTutorRequestSummary.sessionCount} session{relatedTutorRequestSummary.sessionCount === 1 ? "" : "s"}
                                    </div>
                                  ) : null}
                                </div>
                              </div>
                              {relatedTutorChoiceCard.submittedAt ? (
                                <div className="text-xs text-muted-foreground">
                                  Submitted {formatDateTime(relatedTutorChoiceCard.submittedAt)}
                                </div>
                              ) : null}
                            </div>
                            {relatedTutorRequestSummary.preferredTimeLine ? (
                              <div className="mt-3 rounded-xl border border-primary/10 bg-white px-3 py-2 text-sm text-foreground">
                                {relatedTutorRequestSummary.preferredTimeLine}
                              </div>
                            ) : null}
                            {relatedTutorRequestSummary.sessionLines.length > 0 ? (
                              <div className="mt-3 space-y-2">
                                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                  Requested Sessions
                                </div>
                                <div className="space-y-2">
                                  {relatedTutorRequestSummary.sessionLines.map((line) => (
                                    <div
                                      key={line}
                                      className="rounded-xl border border-primary/10 bg-white px-3 py-2 text-sm text-foreground"
                                    >
                                      {line}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : null}
                            {relatedTutorChoiceCard.presentationFiles.length > 0 ? (
                              <div className="mt-3 flex flex-wrap gap-2">
                                {relatedTutorChoiceCard.presentationFiles.map((file) => (
                                  <button
                                    key={file.id}
                                    type="button"
                                    onClick={() => setPreviewAttachment(file)}
                                    className="inline-flex max-w-full items-center gap-2 rounded-full border bg-white px-3 py-1.5 text-xs shadow-sm"
                                  >
                                    <span className="truncate font-medium text-primary">{file.name}</span>
                                    <span className="shrink-0 text-muted-foreground">{formatBytes(file.size)}</span>
                                  </button>
                                ))}
                              </div>
                            ) : canSendFollowUpFiles ? (
                              <div className="mt-3 rounded-xl border border-dashed border-primary/15 bg-white/70 px-3 py-2 text-sm text-muted-foreground">
                                No presentation files have been shared with this recipient yet.
                              </div>
                            ) : null}
                          </div>
                        </div>
                      ) : null}
                      {canSendFollowUpFiles && relatedTutorChoiceCard ? (
                        renderCoverageTutorFollowUpSection(
                          relatedTutorChoiceCard.id,
                          normalizeCoverageTutorRequestStatus(relatedTutorChoiceCard.requestStatus),
                          pendingFollowUpFiles,
                        )
                      ) : null}
                    </div>
                  ) : null}

                  {wasAccepted && !isCardCollapsed ? (
                    <div className={cn("mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3", replySeparatorClassName)}>
                      <div className={cn("text-xs", wasAccepted ? "text-emerald-900/75" : "text-rose-900/75")}>
                        {card.confirmedAt
                          ? `Confirmed ${formatDateTime(card.confirmedAt)}`
                          : getCoverageReplyCardTimingMessage(card)}
                      </div>
                      {!readOnly ? (
                        <Button
                          onClick={() => void onConfirmTutorSession(card.id)}
                          disabled={isSaving || !canConfirmSession || Boolean(card.confirmedAt)}
                          className="border-0 bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                          Confirm Session
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            }

            if (card.type === "note") {
              return (
                <div key={card.id} className="rounded-[26px] border border-primary/12 bg-gradient-to-br from-violet-50/70 via-white to-primary/[0.05] p-4 shadow-soft">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground">Note</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                        {buildCoverageCardMetaLabel(card)}
                      </div>
                      {canCollapseCard ? (
                        <button
                          type="button"
                          onClick={() => toggleCoverageCardCollapsed(card.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border bg-background text-muted-foreground transition hover:border-primary/30 hover:text-primary"
                          aria-label={isCardCollapsed ? "Expand note card" : "Collapse note card"}
                        >
                          <ChevronDown className={cn("h-4 w-4 transition-transform", isCardCollapsed && "-rotate-90")} />
                        </button>
                      ) : null}
                      {canRemoveCard ? (
                        <button
                          type="button"
                          onClick={() => removeCoverageCard(card.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border bg-background text-muted-foreground transition hover:border-destructive/30 hover:text-destructive"
                          aria-label="Remove note card"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {!isCardCollapsed ? (
                    <div className="mt-3 space-y-2">
                    <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Note</Label>
                    <Textarea
                      value={card.note}
                      onChange={(event) => updateCoverageCard(card.id, { note: event.target.value })}
                      readOnly={cardReadOnly}
                      placeholder="Add a support note, update, or internal reminder..."
                      className="min-h-[120px] rounded-2xl border-primary/12 bg-white/90 shadow-none"
                    />
                    </div>
                  ) : null}
                </div>
              );
            }

            const displayedTutorOptions = buildCoverageTutorOptionsForDisplay(
              tutorOptions,
              sameModuleTutorOptions,
              coachOptions,
              card.tutor,
              tutorAvailabilityByKey,
              tutorAvailabilityItems.length > 0,
            );
            const displayedCoachOptions = Array.from(new Set([...coachOptions, card.coach].map((value) => value.trim()).filter(Boolean)));
            const isLoadingCoverageRecipientOptions = isLoadingTutorOptions || isLoadingCoachOptions;
            const normalizedTutorRequestStatus = normalizeCoverageTutorRequestStatus(card.requestStatus);
            const normalizedEmailDeliveryStatus = normalizeCoverageTutorEmailDeliveryStatus(card.emailDeliveryStatus);
            const tutorChoiceStatusLabel = normalizedTutorRequestStatus === "draft"
              ? ""
              : getCoverageTutorCardStatusLabel(normalizedTutorRequestStatus, normalizedEmailDeliveryStatus);
            const showCompactTutorChoice = cardReadOnly;
            const linkedTutorReplyCard = draft.coverageCards.find((candidate) => (
              candidate.type === "tutor_reply" && candidate.relatedTutorChoiceCardId === card.id
            ));
            const canSendFollowUpFiles = !isArchived && canSendCoverageTutorFollowUp(card);
            const canRetryTutorRequestEmail = !isArchived && canRetryCoverageTutorRequestEmail(card);
            const pendingFollowUpFiles = pendingFollowUpFilesByCardId[card.id] || [];
            const allSessionFileGroups = buildCoverageSessionFileGroups(draft.inquiry, card.sessionFiles);
            const selectedSessionIds = getCoverageCardSelectedSessionIds(card, allSessionFileGroups);
            const selectedSessionIdSet = new Set(selectedSessionIds);
            const selectedSessionFileGroups = filterCoverageSessionGroupsByCardSelection(card, allSessionFileGroups);
            const syncedSessionDetails = buildCoverageTutorSessionDetailsFromGroups(
              draft.inquiry,
              card.sessionDetails,
              selectedSessionFileGroups,
            );
            const compactTutorRequestSummary = summarizeCoverageTutorRequestDetails(syncedSessionDetails);
            const hasSessionFilesUploading = selectedSessionFileGroups.some((group) => (
              group.attachments.some(isCoverageAttachmentUploadInProgress)
            ));
            const hasSessionAttachments = selectedSessionFileGroups.some((group) => group.attachments.length > 0);
            const isSessionDetailsExpanded = expandedSessionDetailsCardIds.has(card.id);

            if (showCompactTutorChoice && linkedTutorReplyCard) {
              return null;
            }

            return (
              <div
                key={card.id}
                className={cn(
                  "rounded-[26px] border p-4 shadow-soft",
                  showCompactTutorChoice
                    ? "border-primary/12 bg-white/95"
                    : "border-primary/15 bg-gradient-to-br from-primary/[0.09] via-white to-violet-50/80",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="text-sm font-semibold text-foreground">
                        {showCompactTutorChoice ? "Coverage Request" : "Coverage Recipient"}
                      </div>
                      {tutorChoiceStatusLabel ? (
                        <div className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                          getCoverageTutorCardStatusBadgeClassName(normalizedTutorRequestStatus, normalizedEmailDeliveryStatus),
                        )}>
                          {tutorChoiceStatusLabel}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                      {buildCoverageCardMetaLabel(card)}
                    </div>
                    {canCollapseCard ? (
                      <button
                        type="button"
                        onClick={() => toggleCoverageCardCollapsed(card.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border bg-background text-muted-foreground transition hover:border-primary/30 hover:text-primary"
                        aria-label={isCardCollapsed ? "Expand tutor choice card" : "Collapse tutor choice card"}
                      >
                        <ChevronDown className={cn("h-4 w-4 transition-transform", isCardCollapsed && "-rotate-90")} />
                      </button>
                    ) : null}
                    {canRemoveCard ? (
                      <button
                        type="button"
                        onClick={() => removeCoverageCard(card.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border bg-background text-muted-foreground transition hover:border-destructive/30 hover:text-destructive"
                        aria-label="Remove tutor choice card"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {showCompactTutorChoice && !isCardCollapsed ? (
                  <>
                    <div className="mt-3 rounded-2xl border border-primary/10 bg-gradient-to-br from-primary/[0.035] via-white to-violet-50/40 px-4 py-3.5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foreground">
                            <span className="font-medium">{card.tutor || "Recipient"}</span>
                            {card.tutorEmail ? (
                              <span className="break-all text-muted-foreground">{card.tutorEmail}</span>
                            ) : null}
                          </div>
                          {card.coach ? (
                            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">{card.coach}</span>
                              {card.coachEmail ? (
                                <span className="break-all">{card.coachEmail}</span>
                              ) : (
                                <span>Coach e-mail pending</span>
                              )}
                            </div>
                          ) : null}
                          <div className="mt-2 flex flex-wrap gap-2">
                            {compactTutorRequestSummary.moduleLine ? (
                              <div className="rounded-full border border-primary/10 bg-white px-3 py-1 text-xs font-medium text-foreground">
                                {compactTutorRequestSummary.moduleLine}
                              </div>
                            ) : null}
                            {compactTutorRequestSummary.sessionCount > 0 ? (
                              <div className="rounded-full border border-primary/10 bg-white px-3 py-1 text-xs font-medium text-foreground">
                                {compactTutorRequestSummary.sessionCount} session{compactTutorRequestSummary.sessionCount === 1 ? "" : "s"}
                              </div>
                            ) : null}
                          </div>
                        </div>
                        {card.submittedAt ? (
                          <div className="flex flex-col items-start gap-2 sm:items-end">
                            <div className="text-xs text-muted-foreground">
                              Submitted {formatDateTime(card.submittedAt)}
                            </div>
                            {renderCoverageTutorEmailDeliveryBadge(card)}
                            {canRetryTutorRequestEmail ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isSaving}
                                onClick={() => onRetryTutorRequestEmail(card.id)}
                                className="h-8 gap-1.5 border-destructive/20 bg-white text-destructive hover:bg-destructive/10 hover:text-destructive"
                              >
                                <RefreshCw className={cn("h-3.5 w-3.5", isSaving && "animate-spin")} />
                                Retry Email
                              </Button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                      {compactTutorRequestSummary.preferredTimeLine ? (
                        <div className="mt-3 rounded-xl border border-primary/10 bg-white/90 px-3 py-2 text-sm text-foreground">
                          {compactTutorRequestSummary.preferredTimeLine}
                        </div>
                      ) : null}
                      {compactTutorRequestSummary.sessionLines.length > 0 ? (
                        <div className="mt-3 space-y-2">
                          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                            Requested Sessions
                          </div>
                          <div className="space-y-2">
                            {compactTutorRequestSummary.sessionLines.map((line) => (
                              <div
                                key={line}
                                className="rounded-xl border border-primary/10 bg-white/85 px-3 py-2 text-sm text-foreground"
                              >
                                {line}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : syncedSessionDetails ? (
                        <div className="mt-3 whitespace-pre-wrap rounded-xl border border-primary/10 bg-white/85 px-3 py-2 text-sm leading-7 text-foreground">
                          {syncedSessionDetails}
                        </div>
                      ) : null}
                      {card.presentationFiles.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {card.presentationFiles.map((file) => (
                            <button
                              key={file.id}
                              type="button"
                              onClick={() => setPreviewAttachment(file)}
                              className="inline-flex max-w-full items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs shadow-sm"
                            >
                              <span className="truncate font-medium text-primary">{file.name}</span>
                              <span className="shrink-0 text-muted-foreground">{formatBytes(file.size)}</span>
                            </button>
                          ))}
                        </div>
                      ) : canSendFollowUpFiles && !hasSessionAttachments ? (
                        <div className="mt-3 rounded-xl border border-dashed border-primary/15 bg-white/70 px-3 py-2 text-sm text-muted-foreground">
                          No presentation files have been shared with this recipient yet.
                        </div>
                      ) : null}
                      {hasSessionAttachments ? (
                        <div className="mt-3 space-y-2">
                          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                            Session Files
                          </div>
                          <div className="grid gap-2 md:grid-cols-2">
                            {selectedSessionFileGroups
                              .filter((sessionGroup) => sessionGroup.attachments.length > 0)
                              .map((sessionGroup, sessionIndex) => (
                                <div
                                  key={sessionGroup.id}
                                  className="rounded-xl border border-primary/10 bg-white/85 px-3 py-2"
                                >
                                  <div className="text-xs font-semibold text-foreground">
                                    {sessionGroup.label || `Session ${sessionIndex + 1}`}
                                  </div>
                                  {renderCoverageSessionMeta(sessionGroup)}
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    {sessionGroup.attachments.map((file) => (
                                      <button
                                        key={file.id}
                                        type="button"
                                        onClick={() => setPreviewAttachment(file)}
                                        className="inline-flex max-w-full items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs shadow-sm"
                                      >
                                        <span className="truncate font-medium text-primary">{file.name}</span>
                                        <span className="shrink-0 text-muted-foreground">{formatBytes(file.size)}</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                    {canSendFollowUpFiles ? (
                      renderCoverageTutorFollowUpSection(card.id, normalizedTutorRequestStatus, pendingFollowUpFiles)
                    ) : null}
                  </>
                ) : showCompactTutorChoice ? null : (
                  <>
                    <div className="mt-3 grid gap-3">
                      <div className="grid gap-3 md:grid-cols-2 md:items-start">
                        <div className="space-y-2">
                          <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Tutor / Coach</Label>
                          <Select
                            value={card.tutor}
                            onValueChange={(value) => handleTutorChange(card.id, value)}
                            disabled={isLoadingCoverageRecipientOptions || isSaving}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder={isLoadingCoverageRecipientOptions ? "Loading recipients..." : "Choose tutor or coach"} />
                            </SelectTrigger>
                            <SelectContent>
                              {displayedTutorOptions.length === 0 ? (
                                <div className="px-3 py-2 text-sm text-muted-foreground">
                                  {isLoadingCoverageRecipientOptions ? "Loading recipients..." : "No tutors or coaches available."}
                                </div>
                              ) : (
                                displayedTutorOptions.map((option) => (
                                  <SelectItem key={option.name} value={option.name} className="py-2 pr-3">
                                    <div className="grid w-[calc(var(--radix-select-trigger-width)-2.75rem)] grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                                      <span className="truncate">{option.name}</span>
                                      <span className="flex shrink-0 flex-wrap justify-end gap-1">
                                        {option.isSameModule ? (
                                          <span className="rounded-full border border-primary/15 bg-primary/[0.08] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">
                                            Same module
                                          </span>
                                        ) : null}
                                        {option.availability ? (
                                          <span
                                            className={cn(
                                              "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                                              getCoverageTutorAvailabilityBadgeClassName(option.availability.status),
                                            )}
                                            title={option.availability.summary}
                                          >
                                            {option.availability.label}
                                          </span>
                                        ) : null}
                                        {option.isCoach ? (
                                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
                                            Coach
                                          </span>
                                        ) : null}
                                      </span>
                                    </div>
                                  </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Recipient E-mail</Label>
                          <div className="relative">
                            <Input
                              type="email"
                              value={card.tutorEmail}
                              onChange={(event) => handleTutorEmailChange(card.id, event.target.value)}
                              readOnly={!isTutorEmailEditable}
                              placeholder={card.tutor ? "Enter recipient e-mail" : "Choose tutor or coach first"}
                              className={cn(
                                "bg-background",
                                card.tutorEmail.trim() && "pr-16",
                                !card.tutorEmail.trim() && "border-amber-300",
                              )}
                            />
                            {card.tutorEmail.trim() ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setTutorEmailEditing(card.id, !isTutorEmailEditable)}
                                className="absolute right-2 top-1/2 h-7 -translate-y-1/2 px-2 text-[11px]"
                              >
                                {isTutorEmailEditable ? "Done" : "Edit"}
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {card.tutor
                          ? isTutorEmailLoading
                            ? "Loading recipient e-mail..."
                            : card.tutorEmail.trim()
                            ? isTutorEmailEditable
                              ? "Edit if the recipient e-mail needs a correction."
                              : "Loaded from Tutors_Modules or Aptem owner data."
                            : "No e-mail was found in Tutors_Modules or Aptem owner data. Please enter it manually."
                          : "Choose a tutor or coach to load the e-mail automatically."}
                      </p>
                      <div className="grid gap-3 md:grid-cols-2 md:items-start">
                        <div className="space-y-2">
                          <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Coach</Label>
                          <Select
                            value={card.coach}
                            onValueChange={(value) => handleCoachChange(card.id, value === coverageCoachUnsetSelectValue ? "" : value)}
                            disabled={isLoadingCoachOptions || isSaving}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder={isLoadingCoachOptions ? "Loading coaches..." : "Choose coach (optional)"} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={coverageCoachUnsetSelectValue} className="py-2 pr-3">
                                No coach
                              </SelectItem>
                              {displayedCoachOptions.length === 0 ? (
                                <div className="px-3 py-2 text-sm text-muted-foreground">
                                  {isLoadingCoachOptions ? "Loading coaches..." : "No coaches available yet."}
                                </div>
                              ) : (
                                displayedCoachOptions.map((coachName) => (
                                  <SelectItem key={coachName} value={coachName} className="py-2 pr-3">
                                    {coachName}
                                  </SelectItem>
                                ))
                              )}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Coach E-mail</Label>
                          <div className="relative">
                            <Input
                              type="email"
                              value={card.coachEmail}
                              onChange={(event) => handleCoachEmailChange(card.id, event.target.value)}
                              readOnly={!isCoachEmailEditable}
                              placeholder={card.coach ? "Enter coach e-mail" : "Choose coach first"}
                              className={cn(
                                "bg-background",
                                card.coachEmail.trim() && "pr-16",
                                card.coach && !card.coachEmail.trim() && "border-amber-300",
                              )}
                            />
                            {card.coachEmail.trim() ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setCoachEmailEditing(card.id, !isCoachEmailEditable)}
                                className="absolute right-2 top-1/2 h-7 -translate-y-1/2 px-2 text-[11px]"
                              >
                                {isCoachEmailEditable ? "Done" : "Edit"}
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {card.coach
                          ? isCoachEmailLoading
                            ? "Loading coach e-mail..."
                            : card.coachEmail.trim()
                              ? isCoachEmailEditable
                                ? "Edit if the coach e-mail needs a correction."
                                : "Loaded from Aptem owner data."
                              : "No e-mail was found in Aptem owner data. Please enter it manually."
                          : "Coach is optional. Choose one to load the e-mail automatically."}
                      </p>
                    </div>

                    <div className="mt-3 grid gap-3 lg:grid-cols-2">
                      <div className="order-1 space-y-2 lg:col-span-2">
                        <div className="rounded-2xl border border-primary/10 bg-white/90 p-3 shadow-sm">
                          <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                            <div className="min-w-0">
                              <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                Session Summary
                              </Label>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {compactTutorRequestSummary.moduleLine ? (
                                  <span className="rounded-full border border-primary/10 bg-primary/[0.05] px-3 py-1 text-xs font-semibold text-primary">
                                    {compactTutorRequestSummary.moduleLine}
                                  </span>
                                ) : null}
                                {compactTutorRequestSummary.preferredTimeLine ? (
                                  <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                                    {compactTutorRequestSummary.preferredTimeLine}
                                  </span>
                                ) : null}
                                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
                                  {selectedSessionFileGroups.length || compactTutorRequestSummary.sessionCount || 0} session
                                  {(selectedSessionFileGroups.length || compactTutorRequestSummary.sessionCount) === 1 ? "" : "s"}
                                </span>
                              </div>
                              <p className="mt-2 text-xs text-muted-foreground">
                                Update Date, Session number, or Topic in the session cards below. Raw details stay in sync automatically.
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => toggleSessionDetailsExpanded(card.id)}
                              className="shrink-0 rounded-xl"
                            >
                              {isSessionDetailsExpanded ? "Hide raw details" : "Show raw details"}
                              <ChevronDown className={cn("ml-2 h-4 w-4 transition-transform", isSessionDetailsExpanded && "rotate-180")} />
                            </Button>
                          </div>

                          {isSessionDetailsExpanded ? (
                            <div className="mt-3 border-t border-primary/10 pt-3">
                              <Textarea
                                value={syncedSessionDetails}
                                readOnly
                                placeholder="Add the session details the tutor should review..."
                                className="min-h-[110px] resize-none bg-background font-mono text-xs leading-5"
                              />
                              <p className="mt-2 text-xs text-muted-foreground">
                                This text is generated from Sessions to Cover and will be sent to the tutor.
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="order-3 space-y-2 lg:col-span-2">
                        <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">General Presentation Upload</Label>
                        <div className="rounded-2xl border border-primary/12 bg-gradient-to-br from-white via-primary/[0.02] to-violet-50/40 p-3 shadow-sm">
                          <input
                            id={`coverage-presentation-${card.id}`}
                            type="file"
                            multiple
                            accept=".pdf,.ppt,.pptx,.odp,.key,image/*"
                            disabled={isSaving}
                            onChange={(event) => void handlePresentationFilesAdded(card.id, event)}
                            className="sr-only"
                          />
                          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                            <label
                              htmlFor={`coverage-presentation-${card.id}`}
                              className={cn(
                                "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-primary/15 bg-white px-4 py-2.5 text-sm font-semibold text-primary shadow-sm transition hover:border-primary/30 hover:bg-primary/[0.04]",
                                isSaving && "cursor-not-allowed opacity-60",
                              )}
                            >
                              <Paperclip className="h-4 w-4" />
                              {card.presentationFiles.length > 0 ? "Add More Files" : "Attach General Files"}
                            </label>
                            <div className="text-sm text-muted-foreground xl:text-right">
                              {card.presentationFiles.length > 0
                                ? `${card.presentationFiles.length} file${card.presentationFiles.length === 1 ? "" : "s"} selected`
                                : "Shared across selected sessions"}
                            </div>
                          </div>
                          {card.presentationFiles.length > 0 ? (
                            <div className="mt-3 flex min-w-0 flex-wrap gap-2">
                              {card.presentationFiles.map((file) => (
                                <div
                                  key={file.id}
                                  className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-primary/10 bg-white px-3 py-1.5 text-xs shadow-sm"
                                >
                                  <button
                                    type="button"
                                    onClick={() => setPreviewAttachment(file)}
                                    className="truncate font-medium text-primary underline-offset-4 hover:underline"
                                  >
                                    {file.name}
                                  </button>
                                  <span className="shrink-0 text-muted-foreground">{formatBytes(file.size)}</span>
                                  {getCoverageAttachmentUploadLabel(file) ? (
                                    <span
                                      className={cn(
                                        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                        file.uploadStatus === "failed" && !file.file
                                          ? "bg-red-50 text-red-700"
                                          : isCoverageAttachmentUploadInProgress(file)
                                            ? "bg-primary/10 text-primary"
                                            : file.uploadStatus === "failed"
                                              ? "bg-amber-50 text-amber-700"
                                            : "bg-emerald-50 text-emerald-700",
                                      )}
                                    >
                                      {getCoverageAttachmentUploadLabel(file)}
                                    </span>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={() => removePresentationFile(card.id, file.id)}
                                    className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                                    aria-label={`Remove ${file.name}`}
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : null}
                          <p className="mt-3 text-xs text-muted-foreground">
                            Use this only when the same file applies to every selected session.
                          </p>
                        </div>
                      </div>

                      {allSessionFileGroups.length > 0 ? (
                        <div className="order-2 space-y-2 lg:col-span-2">
                          <div className="flex flex-wrap items-end justify-between gap-2">
                            <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Sessions to Cover</Label>
                            <span className="text-xs text-muted-foreground">Attach files only to the sessions that need specific coverage.</span>
                          </div>
                          <div className="grid gap-3 xl:grid-cols-2">
                            {allSessionFileGroups.map((sessionGroup, sessionIndex) => {
                              const inputId = `coverage-session-${card.id}-${sessionGroup.id}`;
                              const checkboxId = `coverage-session-selected-${card.id}-${sessionGroup.id}`;
                              const isSessionSelected = selectedSessionIdSet.has(sessionGroup.id);

                              return (
                                <div
                                  key={sessionGroup.id}
                                  className={cn(
                                    "rounded-2xl border p-3 shadow-sm transition",
                                    isSessionSelected
                                      ? "border-primary/10 bg-white/90"
                                      : "border-slate-200 bg-slate-50/70 opacity-75",
                                  )}
                                >
                                  <input
                                    id={inputId}
                                    type="file"
                                    multiple
                                    accept=".pdf,.ppt,.pptx,.odp,.key,image/*"
                                    disabled={isSaving || !isSessionSelected}
                                    onChange={(event) => void handleSessionFilesAdded(card.id, sessionGroup.id, event)}
                                    className="sr-only"
                                  />
                                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0 space-y-2">
                                      <div className="flex items-start gap-2">
                                        <Checkbox
                                          id={checkboxId}
                                          checked={isSessionSelected}
                                          disabled={isSaving}
                                          onCheckedChange={(checked) => updateCoverageSessionSelection(
                                            card.id,
                                            sessionGroup.id,
                                            checked === true,
                                          )}
                                          className="mt-0.5"
                                        />
                                        <label htmlFor={checkboxId} className="cursor-pointer text-sm font-semibold text-foreground">
                                          {sessionGroup.label || `Session ${sessionIndex + 1}`}
                                        </label>
                                      </div>
                                      {!isSessionSelected ? (
                                        <p className="text-xs text-muted-foreground">
                                          This session will stay available for another tutor card.
                                        </p>
                                      ) : null}
                                    </div>
                                    <label
                                      htmlFor={inputId}
                                      className={cn(
                                        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-primary/15 bg-primary/[0.04] px-3 py-2 text-xs font-semibold text-primary transition hover:border-primary/30 hover:bg-primary/[0.08]",
                                        (isSaving || !isSessionSelected) && "cursor-not-allowed opacity-60",
                                      )}
                                    >
                                      <Paperclip className="h-3.5 w-3.5" />
                                      {sessionGroup.attachments.length > 0 ? "Add Files" : "Attach Files"}
                                    </label>
                                  </div>
                                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                                    <div className="space-y-1.5">
                                      <Label className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                        Date
                                      </Label>
                                      <Input
                                        value={sessionGroup.date}
                                        onChange={(event) => updateCoverageSessionGroupDetails(card.id, sessionGroup.id, { date: event.target.value })}
                                        disabled={isSaving || !isSessionSelected}
                                        placeholder="Monday 10 Apr 2028"
                                        className="h-10 bg-white/95 text-sm"
                                      />
                                    </div>
                                    <div className="space-y-1.5 md:max-w-[220px]">
                                      <Label className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                        Session number
                                      </Label>
                                      <Input
                                        value={sessionGroup.number}
                                        onChange={(event) => updateCoverageSessionGroupDetails(card.id, sessionGroup.id, { number: event.target.value })}
                                        disabled={isSaving || !isSessionSelected}
                                        placeholder="5"
                                        className="h-10 bg-white/95 text-sm"
                                      />
                                    </div>
                                    <div className="space-y-1.5 md:col-span-2">
                                      <Label className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                        Topic
                                      </Label>
                                      <Textarea
                                        value={sessionGroup.subject}
                                        onChange={(event) => updateCoverageSessionGroupDetails(card.id, sessionGroup.id, { subject: event.target.value })}
                                        disabled={isSaving || !isSessionSelected}
                                        placeholder="Session topic or notes for this covered session"
                                        className="min-h-[72px] resize-y bg-white/95 text-sm leading-6"
                                      />
                                    </div>
                                  </div>
                                  {sessionGroup.attachments.length > 0 ? (
                                    <div className="mt-3 flex min-w-0 flex-wrap gap-2">
                                      {sessionGroup.attachments.map((file) => (
                                        <div
                                          key={file.id}
                                          className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-primary/10 bg-slate-50 px-3 py-1.5 text-xs"
                                        >
                                          <button
                                            type="button"
                                            onClick={() => setPreviewAttachment(file)}
                                            className="truncate font-medium text-primary underline-offset-4 hover:underline"
                                          >
                                            {file.name}
                                          </button>
                                          <span className="shrink-0 text-muted-foreground">{formatBytes(file.size)}</span>
                                          {getCoverageSessionAttachmentUploadLabel(file) ? (
                                            <span
                                              className={cn(
                                                "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                                file.uploadStatus === "failed" && !file.file
                                                  ? "bg-red-50 text-red-700"
                                                  : isCoverageAttachmentUploadInProgress(file)
                                                    ? "bg-primary/10 text-primary"
                                                    : file.uploadStatus === "failed"
                                                      ? "bg-amber-50 text-amber-700"
                                                    : "bg-emerald-50 text-emerald-700",
                                              )}
                                            >
                                              {getCoverageSessionAttachmentUploadLabel(file)}
                                            </span>
                                          ) : null}
                                          <button
                                            type="button"
                                            onClick={() => removeSessionFile(card.id, sessionGroup.id, file.id)}
                                            disabled={isSaving || !isSessionSelected}
                                            className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                                            aria-label={`Remove ${file.name}`}
                                          >
                                            <X className="h-3 w-3" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="mt-3 text-xs text-muted-foreground">No files attached to this session yet.</p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                      <div className="text-xs text-muted-foreground">
                        {card.submittedAt
                          ? `Submitted ${formatDateTime(card.submittedAt)}`
                          : "Editable until submitted"}
                      </div>
                      <Button
                        onClick={() => void onSubmitTutorChoiceCard(card.id)}
                        disabled={
                          isSaving
                          || isLoadingTutorOptions
                          || isLoadingCoachOptions
                          || isTutorEmailLoading
                          || isCoachEmailLoading
                          || card.presentationFiles.some(isCoverageAttachmentUploadInProgress)
                          || hasSessionFilesUploading
                        }
                        className="border-0 gradient-primary"
                      >
                        {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Submit Request
                      </Button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {coverageTutorError ? (
          <p className="mt-3 text-sm text-destructive">{coverageTutorError}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <div className="text-xs text-muted-foreground">
          {isArchived
            ? "Archived coverage tickets are view-only until restored."
            : readOnly
              ? hasCoverageFollowUpOpportunity
                ? "Closed tickets are view-only, but you can still send presentation files for accepted tutor requests."
                : "Closed tickets are view-only."
              : closureEvidenceRequirement}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            className={getArchiveActionButtonClassName(isArchived)}
            onClick={onArchiveToggle}
            disabled={isSaving || isSavingDetails || isArchiving}
          >
            {isArchiving ? (
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
            ) : isArchived ? (
              <RefreshCw className="mr-2 h-4 w-4" />
            ) : (
              <Archive className="mr-2 h-4 w-4" />
            )}
            {isArchived ? "Restore Ticket" : "Archive Ticket"}
          </Button>
          {!readOnly ? (
            <>
              <CoverageCloseTicketButton
                ticketId={ticket.id}
                note={notes}
                onNoteChange={onNotesChange}
                onCloseTicket={onCloseTicket}
                isSaving={isSaving}
              />
              <Button onClick={onSave} className="border-0 gradient-primary" disabled={!isDirty || isSaving}>
                {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Ticket
              </Button>
            </>
          ) : null}
        </div>
      </div>
        </TabsContent>

        <TabsContent value="activity">
          <TicketHistory history={history} />
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          <CoverageTicketDetailsPanel
            ticket={ticket}
            readOnly={readOnly}
            isSaving={isSavingDetails}
            notes={notes}
            onNotesChange={onNotesChange}
            draftStatus={draftStatus}
            canAssignActiveTicket={canAssignActiveTicket}
            draftAgentId={draftAgentId}
            onDraftAgentChange={onDraftAgentChange}
            selectedDraftAgent={selectedDraftAgent}
            assignableTicketAgents={assignableTicketAgents}
            isActiveTicketAlreadyAssigned={isActiveTicketAlreadyAssigned}
            isSlaAutoManaged={isSlaAutoManaged}
            effectiveDraftSlaStatus={effectiveDraftSlaStatus}
            onDraftSlaStatusChange={onDraftSlaStatusChange}
            slaStatuses={slaStatuses}
            canSubmitStatusChange={canSubmitStatusChange}
            onCancel={onCancel}
            onCloseTicket={onCloseTicket}
            onSaveDetails={onSaveDetails}
          />
          <TicketEvidenceList title="Progress evidence"
            files={getProgressEvidenceAttachments(attachments)} />
          <TicketEvidenceList title="Closure evidence" files={getClosureEvidenceAttachments(attachments)} />
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(previewAttachment)} onOpenChange={(open) => !open && setPreviewAttachment(null)}>
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-hidden">
          <DialogHeader>
            <DialogTitle className="truncate pr-8">{previewAttachment?.name || "Attachment Preview"}</DialogTitle>
            <DialogDescription>
              {previewAttachment?.mimeType || "Attachment"} {previewAttachment ? `- ${formatBytes(previewAttachment.size)}` : ""}
            </DialogDescription>
          </DialogHeader>

          {previewAttachment ? (
            previewAttachmentKind === "image" ? (
              <AttachmentImagePreview
                src={previewAttachmentSource}
                alt={previewAttachment.name}
              />
            ) : previewAttachmentKind === "pdf" ? (
              <div className="overflow-hidden rounded-2xl border bg-secondary/10">
                <iframe
                  src={previewAttachmentSource}
                  title={previewAttachment.name}
                  className="h-[70vh] w-full border-0"
                />
              </div>
            ) : (
              <div className="rounded-2xl border bg-secondary/10 p-5">
                <div className="text-sm text-foreground">
                  Preview is not available for this file type yet.
                </div>
                <div className="mt-2 text-xs text-muted-foreground">
                  You can still download the file from here if needed.
                </div>
                <div className="mt-4">
                  <a
                    href={previewAttachmentSource}
                    download={previewAttachment.name}
                    className="inline-flex items-center rounded-full border px-4 py-2 text-sm font-medium text-primary transition hover:bg-secondary/40"
                  >
                    Download File
                  </a>
                </div>
              </div>
            )
          ) : null}
        </DialogContent>
      </Dialog>

    </div>
  );
};

const DocumentationWorkflowPanel = ({
  ticket,
  draft,
  step,
  ticketStatus,
  statusReason,
  issuesAddressed,
  statusReasonOptions,
  isSaving,
  isDirty,
  readOnly,
  attachments,
  sessionRequests,
  onFieldChange,
  onImagesAdded,
  onRemoveImage,
  onTicketStatusChange,
  onStatusReasonChange,
  escalationTargetAgents,
  escalationAgentId,
  escalationNote,
  escalationAssigneeLabel,
  selectedEscalationAgent,
  onEscalationAgentChange,
  onEscalationNoteChange,
  onIssuesAddressedChange,
  onBack,
  onNext,
  onSaveOnly,
  onSubmit,
  canMoveForward,
}: {
  ticket?: TicketDetail;
  draft: AdminDocumentation;
  step: number;
  ticketStatus: DocumentationWorkflowStatus | "";
  statusReason: string;
  issuesAddressed: DocumentationIssuesAddressed;
  statusReasonOptions: string[];
  isSaving: boolean;
  isDirty: boolean;
  readOnly: boolean;
  attachments: AttachmentItem[];
  sessionRequests: SessionRequestItem[];
  onFieldChange: (field: keyof AdminDocumentation, value: string) => void;
  onImagesAdded: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
  onRemoveImage: (index: number) => void;
  onTicketStatusChange: (value: DocumentationWorkflowStatus | "") => void;
  onStatusReasonChange: (value: string) => void;
  escalationTargetAgents: AdminAgent[];
  escalationAgentId: string;
  escalationNote: string;
  escalationAssigneeLabel: string;
  selectedEscalationAgent: AdminAgent | null;
  onEscalationAgentChange: (value: string) => void;
  onEscalationNoteChange: (value: string) => void;
  onIssuesAddressedChange: (value: DocumentationIssuesAddressed) => void;
  onBack: () => void;
  onNext: () => void;
  onSaveOnly: () => void;
  onSubmit: () => void;
  canMoveForward: boolean;
}) => {
  const automaticStatusReason = !readOnly ? getAutomaticDocumentationStatusReason(ticketStatus) : "";
  const displayedStatusReason = automaticStatusReason || statusReason;
  const isEscalationWorkflow = displayedStatusReason === "Escalation";
  const shouldRenderReadOnlyCardHistory = Boolean(readOnly && ticket && draft.documentationCards.length > 0);

  return (
    <div className="flex h-full min-h-0 flex-col">
    <div className="mb-4 flex items-center gap-2 border-b pb-3">
      {[1, 2, 3].map((pageNumber) => (
        <div key={pageNumber} className="flex items-center gap-2">
          <div className={cn(
            "flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold",
            pageNumber === step
              ? "border-primary bg-primary text-primary-foreground"
              : pageNumber < step
                ? "border-success bg-success/10 text-success"
                : "border-border text-muted-foreground",
          )}>
            {pageNumber}
          </div>
          {pageNumber < 3 ? <div className="h-px w-8 bg-border" /> : null}
        </div>
      ))}
      <div className="ml-auto text-xs text-muted-foreground">
        Page {step} of 3
      </div>
    </div>

    <div className="min-h-0 flex-1">
      {step === 1 ? (
        readOnly ? (
          shouldRenderReadOnlyCardHistory && ticket ? (
            <div className="h-full overflow-y-auto pr-1">
              <StandardDocumentationWorkspace
                ticket={ticket}
                draft={draft}
                currentAdmin={null}
                attachments={attachments}
                readOnly
                isSaving={isSaving}
                isDirty={false}
                onDraftUpdate={() => undefined}
              />
            </div>
          ) : (
            <DocumentationAccordionReadOnly draft={draft} attachments={attachments} sessionRequests={sessionRequests} />
          )
        ) : (
          <DocumentationAccordionEditor
            draft={draft}
            attachments={attachments}
            sessionRequests={sessionRequests}
            onFieldChange={onFieldChange}
            onImagesAdded={onImagesAdded}
            onRemoveImage={onRemoveImage}
          />
        )
      ) : step === 2 ? (
        <div className="flex h-full min-h-0 flex-col justify-between gap-6">
          <div className="space-y-5 overflow-y-auto pr-1">
            <div className="rounded-2xl border bg-secondary/20 p-4">
              <div className="text-sm font-semibold">Ticket status</div>
              <div className="mt-1 text-xs text-muted-foreground">
                Choose the final ticket status for this documentation workflow.
              </div>
              <div className="mt-3">
                {readOnly ? (
                  <ReadOnlyDocumentationValue value={ticketStatus || "-"} />
                ) : (
                  <Select value={ticketStatus} onValueChange={(value) => onTicketStatusChange(value as DocumentationWorkflowStatus)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select ticket status" />
                    </SelectTrigger>
                    <SelectContent>
                      {documentationWorkflowStatuses.map((statusOption) => (
                        <SelectItem key={statusOption} value={statusOption}>{statusOption}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            <div className="rounded-2xl border bg-secondary/20 p-4">
              <div className="text-sm font-semibold">Status reason</div>
              <div className="mt-1 text-xs text-muted-foreground">
                {automaticStatusReason
                  ? "Closed tickets are saved automatically as Closed via Agent."
                  : "The available reasons change based on the selected ticket status."}
              </div>
              <div className="mt-3">
                {readOnly || automaticStatusReason ? (
                  <ReadOnlyDocumentationValue value={displayedStatusReason || "-"} />
                ) : (
                  <Select value={statusReason} onValueChange={onStatusReasonChange} disabled={!ticketStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder={ticketStatus ? "Select status reason" : "Choose ticket status first"} />
                    </SelectTrigger>
                    <SelectContent>
                      {statusReasonOptions.map((reasonOption) => (
                        <SelectItem key={reasonOption} value={reasonOption}>{reasonOption}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            {isEscalationWorkflow ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                <div className="text-sm font-semibold text-amber-900">Escalate to</div>
                <div className="mt-1 text-xs text-amber-800/80">
                  Choose the admin who should be notified about this chat, then add a short escalation note.
                </div>
                <div className="mt-3">
                  {readOnly ? (
                    <ReadOnlyDocumentationValue value={escalationAssigneeLabel || "-"} />
                  ) : (
                    <Select value={escalationAgentId} onValueChange={onEscalationAgentChange}>
                      <SelectTrigger>
                        {selectedEscalationAgent ? (
                          <AgentStatusLabel agent={selectedEscalationAgent} />
                        ) : (
                          <SelectValue placeholder="Select admin to escalate to" />
                        )}
                      </SelectTrigger>
                      <SelectContent>
                        {escalationTargetAgents.length === 0 ? (
                          <div className="px-3 py-2 text-sm text-muted-foreground">
                            No other admins are available for escalation right now.
                          </div>
                        ) : (
                          escalationTargetAgents.map((agent) => (
                            <SelectItem key={agent.id} value={String(agent.id)} className="py-2">
                              <AgentStatusLabel agent={agent} />
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="mt-4">
                  <Label className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-900/80">
                    Escalation Note
                  </Label>
                  <div className="mt-2">
                    {readOnly ? (
                      <ReadOnlyDocumentationValue value={escalationNote || "-"} />
                    ) : (
                      <Textarea
                        value={escalationNote}
                        onChange={(event) => onEscalationNoteChange(event.target.value)}
                        rows={4}
                        placeholder="Tell the next admin what they need to check in this chat..."
                        className="min-h-[108px] bg-background"
                      />
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex h-full min-h-0 flex-col justify-between gap-6">
          <div className="space-y-5 overflow-y-auto pr-1">
            {isEscalationWorkflow ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
                <div className="text-lg font-semibold text-amber-950">Escalation Notification</div>
                <div className="mt-2 text-sm text-amber-900/80">
                  Send the escalation notice, then choose whether to close this chat now or continue on a new follow-up ticket.
                </div>
                <div className="mt-5 grid gap-3">
                  <div className="rounded-2xl border bg-background px-4 py-4">
                    <div className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Selected Admin</div>
                    <div className="mt-1 font-semibold text-foreground">{escalationAssigneeLabel || "-"}</div>
                  </div>
                  <div className="rounded-2xl border bg-background px-4 py-4">
                    <div className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Chat ID</div>
                    <div className="mt-1 font-mono text-sm font-semibold text-foreground">{draft.chatId || draft.ticketId || "-"}</div>
                  </div>
                  <div className="rounded-2xl border bg-background px-4 py-4">
                    <div className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Escalation Note</div>
                    <div className="mt-1 whitespace-pre-wrap text-sm leading-6 text-foreground">{escalationNote || "-"}</div>
                  </div>
                </div>
                {readOnly ? (
                  <div className="mt-5 rounded-2xl border bg-background px-4 py-4">
                    <div className="font-semibold">{issuesAddressed === "yes" ? "Close Chat" : issuesAddressed === "no" ? "Create New Ticket" : "-"}</div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      {issuesAddressed === "yes"
                        ? "The escalation notice was sent and this chat was closed."
                        : issuesAddressed === "no"
                          ? "The escalation notice was sent and a follow-up ticket continued this chat."
                          : "No escalation outcome was saved for this ticket."}
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onIssuesAddressedChange("yes")}
                      className={cn(
                        "rounded-2xl border px-4 py-4 text-left transition-colors",
                        issuesAddressed === "yes"
                          ? "border-success bg-success/10 text-success"
                          : "border-border bg-background hover:bg-secondary/40",
                      )}
                    >
                      <div className="font-semibold">Close Chat</div>
                      <div className={cn("mt-1 text-sm", issuesAddressed === "yes" ? "text-success/80" : "text-muted-foreground")}>
                        Send the escalation notice and close this live chat so it leaves My Cases and Open.
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onIssuesAddressedChange("no")}
                      className={cn(
                        "rounded-2xl border px-4 py-4 text-left transition-colors",
                        issuesAddressed === "no"
                          ? "border-warning bg-warning/10 text-warning"
                          : "border-border bg-background hover:bg-secondary/40",
                      )}
                    >
                      <div className="font-semibold">Create New Ticket</div>
                      <div className={cn("mt-1 text-sm", issuesAddressed === "no" ? "text-warning/80" : "text-muted-foreground")}>
                        Send the escalation notice and continue this case on a new follow-up ticket.
                      </div>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border bg-secondary/20 p-5">
                <div className="text-lg font-semibold">Were the Learner&apos;s issues addressed?</div>
                <div className="mt-2 text-sm text-muted-foreground">
                  Choose whether this ticket is fully resolved, or whether the same live chat should continue on a new follow-up ticket.
                </div>
                {readOnly ? (
                  <div className="mt-5 rounded-2xl border bg-background px-4 py-4">
                    <div className="font-semibold">{issuesAddressed === "yes" ? "Yes" : issuesAddressed === "no" ? "No" : "-"}</div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      {issuesAddressed === "yes"
                        ? "The learner issues were marked as addressed and the chat was closed."
                        : issuesAddressed === "no"
                          ? "The learner issues were marked as not yet addressed and the same chat continued on a follow-up ticket."
                          : "No workflow outcome was saved for this ticket."}
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onIssuesAddressedChange("yes")}
                      className={cn(
                        "rounded-2xl border px-4 py-4 text-left transition-colors",
                        issuesAddressed === "yes"
                          ? "border-success bg-success/10 text-success"
                          : "border-border bg-background hover:bg-secondary/40",
                      )}
                    >
                      <div className="font-semibold">Yes</div>
                      <div className={cn("mt-1 text-sm", issuesAddressed === "yes" ? "text-success/80" : "text-muted-foreground")}>
                        Save the workflow and close this chat conversation.
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onIssuesAddressedChange("no")}
                      className={cn(
                        "rounded-2xl border px-4 py-4 text-left transition-colors",
                        issuesAddressed === "no"
                          ? "border-warning bg-warning/10 text-warning"
                          : "border-border bg-background hover:bg-secondary/40",
                      )}
                    >
                      <div className="font-semibold">No</div>
                      <div className={cn("mt-1 text-sm", issuesAddressed === "no" ? "text-warning/80" : "text-muted-foreground")}>
                        Save this ticket and continue the same live chat on a new follow-up ticket.
                      </div>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>

    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <div className="text-xs text-muted-foreground">
        {readOnly
          ? "This ticket is closed, so the documentation is shown as saved output only."
          : step === 1
            ? "Page 1 remains the expandable documentation workspace."
            : step === 2
              ? automaticStatusReason
                ? "Closed tickets are tagged automatically as Closed via Agent before you continue."
                : isEscalationWorkflow
                  ? "Choose the admin and add an escalation note before you continue."
                  : "Choose a ticket status and status reason before you continue."
              : isEscalationWorkflow
                ? "Choose whether to close this chat now or continue on a new follow-up ticket after sending the escalation notice."
                : "Pick Yes to close this chat, or No to save this ticket and continue on a new follow-up ticket."}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {readOnly ? (
          <>
            {step > 1 ? (
              <Button variant="outline" onClick={onBack}>
                Back
              </Button>
            ) : null}
            {step < 3 ? (
              <Button onClick={onNext} className="border-0 gradient-primary">
                Next
              </Button>
            ) : null}
          </>
        ) : step === 1 ? (
          <>
            <Button variant="outline" onClick={onSaveOnly} disabled={!isDirty || isSaving}>
              <Save className="mr-2 h-4 w-4" />
              {isSaving ? "Saving..." : "Save Page 1"}
            </Button>
            <Button onClick={onNext} className="border-0 gradient-primary">
              Next
            </Button>
          </>
        ) : step === 2 ? (
          <>
            <Button variant="outline" onClick={onBack}>
              Back
            </Button>
            <Button onClick={onNext} className="border-0 gradient-primary" disabled={!canMoveForward}>
              Next
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={onBack} disabled={isSaving}>
              Back
            </Button>
            <Button onClick={onSubmit} className="border-0 gradient-primary" disabled={!canMoveForward || isSaving}>
              {isSaving
                ? "Saving..."
                : isEscalationWorkflow
                  ? issuesAddressed === "yes"
                    ? "Send Notice and Close Chat"
                    : "Send Notice and Create New Ticket"
                  : issuesAddressed === "yes"
                    ? "Save and Close Chat"
                    : "Save and Create New Ticket"}
            </Button>
          </>
        )}
      </div>
    </div>
    </div>
  );
};

const DocumentationAccordionEditor = ({
  draft,
  attachments,
  sessionRequests,
  onFieldChange,
  onImagesAdded,
  onRemoveImage,
}: {
  draft: AdminDocumentation;
  attachments: AttachmentItem[];
  sessionRequests: SessionRequestItem[];
  onFieldChange: (field: keyof AdminDocumentation, value: string) => void;
  onImagesAdded: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
  onRemoveImage: (index: number) => void;
}) => (
  <div className="flex h-full min-h-0 flex-col">
    <Accordion type="multiple" defaultValue={["inquiry", "symptoms", "errors"]} className="min-h-0 flex-1 overflow-y-auto pr-1">
      <AccordionItem value="inquiry">
        <AccordionTrigger>Inquiry</AccordionTrigger>
        <AccordionContent>
          <Textarea
            value={draft.inquiry}
            onChange={(event) => onFieldChange("inquiry", event.target.value)}
            placeholder="Document the learner inquiry..."
            className="min-h-[120px]"
          />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="symptoms">
        <AccordionTrigger>Symptoms</AccordionTrigger>
        <AccordionContent>
          <Textarea
            value={draft.symptoms}
            onChange={(event) => onFieldChange("symptoms", event.target.value)}
            placeholder="Capture the observed symptoms..."
            className="min-h-[120px]"
          />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="errors">
        <AccordionTrigger>Errors</AccordionTrigger>
        <AccordionContent className="space-y-4">
          <Textarea
            value={draft.errors}
            onChange={(event) => onFieldChange("errors", event.target.value)}
            placeholder="Describe the error details and attach supporting screenshots..."
            className="min-h-[120px]"
          />

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-secondary/50">
              <ImagePlus className="h-4 w-4" />
              Add images
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(event) => void onImagesAdded(event)} />
            </label>
            <span className="text-xs text-muted-foreground">Images only. Use this area for screenshots and error captures.</span>
          </div>

          {draft.errorImages.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {draft.errorImages.map((image, index) => (
                <div key={`${image.name}-${index}`} className="overflow-hidden rounded-2xl border bg-background">
                  <img src={image.dataUrl} alt={image.name} className="h-40 w-full object-cover" />
                  <div className="flex items-center justify-between gap-3 p-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{image.name}</div>
                      <div className="text-xs text-muted-foreground">{formatBytes(image.size)}</div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => onRemoveImage(index)}>
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {getRequesterEvidenceAttachments(attachments).length > 0 ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Existing ticket evidence</div>
              {getRequesterEvidenceAttachments(attachments).map((file) => (
                <div key={file.id} className="flex items-start justify-between gap-3 rounded-xl border bg-secondary/20 p-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{file.name}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {(file.mimeType || "Unknown type")} - {formatBytes(file.size)}
                    </div>
                  </div>
                  {file.storageUrl ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(file.storageUrl || "", "_blank", "noopener,noreferrer")}
                    >
                      Open
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="steps">
        <AccordionTrigger>Steps</AccordionTrigger>
        <AccordionContent>
          <Textarea
            value={draft.steps}
            onChange={(event) => onFieldChange("steps", event.target.value)}
            placeholder="Record the troubleshooting steps already taken..."
            className="min-h-[120px]"
          />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="resources">
        <AccordionTrigger>Resources</AccordionTrigger>
        <AccordionContent className="space-y-4">
          <Textarea
            value={draft.resources}
            onChange={(event) => onFieldChange("resources", event.target.value)}
            placeholder="Add resources, links, or follow-up notes..."
            className="min-h-[120px]"
          />

          {sessionRequests.length > 0 ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Support session history</div>
              {sessionRequests.map((request) => (
                <div key={request.id} className="rounded-xl border bg-secondary/20 p-3">
                  <div className="font-medium">{request.requestedDate} at {request.requestedTime}</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {request.status} - {formatDateTime(request.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="chatid">
        <AccordionTrigger>Chat ID</AccordionTrigger>
        <AccordionContent>
          <Textarea value={draft.chatId} readOnly className="min-h-[92px] font-mono" />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="ticketid">
        <AccordionTrigger>Ticket ID</AccordionTrigger>
        <AccordionContent>
          <Textarea value={draft.ticketId} readOnly className="min-h-[92px] font-mono" />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  </div>
);

const ReadOnlyDocumentationValue = ({
  value,
  mono,
}: {
  value: string;
  mono?: boolean;
}) => (
  <div className={cn(
    "rounded-2xl border bg-background px-4 py-3 text-sm leading-6 text-foreground",
    mono ? "font-mono" : "",
  )}>
    {value.trim() ? value : "-"}
  </div>
);

const documentationCardFields: {
  key: keyof Pick<DocumentationWorkflowCard, "inquiry" | "symptoms" | "errors" | "steps" | "resources">;
  label: string;
  placeholder: string;
}[] = [
  { key: "inquiry", label: "Inquiry", placeholder: "Document the support inquiry..." },
  { key: "symptoms", label: "Symptoms", placeholder: "Capture the observed symptoms..." },
  { key: "errors", label: "Errors", placeholder: "Add any error details..." },
  { key: "steps", label: "Steps", placeholder: "Record troubleshooting steps..." },
  { key: "resources", label: "Resources", placeholder: "Add links, resources, or follow-up notes..." },
];

const RequestSubmissionContextPanel = ({ ticket }: { ticket: TicketDetail }) => {
  const submittedByName = ticket.requesterName || ticket.learnerName || ticket.email || "Requester";
  const submittedByEmail = ticket.email || "";
  const submittedFor = ticket.submittedForLearner || null;

  return (
    <div className="mt-4 grid gap-3 md:grid-cols-2">
      <div className="rounded-2xl border border-primary/10 bg-white/80 p-4 shadow-sm">
        <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <UserRound className="h-3.5 w-3.5" />
          Submitted by
        </div>
        <div className="text-sm font-semibold text-foreground">{submittedByName}</div>
        {submittedByEmail ? (
          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate" title={submittedByEmail}>{submittedByEmail}</span>
          </div>
        ) : null}
        <div className="mt-2 inline-flex rounded-full border border-primary/10 bg-primary/[0.05] px-2.5 py-1 text-[11px] font-semibold text-primary">
          {formatRequesterRoleLabel(ticket.requesterRole)}
        </div>
      </div>

      <div
        className={cn(
          "rounded-2xl border p-4 shadow-sm",
          submittedFor
            ? "border-emerald-200 bg-emerald-50/70"
            : "border-primary/10 bg-white/80",
        )}
      >
        <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <Users className="h-3.5 w-3.5" />
          Submitted for
        </div>
        {submittedFor ? (
          <>
            <div className="text-sm font-semibold text-foreground">{submittedFor.fullName || submittedFor.email}</div>
            <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate" title={submittedFor.email}>Official: {submittedFor.email}</span>
            </div>
            {submittedFor.notificationEmail && submittedFor.notificationEmail !== submittedFor.email ? (
              <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-emerald-700">
                <SendHorizontal className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate" title={submittedFor.notificationEmail}>Notify: {submittedFor.notificationEmail}</span>
              </div>
            ) : null}
            {submittedFor.externalLearnerId ? (
              <div className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                <Hash className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Learner ID: {submittedFor.externalLearnerId}</span>
              </div>
            ) : null}
          </>
        ) : (
          <>
            <div className="text-sm font-semibold text-foreground">Self</div>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              This ticket is about the requester who submitted it.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

const StandardDocumentationWorkspace = ({
  ticket,
  draft,
  currentAdmin,
  attachments,
  readOnly,
  isSaving,
  isDirty,
  onDraftUpdate,
}: {
  ticket: TicketDetail;
  draft: AdminDocumentation;
  currentAdmin: AdminSession | null;
  attachments: AttachmentItem[];
  readOnly: boolean;
  isSaving: boolean;
  isDirty: boolean;
  onDraftUpdate: (updater: (draft: AdminDocumentation) => AdminDocumentation) => void;
}) => {
  const [collapsedCardIds, setCollapsedCardIds] = useState<Set<string>>(new Set());
  const [previewAttachment, setPreviewAttachment] = useState<AttachmentPreviewItem | null>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const attachmentInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const cardsForDisplay = sortDocumentationWorkflowCardsForDisplay(draft.documentationCards);
  const requesterAttachments = getRequesterEvidenceAttachments(attachments);

  useEffect(() => {
    setCollapsedCardIds(new Set());
    setPreviewAttachment(null);
  }, [ticket.id]);

  function focusDocumentationCard(cardId: string) {
    setCollapsedCardIds((currentIds) => {
      const nextIds = new Set(currentIds);
      nextIds.delete(cardId);
      return nextIds;
    });

    window.setTimeout(() => {
      cardRefs.current[cardId]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  }

  function addDocumentationCard() {
    const existingEditableCard = draft.documentationCards.find((card) => !card.locked);
    if (existingEditableCard) {
      focusDocumentationCard(existingEditableCard.id);
      toast.info("Finish or discard the editable documentation card first.");
      return;
    }

    const nextCard = createDocumentationCard(currentAdmin);
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      documentationCards: [nextCard, ...currentDraft.documentationCards],
    }));
    setCollapsedCardIds((currentIds) => {
      const nextIds = new Set(currentIds);
      nextIds.delete(nextCard.id);
      return nextIds;
    });
    window.setTimeout(() => {
      cardRefs.current[nextCard.id]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  }

  function toggleCard(cardId: string) {
    setCollapsedCardIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (nextIds.has(cardId)) {
        nextIds.delete(cardId);
      } else {
        nextIds.add(cardId);
      }
      return nextIds;
    });
  }

  function updateCardField(
    cardId: string,
    field: keyof Pick<DocumentationWorkflowCard, "inquiry" | "symptoms" | "errors" | "steps" | "resources">,
    value: string,
  ) {
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      documentationCards: currentDraft.documentationCards.map((card) => (
        card.id === cardId && !card.locked
          ? {
              ...card,
              [field]: value,
              updatedAt: new Date().toISOString(),
              ...buildDocumentationCardActorFields(currentAdmin, "updated"),
            }
          : card
      )),
    }));
  }

  function handleDocumentationAttachmentsAdded(cardId: string, event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (files.length === 0) {
      return;
    }

    const oversizedFiles = getOversizedCoveragePresentationFiles(files);
    if (oversizedFiles.length > 0) {
      toast.error(`Each documentation attachment must be ${formatBytes(coveragePresentationMaxFileBytes)} or smaller.`);
      return;
    }

    const nextFiles = files.map(createPendingCoverageCardAttachment);
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      documentationCards: currentDraft.documentationCards.map((card) => (
        card.id === cardId && !card.locked
          ? {
              ...card,
              attachments: [...card.attachments, ...nextFiles],
              updatedAt: new Date().toISOString(),
              ...buildDocumentationCardActorFields(currentAdmin, "updated"),
            }
          : card
      )),
    }));
  }

  function removeDocumentationAttachment(cardId: string, attachmentId: string) {
    const targetCard = draft.documentationCards.find((card) => card.id === cardId);
    targetCard?.attachments
      .filter((file) => file.id === attachmentId)
      .forEach(revokeCoverageAttachmentObjectUrl);

    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      documentationCards: currentDraft.documentationCards.map((card) => (
        card.id === cardId && !card.locked
          ? {
              ...card,
              attachments: card.attachments.filter((file) => file.id !== attachmentId),
              updatedAt: new Date().toISOString(),
              ...buildDocumentationCardActorFields(currentAdmin, "updated"),
            }
          : card
      )),
    }));
  }

  function discardDocumentationCard(cardId: string) {
    draft.documentationCards
      .find((card) => card.id === cardId)
      ?.attachments.forEach(revokeCoverageAttachmentObjectUrl);
    onDraftUpdate((currentDraft) => ({
      ...currentDraft,
      documentationCards: currentDraft.documentationCards.filter((card) => card.id !== cardId || card.locked),
    }));
    setCollapsedCardIds((currentIds) => {
      const nextIds = new Set(currentIds);
      nextIds.delete(cardId);
      return nextIds;
    });
  }

  function previewRequesterAttachment(file: AttachmentItem) {
    if (!file.storageUrl) {
      return;
    }

    setPreviewAttachment(toAttachmentPreviewItem(file));
  }

  function previewDocumentationAttachment(file: CoverageCardAttachment) {
    const source = getCoverageAttachmentSource(file);
    if (!source) {
      return;
    }

    setPreviewAttachment({
      id: file.id,
      name: file.name || "attachment",
      mimeType: file.mimeType || "application/octet-stream",
      size: file.size || 0,
      source,
    });
  }

  return (
    <>
    <section className="space-y-4">
      <div className="rounded-[28px] border border-primary/15 bg-gradient-to-br from-primary/[0.06] via-white to-fuchsia-50/60 p-4 shadow-[0_18px_45px_rgba(82,54,188,0.10)] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center rounded-full border border-primary/15 bg-white/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary shadow-sm">
              Requester Submission
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Fixed starting point from the requester. This section cannot be edited by agents.
            </p>
          </div>
          <div className="rounded-full border border-primary/15 bg-white/80 px-3 py-1 text-xs font-medium text-muted-foreground">
            Created {formatDateTime(ticket.createdAt)}
          </div>
        </div>

        <RequestSubmissionContextPanel ticket={ticket} />

        <div className="mt-4 rounded-2xl border border-primary/10 bg-white/90 p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <FileText className="h-3.5 w-3.5" />
            Requester Message
          </div>
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Subject
              </div>
              <div className="mt-1 text-sm font-semibold leading-6 text-foreground">
                {ticket.subject?.trim() ? ticket.subject : "No subject was submitted."}
              </div>
            </div>
            <div className="border-t border-primary/10 pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Issue Details
              </div>
              <div className="mt-1 whitespace-pre-wrap text-sm leading-6 text-foreground">
                {ticket.inquiry?.trim() ? ticket.inquiry : "No inquiry text was submitted."}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <Paperclip className="h-3.5 w-3.5" />
            Requester Attachments
          </div>
          {requesterAttachments.length > 0 ? (
            <div className="grid gap-2">
              {requesterAttachments.map((file) => (
                <div key={file.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/10 bg-white/85 px-3 py-2.5 shadow-sm">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-foreground">{file.name}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {(file.mimeType || "Unknown type")} - {formatBytes(file.size)}
                    </div>
                  </div>
                  {file.storageUrl ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => previewRequesterAttachment(file)}
                    >
                      Open
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-primary/15 bg-white/60 px-3 py-3 text-sm text-muted-foreground">
              No requester attachments submitted.
            </div>
          )}
        </div>
      </div>

      <div className="rounded-[28px] border bg-card/95 p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Agent Documentation Cards</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {readOnly
                ? "Saved documentation cards are shown as frozen history."
                : "Add updates while the ticket is pending. Saved cards become frozen history."}
            </p>
          </div>
          {!readOnly ? (
            <Button
              type="button"
              className="border-0 bg-gradient-to-r from-primary to-violet-500 text-white shadow-[0_12px_26px_rgba(82,54,188,0.22)] hover:opacity-95"
              onClick={addDocumentationCard}
              disabled={isSaving}
            >
              Add Documentation Card
            </Button>
          ) : null}
        </div>

        {cardsForDisplay.length > 0 ? (
          <div className="mt-4 space-y-3">
            {cardsForDisplay.map((card) => {
              const isCollapsed = collapsedCardIds.has(card.id);
              const isCardReadOnly = readOnly || card.locked;

              return (
                <article
                  key={card.id}
                  ref={(element) => {
                    cardRefs.current[card.id] = element;
                  }}
                  className={cn(
                    "overflow-hidden rounded-[24px] border bg-gradient-to-br from-white via-white to-primary/[0.03] shadow-[0_14px_32px_rgba(15,23,42,0.06)]",
                    card.locked ? "border-slate-200" : "border-primary/25 ring-1 ring-primary/10",
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">Documentation Card</span>
                        <span className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                          card.locked
                            ? "border-slate-200 bg-slate-50 text-slate-600"
                            : "border-primary/20 bg-primary/10 text-primary",
                        )}>
                          {card.locked ? "Saved" : "Editable"}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {buildDocumentationCardTimestampLabel(card)}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {!isCardReadOnly ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-full px-3 text-xs"
                          onClick={() => discardDocumentationCard(card.id)}
                        >
                          Discard
                        </Button>
                      ) : null}
                      <button
                        type="button"
                        className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                        onClick={() => toggleCard(card.id)}
                        aria-label={isCollapsed ? "Expand documentation card" : "Collapse documentation card"}
                      >
                        <ChevronDown className={cn("h-4 w-4 transition-transform", !isCollapsed && "rotate-180")} />
                      </button>
                    </div>
                  </div>

                  {!isCollapsed ? (
                    <div className="border-t border-primary/10 px-4 py-4">
                      {isCardReadOnly ? (
                        <div className="grid gap-3">
                          {documentationCardFields.map((field) => (
                            <ReadOnlyDocumentationBlock key={field.key} label={field.label} value={card[field.key]} />
                          ))}
                        </div>
                      ) : (
                        <div className="grid gap-3">
                          {documentationCardFields.map((field) => (
                            <div key={field.key}>
                              <Label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                {field.label}
                              </Label>
                              <Textarea
                                value={card[field.key]}
                                onChange={(event) => updateCardField(card.id, field.key, event.target.value)}
                                placeholder={field.placeholder}
                                className="min-h-[88px] resize-y rounded-2xl bg-white"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                      {card.attachments.length > 0 || !isCardReadOnly ? (
                        <DocumentationCardAttachmentsBlock
                          card={card}
                          readOnly={isCardReadOnly}
                          inputRef={(element) => {
                            attachmentInputRefs.current[card.id] = element;
                          }}
                          onAttachClick={() => attachmentInputRefs.current[card.id]?.click()}
                          onFilesAdded={(event) => handleDocumentationAttachmentsAdded(card.id, event)}
                          onRemove={(fileId) => removeDocumentationAttachment(card.id, fileId)}
                          onPreview={previewDocumentationAttachment}
                        />
                      ) : null}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed bg-secondary/20 px-4 py-6 text-center text-sm text-muted-foreground">
            No documentation cards yet. Add the first card when you are ready to document the case.
          </div>
        )}

        {isDirty ? (
          <p className="mt-3 text-xs font-medium text-primary">Unsaved documentation changes.</p>
        ) : null}
      </div>
    </section>
    <AttachmentPreviewDialog
      attachment={previewAttachment}
      imageAttachments={getNavigableRequesterImages(attachments)}
      onNavigate={setPreviewAttachment}
      onClose={() => setPreviewAttachment(null)}
    />
    </>
  );
};

const ReadOnlyDocumentationBlock = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => (
  <div className="rounded-2xl border bg-white/85 px-4 py-3">
    <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
    <div className="mt-1 whitespace-pre-wrap text-sm leading-6 text-foreground">{value.trim() ? value : "-"}</div>
  </div>
);

const DocumentationCardAttachmentsBlock = ({
  card,
  readOnly,
  inputRef,
  onAttachClick,
  onFilesAdded,
  onRemove,
  onPreview,
}: {
  card: DocumentationWorkflowCard;
  readOnly: boolean;
  inputRef: (element: HTMLInputElement | null) => void;
  onAttachClick: () => void;
  onFilesAdded: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: (fileId: string) => void;
  onPreview: (file: CoverageCardAttachment) => void;
}) => (
  <div className="mt-4 rounded-2xl border border-dashed border-primary/15 bg-white/70 p-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        <Paperclip className="h-3.5 w-3.5" />
        Attachments
      </div>
      {!readOnly ? (
        <>
          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={onFilesAdded}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 rounded-full px-3 text-xs"
            onClick={onAttachClick}
          >
            <Paperclip className="mr-2 h-3.5 w-3.5" />
            Attach Files
          </Button>
        </>
      ) : null}
    </div>

    {card.attachments.length > 0 ? (
      <div className="mt-3 grid gap-2">
        {card.attachments.map((file) => {
          const source = getCoverageAttachmentSource(file);
          const previewKind = getCoverageAttachmentPreviewKind(file);

          return (
            <div key={file.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-background/90 px-3 py-2.5 shadow-sm">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-foreground">{file.name || "attachment"}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {(file.mimeType || "application/octet-stream")} - {formatBytes(file.size || 0)}
                  {previewKind === "image" ? " - Image" : previewKind === "pdf" ? " - PDF" : ""}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {source ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-full px-3 text-xs"
                    onClick={() => onPreview(file)}
                  >
                    Open
                  </Button>
                ) : null}
                {!readOnly ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive"
                    onClick={() => onRemove(file.id)}
                    aria-label={`Remove ${file.name || "attachment"}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    ) : (
      <div className="mt-3 rounded-2xl border border-dashed bg-secondary/20 px-3 py-3 text-sm text-muted-foreground">
        No attachments added to this documentation card yet.
      </div>
    )}
  </div>
);

function AttachmentImagePreview({ src, alt }: { src: string; alt: string }) {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [previewMode, setPreviewMode] = useState<"smart" | "original">("smart");
  const [smartPreviewSource, setSmartPreviewSource] = useState("");
  const [isPreparingSmartPreview, setIsPreparingSmartPreview] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const panContainerRef = useRef<HTMLDivElement | null>(null);
  const panStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);
  const isZoomed = zoomLevel > 1;
  const isUsingSmartPreview = previewMode === "smart" && Boolean(smartPreviewSource);
  const displaySource = isUsingSmartPreview ? smartPreviewSource : src;
  const fileName = alt || "attachment";
  const downloadFileName = isUsingSmartPreview ? getSmartPreviewDownloadName(fileName) : fileName;

  useEffect(() => {
    let isCancelled = false;
    let smartObjectUrl = "";
    const image = new Image();

    setZoomLevel(1);
    setPreviewMode("smart");
    setSmartPreviewSource("");
    setIsPreparingSmartPreview(true);

    image.onload = () => {
      void createSmartImagePreviewObjectUrl(image)
        .then((nextSmartObjectUrl) => {
          if (isCancelled) {
            if (nextSmartObjectUrl) {
              URL.revokeObjectURL(nextSmartObjectUrl);
            }
            return;
          }

          if (nextSmartObjectUrl) {
            smartObjectUrl = nextSmartObjectUrl;
            setSmartPreviewSource(nextSmartObjectUrl);
            setPreviewMode("smart");
          } else {
            setPreviewMode("original");
          }
        })
        .catch(() => {
          if (!isCancelled) {
            setPreviewMode("original");
          }
        })
        .finally(() => {
          if (!isCancelled) {
            setIsPreparingSmartPreview(false);
          }
        });
    };

    image.onerror = () => {
      if (!isCancelled) {
        setPreviewMode("original");
        setIsPreparingSmartPreview(false);
      }
    };

    image.src = src;

    return () => {
      isCancelled = true;
      image.onload = null;
      image.onerror = null;
      if (smartObjectUrl) {
        URL.revokeObjectURL(smartObjectUrl);
      }
    };
  }, [src]);

  function zoomOut() {
    setZoomLevel((currentZoom) => Math.max(1, Number((currentZoom - 0.5).toFixed(1))));
  }

  function zoomIn() {
    setZoomLevel((currentZoom) => Math.min(3, Number((currentZoom + 0.5).toFixed(1))));
  }

  function showSmartPreview() {
    setPreviewMode("smart");
    setZoomLevel(1);
  }

  function showOriginalPreview() {
    setPreviewMode("original");
    setZoomLevel(1);
  }

  function stopPanning(event?: ReactPointerEvent<HTMLDivElement>) {
    if (event && panStateRef.current?.pointerId === event.pointerId) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // The pointer may already be released by the browser.
      }
    }

    panStateRef.current = null;
    setIsPanning(false);
  }

  function handlePanPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!isZoomed || event.button !== 0 || !panContainerRef.current) {
      return;
    }

    panStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: panContainerRef.current.scrollLeft,
      scrollTop: panContainerRef.current.scrollTop,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsPanning(true);
    event.preventDefault();
  }

  function handlePanPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const panState = panStateRef.current;
    const panContainer = panContainerRef.current;

    if (!panState || !panContainer || panState.pointerId !== event.pointerId) {
      return;
    }

    panContainer.scrollLeft = panState.scrollLeft - (event.clientX - panState.startX);
    panContainer.scrollTop = panState.scrollTop - (event.clientY - panState.startY);
    event.preventDefault();
  }

  return (
    <div className="rounded-2xl border bg-secondary/10 p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-medium text-muted-foreground">
          {isUsingSmartPreview ? "Smart preview" : "Original"} · Zoom {Math.round(zoomLevel * 100)}%
          {isPreparingSmartPreview ? " · preparing smart crop..." : ""}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={isUsingSmartPreview ? "default" : "outline"}
            size="sm"
            className="h-8 rounded-full px-3 text-xs"
            onClick={showSmartPreview}
            disabled={!smartPreviewSource || isUsingSmartPreview}
          >
            Smart preview
          </Button>
          <Button
            type="button"
            variant={!isUsingSmartPreview ? "default" : "outline"}
            size="sm"
            className="h-8 rounded-full px-3 text-xs"
            onClick={showOriginalPreview}
            disabled={!isUsingSmartPreview}
          >
            Original
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 rounded-full px-3 text-xs"
            onClick={() => setZoomLevel(1)}
            disabled={!isZoomed}
          >
            Fit
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-full"
            onClick={zoomOut}
            disabled={zoomLevel <= 1}
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-full"
            onClick={zoomIn}
            disabled={zoomLevel >= 3}
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button asChild variant="outline" size="sm" className="h-8 rounded-full px-3 text-xs">
            <a href={displaySource} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-3.5 w-3.5" />
              Open
            </a>
          </Button>
          <Button asChild variant="outline" size="sm" className="h-8 rounded-full px-3 text-xs">
            <a href={displaySource} download={downloadFileName}>
              <Download className="mr-2 h-3.5 w-3.5" />
              Download
            </a>
          </Button>
        </div>
      </div>
      <div
        ref={panContainerRef}
        className={cn(
          "flex h-[72vh] max-h-[720px] min-h-[260px] select-none rounded-xl bg-background",
          isZoomed
            ? isPanning
              ? "cursor-grabbing items-start justify-start overflow-auto"
              : "cursor-grab items-start justify-start overflow-auto"
            : "cursor-default items-center justify-center overflow-hidden",
        )}
        onPointerDown={handlePanPointerDown}
        onPointerMove={handlePanPointerMove}
        onPointerUp={stopPanning}
        onPointerCancel={stopPanning}
        onPointerLeave={stopPanning}
      >
        <div
          className={isZoomed ? "shrink-0" : "h-full w-full"}
          style={isZoomed ? { width: `${zoomLevel * 100}%` } : undefined}
        >
          <img
            src={displaySource}
            alt={alt}
            className={cn(
              "rounded-xl",
              isZoomed ? "h-auto w-full max-w-none" : "h-full w-full object-contain",
            )}
            draggable={false}
          />
        </div>
      </div>
    </div>
  );
}

async function createSmartImagePreviewObjectUrl(image: HTMLImageElement): Promise<string | null> {
  const naturalWidth = image.naturalWidth;
  const naturalHeight = image.naturalHeight;

  if (!naturalWidth || !naturalHeight) {
    return null;
  }

  const maxDetectionSide = 1400;
  const detectionScale = Math.min(1, maxDetectionSide / Math.max(naturalWidth, naturalHeight));
  const detectionWidth = Math.max(1, Math.round(naturalWidth * detectionScale));
  const detectionHeight = Math.max(1, Math.round(naturalHeight * detectionScale));
  const detectionCanvas = document.createElement("canvas");
  const detectionContext = detectionCanvas.getContext("2d", { willReadFrequently: true });

  if (!detectionContext) {
    return null;
  }

  detectionCanvas.width = detectionWidth;
  detectionCanvas.height = detectionHeight;
  detectionContext.drawImage(image, 0, 0, detectionWidth, detectionHeight);

  const { data } = detectionContext.getImageData(0, 0, detectionWidth, detectionHeight);
  const whiteThreshold = 248;
  const alphaThreshold = 12;
  let minX = detectionWidth;
  let minY = detectionHeight;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < detectionHeight; y += 1) {
    for (let x = 0; x < detectionWidth; x += 1) {
      const index = (y * detectionWidth + x) * 4;
      const alpha = data[index + 3];

      if (alpha <= alphaThreshold) {
        continue;
      }

      const red = data[index];
      const green = data[index + 1];
      const blue = data[index + 2];
      const isNearWhite = red >= whiteThreshold && green >= whiteThreshold && blue >= whiteThreshold;

      if (!isNearWhite) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return null;
  }

  const padding = Math.max(12, Math.round(Math.min(detectionWidth, detectionHeight) * 0.02));
  minX = Math.max(0, minX - padding);
  minY = Math.max(0, minY - padding);
  maxX = Math.min(detectionWidth - 1, maxX + padding);
  maxY = Math.min(detectionHeight - 1, maxY + padding);

  const cropWidthRatio = (maxX - minX + 1) / detectionWidth;
  const cropHeightRatio = (maxY - minY + 1) / detectionHeight;

  if (cropWidthRatio > 0.94 && cropHeightRatio > 0.94) {
    return null;
  }

  const cropX = Math.max(0, Math.floor(minX / detectionScale));
  const cropY = Math.max(0, Math.floor(minY / detectionScale));
  const cropWidth = Math.min(naturalWidth - cropX, Math.ceil((maxX - minX + 1) / detectionScale));
  const cropHeight = Math.min(naturalHeight - cropY, Math.ceil((maxY - minY + 1) / detectionScale));

  if (cropWidth <= 0 || cropHeight <= 0) {
    return null;
  }

  const outputCanvas = document.createElement("canvas");
  const outputContext = outputCanvas.getContext("2d");

  if (!outputContext) {
    return null;
  }

  const maxOutputSide = 2400;
  const outputScale = Math.min(1, maxOutputSide / Math.max(cropWidth, cropHeight));
  outputCanvas.width = Math.max(1, Math.round(cropWidth * outputScale));
  outputCanvas.height = Math.max(1, Math.round(cropHeight * outputScale));
  outputContext.drawImage(
    image,
    cropX,
    cropY,
    cropWidth,
    cropHeight,
    0,
    0,
    outputCanvas.width,
    outputCanvas.height,
  );

  return new Promise((resolve) => {
    outputCanvas.toBlob((blob) => {
      resolve(blob ? URL.createObjectURL(blob) : null);
    }, "image/png");
  });
}

function getSmartPreviewDownloadName(fileName: string) {
  const safeFileName = fileName.trim() || "attachment";
  const extensionIndex = safeFileName.lastIndexOf(".");

  if (extensionIndex <= 0) {
    return `${safeFileName}-smart-preview.png`;
  }

  return `${safeFileName.slice(0, extensionIndex)}-smart-preview.png`;
}

function AttachmentGallery({ title, files, onPreview }: {
  title: string;
  files: AttachmentItem[];
  onPreview: (file: AttachmentPreviewItem) => void;
}) {
  if (!files.length) return null;

  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">{title} ({files.length})</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {files.map((file) => (
          <button key={file.id} type="button" disabled={!file.storageUrl}
            onClick={() => onPreview(toAttachmentPreviewItem(file))} title={file.name}
            className="group min-w-0 overflow-hidden rounded-lg border bg-background text-left transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">
            <div className="flex h-28 items-center justify-center overflow-hidden bg-muted/60">
              {file.mimeType?.startsWith("image/") && file.storageUrl
                ? <AttachmentThumbnail src={file.storageUrl} alt={file.name} />
                : <FileText className="size-7 text-muted-foreground" aria-hidden="true" />}
            </div>
            <div className="p-2.5">
              <div className="truncate text-xs font-medium">{file.name}</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">{formatBytes(file.size)}</div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

const AttachmentThumbnail = ({ src, alt }: { src: string; alt: string }) => {
  const [failedSource, setFailedSource] = useState<string | null>(null);

  if (failedSource === src) {
    return (
      <span className="flex flex-col items-center gap-2 p-3 text-center text-xs text-muted-foreground">
        <FileText className="h-7 w-7" />
        Image unavailable
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailedSource(src)}
      className="h-full w-full object-contain transition-transform group-hover:scale-105"
    />
  );
};

const AttachmentPreviewDialog = ({
  attachment,
  imageAttachments = [],
  onNavigate,
  onClose,
}: {
  attachment: AttachmentPreviewItem | null;
  imageAttachments?: AttachmentPreviewItem[];
  onNavigate?: (attachment: AttachmentPreviewItem) => void;
  onClose: () => void;
}) => {
  const [previewSource, setPreviewSource] = useState("");
  const [previewMimeType, setPreviewMimeType] = useState("");
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const previewKind = getAttachmentPreviewKind({
    mimeType: previewMimeType || attachment?.mimeType || "",
    source: previewSource || attachment?.source || "",
  });
  const imageIndex = attachment && getAttachmentPreviewKind(attachment) === "image"
    ? imageAttachments.findIndex((image) => image.id === attachment.id && image.source === attachment.source)
    : -1;
  const canNavigateImages = Boolean(onNavigate) && imageAttachments.length > 1 && imageIndex >= 0;

  function navigateImage(direction: -1 | 1) {
    const nextImage = imageAttachments[imageIndex + direction];
    if (canNavigateImages && nextImage) {
      onNavigate?.(nextImage);
    }
  }

  useEffect(() => {
    if (!attachment?.source) {
      setPreviewSource("");
      setPreviewMimeType("");
      setPreviewError("");
      setIsLoadingPreview(false);
      return;
    }

    let objectUrl = "";
    const abortController = new AbortController();
    const source = attachment.source;

    async function loadPreview() {
      setPreviewError("");
      setPreviewMimeType(attachment?.mimeType || "");

      if (!shouldFetchAttachmentPreviewSource(source)) {
        setPreviewSource(source);
        setIsLoadingPreview(false);
        return;
      }

      setPreviewSource("");
      setIsLoadingPreview(true);

      try {
        const response = await fetch(source, {
          credentials: "same-origin",
          signal: abortController.signal,
        });

        if (!response.ok) {
          throw new Error(response.status === 404
            ? "This attachment file is missing from this server. Restore the original file to the attachment storage folder to view it."
            : response.status === 401 || response.status === 403
              ? "Please sign in with an account that has access to this attachment."
              : "We could not load this attachment preview. Please try again.");
        }

        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        setPreviewMimeType(blob.type || attachment?.mimeType || "");
        setPreviewSource(objectUrl);
      } catch (error) {
        if ((error as DOMException).name === "AbortError") {
          return;
        }

        setPreviewError(error instanceof Error ? error.message : "We could not load this attachment preview. Please try again.");
      } finally {
        if (!abortController.signal.aborted) {
          setIsLoadingPreview(false);
        }
      }
    }

    void loadPreview();

    return () => {
      abortController.abort();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [attachment?.source, attachment?.mimeType]);

  return (
    <Dialog open={Boolean(attachment)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-[90vh] max-w-5xl overflow-hidden"
        onKeyDown={(event) => {
          if (!canNavigateImages || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
            return;
          }
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            navigateImage(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        <DialogHeader>
          <DialogTitle className="truncate pr-8">{attachment?.name || "Attachment Preview"}</DialogTitle>
          <DialogDescription>
            {attachment?.mimeType || "Attachment"} {attachment ? `- ${formatBytes(attachment.size)}` : ""}
            {canNavigateImages ? <span className="ml-2" aria-live="polite">Image {imageIndex + 1} of {imageAttachments.length}</span> : null}
          </DialogDescription>
        </DialogHeader>

        {isLoadingPreview ? (
          <div className="flex min-h-[220px] items-center justify-center rounded-2xl border bg-secondary/10 text-sm text-muted-foreground">
            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
            Loading preview...
          </div>
        ) : previewError ? (
          <div className="rounded-2xl border bg-secondary/10 p-5">
            <div className="text-sm text-foreground">{previewError}</div>
            {attachment?.source ? (
              <div className="mt-4">
                <a
                  href={attachment.source}
                  download={attachment.name}
                  className="inline-flex items-center rounded-full border px-4 py-2 text-sm font-medium text-primary transition hover:bg-secondary/40"
                >
                  Download File
                </a>
              </div>
            ) : null}
          </div>
        ) : attachment?.source && previewSource ? (
          previewKind === "image" ? (
            <div className="relative min-h-0">
              <AttachmentImagePreview
                src={previewSource}
                alt={attachment.name}
              />
              {canNavigateImages ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="absolute left-4 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-background/90 shadow-lg"
                    onClick={() => navigateImage(-1)}
                    disabled={imageIndex === 0}
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="absolute right-4 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-background/90 shadow-lg"
                    onClick={() => navigateImage(1)}
                    disabled={imageIndex === imageAttachments.length - 1}
                    aria-label="Next image"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </Button>
                </>
              ) : null}
            </div>
          ) : previewKind === "pdf" ? (
            <div className="overflow-hidden rounded-2xl border bg-secondary/10">
              <iframe
                src={previewSource}
                title={attachment.name}
                className="h-[70vh] w-full border-0"
              />
            </div>
          ) : previewKind === "video" ? (
            <div className="overflow-hidden rounded-2xl border bg-secondary/10 p-3">
              <video
                src={previewSource}
                controls
                className="mx-auto max-h-[70vh] w-full rounded-xl bg-black"
              />
            </div>
          ) : (
            <div className="rounded-2xl border bg-secondary/10 p-5">
              <div className="text-sm text-foreground">
                Preview is not available for this file type yet.
              </div>
              <div className="mt-2 text-xs text-muted-foreground">
                You can still download the file from here without leaving the page.
              </div>
              <div className="mt-4">
                <a
                  href={previewSource}
                  download={attachment.name}
                  className="inline-flex items-center rounded-full border px-4 py-2 text-sm font-medium text-primary transition hover:bg-secondary/40"
                >
                  Download File
                </a>
              </div>
            </div>
          )
        ) : (
          <div className="rounded-2xl border bg-secondary/10 p-5 text-sm text-muted-foreground">
            This attachment is not available for preview right now.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

const DocumentationAccordionReadOnly = ({
  draft,
  attachments,
  sessionRequests,
}: {
  draft: AdminDocumentation;
  attachments: AttachmentItem[];
  sessionRequests: SessionRequestItem[];
}) => (
  <div className="flex h-full min-h-0 flex-col">
    <Accordion type="multiple" defaultValue={["inquiry", "symptoms", "errors"]} className="min-h-0 flex-1 overflow-y-auto pr-1">
      <AccordionItem value="inquiry">
        <AccordionTrigger>Inquiry</AccordionTrigger>
        <AccordionContent>
          <ReadOnlyDocumentationValue value={draft.inquiry} />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="symptoms">
        <AccordionTrigger>Symptoms</AccordionTrigger>
        <AccordionContent>
          <ReadOnlyDocumentationValue value={draft.symptoms} />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="errors">
        <AccordionTrigger>Errors</AccordionTrigger>
        <AccordionContent className="space-y-4">
          <ReadOnlyDocumentationValue value={draft.errors} />

          {draft.errorImages.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {draft.errorImages.map((image, index) => (
                <div key={`${image.name}-${index}`} className="overflow-hidden rounded-2xl border bg-background">
                  <img src={image.dataUrl} alt={image.name} className="h-40 w-full object-cover" />
                  <div className="p-3">
                    <div className="truncate text-sm font-medium">{image.name}</div>
                    <div className="text-xs text-muted-foreground">{formatBytes(image.size)}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {getRequesterEvidenceAttachments(attachments).length > 0 ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Existing ticket evidence</div>
              {getRequesterEvidenceAttachments(attachments).map((file) => (
                <div key={file.id} className="flex items-start justify-between gap-3 rounded-xl border bg-secondary/20 p-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{file.name}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {(file.mimeType || "Unknown type")} - {formatBytes(file.size)}
                    </div>
                  </div>
                  {file.storageUrl ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(file.storageUrl || "", "_blank", "noopener,noreferrer")}
                    >
                      Open
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="steps">
        <AccordionTrigger>Steps</AccordionTrigger>
        <AccordionContent>
          <ReadOnlyDocumentationValue value={draft.steps} />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="resources">
        <AccordionTrigger>Resources</AccordionTrigger>
        <AccordionContent className="space-y-4">
          <ReadOnlyDocumentationValue value={draft.resources} />

          {sessionRequests.length > 0 ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Support session history</div>
              {sessionRequests.map((request) => (
                <div key={request.id} className="rounded-xl border bg-secondary/20 p-3">
                  <div className="font-medium">{request.requestedDate} at {request.requestedTime}</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {request.status} - {formatDateTime(request.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="chatid">
        <AccordionTrigger>Chat ID</AccordionTrigger>
        <AccordionContent>
          <ReadOnlyDocumentationValue value={draft.chatId} mono />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="ticketid">
        <AccordionTrigger>Ticket ID</AccordionTrigger>
        <AccordionContent>
          <ReadOnlyDocumentationValue value={draft.ticketId} mono />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  </div>
);

const ConsoleField = ({
  label,
  value,
  icon: Icon,
  className,
}: {
  label: string;
  value: string;
  icon: typeof UserRound;
  className?: string;
}) => (
  <div className={cn("rounded-xl border bg-secondary/20 p-3", className)}>
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <Icon className="h-3.5 w-3.5" />
      {label}
    </div>
    <div className="mt-2 break-words text-sm font-medium leading-6">{value}</div>
  </div>
);

const TeamTransferMenu = ({
  ticketId,
  assignedTeam,
  teamOptions,
  disabled,
  isLoading,
  onTransfer,
  className,
  align = "end",
}: {
  ticketId: string;
  assignedTeam: string;
  teamOptions: Array<{
    value: string;
    label: string;
    description: string;
  }>;
  disabled?: boolean;
  isLoading?: boolean;
  onTransfer: (nextAssignedTeam: string) => void;
  className?: string;
  align?: "start" | "center" | "end";
}) => {
  const normalizedAssignedTeam = normalizeAssignedTeamName(assignedTeam);
  const isAssignedToLearningPlan = isLearningPlanAssignedTeam(assignedTeam);
  const actionLabel = isAssignedToLearningPlan ? "Return" : "Transfer";
  const ActionIcon = isAssignedToLearningPlan ? Undo2 : ArrowRightLeft;
  const availableTeamOptions = teamOptions.filter(
    (teamOption) => normalizeAssignedTeamName(teamOption.value) !== normalizedAssignedTeam,
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className={cn(
            "h-8 whitespace-nowrap rounded-full",
            isAssignedToLearningPlan
              ? "border-amber-300 bg-amber-50 text-amber-900 shadow-sm hover:border-amber-400 hover:bg-amber-100 hover:text-amber-950"
              : "border-[#DDD6FE] bg-[#F7F5FF] text-[#33265A] hover:border-[#C4B5FD] hover:bg-[#F0E9FF] hover:text-primary",
            className,
          )}
          disabled={disabled || isLoading || availableTeamOptions.length === 0}
          aria-label={`${actionLabel} ticket ${ticketId} to another team`}
        >
          {isLoading ? (
            <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          ) : (
            <ActionIcon className="mr-1.5 h-3.5 w-3.5" />
          )}
          {actionLabel}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-[min(90vw,280px)] rounded-2xl p-2">
        <DropdownMenuLabel className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          {isAssignedToLearningPlan ? "Return to team" : "Transfer to team"}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {availableTeamOptions.map((teamOption) => {
          return (
            <DropdownMenuItem
              key={teamOption.value}
              disabled={isLoading}
              onSelect={(event) => {
                event.preventDefault();
                onTransfer(teamOption.value);
              }}
              className={cn(
                "rounded-xl px-3 py-2.5",
                isAssignedToLearningPlan && "focus:bg-amber-50",
              )}
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-foreground">{teamOption.label}</div>
                <div className="mt-1 text-xs leading-5 text-muted-foreground">{teamOption.description}</div>
              </div>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

function isSystemHistoryEvent(eventType: string) {
  if (eventType === "escalation_notified") return false;
  if (["chat_history_synced", "sla_changed", "closure_email_requested", "closure_email_skipped"].includes(eventType)) return true;
  return /(?:_notified|_notification_(?:sent|delivered|failed)|_email_(?:sent|failed|pending|retry)|_mail_failed|_webhook_(?:delivered|failed))$/.test(eventType);
}

function TicketHistory({ history }: { history: HistoryItem[] }) {
  if (history.length === 0) {
    return (
      <p className="rounded-xl border px-4 py-5 text-sm text-muted-foreground">No ticket history yet.</p>
    );
  }

  const ticketEvents: HistoryItem[] = [];
  const systemEvents: HistoryItem[] = [];
  for (const item of history) {
    if (isSystemHistoryEvent(item.eventType)) {
      systemEvents.push(item);
    } else {
      ticketEvents.push(item);
    }
  }

  return (
    <div className="space-y-3">
      {ticketEvents.length > 0 && (
        <ol className="divide-y rounded-xl border bg-card">
          {ticketEvents.map((item) => <TicketHistoryEntry key={item.id} item={item} />)}
        </ol>
      )}
      {systemEvents.length > 0 && (
        <Collapsible className="rounded-xl border bg-card">
          <CollapsibleTrigger className="group flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left text-sm font-medium hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <ChevronRight aria-hidden="true" className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-90" />
            System activity
            <span className="text-xs tabular-nums text-muted-foreground">({systemEvents.length})</span>
          </CollapsibleTrigger>
          <CollapsibleContent asChild>
            <ol className="divide-y border-t">
              {systemEvents.map((item) => <TicketHistoryEntry key={item.id} item={item} />)}
            </ol>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}

function TicketHistoryEntry({ item }: { item: HistoryItem }) {
  const payloadEntries = buildActivityPayloadEntries(item.payload);
  const summary = getActivityEventSummary(item);
  const tone = getActivityEventTone(item.eventType);
  const wasReopened = item.eventType === "status_changed" && item.payload.from === "Closed" && item.payload.to === "Open";
  const note = getActivityPayloadTextValue(item.payload.returnReason) || getActivityPayloadTextValue(item.payload.note);

  return (
    <Collapsible asChild>
      <li className="px-3 py-3 sm:px-4">
        <div className="flex items-start gap-2 sm:gap-3">
          <span aria-hidden="true" className={cn("mt-2 h-2 w-2 shrink-0 rounded-full", tone.dotClassName)} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {wasReopened && <StatusBadge status="Reopened" />}
              <p className="break-words text-sm font-medium">{summary}</p>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs leading-5 text-muted-foreground">
              <span className="break-words">{formatActivityActorLabel(item)}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={item.createdAt} className="tabular-nums">{formatDateTime(item.createdAt)}</time>
            </div>
            {note && <p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-sm leading-5 text-muted-foreground">{note}</p>}
          </div>
          {payloadEntries.length > 0 && (
            <CollapsibleTrigger asChild>
              <Button type="button" size="sm" variant="ghost" aria-label={`Details for ${summary}`}
                className="group h-7 shrink-0 gap-1 px-2 text-xs text-muted-foreground">
                Details
                <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 transition-transform group-data-[state=open]:rotate-180" />
              </Button>
            </CollapsibleTrigger>
          )}
        </div>

        {payloadEntries.length > 0 && (
          <CollapsibleContent>
            <dl className="ml-5 mt-2 grid gap-x-6 gap-y-3 rounded-lg bg-muted/50 px-3 py-3 text-sm sm:grid-cols-2">
              {payloadEntries.map((entry) => <ActivityPayloadField key={entry.key} entry={entry} />)}
            </dl>
          </CollapsibleContent>
        )}
      </li>
    </Collapsible>
  );
}

const ActivityPayloadField = ({
  entry,
}: {
  entry: ActivityPayloadEntry;
}) => (
  <div className={cn("min-w-0", entry.kind === "multiline" && "sm:col-span-2")}>
    <dt className="text-xs text-muted-foreground">
      {entry.label}
    </dt>
    <dd className={cn(
      "mt-0.5 break-words",
      entry.kind === "mono" && "font-mono text-xs",
      entry.kind === "multiline" && "whitespace-pre-wrap",
    )}>
      {entry.kind === "link" ? (
        <a href={entry.value} target="_blank" rel="noreferrer" className="break-all text-primary hover:underline">
          {entry.value}
        </a>
      ) : entry.value}
    </dd>
  </div>
);

function isCoverageTicket(
  ticket?: (Pick<TicketSummary, "technicalSubcategory"> & Partial<Pick<TicketSummary, "ticketState">>) | null,
) {
  return ticket?.ticketState?.ticketType === "coverage" || ticket?.technicalSubcategory === "Coverage";
}

function normalizeAssignedTeamName(value: string | null | undefined) {
  return (value || "").trim().toLowerCase();
}

function getTeamRoutingPolicyByAssignedTeam(teamName: string | null | undefined) {
  const normalizedTeamName = normalizeAssignedTeamName(teamName);
  return getActiveTeamRoutingPolicies().find((policy) => (
    normalizeAssignedTeamName(policy.assignedTeam) === normalizedTeamName
  )) || getSupportTeamRoutingPolicy();
}

function getTicketRoutingPolicy(
  ticket?: (Pick<TicketSummary, "technicalSubcategory" | "assignedTeam"> & Partial<Pick<TicketSummary, "ticketState">>) | null,
) {
  if (isCoverageTicket(ticket)) {
    return getLearningPlanTeamRoutingPolicy();
  }

  return getTeamRoutingPolicyByAssignedTeam(ticket?.assignedTeam);
}

function isLearningPlanAssignedTeam(teamName: string | null | undefined) {
  return getTeamRoutingPolicyByAssignedTeam(teamName).key === getLearningPlanTeamRoutingPolicy().key;
}

function isLearningPlanOtherTicket(
  ticket?: (Pick<TicketSummary, "technicalSubcategory" | "assignedTeam"> & Partial<Pick<TicketSummary, "ticketState">>) | null,
) {
  return !isCoverageTicket(ticket) && isLearningPlanAssignedTeam(ticket?.assignedTeam);
}

function isLearningPlanTicket(
  ticket?: (Pick<TicketSummary, "technicalSubcategory" | "assignedTeam"> & Partial<Pick<TicketSummary, "ticketState">>) | null,
) {
  return getTicketRoutingPolicy(ticket).key === getLearningPlanTeamRoutingPolicy().key;
}

function isArchivedTicket(ticket?: Pick<TicketSummary, "isArchived"> | null) {
  return ticket?.isArchived === true;
}

// Must match build_ticket_notification_key_from_payload in the backend.
function getSupportQueueNotificationKey(ticket: TicketSummary) {
  const notification = ticket.pendingSupportQueueNotification;
  return notification ? `support-queue:${ticket.id}:${notification.reason}:${notification.createdAt}` : "";
}

function getCoverageTicketNotificationKey(ticket: TicketSummary) {
  const notification = ticket.pendingCoverageTicketNotification;
  return notification ? `coverage-ticket:${ticket.id}:${notification.createdAt}` : "";
}

function getLearningPlanTransferNotificationKey(ticket: TicketSummary) {
  const notification = ticket.pendingLearningPlanTransferNotification;
  return notification
    ? `learning-plan-transfer:${ticket.id}:${notification.transferredAt}:${notification.fromTeam}:${notification.toTeam}`
    : "";
}

function getSupportQueueNotificationTitle(notification: PendingSupportQueueNotification) {
  if (notification.reason === "support_session_requested") {
    return "Support session requested";
  }

  return "New support ticket";
}

function getArchiveActionButtonClassName(isArchived: boolean, className?: string) {
  return cn(
    isArchived
      ? "border-emerald-200 bg-emerald-50 text-emerald-700 shadow-sm hover:border-emerald-300 hover:bg-emerald-100 hover:text-emerald-800"
      : "border-[#DDD6FE] bg-[#F7F5FF] text-[#33265A] hover:border-[#C4B5FD] hover:bg-[#F0E9FF] hover:text-primary",
    className,
  );
}

function formatArchivedTicketLabel(ticket: Pick<TicketSummary, "archivedAt" | "archivedByName" | "archivedByUsername">) {
  const archivedAtLabel = ticket.archivedAt ? formatDateTime(ticket.archivedAt) : "Unknown date";
  const archivedByLabel = ticket.archivedByName || ticket.archivedByUsername;
  return archivedByLabel ? `${archivedAtLabel} by ${archivedByLabel}` : archivedAtLabel;
}

function createCoverageCardId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `coverage-card-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeCoverageSessionNumberValue(value: string) {
  return value.replace(/^\s*No\.?\s*/i, "");
}

function extractCoverageSessionDetailHeaderValue(sessionDetails: string, label: string) {
  const line = sessionDetails
    .split("\n")
    .map((item) => item.trim())
    .find((item) => item.toLowerCase().startsWith(`${label.toLowerCase()}:`));

  return line ? line.slice(label.length + 1).trim() : "";
}

function buildCoverageTutorSessionDetails(inquiry: string) {
  const parsedInquiry = parseCoverageInquiry(inquiry);
  if (!parsedInquiry) {
    return "";
  }

  const sessionDates = parsedInquiry.sessionDates || [];
  const sessionNumbers = parsedInquiry.sessionNumbers || [];
  const sessionSubjects = parsedInquiry.sessionSubjects || [];
  const sessionDetailLines = Array.from({
    length: Math.max(sessionDates.length, sessionNumbers.length, sessionSubjects.length),
  })
    .map((_, index) => {
      const sessionParts = [
        sessionDates[index]?.trim() || "",
        sessionNumbers[index]?.trim() ? `No. ${sessionNumbers[index]?.trim()}` : "",
        sessionSubjects[index]?.trim() ? `${sessionSubjects[index]?.trim()}` : "",
      ].filter(Boolean);

      return sessionParts.length > 0 ? `${index + 1}. ${sessionParts.join(" | ")}` : "";
    })
    .filter(Boolean);

  return [
    parsedInquiry.module ? `Module: ${parsedInquiry.module}` : "",
    parsedInquiry.time ? `Preferred Time: ${parsedInquiry.time}` : "",
    sessionDetailLines.length > 0 ? "Sessions:" : "",
    ...sessionDetailLines,
  ]
    .filter(Boolean)
    .join("\n");
}

function buildCoverageTutorSessionDetailsFromGroups(
  inquiry: string,
  currentSessionDetails: string,
  groups: CoverageSessionAttachmentGroup[],
) {
  const parsedInquiry = parseCoverageInquiry(inquiry);
  const moduleValue = extractCoverageSessionDetailHeaderValue(currentSessionDetails, "Module")
    || parsedInquiry?.module
    || "";
  const preferredTimeValue = extractCoverageSessionDetailHeaderValue(currentSessionDetails, "Preferred Time")
    || parsedInquiry?.time
    || "";
  const sessionLines = groups
    .map((group, index) => {
      const sessionNumber = normalizeCoverageSessionNumberValue(group.number).trim();
      const sessionParts = [
        group.date.trim(),
        sessionNumber ? `No. ${sessionNumber}` : "",
        group.subject.trim(),
      ].filter(Boolean);

      return sessionParts.length > 0 ? `${index + 1}. ${sessionParts.join(" | ")}` : "";
    })
    .filter(Boolean);

  return [
    moduleValue ? `Module: ${moduleValue}` : "",
    preferredTimeValue ? `Preferred Time: ${preferredTimeValue}` : "",
    sessionLines.length > 0 ? "Sessions:" : "",
    ...sessionLines,
  ]
    .filter(Boolean)
    .join("\n");
}

function buildCoverageSessionFileGroups(
  inquiry: string,
  existingGroups: CoverageSessionAttachmentGroup[] = [],
): CoverageSessionAttachmentGroup[] {
  const parsedInquiry = parseCoverageInquiry(inquiry);
  if (!parsedInquiry) {
    return existingGroups;
  }

  const sessionDates = parsedInquiry.sessionDates || [];
  const sessionNumbers = parsedInquiry.sessionNumbers || [];
  const sessionSubjects = parsedInquiry.sessionSubjects || [];
  const sessionCount = Math.max(sessionDates.length, sessionNumbers.length, sessionSubjects.length, existingGroups.length);
  if (sessionCount === 0) {
    return existingGroups;
  }

  const existingById = new Map(existingGroups.map((group) => [group.id, group]));

  return Array.from({ length: sessionCount }).map((_, index) => {
    const id = `session-${index + 1}`;
    const existingGroup = existingById.get(id) || existingGroups[index];
    const date = existingGroup ? existingGroup.date : sessionDates[index]?.trim() || "";
    const number = existingGroup ? existingGroup.number : sessionNumbers[index]?.trim() || "";
    const subject = existingGroup ? existingGroup.subject : sessionSubjects[index]?.trim() || "";

    return {
      id,
      label: existingGroup?.label || `Session ${index + 1}`,
      date,
      number,
      subject,
      attachments: existingGroup?.attachments || [],
    };
  });
}

function normalizeCoverageSessionFileGroups(
  groups: CoverageSessionAttachmentGroup[] | null | undefined,
  inquiry = "",
): CoverageSessionAttachmentGroup[] {
  const normalizedGroups = Array.isArray(groups)
    ? groups.flatMap((group, index) => {
        if (!group || typeof group !== "object") {
          return [];
        }

        const attachments = Array.isArray(group.attachments)
          ? group.attachments
            .map((file) => normalizeCoverageCardAttachment(file))
            .filter((file): file is CoverageCardAttachment => Boolean(file))
          : [];

        return [{
          id: group.id || `session-${index + 1}`,
          label: group.label || `Session ${index + 1}`,
          date: group.date || "",
          number: group.number || "",
          subject: group.subject || "",
          attachments,
        }];
      })
    : [];

  return buildCoverageSessionFileGroups(inquiry, normalizedGroups);
}

function serializeCoverageSessionFileGroupsForRequest(
  groups: CoverageSessionAttachmentGroup[] | null | undefined,
): CoverageSessionAttachmentGroup[] {
  return (groups || []).map((group, index) => ({
    id: group.id || `session-${index + 1}`,
    label: group.label || `Session ${index + 1}`,
    date: group.date || "",
    number: group.number || "",
    subject: group.subject || "",
    attachments: (group.attachments || [])
      .filter((attachment) => !attachment.file)
      .map(serializeCoverageCardAttachmentForRequest),
  }));
}

function normalizeCoverageSelectedSessionIds(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const seenIds = new Set<string>();
  return value.flatMap((rawId) => {
    const sessionId = String(rawId || "").trim();
    if (!sessionId || seenIds.has(sessionId)) {
      return [];
    }

    seenIds.add(sessionId);
    return [sessionId];
  });
}

function getCoverageCardSelectedSessionIds(
  card: Pick<CoverageWorkflowCard, "selectedSessionIds">,
  groups: CoverageSessionAttachmentGroup[],
) {
  const allSessionIds = groups.map((group) => group.id).filter(Boolean);
  const availableSessionIds = new Set(allSessionIds);
  const selectedIds = normalizeCoverageSelectedSessionIds(card.selectedSessionIds)
    .filter((sessionId) => availableSessionIds.has(sessionId));

  return selectedIds.length > 0 ? selectedIds : allSessionIds;
}

function filterCoverageSessionGroupsByCardSelection(
  card: Pick<CoverageWorkflowCard, "selectedSessionIds">,
  groups: CoverageSessionAttachmentGroup[],
) {
  const selectedIds = new Set(getCoverageCardSelectedSessionIds(card, groups));
  return groups.filter((group) => selectedIds.has(group.id));
}

function CoverageInquirySummary({ inquiry }: { inquiry: string }) {
  const parsedInquiry = parseCoverageInquiry(inquiry);
  if (!parsedInquiry) {
    return null;
  }

  const sessionDates = parsedInquiry.sessionDates || [];
  const sessionNumbers = parsedInquiry.sessionNumbers || [];
  const sessionSubjects = parsedInquiry.sessionSubjects || [];
  const sessionCount = Math.max(sessionDates.length, sessionNumbers.length, sessionSubjects.length, 1);

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-[28px] border border-primary/15 bg-gradient-to-br from-primary/[0.08] via-white to-fuchsia-50/70 shadow-[0_18px_40px_rgba(82,54,188,0.10)]">
        <div className="border-b border-primary/10 px-4 py-3 sm:px-5">
          <div className="inline-flex items-center rounded-full border border-primary/15 bg-white/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary shadow-sm">
            Coverage Session Request
          </div>
        </div>
        <div className="grid gap-4 px-4 py-4 sm:grid-cols-2 sm:px-5">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Tutor</div>
            <div className="mt-1 text-[15px] font-semibold text-foreground">{parsedInquiry.tutor || "-"}</div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Module</div>
            <div className="mt-1 text-[15px] font-semibold text-foreground">{parsedInquiry.module || "-"}</div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Preferred Time</div>
            <div className="mt-1 text-[15px] font-semibold text-foreground">{parsedInquiry.time || "-"}</div>
          </div>
        </div>
      </div>

      <div className="grid gap-3">
        {Array.from({ length: sessionCount }).map((_, index) => {
          const sessionDate = sessionDates[index]?.trim() || "";
          const sessionNumber = sessionNumbers[index]?.trim() || "";
          const sessionSubject = sessionSubjects[index]?.trim()
            || (sessionSubjects.length === 1 ? sessionSubjects[0]?.trim() || "" : "");

          if (!sessionDate && !sessionNumber && !sessionSubject && index > 0) {
            return null;
          }

          return (
            <div
              key={`${sessionDate || "session"}-${index}`}
              className="rounded-[26px] border border-primary/12 bg-white/92 px-4 py-3.5 shadow-[0_14px_30px_rgba(82,54,188,0.07)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-foreground">Session {index + 1}</div>
                <div className="inline-flex items-center rounded-full border border-primary/12 bg-primary/[0.06] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                  Planned Session
                </div>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Date</div>
                  <div className="mt-1 text-sm font-semibold text-foreground">{sessionDate || "-"}</div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Number</div>
                  <div className="mt-1 text-sm font-semibold text-foreground">{sessionNumber || "-"}</div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Subject</div>
                  <div className="mt-1 text-sm font-semibold text-foreground">{sessionSubject || "-"}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function buildCoverageCardActorFields(
  admin: Pick<AdminSession, "id" | "fullName" | "username"> | null | undefined,
  prefix: "created" | "updated",
): Partial<CoverageWorkflowCard> {
  if (!admin) {
    return {};
  }

  const actorName = admin.fullName || admin.username || "";
  if (prefix === "created") {
    return {
      createdByAgentId: admin.id || null,
      createdByAgentName: actorName,
      createdByAgentUsername: admin.username || "",
    };
  }

  return {
    updatedByAgentId: admin.id || null,
    updatedByAgentName: actorName,
    updatedByAgentUsername: admin.username || "",
  };
}

function createCoverageTutorChoiceCard(
  inquiry: string,
  currentAdmin?: Pick<AdminSession, "id" | "fullName" | "username"> | null,
): CoverageWorkflowCard {
  const timestamp = new Date().toISOString();
  const parsedInquiry = parseCoverageInquiry(inquiry);
  const sessionFiles = buildCoverageSessionFileGroups(inquiry);

  return {
    id: createCoverageCardId(),
    type: "tutor_choice",
    title: "",
    note: "",
    tutor: parsedInquiry?.tutor || "",
    tutorEmail: "",
    coach: "",
    coachEmail: "",
    sessionDetails: buildCoverageTutorSessionDetails(inquiry),
    replyText: "",
    requestStatus: "draft",
    replyOutcome: "",
    locked: false,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...buildCoverageCardActorFields(currentAdmin, "created"),
    ...buildCoverageCardActorFields(currentAdmin, "updated"),
    submittedAt: "",
    respondedAt: "",
    relatedTutorChoiceCardId: "",
    requestSubmittedByAgentId: null,
    requestSubmittedByAgentName: "",
    requestSubmittedByAgentUsername: "",
    responseToken: "",
    emailDeliveryStatus: "",
    emailDeliveryUpdatedAt: "",
    emailDeliveryMessageId: "",
    emailDeliveryThreadId: "",
    emailDeliveryError: "",
    sessionStartAt: "",
    sessionEndAt: "",
    confirmedAt: "",
    confirmedByAgentId: null,
    confirmedByAgentName: "",
    confirmedByAgentUsername: "",
    presentationFiles: [],
    selectedSessionIds: sessionFiles.map((group) => group.id),
    sessionFiles,
  };
}

function createCoverageNoteCard(
  currentAdmin?: Pick<AdminSession, "id" | "fullName" | "username"> | null,
): CoverageWorkflowCard {
  const timestamp = new Date().toISOString();

  return {
    id: createCoverageCardId(),
    type: "note",
    title: "",
    note: "",
    tutor: "",
    tutorEmail: "",
    coach: "",
    coachEmail: "",
    sessionDetails: "",
    replyText: "",
    requestStatus: "draft",
    replyOutcome: "",
    locked: false,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...buildCoverageCardActorFields(currentAdmin, "created"),
    ...buildCoverageCardActorFields(currentAdmin, "updated"),
    submittedAt: "",
    respondedAt: "",
    relatedTutorChoiceCardId: "",
    requestSubmittedByAgentId: null,
    requestSubmittedByAgentName: "",
    requestSubmittedByAgentUsername: "",
    responseToken: "",
    emailDeliveryStatus: "",
    emailDeliveryUpdatedAt: "",
    emailDeliveryMessageId: "",
    emailDeliveryThreadId: "",
    emailDeliveryError: "",
    sessionStartAt: "",
    sessionEndAt: "",
    confirmedAt: "",
    confirmedByAgentId: null,
    confirmedByAgentName: "",
    confirmedByAgentUsername: "",
    presentationFiles: [],
    selectedSessionIds: [],
    sessionFiles: [],
  };
}

function isOpenCoverageTutorChoiceDraft(card: CoverageWorkflowCard) {
  return card.type === "tutor_choice"
    && !card.locked
    && !card.submittedAt
    && normalizeCoverageTutorRequestStatus(card.requestStatus) === "draft";
}

function normalizeCoverageCardAttachment(attachment: CoverageCardAttachment | null | undefined): CoverageCardAttachment | null {
  const dataUrl = attachment?.dataUrl?.startsWith("data:") ? attachment.dataUrl : "";
  const storageUrl = attachment?.storageUrl || "";
  const storageKey = attachment?.storageKey || "";
  const objectUrl = attachment?.objectUrl || "";
  if (!dataUrl && !storageUrl && !storageKey && !objectUrl) {
    return null;
  }

  return {
    id: attachment.id || createCoverageCardId(),
    name: attachment.name || "attachment",
    mimeType: attachment.mimeType || "application/octet-stream",
    size: Number(attachment.size || 0),
    dataUrl,
    storageUrl,
    storageKey,
    attachmentId: attachment.attachmentId ?? null,
    objectUrl,
    ...(attachment.file ? { file: attachment.file } : {}),
  };
}

function serializeCoverageCardAttachmentForRequest(attachment: CoverageCardAttachment): CoverageCardAttachment {
  return {
    id: attachment.id || createCoverageCardId(),
    name: attachment.name || "attachment",
    mimeType: attachment.mimeType || "application/octet-stream",
    size: Number(attachment.size || 0),
    dataUrl: attachment.dataUrl?.startsWith("data:") ? attachment.dataUrl : "",
    storageUrl: attachment.storageUrl || "",
    storageKey: attachment.storageKey || "",
    attachmentId: attachment.attachmentId ?? null,
  };
}

function normalizeCoverageTutorRequestStatus(status: unknown): CoverageTutorRequestStatus {
  switch (status) {
    case "requested":
    case "pending":
      return "requested";
    case "accepted":
      return "accepted";
    case "refused":
    case "rejected":
      return "refused";
    default:
      return "draft";
  }
}

function normalizeCoverageTutorEmailDeliveryStatus(status: unknown): CoverageTutorEmailDeliveryStatus {
  switch (status) {
    case "pending":
    case "queued":
      return "pending";
    case "sent":
    case "delivered":
    case "success":
    case "succeeded":
      return "sent";
    case "failed":
    case "failure":
    case "error":
      return "failed";
    default:
      return "";
  }
}

function normalizeCoverageTutorReplyOutcome(outcome: unknown): CoverageTutorReplyOutcome {
  switch (outcome) {
    case "accepted":
      return "accepted";
    case "refused":
    case "rejected":
      return "refused";
    default:
      return "";
  }
}

function normalizeCoverageWorkflowCards(cards: CoverageWorkflowCard[] | null | undefined): CoverageWorkflowCard[] {
  const allowedTypes: CoverageWorkflowCardType[] = ["tutor_choice", "tutor_reply", "note"];

  return Array.isArray(cards)
    ? cards.flatMap((card) => {
        if (!card || !allowedTypes.includes(card.type)) {
          return [];
        }

        const requestStatus = normalizeCoverageTutorRequestStatus(card.requestStatus);
        const emailDeliveryStatus = normalizeCoverageTutorEmailDeliveryStatus(card.emailDeliveryStatus);
        const replyOutcome = normalizeCoverageTutorReplyOutcome(card.replyOutcome);
        const presentationFiles = Array.isArray(card.presentationFiles)
          ? card.presentationFiles
            .map((file) => normalizeCoverageCardAttachment(file))
            .filter((file): file is CoverageCardAttachment => Boolean(file))
          : [];
        const sessionFiles = normalizeCoverageSessionFileGroups(card.sessionFiles);

        return [{
          id: card.id || createCoverageCardId(),
          type: card.type,
          title: card.title || "",
          note: card.note || "",
          tutor: card.tutor || "",
          tutorEmail: card.tutorEmail || "",
          coach: card.coach || "",
          coachEmail: card.coachEmail || "",
          sessionDetails: card.sessionDetails || "",
          replyText: card.replyText || "",
          requestStatus,
          replyOutcome,
          locked: Boolean(card.locked),
          createdAt: card.createdAt || "",
          updatedAt: card.updatedAt || "",
          createdByAgentId: card.createdByAgentId ?? null,
          createdByAgentName: card.createdByAgentName || "",
          createdByAgentUsername: card.createdByAgentUsername || "",
          updatedByAgentId: card.updatedByAgentId ?? null,
          updatedByAgentName: card.updatedByAgentName || "",
          updatedByAgentUsername: card.updatedByAgentUsername || "",
          submittedAt: card.submittedAt || "",
          respondedAt: card.respondedAt || "",
          relatedTutorChoiceCardId: card.relatedTutorChoiceCardId || "",
          requestSubmittedByAgentId: card.requestSubmittedByAgentId ?? null,
          requestSubmittedByAgentName: card.requestSubmittedByAgentName || "",
          requestSubmittedByAgentUsername: card.requestSubmittedByAgentUsername || "",
          responseToken: card.responseToken || "",
          emailDeliveryStatus,
          emailDeliveryUpdatedAt: card.emailDeliveryUpdatedAt || "",
          emailDeliveryMessageId: card.emailDeliveryMessageId || "",
          emailDeliveryThreadId: card.emailDeliveryThreadId || "",
          emailDeliveryError: card.emailDeliveryError || "",
          emailDeliveryRetryCount: Math.max(Number(card.emailDeliveryRetryCount || 0) || 0, 0),
          sessionStartAt: card.sessionStartAt || "",
          sessionEndAt: card.sessionEndAt || "",
          confirmedAt: card.confirmedAt || "",
          confirmedByAgentId: card.confirmedByAgentId ?? null,
          confirmedByAgentName: card.confirmedByAgentName || "",
          confirmedByAgentUsername: card.confirmedByAgentUsername || "",
          presentationFiles,
          selectedSessionIds: normalizeCoverageSelectedSessionIds(card.selectedSessionIds),
          sessionFiles,
        }];
      })
    : [];
}

function getCoverageWorkflowCardSortTimestamp(card: Pick<CoverageWorkflowCard, "createdAt" | "updatedAt">) {
  const createdTimestamp = Date.parse(card.createdAt || "");
  if (!Number.isNaN(createdTimestamp)) {
    return createdTimestamp;
  }

  const updatedTimestamp = Date.parse(card.updatedAt || "");
  if (!Number.isNaN(updatedTimestamp)) {
    return updatedTimestamp;
  }

  return 0;
}

function sortCoverageWorkflowCardsForDisplay(cards: CoverageWorkflowCard[]): CoverageWorkflowCard[] {
  return [...cards].sort((leftCard, rightCard) => (
    getCoverageWorkflowCardSortTimestamp(rightCard) - getCoverageWorkflowCardSortTimestamp(leftCard)
  ));
}

function buildDocumentationCardActorFields(
  admin: Pick<AdminSession, "id" | "fullName" | "username"> | null | undefined,
  prefix: "created" | "updated",
): Partial<DocumentationWorkflowCard> {
  if (!admin) {
    return {};
  }

  const actorName = admin.fullName || admin.username || "";
  if (prefix === "created") {
    return {
      createdByAgentId: admin.id || null,
      createdByAgentName: actorName,
      createdByAgentUsername: admin.username || "",
    };
  }

  return {
    updatedByAgentId: admin.id || null,
    updatedByAgentName: actorName,
    updatedByAgentUsername: admin.username || "",
  };
}

function createDocumentationCard(
  currentAdmin?: Pick<AdminSession, "id" | "fullName" | "username"> | null,
): DocumentationWorkflowCard {
  const timestamp = new Date().toISOString();

  return {
    id: createCoverageCardId(),
    inquiry: "",
    symptoms: "",
    errors: "",
    steps: "",
    resources: "",
    attachments: [],
    locked: false,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...buildDocumentationCardActorFields(currentAdmin, "created"),
    ...buildDocumentationCardActorFields(currentAdmin, "updated"),
  };
}

function normalizeDocumentationWorkflowCards(
  cards: DocumentationWorkflowCard[] | null | undefined,
): DocumentationWorkflowCard[] {
  return Array.isArray(cards)
    ? cards.flatMap((card) => {
        if (!card) {
          return [];
        }

        return [{
          id: card.id || createCoverageCardId(),
          inquiry: card.inquiry || "",
          symptoms: card.symptoms || "",
          errors: card.errors || "",
          steps: card.steps || "",
          resources: card.resources || "",
          attachments: Array.isArray(card.attachments)
            ? card.attachments
              .map((file) => normalizeCoverageCardAttachment(file))
              .filter((file): file is CoverageCardAttachment => Boolean(file))
            : [],
          locked: Boolean(card.locked),
          createdAt: card.createdAt || "",
          updatedAt: card.updatedAt || "",
          createdByAgentId: card.createdByAgentId ?? null,
          createdByAgentName: card.createdByAgentName || "",
          createdByAgentUsername: card.createdByAgentUsername || "",
          updatedByAgentId: card.updatedByAgentId ?? null,
          updatedByAgentName: card.updatedByAgentName || "",
          updatedByAgentUsername: card.updatedByAgentUsername || "",
        }];
      })
    : [];
}

function getDocumentationWorkflowCardSortTimestamp(card: Pick<DocumentationWorkflowCard, "createdAt" | "updatedAt">) {
  const createdTimestamp = Date.parse(card.createdAt || "");
  if (!Number.isNaN(createdTimestamp)) {
    return createdTimestamp;
  }

  const updatedTimestamp = Date.parse(card.updatedAt || "");
  if (!Number.isNaN(updatedTimestamp)) {
    return updatedTimestamp;
  }

  return 0;
}

function sortDocumentationWorkflowCardsForDisplay(cards: DocumentationWorkflowCard[]): DocumentationWorkflowCard[] {
  return [...cards].sort((leftCard, rightCard) => (
    getDocumentationWorkflowCardSortTimestamp(rightCard) - getDocumentationWorkflowCardSortTimestamp(leftCard)
  ));
}

function isDocumentationCardEmpty(card: Pick<DocumentationWorkflowCard, "inquiry" | "symptoms" | "errors" | "steps" | "resources" | "attachments">) {
  return [card.inquiry, card.symptoms, card.errors, card.steps, card.resources]
    .every((value) => !(value || "").trim())
    && card.attachments.length === 0;
}

function buildDocumentationCardTimestampLabel(card: DocumentationWorkflowCard) {
  if (!card.createdAt) {
    return "Created time unavailable";
  }

  const createdBy = card.createdByAgentName || card.createdByAgentUsername || "";
  const updatedBy = card.updatedByAgentName || card.updatedByAgentUsername || "";
  const createdLabel = `Created ${formatDateTime(card.createdAt)}${createdBy ? ` by ${createdBy}` : ""}`;
  if (card.updatedAt && card.updatedAt !== card.createdAt) {
    return `${createdLabel} | Edited ${formatDateTime(card.updatedAt)}${updatedBy ? ` by ${updatedBy}` : ""}`;
  }

  return createdLabel;
}

function freezeDocumentationCardsForSave(documentation: AdminDocumentation): AdminDocumentation {
  const timestamp = new Date().toISOString();
  const nextCards = documentation.documentationCards.flatMap((card) => {
    if (!card.locked && isDocumentationCardEmpty(card)) {
      return [];
    }

    if (card.locked) {
      return [card];
    }

    return [{
      ...card,
      locked: true,
      updatedAt: timestamp,
    }];
  });
  const latestCard = sortDocumentationWorkflowCardsForDisplay(nextCards)[0];

  return {
    ...documentation,
    documentationCards: nextCards,
    inquiry: latestCard?.inquiry || documentation.inquiry,
    symptoms: latestCard?.symptoms || documentation.symptoms,
    errors: latestCard?.errors || documentation.errors,
    steps: latestCard?.steps || documentation.steps,
    resources: latestCard?.resources || documentation.resources,
  };
}

function serializeStandardDocumentationForRequest(documentation: AdminDocumentation): AdminDocumentation {
  return {
    ...documentation,
    documentationCards: documentation.documentationCards.map((card) => ({
      ...card,
      attachments: card.attachments.map(serializeCoverageCardAttachmentForRequest),
    })),
  };
}

function serializeCoverageDocumentationForRequest(documentation: AdminDocumentation): AdminDocumentation {
  return {
    ...documentation,
    coverageCards: documentation.coverageCards.map((card) => ({
      ...card,
      presentationFiles: card.presentationFiles.map(serializeCoverageCardAttachmentForRequest),
      sessionFiles: serializeCoverageSessionFileGroupsForRequest(card.sessionFiles),
    })),
    documentationCards: documentation.documentationCards.map((card) => ({
      ...card,
      attachments: card.attachments.map(serializeCoverageCardAttachmentForRequest),
    })),
  };
}

function getDocumentationUploadFiles(documentation: AdminDocumentation | null): File[] {
  if (!documentation) {
    return [];
  }

  return documentation.documentationCards.flatMap((card) => (
    card.attachments.flatMap((attachment) => (attachment.file ? [attachment.file] : []))
  ));
}

function revokeDocumentationDraftObjectUrls(documentation: AdminDocumentation | null) {
  documentation?.documentationCards.forEach((card) => {
    card.attachments.forEach(revokeCoverageAttachmentObjectUrl);
  });
}

function getCoverageAttachmentSource(file: Pick<CoverageCardAttachment, "dataUrl" | "objectUrl" | "storageUrl"> | null | undefined) {
  return file?.dataUrl || file?.objectUrl || file?.storageUrl || "";
}

function getCoverageAttachmentPreviewKind(file: Pick<CoverageCardAttachment, "mimeType" | "dataUrl" | "objectUrl" | "storageUrl"> | null | undefined) {
  const mimeType = (file?.mimeType || "").toLowerCase();
  const source = getCoverageAttachmentSource(file).toLowerCase();

  if (mimeType.startsWith("image/") || source.startsWith("data:image/")) {
    return "image";
  }

  if (mimeType === "application/pdf" || source.startsWith("data:application/pdf")) {
    return "pdf";
  }

  return "unsupported";
}

function TicketEvidenceList({ title, files }: { title: string; files: AttachmentItem[] }) {
  if (files.length === 0) return null;

  return (
    <section className="space-y-2 rounded-2xl border p-4">
      <div className="text-sm font-semibold">{title}</div>
      <p className="text-xs text-muted-foreground">Saved on this ticket for support staff.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {files.map((file) => (
          <div key={file.id} className="flex items-center gap-3 rounded-xl border bg-secondary/20 p-3">
            {(file.mimeType || "").startsWith("image/") && file.storageUrl ? (
              <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-secondary/40">
                <AttachmentThumbnail src={file.storageUrl} alt={file.name} />
              </span>
            ) : <FileText className="h-8 w-8 shrink-0 text-muted-foreground" />}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium" title={file.name}>{file.name}</div>
              <div className="text-xs text-muted-foreground">{formatBytes(file.size)}</div>
            </div>
            {file.storageUrl ? (
              <Button type="button" variant="outline" size="sm" onClick={() => window.open(file.storageUrl || "", "_blank", "noopener,noreferrer")}>Open</Button>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

function getRequesterEvidenceAttachments(attachments: AttachmentItem[]): AttachmentItem[] {
  return attachments.filter((attachment) => {
    const source = typeof attachment.metadata?.source === "string"
      ? attachment.metadata.source.trim().toLowerCase()
      : "";
    return !nonRequesterAttachmentSources.has(source);
  });
}

function getClosureEvidenceAttachments(attachments: AttachmentItem[]): AttachmentItem[] {
  return attachments.filter((attachment) => {
    const source = typeof attachment.metadata?.source === "string"
      ? attachment.metadata.source.trim().toLowerCase()
      : "";
    return source === "closure_evidence" || source === "closure_email";
  });
}

function getProgressEvidenceAttachments(attachments: AttachmentItem[]): AttachmentItem[] {
  return attachments.filter((file) => file.metadata?.source === "progress_evidence");
}

function toAttachmentPreviewItem(file: AttachmentItem): AttachmentPreviewItem {
  return {
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    size: file.size,
    source: file.storageUrl || "",
  };
}

function getNavigableRequesterImages(attachments: AttachmentItem[]): AttachmentPreviewItem[] {
  return getRequesterEvidenceAttachments(attachments)
    .filter((file) => Boolean(file.storageUrl))
    .map(toAttachmentPreviewItem)
    .filter((file) => getAttachmentPreviewKind(file) === "image");
}

function getNavigableEvidenceImages(attachments: AttachmentItem[], tab: string): AttachmentPreviewItem[] {
  if (tab === "requester") return getNavigableRequesterImages(attachments);

  return [...getProgressEvidenceAttachments(attachments), ...getClosureEvidenceAttachments(attachments)]
    .filter((file) => Boolean(file.storageUrl))
    .map(toAttachmentPreviewItem)
    .filter((file) => getAttachmentPreviewKind(file) === "image");
}

function getAttachmentPreviewKind(file: Pick<AttachmentPreviewItem, "mimeType" | "source"> | null | undefined) {
  const mimeType = (file?.mimeType || "").toLowerCase();
  const source = (file?.source || "").toLowerCase();

  if (mimeType.startsWith("image/") || source.startsWith("data:image/")) {
    return "image";
  }

  if (mimeType === "application/pdf" || source.startsWith("data:application/pdf") || source.endsWith(".pdf")) {
    return "pdf";
  }

  if (mimeType.startsWith("video/") || source.startsWith("data:video/")) {
    return "video";
  }

  return "unsupported";
}

function shouldFetchAttachmentPreviewSource(source: string) {
  const normalizedSource = source.trim();
  if (!normalizedSource || normalizedSource.startsWith("data:") || normalizedSource.startsWith("blob:")) {
    return false;
  }

  if (typeof window === "undefined") {
    return false;
  }

  try {
    return new URL(normalizedSource, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

function isValidCoverageTutorEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function hasCoverageTimestampUpdate(createdAt: string, updatedAt: string) {
  return Boolean(createdAt && updatedAt && createdAt !== updatedAt);
}

function buildCoverageTimestampLabel(createdAt: string, updatedAt: string) {
  if (!createdAt) {
    return "Created time unavailable";
  }

  if (hasCoverageTimestampUpdate(createdAt, updatedAt)) {
    return `Created ${formatDateTime(createdAt)} • Edited ${formatDateTime(updatedAt)}`;
  }

  return `Created ${formatDateTime(createdAt)}`;
}

function buildCoverageCardTimestampLabel(createdAt: string, updatedAt: string) {
  return buildCoverageTimestampLabel(createdAt, updatedAt).replace(" â€¢ ", " | ");
}

function getCoverageCardActorDisplayName(
  card: Pick<
    CoverageWorkflowCard,
    | "createdByAgentName"
    | "createdByAgentUsername"
    | "updatedByAgentName"
    | "updatedByAgentUsername"
    | "requestSubmittedByAgentName"
    | "requestSubmittedByAgentUsername"
  >,
  type: "created" | "updated",
) {
  if (type === "created") {
    return card.createdByAgentName || card.createdByAgentUsername || "";
  }

  return card.updatedByAgentName || card.updatedByAgentUsername || "";
}

function getCoverageCardSubmittedByDisplayName(
  card: Pick<CoverageWorkflowCard, "requestSubmittedByAgentName" | "requestSubmittedByAgentUsername">,
) {
  return card.requestSubmittedByAgentName || card.requestSubmittedByAgentUsername || "";
}

function buildCoverageCardMetaLabel(card: CoverageWorkflowCard) {
  if (!card.createdAt) {
    return "Created time unavailable";
  }

  const createdBy = getCoverageCardActorDisplayName(card, "created");
  const updatedBy = getCoverageCardActorDisplayName(card, "updated");
  const submittedBy = getCoverageCardSubmittedByDisplayName(card);
  const createdLabel = `Created ${formatDateTime(card.createdAt)}${createdBy ? ` by ${createdBy}` : ""}`;
  const submittedLabel = !createdBy && submittedBy ? ` | Sent by ${submittedBy}` : "";
  if (!hasCoverageTimestampUpdate(card.createdAt, card.updatedAt)) {
    return `${createdLabel}${submittedLabel}`;
  }

  return `${createdLabel} | Edited ${formatDateTime(card.updatedAt)}${updatedBy ? ` by ${updatedBy}` : ""}${submittedLabel}`;
}

function summarizeCoverageTutorRequestDetails(sessionDetails: string) {
  const lines = sessionDetails
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const moduleLine = lines.find((line) => line.toLowerCase().startsWith("module:"));
  const preferredTimeLine = lines.find((line) => line.toLowerCase().startsWith("preferred time:"));
  const sessionLines = lines.filter((line) => /^\d+\.\s/.test(line));

  return {
    moduleLine: moduleLine || "",
    preferredTimeLine: preferredTimeLine || "",
    sessionLines,
    sessionCount: sessionLines.length,
  };
}

function canConfirmCoverageReplyCard(card: Pick<CoverageWorkflowCard, "replyOutcome" | "confirmedAt" | "sessionStartAt">) {
  if (card.replyOutcome !== "accepted" || Boolean(card.confirmedAt)) {
    return false;
  }

  const sessionStartMs = Date.parse(card.sessionStartAt || "");
  if (Number.isNaN(sessionStartMs)) {
    return false;
  }

  return Date.now() >= sessionStartMs;
}

function getCoverageReplyCardTimingMessage(card: Pick<CoverageWorkflowCard, "replyOutcome" | "sessionStartAt" | "sessionEndAt">) {
  if (card.replyOutcome !== "accepted") {
    return "Tutor reply saved.";
  }

  const sessionStartMs = Date.parse(card.sessionStartAt || "");
  const sessionEndMs = Date.parse(card.sessionEndAt || "");
  if (Number.isNaN(sessionStartMs)) {
    return "Confirmation becomes available once the workflow provides a structured session time.";
  }

  const startLabel = formatDateTime(card.sessionStartAt || "");
  const endLabel = Number.isNaN(sessionEndMs) ? "" : formatDateTime(card.sessionEndAt || "");
  const sessionWindowLabel = endLabel ? `${startLabel} to ${endLabel}` : startLabel;

  if (Date.now() < sessionStartMs) {
    return `Confirmation becomes available at ${sessionWindowLabel}.`;
  }

  return `Session time reached: ${sessionWindowLabel}.`;
}

function getCoverageTutorRequestLabel(status: CoverageTutorRequestStatus) {
  switch (status) {
    case "requested":
      return "Requested";
    case "accepted":
      return "Accepted";
    case "refused":
      return "Refused";
    default:
      return "";
  }
}

function getCoverageTutorCardStatusLabel(
  requestStatus: CoverageTutorRequestStatus,
  emailDeliveryStatus: CoverageTutorEmailDeliveryStatus,
) {
  if (requestStatus === "requested") {
    if (emailDeliveryStatus === "failed") {
      return "Delivery Failed";
    }
    if (emailDeliveryStatus === "pending") {
      return "Sending Email";
    }
  }

  return getCoverageTutorRequestLabel(requestStatus);
}

function getCoverageTutorCardStatusBadgeClassName(
  requestStatus: CoverageTutorRequestStatus,
  emailDeliveryStatus: CoverageTutorEmailDeliveryStatus,
) {
  if (requestStatus === "requested") {
    if (emailDeliveryStatus === "failed") {
      return "border-destructive/20 bg-destructive/10 text-destructive";
    }
    if (emailDeliveryStatus === "pending") {
      return "border-amber-200 bg-amber-50 text-amber-800";
    }
  }

  return getCoverageTutorRequestBadgeClassName(requestStatus);
}

function normalizeCoverageTutorOptionKey(value: string) {
  return value.trim().toLowerCase();
}

function buildCoverageTutorOptionsForDisplay(
  allTutorOptions: string[],
  sameModuleTutorOptions: string[],
  coachOptions: string[],
  currentTutor: string,
  tutorAvailabilityByKey: Map<string, CoverageTutorAvailabilityItem>,
  showMissingTutorAvailability: boolean,
) {
  const sameModuleTutorKeys = new Set(sameModuleTutorOptions.map(normalizeCoverageTutorOptionKey));
  const tutorOptionKeys = new Set([...allTutorOptions, ...sameModuleTutorOptions].map(normalizeCoverageTutorOptionKey));
  const coachKeys = new Set(coachOptions.map(normalizeCoverageTutorOptionKey));
  const optionIndexesByKey = new Map<string, number>();
  const options: Array<{
    name: string;
    isSameModule: boolean;
    isCoach: boolean;
    availability?: CoverageTutorAvailabilityItem;
  }> = [];

  const addTutorOption = (name: string) => {
    const normalizedName = name.trim();
    const optionKey = normalizeCoverageTutorOptionKey(normalizedName);
    if (!normalizedName) {
      return;
    }

    const existingIndex = optionIndexesByKey.get(optionKey);
    if (existingIndex !== undefined) {
      const existingOption = options[existingIndex];
      options[existingIndex] = {
        ...existingOption,
        isSameModule: existingOption.isSameModule || sameModuleTutorKeys.has(optionKey),
        isCoach: existingOption.isCoach || coachKeys.has(optionKey),
        availability: existingOption.availability || tutorAvailabilityByKey.get(optionKey),
      };
      return;
    }

    optionIndexesByKey.set(optionKey, options.length);
    const availability = tutorAvailabilityByKey.get(optionKey)
      || (showMissingTutorAvailability && tutorOptionKeys.has(optionKey)
        ? {
            tutor: normalizedName,
            status: "no_plan" as CoverageTutorAvailabilityStatus,
            label: "No plan data",
            summary: "No Training_plan rows were returned for this tutor.",
            conflictCount: 0,
            conflicts: [],
            modules: [],
          }
        : undefined);
    options.push({
      name: normalizedName,
      isSameModule: sameModuleTutorKeys.has(optionKey),
      isCoach: coachKeys.has(optionKey),
      availability,
    });
  };

  sameModuleTutorOptions.forEach(addTutorOption);
  allTutorOptions.forEach(addTutorOption);
  coachOptions.forEach(addTutorOption);
  addTutorOption(currentTutor);

  return options;
}

function getCoverageTutorAvailabilityBadgeClassName(status: CoverageTutorAvailabilityStatus) {
  switch (status) {
    case "available":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "busy":
      return "border-rose-200 bg-rose-50 text-rose-700";
    case "no_plan":
      return "border-slate-200 bg-slate-50 text-slate-600";
    default:
      return "border-amber-200 bg-amber-50 text-amber-700";
  }
}

function getCoverageTutorRequestBadgeClassName(status: CoverageTutorRequestStatus) {
  switch (status) {
    case "requested":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "accepted":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "refused":
      return "border-rose-200 bg-rose-50 text-rose-700";
    default:
      return "border-slate-200 bg-slate-50 text-slate-700";
  }
}

function canSendCoverageTutorFollowUp(card: CoverageWorkflowCard) {
  if (card.type !== "tutor_choice") {
    return false;
  }

  const requestStatus = normalizeCoverageTutorRequestStatus(card.requestStatus);
  const emailDeliveryStatus = normalizeCoverageTutorEmailDeliveryStatus(card.emailDeliveryStatus);
  if (requestStatus === "accepted") {
    return true;
  }

  return requestStatus === "requested" && (!emailDeliveryStatus || emailDeliveryStatus === "sent");
}

function canRetryCoverageTutorRequestEmail(card: CoverageWorkflowCard) {
  if (card.type !== "tutor_choice") {
    return false;
  }

  return normalizeCoverageTutorRequestStatus(card.requestStatus) === "requested"
    && normalizeCoverageTutorEmailDeliveryStatus(card.emailDeliveryStatus) === "failed";
}

function getCoverageReplyOutcomeLabel(outcome: CoverageTutorReplyOutcome) {
  switch (outcome) {
    case "accepted":
      return "Accepted";
    case "refused":
      return "Refused";
    default:
      return "Reply";
  }
}

function buildStandardDocumentationDraft(
  ticket: Pick<TicketDetail, "id" | "chatId" | "documentation">,
): AdminDocumentation {
  const normalizedDocumentation = normalizeDocumentationDraft(ticket.documentation);

  return {
    ...normalizedDocumentation,
    chatId: normalizedDocumentation.chatId || ticket.chatId || "",
    ticketId: normalizedDocumentation.ticketId || ticket.id || "",
  };
}

function buildCoverageDocumentationDraft(
  ticket: Pick<TicketDetail, "id" | "inquiry" | "chatId" | "documentation">,
): AdminDocumentation {
  const normalizedDocumentation = normalizeDocumentationDraft(ticket.documentation);
  const coverageInquiry = normalizedDocumentation.inquiry || ticket.inquiry || "";
  const coverageCards = normalizedDocumentation.coverageCards.length > 0
    ? normalizedDocumentation.coverageCards.map((card) => ({
        ...card,
        sessionFiles: buildCoverageSessionFileGroups(coverageInquiry, card.sessionFiles),
      }))
    : [createCoverageTutorChoiceCard(coverageInquiry)];

  return {
    ...normalizedDocumentation,
    inquiry: coverageInquiry,
    chatId: normalizedDocumentation.chatId || ticket.chatId || "",
    ticketId: normalizedDocumentation.ticketId || ticket.id || "",
    coverageCards,
  };
}

function normalizeDocumentationDraft(documentation?: AdminDocumentation | null): AdminDocumentation {
  return {
    inquiry: documentation?.inquiry || "",
    symptoms: documentation?.symptoms || "",
    errors: documentation?.errors || "",
    steps: documentation?.steps || "",
    resources: documentation?.resources || "",
    chatId: documentation?.chatId || "",
    ticketId: documentation?.ticketId || "",
    ticketStatus: documentation?.ticketStatus || "",
    statusReason: documentation?.statusReason || "",
    issuesAddressed: documentation?.issuesAddressed || "",
    escalationAgentId: documentation?.escalationAgentId ?? null,
    escalationAgentName: documentation?.escalationAgentName || "",
    escalationNote: documentation?.escalationNote || "",
    coverageNotes: documentation?.coverageNotes || "",
    coverageCards: normalizeCoverageWorkflowCards(documentation?.coverageCards),
    documentationCards: normalizeDocumentationWorkflowCards(documentation?.documentationCards),
    errorImages: Array.isArray(documentation?.errorImages) ? documentation.errorImages : [],
  };
}

function normalizeConsoleSearchValue(value: string | null | undefined): string {
  return (value || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function compactConsoleSearchValue(value: string | null | undefined): string {
  return normalizeConsoleSearchValue(value).replace(/[\s\-_]+/g, "");
}

function parseAdminDeepLink(search: string) {
  const searchParams = new URLSearchParams(search);
  const requestedView = searchParams.get("view");
  const requestedTicketId = searchParams.get("ticket") || "";
  const requestedScope = searchParams.get("scope");
  const requestedQueueTab = searchParams.get("tab");
  const shouldOpenManagement = requestedView === "management";
  const shouldOpenAdminDashboard = requestedView === "adminDashboard" || requestedView === "admin";
  const shouldOpenCoverage = requestedView === "coverage";
  const shouldOpenTeamDashboard = typeof requestedView === "string" && requestedView.startsWith(teamDashboardViewPrefix);
  const shouldOpenConsole = requestedView === "console" || Boolean(requestedTicketId);
  const requestedTeamView = shouldOpenTeamDashboard
    ? buildTeamDashboardView(requestedView.slice(teamDashboardViewPrefix.length))
    : null;

  return {
    view: shouldOpenManagement
      ? "management" as const
      : shouldOpenConsole
        ? "console" as const
        : shouldOpenAdminDashboard
          ? "adminDashboard" as const
          : shouldOpenCoverage
            ? "coverage" as const
            : requestedTeamView
              ? requestedTeamView
            : "dashboard" as const,
    ticketId: requestedTicketId,
    scope: requestedScope === "all" ? "all" as const : "my" as const,
    queueTab: requestedQueueTab === "closed" ? "closed" as const : "open" as const,
  };
}

function buildConsoleSearchResultUrl({
  pathname,
  ticketId,
  scope,
  queueTab,
}: {
  pathname: string;
  ticketId: string;
  scope: "my" | "all";
  queueTab: "open" | "closed";
}) {
  const nextUrl = new URL(pathname, window.location.origin);
  nextUrl.searchParams.set("view", "console");
  nextUrl.searchParams.set("ticket", ticketId);
  nextUrl.searchParams.set("scope", scope);
  nextUrl.searchParams.set("tab", queueTab);
  return nextUrl.toString();
}

function shouldRouteConsoleChatToMyOpenQueue({
  currentScope,
  currentQueueTab,
  ticket,
  sessionAgentId,
}: {
  currentScope: "my" | "all";
  currentQueueTab: "open" | "closed";
  ticket: Pick<TicketSummary, "assignedAgentId" | "chatState">;
  sessionAgentId: number | null | undefined;
}) {
  return (
    currentScope === "all"
    && currentQueueTab === "open"
    && ticket.chatState !== "closed"
    && Boolean(sessionAgentId)
    && ticket.assignedAgentId === sessionAgentId
  );
}

function getConsoleDurationStartInfo(ticket: Pick<TicketSummary, "queueAssignedAt" | "liveChatRequestedAt">) {
  const assignedAt = parseTimestampMs(ticket.queueAssignedAt);
  if (assignedAt !== null) {
    return {
      startedAt: assignedAt,
      sourceLabel: "Assigned",
    };
  }

  const liveChatStartedAt = parseTimestampMs(ticket.liveChatRequestedAt);
  if (liveChatStartedAt !== null) {
    return {
      startedAt: liveChatStartedAt,
      sourceLabel: "Live chat",
    };
  }

  return null;
}

function getConsoleDurationEndTimestamp(
  ticket: Pick<TicketDetail, "chatState" | "lastMessageAt" | "closedAt" | "updatedAt">,
  nowTimestamp: number,
) {
  if (ticket.chatState !== "closed") {
    return nowTimestamp;
  }

  return (
    parseTimestampMs(ticket.lastMessageAt)
    ?? parseTimestampMs(ticket.closedAt)
    ?? parseTimestampMs(ticket.updatedAt)
    ?? nowTimestamp
  );
}

function parseTimestampMs(value: string | null | undefined) {
  const parsedValue = Date.parse(value || "");
  return Number.isNaN(parsedValue) ? null : parsedValue;
}

function formatConsoleDuration(startTimestamp: number, endTimestamp: number) {
  const totalSeconds = Math.max(0, Math.floor((endTimestamp - startTimestamp) / 1000));
  return formatConsoleDurationFromSeconds(totalSeconds);
}

function formatConsoleDurationFromMinutes(totalMinutes: number) {
  return formatConsoleDurationFromSeconds(Math.max(0, totalMinutes) * 60);
}

function formatConsoleDurationFromSeconds(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function deriveDocumentationTicketStatus(status: TicketSummary["status"]): DocumentationWorkflowStatus | "" {
  return status === "Closed" || status === "Pending" ? status : "";
}

function deriveDocumentationEscalationAgentId(
  ticket: Pick<TicketSummary, "pendingEscalationNotification" | "statusReason"> & {
    documentation?: Pick<AdminDocumentation, "escalationAgentId"> | null;
  },
) {
  if (normalizeQuickTicketStatusReason(ticket.statusReason || "") !== "Escalation") {
    return "";
  }

  if (ticket.pendingEscalationNotification?.toAgentId) {
    return String(ticket.pendingEscalationNotification.toAgentId);
  }

  return ticket.documentation?.escalationAgentId ? String(ticket.documentation.escalationAgentId) : "";
}

function deriveDocumentationEscalationNote(
  documentation?: Pick<AdminDocumentation, "escalationNote"> | null,
) {
  return documentation?.escalationNote || "";
}

function getAutomaticDocumentationStatusReason(status: DocumentationWorkflowStatus | "") {
  return status === "Closed" ? "Closed via Agent" : "";
}

function getDefaultDocumentationStatusReason(status: DocumentationWorkflowStatus | "") {
  return status === "Pending" ? defaultPendingDocumentationStatusReason : "";
}

function deriveDocumentationIssuesAddressed(
  chatState: string,
  documentation?: Pick<AdminDocumentation, "issuesAddressed"> | null,
): DocumentationIssuesAddressed {
  if (documentation?.issuesAddressed === "yes" || documentation?.issuesAddressed === "no") {
    return documentation.issuesAddressed;
  }

  return chatState === "closed" ? "yes" : "";
}

function normalizeQuickTicketStatusReason(statusReason: string) {
  const normalizedReason = statusReason.trim().toLowerCase();

  if (
    normalizedReason === "awaiting resolution"
    || normalizedReason === "awaiting support review"
    || normalizedReason === "quick ticket"
  ) {
    return "Quick Ticket";
  }

  return statusReason;
}

function getDisplayedTicketStatusReason(source: {
  statusReason: string;
  technicalSubcategory?: string | null;
  resolutionReview?: ResolutionReview | null;
}) {
  if (source.resolutionReview?.state === "pending") return `Awaiting review by ${source.resolutionReview.reviewerName}`;
  if (source.resolutionReview?.state === "returned") return "Needs rework";
  if (!source.statusReason) {
    return "-";
  }

  if (normalizeQuickTicketStatusReason(source.statusReason) !== "Quick Ticket") {
    return source.statusReason;
  }

  return source.technicalSubcategory === "Coverage" ? "Coverage Ticket" : "Quick Ticket";
}

function getDisplayedTicketStatus(source: {
  status: string;
  isReopened?: boolean;
  technicalSubcategory?: string | null;
  resolutionReview?: ResolutionReview | null;
}) {
  if (source.resolutionReview?.state === "pending") return "Fixed";
  if (source.resolutionReview?.state === "returned") return "Needs rework";
  if (source.status === "Open" && source.isReopened) return "Reopened";
  return source.status || "-";
}

function getDashboardTicketRowSubtitle(ticket: TicketSummary) {
  if (ticket.technicalSubcategory === "AI Team") {
    const personName = ticket.aiTeamRequest?.personName || ticket.aiTeamPersonName || "";
    if (personName.trim()) {
      return personName.trim();
    }
  }

  return getDisplayedChatReference(ticket);
}

function isStaffSupportAccount(agent: Pick<AdminAgent, "accountScope" | "role">) {
  const normalizedScope = (agent.accountScope || "").trim().toLowerCase();
  return normalizedScope === "staff";
}

function isTicketReceiverStaffAccount(agent: Pick<AdminAgent, "accountScope" | "role">) {
  return isStaffSupportAccount(agent);
}

function hasCurrentCommunicationCentreAccess(
  agent: Pick<AdminAgent, "accountScope" | "role" | "legacySupportAccess" | "legacyOperationsAccess" | "legacyAdminAccess" | "entraDirectoryAdmin" | "teamAccess" | "teamAccessKeys">,
) {
  return Boolean(
    getActiveTeamRoutingPolicies().some((policy) => canReceiveTeamTickets(agent, policy))
    || hasAnyPreloadedTeamAccess(agent)
    || hasFullAdminDashboardAccess(agent),
  );
}

function canReceiveTeamTickets(
  agent: Pick<AdminAgent, "accountScope" | "role" | "legacySupportAccess" | "legacyOperationsAccess" | "teamAccess" | "teamAccessKeys">,
  policy: TeamRoutingPolicy,
) {
  if (!isTicketReceiverStaffAccount(agent)) {
    return false;
  }

  if (policy.receiverAccessKey && agent[policy.receiverAccessKey] === true) {
    return true;
  }

  return hasPreloadedTeamAccess(agent, policy.key);
}

function canReceiveSupportTickets(agent: Pick<AdminAgent, "accountScope" | "role" | "legacySupportAccess" | "legacyOperationsAccess" | "teamAccess" | "teamAccessKeys">) {
  return canReceiveTeamTickets(agent, getSupportTeamRoutingPolicy());
}

function canReceiveLearningPlanTickets(agent: Pick<AdminAgent, "accountScope" | "role" | "legacySupportAccess" | "legacyOperationsAccess" | "teamAccess" | "teamAccessKeys">) {
  return canReceiveTeamTickets(agent, getLearningPlanTeamRoutingPolicy());
}

function canReceiveTicketAssignment(
  agent: Pick<AdminAgent, "accountScope" | "role" | "isActive" | "legacySupportAccess" | "legacyOperationsAccess" | "legacyAdminAccess" | "entraDirectoryAdmin" | "teamAccess" | "teamAccessKeys">,
  ticket?: (Pick<TicketSummary, "technicalSubcategory" | "assignedTeam"> & Partial<Pick<TicketSummary, "ticketState">>) | null,
) {
  if (agent.isActive === false || !isTicketReceiverStaffAccount(agent)) {
    return false;
  }

  if (hasFullAdminDashboardAccess(agent)) {
    return true;
  }

  return canReceiveTeamTickets(agent, getTicketRoutingPolicy(ticket));
}

function hasTicketAccess(agent: Pick<AdminAgent, "accountScope" | "role" | "legacySupportAccess" | "legacyOperationsAccess" | "legacyAdminAccess" | "entraDirectoryAdmin" | "teamAccess" | "teamAccessKeys">) {
  if (!isTicketReceiverStaffAccount(agent)) {
    return false;
  }

  return hasFullAdminDashboardAccess(agent)
    || getActiveTeamRoutingPolicies().some((policy) => canReceiveTeamTickets(agent, policy))
    || hasAnyPreloadedTeamAccess(agent);
}

function getDashboardCustomRangeBounds(range: DashboardCustomRange) {
  const now = new Date();
  const amount = clampDashboardCustomAmount(range.amount);
  // "Last N …" rolls back from the current moment. Hours/days/weeks are exact
  // durations; months step back by calendar month so each month keeps its length.
  let start: Date;
  if (range.unit === "hours") {
    start = new Date(now.getTime() - amount * 60 * 60 * 1000);
  } else if (range.unit === "days") {
    start = new Date(now.getTime() - amount * 24 * 60 * 60 * 1000);
  } else if (range.unit === "weeks") {
    start = new Date(now.getTime() - amount * 7 * 24 * 60 * 60 * 1000);
  } else {
    start = new Date(now.getFullYear(), now.getMonth() - amount, now.getDate(), now.getHours(), now.getMinutes());
  }
  const end = new Date(now.getTime() + 60 * 1000);
  return { createdFrom: start.toISOString(), createdBefore: end.toISOString() };
}

function getDashboardDateRange(filter: DashboardDateFilter, customRange: DashboardCustomRange) {
  if (filter === "all") {
    return { createdFrom: "", createdBefore: "" };
  }

  if (filter === "custom") {
    return getDashboardCustomRangeBounds(customRange);
  }

  const now = new Date();

  // Hour-grained windows roll back from the current moment (not the calendar day).
  const rollingHours: Partial<Record<DashboardDateFilter, number>> = {
    lastHour: 1,
    last24Hours: 24,
  };
  const hoursBack = rollingHours[filter];
  if (hoursBack) {
    const rollingStart = new Date(now.getTime() - hoursBack * 60 * 60 * 1000);
    const rollingEnd = new Date(now.getTime() + 60 * 1000);
    return { createdFrom: rollingStart.toISOString(), createdBefore: rollingEnd.toISOString() };
  }

  // Calendar boundaries match the local dates displayed in the Created column,
  // including days that are shorter or longer due to daylight saving changes.
  const calendarDaysBack: Partial<Record<DashboardDateFilter, number>> = {
    today: 0,
    last7Days: 6,
    last30Days: 29,
  };
  const start = filter === "last3Months"
    ? new Date(now.getFullYear(), now.getMonth() - 3, now.getDate())
    : new Date(now.getFullYear(), now.getMonth(), now.getDate() - (calendarDaysBack[filter] ?? 0));
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return { createdFrom: start.toISOString(), createdBefore: end.toISOString() };
}

function filterDashboardTickets(tickets: TicketSummary[], filter: DashboardTicketFilter) {
  if (filter === "open") {
    return tickets.filter(isDashboardOpenTicket);
  }

  if (filter === "pending") {
    return tickets.filter(isDashboardPendingTicket);
  }

  if (filter === "escalation") {
    return tickets.filter(isDashboardEscalationTicket);
  }

  if (filter === "closed") {
    return tickets.filter(isDashboardClosedTicket);
  }

  if (filter === "slaBreached") {
    return tickets.filter((ticket) => ticket.slaStatus === "Breached");
  }

  if (filter === "coverage") {
    return tickets.filter((ticket) => isCoverageTicket(ticket));
  }

  if (filter === "quickResolution") {
    return tickets.filter(isDashboardQuickResolutionTicket);
  }

  if (filter === "booking") {
    return tickets.filter(isDashboardBookingTicket);
  }

  return tickets;
}

function buildDashboardAssignedAgentFilterValue(agentId: number): DashboardAssignedFilter {
  return `agent:${agentId}`;
}

function parseDashboardAssignedAgentFilterValue(filter: DashboardAssignedFilter) {
  if (!filter.startsWith("agent:")) {
    return null;
  }

  const parsedValue = Number(filter.slice("agent:".length));
  return Number.isFinite(parsedValue) ? parsedValue : null;
}

function isTicketLinkedToEscalationAgent(
  ticket: Pick<TicketSummary, "assignedAgentId" | "pendingEscalationNotification" | "latestEscalationClosure" | "statusReason" | "documentation">,
  agentId: number,
) {
  const pendingEscalationNotification = ticket.pendingEscalationNotification;
  if (pendingEscalationNotification) {
    return pendingEscalationNotification.fromAgentId === agentId || pendingEscalationNotification.toAgentId === agentId;
  }

  const latestEscalationClosure = ticket.latestEscalationClosure;
  if (!latestEscalationClosure) {
    if (ticket.statusReason !== "Escalation") {
      return false;
    }

    return ticket.assignedAgentId === agentId || ticket.documentation?.escalationAgentId === agentId;
  }

  return latestEscalationClosure.fromAgentId === agentId || latestEscalationClosure.toAgentId === agentId;
}

function filterDashboardTicketsByAssignee(
  tickets: TicketSummary[],
  filter: DashboardAssignedFilter,
  sessionAgentId: number | null,
) {
  if (filter === "all") {
    return tickets;
  }

  if (filter === "me") {
    if (!sessionAgentId) {
      return tickets;
    }

    return tickets.filter((ticket) =>
      ticket.assignedAgentId === sessionAgentId
      || isTicketLinkedToEscalationAgent(ticket, sessionAgentId),
    );
  }

  if (filter === "unassigned") {
    return tickets.filter((ticket) => !ticket.assignedAgentId);
  }

  const agentId = parseDashboardAssignedAgentFilterValue(filter);
  if (!agentId) {
    return tickets;
  }

  return tickets.filter((ticket) =>
    ticket.assignedAgentId === agentId
    || isTicketLinkedToEscalationAgent(ticket, agentId),
  );
}

function TicketAttachmentButton({ ticket, onOpen }: { ticket: TicketSummary; onOpen: () => void }) {
  const imageCount = ticket.progressImageCount ?? 0;
  const items = [
    ticket.evidenceCount > 0 ? `${ticket.evidenceCount} attachments` : "",
    imageCount ? `${imageCount} work ${imageCount === 1 ? "image" : "images"}` : "",
    ticket.hasInternalNote ? "Internal note" : "",
    ticket.hasResolutionEvidence ? "Closure evidence" : "",
    ticket.hasResolutionEmail ? "Closure email" : "",
  ].filter(Boolean);
  const summary = items.join(" · ");
  return (
    <button type="button"
      className="inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-md border border-input bg-background px-2.5 text-xs tabular-nums text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      title={summary || "View note and evidence"}
      aria-label={`View note and evidence for ticket ${ticket.id}${summary ? `, ${summary}` : ""}`}
      onClick={onOpen}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        <Paperclip className="size-3.5" />
        {ticket.evidenceCount > 0 ? ticket.evidenceCount : null}
      </span>
      {imageCount || ticket.hasResolutionEvidence ? (
        <span className="inline-flex items-center gap-1 text-primary" aria-hidden="true">
          <ImageIcon className="size-3.5" />
          {imageCount || null}
        </span>
      ) : null}
      {ticket.hasInternalNote ? <FileText className="size-3.5 text-primary" aria-hidden="true" /> : null}
      {ticket.hasResolutionEmail ? <Mail className="size-3.5" aria-hidden="true" /> : null}
    </button>
  );
}

function getDashboardTableTitle(filter: DashboardTicketFilter) {
  if (filter === "open") return "Open Tickets";
  if (filter === "pending") return "Pending Tickets";
  if (filter === "escalation") return "Escalation Tickets";
  if (filter === "closed") return "Closed Tickets";
  if (filter === "slaBreached") return "SLA Breaches";
  if (filter === "coverage") return "Coverage Tickets";
  if (filter === "quickResolution") return "Quick Tickets";
  if (filter === "booking") return "Booking Tickets";
  return "Recent Tickets";
}

function getDashboardTableCountLabel(
  filter: DashboardTicketFilter,
  visibleCount: number,
  scopedCount: number,
  assignedScopeCount: number,
  totalCount: number,
  hasSearch: boolean,
  hasAssignedFilter: boolean,
  assignedFilterLabel: string,
) {
  if (hasSearch) {
    return filter === "all" && !hasAssignedFilter
      ? `${visibleCount} matching of ${totalCount} total`
      : `${visibleCount} matching of ${scopedCount}`;
  }

  if (filter === "all" && !hasAssignedFilter) {
    return `${totalCount} total`;
  }

  if (filter === "all" && hasAssignedFilter) {
    return `${assignedScopeCount} ticket${assignedScopeCount === 1 ? "" : "s"} for ${assignedFilterLabel}`;
  }

  if (filter === "quickResolution") {
    return hasAssignedFilter
      ? `${visibleCount} quick ticket${visibleCount === 1 ? "" : "s"} for ${assignedFilterLabel}`
      : `${visibleCount} quick ticket${visibleCount === 1 ? "" : "s"}`;
  }

  if (filter === "booking") {
    return hasAssignedFilter
      ? `${visibleCount} booking ticket${visibleCount === 1 ? "" : "s"} for ${assignedFilterLabel}`
      : `${visibleCount} booking ticket${visibleCount === 1 ? "" : "s"}`;
  }

  if (filter === "coverage") {
    return hasAssignedFilter
      ? `${visibleCount} coverage ticket${visibleCount === 1 ? "" : "s"} for ${assignedFilterLabel}`
      : `${visibleCount} coverage ticket${visibleCount === 1 ? "" : "s"}`;
  }

  return hasAssignedFilter
    ? `${visibleCount} matching ticket${visibleCount === 1 ? "" : "s"} for ${assignedFilterLabel}`
    : `${visibleCount} matching ticket${visibleCount === 1 ? "" : "s"}`;
}

function getServerDashboardTableCountLabel(
  pagination: TicketListPagination,
  hasSearch: boolean,
  hasAssignedFilter: boolean,
  assignedFilterLabel: string,
) {
  const totalCount = pagination.total;
  if (hasSearch) {
    return `${totalCount} matching ticket${totalCount === 1 ? "" : "s"}`;
  }

  if (hasAssignedFilter) {
    return `${totalCount} ticket${totalCount === 1 ? "" : "s"} for ${assignedFilterLabel}`;
  }

  return `${totalCount} total`;
}

function getDashboardPaginationRangeLabel(pagination: TicketListPagination) {
  if (pagination.total <= 0) {
    return "0 tickets";
  }

  const startIndex = ((pagination.page - 1) * pagination.pageSize) + 1;
  const endIndex = Math.min(pagination.page * pagination.pageSize, pagination.total);
  return `${startIndex}-${endIndex} of ${pagination.total}`;
}

function getDashboardEmptyMessage(filter: DashboardTicketFilter) {
  if (filter === "open") return "No open tickets are currently available.";
  if (filter === "pending") return "No pending tickets are currently available.";
  if (filter === "escalation") return "No escalation tickets are currently available.";
  if (filter === "closed") return "No closed tickets are currently available.";
  if (filter === "slaBreached") return "No SLA breaches are currently available.";
  if (filter === "coverage") return "No coverage tickets are currently available.";
  if (filter === "quickResolution") return "No quick tickets are currently available.";
  if (filter === "booking") return "No booking tickets are currently available.";
  return "No tickets have been created yet.";
}

function getDashboardAssignedFilterLabel(
  filter: DashboardAssignedFilter,
  sessionAgentName: string,
  agents: AdminAgent[],
) {
  if (filter === "me") {
    return "Me";
  }

  if (filter === "unassigned") {
    return "Unassigned";
  }

  if (filter === "all") {
    return "All Tickets";
  }

  const agentId = parseDashboardAssignedAgentFilterValue(filter);
  const matchedAgent = agents.find((agent) => agent.id === agentId);
  return matchedAgent ? getAgentDisplayName(matchedAgent) : sessionAgentName;
}

function getDashboardAssignedFilterEmptyTargetLabel(
  filter: DashboardAssignedFilter,
  sessionAgentName: string,
  agents: AdminAgent[],
) {
  if (filter === "me") {
    return "you";
  }

  if (filter === "unassigned") {
    return "the unassigned queue";
  }

  if (filter === "all") {
    return "the current filter";
  }

  const agentId = parseDashboardAssignedAgentFilterValue(filter);
  const matchedAgent = agents.find((agent) => agent.id === agentId);
  return matchedAgent ? getAgentDisplayName(matchedAgent) : sessionAgentName;
}

function getDashboardAssignedFilterEmptyMessage(
  filter: DashboardTicketFilter,
  targetLabel: string,
) {
  if (filter === "open") return `No open tickets are currently assigned to ${targetLabel}.`;
  if (filter === "pending") return `No pending tickets are currently assigned to ${targetLabel}.`;
  if (filter === "escalation") return `No escalation tickets are currently linked to ${targetLabel}.`;
  if (filter === "closed") return `No closed tickets are currently assigned to ${targetLabel}.`;
  if (filter === "slaBreached") return `No SLA breaches are currently assigned to ${targetLabel}.`;
  if (filter === "coverage") return `No coverage tickets are currently assigned to ${targetLabel}.`;
  if (filter === "quickResolution") return `No quick tickets are currently assigned to ${targetLabel}.`;
  if (filter === "booking") return `No booking tickets are currently assigned to ${targetLabel}.`;
  return `No tickets are currently assigned to ${targetLabel}.`;
}

function isQuickResolutionTicket(
  ticket: Pick<TicketSummary, "statusReason"> & Partial<Pick<TicketSummary, "isQuickTicket" | "ticketState">>,
) {
  return (
    ticket.ticketState?.ticketType === "quick"
    || Boolean(ticket.isQuickTicket)
    || normalizeQuickTicketStatusReason(ticket.statusReason) === "Quick Ticket"
  );
}

function isDashboardQuickResolutionTicket(
  ticket: Pick<TicketSummary, "statusReason" | "technicalSubcategory" | "isQuickTicket"> & Partial<Pick<TicketSummary, "ticketState">>,
) {
  return isQuickResolutionTicket(ticket) && !isCoverageTicket(ticket);
}

function isDashboardBookingTicket(
  ticket: Pick<TicketSummary, "hasBooking">,
) {
  return Boolean(ticket.hasBooking);
}

function canShowTicketConversation(
  ticket: Pick<TicketSummary, "statusReason" | "technicalSubcategory" | "isQuickTicket"> & Partial<Pick<TicketSummary, "ticketState">>,
) {
  // Direct/quick tickets use the ticket conversation instead of the separate live-chat queue.
  if (isDashboardQuickResolutionTicket(ticket)) {
    return true;
  }

  if (typeof ticket.ticketState?.canShowConversation === "boolean") {
    return ticket.ticketState.canShowConversation;
  }

  return !isCoverageTicket(ticket);
}

function getTicketDashboardBucket(ticket: Partial<Pick<TicketSummary, "ticketState">>) {
  return ticket.ticketState?.dashboardBucket || "";
}

function isDashboardPendingTicket(
  ticket: Pick<TicketSummary, "status"> & Partial<Pick<TicketSummary, "ticketState">>,
) {
  return ticket.status === "Pending" || getTicketDashboardBucket(ticket) === "pending";
}

function isDashboardEscalationTicket(
  ticket: Pick<TicketSummary, "status" | "statusReason"> & Partial<Pick<TicketSummary, "ticketState">>,
) {
  return (
    getTicketDashboardBucket(ticket) === "escalation"
    || (ticket.status === "Pending" && ticket.statusReason === "Escalation")
  );
}

function isDashboardClosedTicket(
  ticket: Pick<TicketSummary, "status"> & Partial<Pick<TicketSummary, "ticketState">>,
) {
  return ticket.status === "Closed" || getTicketDashboardBucket(ticket) === "closed";
}

function getDisplayedChatReference(
  source: {
    status: "Open" | "Pending" | "Closed";
    statusReason: string;
    technicalSubcategory?: string | null;
    chatId?: string | null;
    pendingTeamsCallNotification?: PendingTeamsCallNotification | null;
    teamsCallRequested?: boolean;
    ticketId?: string;
    id?: string | number;
  },
  fallbackToTicketId = false,
) {
  if (source.status === "Pending" && source.technicalSubcategory === "Coverage") {
    return "Coverage Ticket";
  }

  if (source.status === "Pending" && normalizeQuickTicketStatusReason(source.statusReason) === "Quick Ticket") {
    return getDisplayedTicketStatusReason(source);
  }

  if (source.pendingTeamsCallNotification) {
    return "Teams Call";
  }

  if (source.teamsCallRequested) {
    return "Teams Call";
  }

  if (source.chatId) {
    return source.chatId;
  }

  if (fallbackToTicketId) {
    return source.ticketId || (source.id === undefined || source.id === null ? "-" : String(source.id));
  }

  return "-";
}

type TicketChatRoutingFields = Pick<TicketSummary, "chatState" | "chatIsActive" | "liveChatRequested"> & Partial<Pick<TicketSummary, "ticketState">>;

function isOpenConsoleQueueTicket(ticket: TicketChatRoutingFields) {
  if (typeof ticket.ticketState?.canReceiveChat === "boolean") {
    return ticket.ticketState.canReceiveChat;
  }

  return ticket.chatState !== "closed" && ticket.chatIsActive && ticket.liveChatRequested;
}

function isClosedConsoleHistoryTicket(ticket: Pick<TicketSummary, "chatState" | "liveChatRequested">) {
  return ticket.chatState === "closed" && ticket.liveChatRequested;
}

function isDashboardOpenTicket(ticket: Pick<TicketSummary, "status" | "chatState" | "chatIsActive" | "liveChatRequested">) {
  return (
    ticket.status === "Open"
    && ticket.chatState !== "closed"
    && (!ticket.liveChatRequested || ticket.chatIsActive)
  );
}

function buildDocumentationWorkflowNote(
  ticket: TicketDetail,
  status: DocumentationWorkflowStatus,
  statusReason: string,
  issuesAddressed: DocumentationIssuesAddressed,
  escalationAssigneeName = "",
  escalationNote = "",
) {
  if (statusReason === "Escalation") {
    return [
      `Documentation workflow updated ticket ${ticket.id}.`,
      `Status set to ${status}.`,
      `Reason set to ${statusReason}.`,
      ...(escalationAssigneeName ? [`Escalation notice sent to ${escalationAssigneeName}.`] : []),
      `Ticket ID: ${ticket.id}.`,
      ...(escalationNote ? [`Escalation note: ${escalationNote}`] : []),
      issuesAddressed === "yes"
        ? "The live chat was closed after the escalation notice was sent."
        : "A follow-up ticket was created after the escalation notice was sent.",
      "Ticket assignment remained unchanged.",
    ].join(" ");
  }

  const changeSummary = [
    `Documentation workflow updated ticket ${ticket.id}.`,
    `Status set to ${status}.`,
    `Reason set to ${statusReason}.`,
    ...(statusReason === "Escalation" && escalationAssigneeName
      ? [`Escalated to ${escalationAssigneeName}.`]
      : []),
    issuesAddressed === "yes"
      ? "Learner issues were marked as addressed and the chat was closed."
      : "Learner issues were marked as not yet addressed and the chat continued on a follow-up ticket.",
  ];

  return changeSummary.join(" ");
}

function getLatestTransferHandoffNotice(history: HistoryItem[], assignedAgentName: string) {
  const normalizedAssignedAgentName = sanitizeAssignedAgentName(assignedAgentName);
  if (!normalizedAssignedAgentName) {
    return null;
  }

  for (const item of history) {
    if (item.eventType !== "transfer_request_accepted") {
      continue;
    }

    const transferredTo = getActivityPayloadTextValue(item.payload.toAgentName);
    const reason = getActivityPayloadTextValue(item.payload.reason);
    if (!transferredTo || !reason) {
      continue;
    }

    if (sanitizeAssignedAgentName(transferredTo) !== normalizedAssignedAgentName) {
      continue;
    }

    return {
      transferredFrom: getActivityPayloadTextValue(item.payload.fromAgentName) || "Support Portal",
      transferredTo,
      reason,
      createdAt: item.createdAt,
    };
  }

  return null;
}

function sortConsoleTickets(tickets: TicketSummary[], queueTab: "open" | "closed") {
  return [...tickets].sort((leftTicket, rightTicket) => {
    if (queueTab === "open") {
      const priorityDifference = compareTicketPriority(leftTicket, rightTicket);
      if (priorityDifference !== 0) {
        return priorityDifference;
      }
    }

    const leftTime = getConsoleTicketSortTime(leftTicket, queueTab);
    const rightTime = getConsoleTicketSortTime(rightTicket, queueTab);

    if (queueTab === "open") {
      return leftTime - rightTime;
    }

    return rightTime - leftTime;
  });
}

function sortConsoleSearchResults(tickets: TicketSummary[]) {
  return [...tickets].sort((leftTicket, rightTicket) => {
    const leftQueueTab = leftTicket.chatState === "closed" ? "closed" : "open";
    const rightQueueTab = rightTicket.chatState === "closed" ? "closed" : "open";

    if (leftQueueTab !== rightQueueTab) {
      return leftQueueTab === "open" ? -1 : 1;
    }

    if (leftQueueTab === "open") {
      const priorityDifference = compareTicketPriority(leftTicket, rightTicket);
      if (priorityDifference !== 0) {
        return priorityDifference;
      }
    }

    const leftTime = getConsoleTicketSortTime(leftTicket, leftQueueTab);
    const rightTime = getConsoleTicketSortTime(rightTicket, rightQueueTab);

    if (leftQueueTab === "open") {
      return leftTime - rightTime;
    }

    return rightTime - leftTime;
  });
}

const ticketPriorityRank: Record<string, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};

function getTicketPriorityRank(priority: string | null | undefined) {
  return ticketPriorityRank[(priority || "").trim().toLowerCase()] ?? 99;
}

function compareTicketPriority(
  leftTicket: Pick<TicketSummary, "priority">,
  rightTicket: Pick<TicketSummary, "priority">,
) {
  const leftPriorityRank = getTicketPriorityRank(leftTicket.priority);
  const rightPriorityRank = getTicketPriorityRank(rightTicket.priority);
  return leftPriorityRank - rightPriorityRank;
}

const coverageSessionMonthIndexByName: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function getStartOfLocalDayTimestamp(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
}

function parseCoverageSessionDateTimestamp(value: string) {
  const normalizedValue = value.trim().replace(/,/g, " ");
  if (!normalizedValue) {
    return null;
  }

  const parsedTimestamp = Date.parse(normalizedValue);
  if (!Number.isNaN(parsedTimestamp)) {
    const parsedDate = new Date(parsedTimestamp);
    return new Date(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate()).getTime();
  }

  const normalizedParts = normalizedValue.split(/\s+/).filter(Boolean);
  const dateParts = normalizedParts.length >= 4 ? normalizedParts.slice(-3) : normalizedParts;
  if (dateParts.length !== 3) {
    return null;
  }

  const [dayValue, monthValue, yearValue] = dateParts;
  const day = Number.parseInt(dayValue, 10);
  const year = Number.parseInt(yearValue, 10);
  const monthIndex = coverageSessionMonthIndexByName[monthValue.toLowerCase()];

  if (!Number.isInteger(day) || !Number.isInteger(year) || monthIndex === undefined) {
    return null;
  }

  const parsedDate = new Date(year, monthIndex, day);
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate.getTime();
}

function formatCoverageSessionDateLabel(value: string) {
  return value.trim().replace(/,/g, " ").replace(/\s+/g, " ");
}

function getCoverageTicketNextSessionDateInfo(
  ticket: Pick<TicketSummary, "technicalSubcategory" | "documentation">,
  referenceDate: Date,
) {
  if (!isCoverageTicket(ticket)) {
    return null;
  }

  const parsedInquiry = parseCoverageInquiry(ticket.documentation?.inquiry || "");
  const sessionDates = parsedInquiry?.sessionDates || [];
  if (sessionDates.length === 0) {
    return null;
  }

  const todayTimestamp = getStartOfLocalDayTimestamp(referenceDate);
  let nearestUpcomingSession: { timestamp: number; label: string } | null = null;

  for (const sessionDate of sessionDates) {
    const sessionTimestamp = parseCoverageSessionDateTimestamp(sessionDate);
    if (sessionTimestamp === null || sessionTimestamp < todayTimestamp) {
      continue;
    }

    if (nearestUpcomingSession === null || sessionTimestamp < nearestUpcomingSession.timestamp) {
      nearestUpcomingSession = {
        timestamp: sessionTimestamp,
        label: formatCoverageSessionDateLabel(sessionDate),
      };
    }
  }

  return nearestUpcomingSession;
}

function getCoverageTicketNextSessionPriorityKey(
  ticket: Pick<TicketSummary, "technicalSubcategory" | "documentation">,
  referenceDate: Date,
) {
  return getCoverageTicketNextSessionDateInfo(ticket, referenceDate)?.timestamp ?? null;
}

function compareCoverageTicketUpcomingSessionPriority(
  leftTicket: Pick<TicketSummary, "technicalSubcategory" | "documentation">,
  rightTicket: Pick<TicketSummary, "technicalSubcategory" | "documentation">,
  referenceDate: Date,
) {
  const leftSessionTimestamp = getCoverageTicketNextSessionPriorityKey(leftTicket, referenceDate);
  const rightSessionTimestamp = getCoverageTicketNextSessionPriorityKey(rightTicket, referenceDate);

  if (leftSessionTimestamp === null && rightSessionTimestamp === null) {
    return 0;
  }

  if (leftSessionTimestamp === null) {
    return 1;
  }

  if (rightSessionTimestamp === null) {
    return -1;
  }

  return leftSessionTimestamp - rightSessionTimestamp;
}

function shouldPrioritizeTicketByStatus(
  ticket: Pick<TicketSummary, "status" | "chatState" | "chatIsActive" | "liveChatRequested"> & Partial<Pick<TicketSummary, "ticketState">>,
) {
  return isOpenConsoleQueueTicket(ticket) || isDashboardOpenTicket(ticket) || ticket.status === "Pending";
}

function compareTicketLifecycleRank(
  leftTicket: Pick<TicketSummary, "status" | "chatState" | "chatIsActive" | "liveChatRequested"> & Partial<Pick<TicketSummary, "ticketState">>,
  rightTicket: Pick<TicketSummary, "status" | "chatState" | "chatIsActive" | "liveChatRequested"> & Partial<Pick<TicketSummary, "ticketState">>,
) {
  const leftRank = shouldPrioritizeTicketByStatus(leftTicket) ? 0 : 1;
  const rightRank = shouldPrioritizeTicketByStatus(rightTicket) ? 0 : 1;
  return leftRank - rightRank;
}

function getDashboardTicketSortTimestamp(
  ticket: Pick<TicketSummary, "createdAt" | "updatedAt">,
) {
  const timestampSource = ticket.createdAt || ticket.updatedAt;
  const timestampValue = Date.parse(timestampSource || "");
  return Number.isNaN(timestampValue) ? 0 : timestampValue;
}

function getConsoleTicketSortTime(ticket: TicketSummary, queueTab: "open" | "closed") {
  const timestampSource = queueTab === "open"
    ? ticket.liveChatRequestedAt || ticket.queueAssignedAt || ticket.lastMessageAt || ticket.createdAt
    : ticket.lastMessageAt || ticket.updatedAt || ticket.queueAssignedAt || ticket.createdAt;
  const timestampValue = Date.parse(timestampSource || "");

  return Number.isNaN(timestampValue) ? 0 : timestampValue;
}

function serializeConsoleChatHistory(messages: ChatHistoryItem[]): import("@/lib/supportChat").ChatMessageLike[] {
  return messages
    .filter((message) => message.source !== "history_event" && message.source !== "intro")
    .map((message) => ({
      sender: message.role === "user" ? "user" : message.role === "agent" ? "agent" : "bot",
      text: message.text,
      clientMessageId: message.clientMessageId || String(message.id),
      timestamp: message.createdAt,
      attachments: message.attachments || [],
    }));
}

function createAiThreadMessage(role: AiConsoleMessage["role"], text: string): AiConsoleMessage {
  return {
    id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    text,
    createdAt: new Date().toISOString(),
  };
}

function buildInitialAiMessage(ticket: TicketDetail, workflowConfigured: boolean): AiConsoleMessage {
  const workflowText = workflowConfigured
    ? "The chatbot workflow is connected and ready for admin prompts."
    : "The chatbot workflow is not configured yet, so guidance will be limited to local ticket context.";

  return createAiThreadMessage(
    "assistant",
    `${workflowText} Ticket ${ticket.id} is ${ticket.status.toLowerCase()} with SLA ${ticket.slaStatus}. ${getSuggestedAiAction(ticket, ticket.evidenceCount)}`,
  );
}

function createPendingCoverageCardAttachment(file: File): CoverageCardAttachment {
  const objectUrl = typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
    ? URL.createObjectURL(file)
    : "";
  return {
    id: createCoverageCardId(),
    name: file.name || "attachment",
    mimeType: file.type || "application/octet-stream",
    size: file.size,
    objectUrl,
    file,
    uploadProgress: 0,
    uploadStatus: "pending",
  };
}

function revokeCoverageAttachmentObjectUrl(file: CoverageCardAttachment) {
  if (file.objectUrl?.startsWith("blob:") && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
    URL.revokeObjectURL(file.objectUrl);
  }
}

function getOversizedCoveragePresentationFiles(files: File[]) {
  return files.filter((file) => file.size > coveragePresentationMaxFileBytes);
}

function isCoverageAttachmentUploadInProgress(file: CoverageCardAttachment) {
  return file.uploadStatus === "pending" || file.uploadStatus === "uploading";
}

function isCoverageAttachmentReadyForSubmit(file: CoverageCardAttachment) {
  return Boolean(file.file || file.attachmentId || file.storageKey || file.storageUrl || file.dataUrl) && !isCoverageAttachmentUploadInProgress(file);
}

function getCoverageAttachmentUploadLabel(file: CoverageCardAttachment) {
  if (file.uploadStatus === "failed") {
    if (file.file) {
      return "Will upload on submit";
    }

    return file.uploadError || "Upload failed";
  }

  if (isCoverageAttachmentUploadInProgress(file)) {
    return `Uploading ${Math.max(0, Math.min(100, Math.round(file.uploadProgress || 0)))}%`;
  }

  if (file.uploadStatus === "uploaded") {
    return "Uploaded";
  }

  return "";
}

function getCoverageSessionAttachmentUploadLabel(file: CoverageCardAttachment) {
  return getCoverageAttachmentUploadLabel(file);
}

function uploadCoveragePresentationFilesWithProgress({
  ticketId,
  cardId,
  source,
  files,
  onProgress,
  sessionId,
}: {
  ticketId: string;
  cardId: string;
  source: CoveragePresentationUploadSource;
  files: File[];
  onProgress: (progress: number) => void;
  sessionId?: string;
}): Promise<CoverageCardAttachment[]> {
  return new Promise((resolve, reject) => {
    if (files.length === 0) {
      resolve([]);
      return;
    }

    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("cardId", cardId);
    formData.append("source", source);
    if (sessionId) {
      formData.append("sessionId", sessionId);
    }
    files.forEach((file) => {
      formData.append("presentationFiles", file, file.name || "attachment");
    });

    xhr.open("POST", `/api/admin/tickets/${encodeURIComponent(ticketId)}/coverage-presentation-upload`);
    const csrfHeaders = buildCsrfHeaders() as Record<string, string>;
    Object.entries(csrfHeaders).forEach(([header, value]) => {
      xhr.setRequestHeader(header, value);
    });

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) {
        onProgress(5);
        return;
      }

      onProgress(Math.min(99, Math.max(1, Math.round((event.loaded / event.total) * 100))));
    };

    xhr.onload = () => {
      let payload: { attachments?: CoverageCardAttachment[]; message?: string } | null = null;
      try {
        payload = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && payload?.attachments) {
        onProgress(100);
        resolve(payload.attachments);
        return;
      }

      reject(new Error(payload?.message || "We could not upload the presentation files right now."));
    };

    xhr.onerror = () => reject(new Error("We could not connect to the server while uploading presentation files."));
    xhr.ontimeout = () => reject(new Error("Presentation file upload timed out. Please try again."));
    xhr.send(formData);
  });
}

function readImageFileAsDocumentationImage(file: File): Promise<DocumentationImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      resolve({
        name: file.name,
        mimeType: file.type || "image/png",
        size: file.size,
        dataUrl: result,
      });
    };
    reader.readAsDataURL(file);
  });
}

const InfoCard = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl border p-3">
    <div className="text-xs text-muted-foreground">{label}</div>
    <div className="font-medium mt-1 break-words">{value}</div>
  </div>
);

const LogoutButton = ({ collapsed = false, className = "" }: { collapsed?: boolean; className?: string }) => {
  const navigate = useNavigate();

  async function handleLogout() {
    const session = getAdminSession();

    try {
      if (session?.username && session.instanceId) {
        await fetch("/api/admin/logout", {
          method: "POST",
          headers: buildAdminJsonHeaders(),
          body: JSON.stringify({}),
        });
      }
    } catch {
      // Keep the local logout responsive even if the network call fails.
    } finally {
      clearAdminSession();
      navigate("/admin/login");
    }
  }

  return (
    <Button
      variant="outline"
      size={collapsed ? "icon" : "sm"}
      aria-label={collapsed ? "Logout" : undefined}
      title={collapsed ? "Logout" : undefined}
      className={cn(!collapsed && "justify-start", className)}
      onClick={() => void handleLogout()}
    >
      <LogOut className={cn("h-4 w-4", !collapsed && "mr-2")} />
      {!collapsed ? "Logout" : null}
    </Button>
  );
};

function formatDateShort(value: string) {
  return new Date(value).toLocaleDateString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatTimeShort(value: string) {
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function playTransferNotificationSound() {
  if (typeof window === "undefined") {
    return;
  }

  const audioWindow = window as Window & {
    webkitAudioContext?: typeof AudioContext;
  };
  const AudioContextConstructor = window.AudioContext || audioWindow.webkitAudioContext;

  if (!AudioContextConstructor) {
    return;
  }

  try {
    const audioContext = new AudioContextConstructor();
    const now = audioContext.currentTime;
    const masterGain = audioContext.createGain();
    const compressor = audioContext.createDynamicsCompressor();
    const scheduleRingPulse = (
      startOffset: number,
      duration: number,
      primaryFrequency: number,
      secondaryFrequency: number,
    ) => {
      const pulseStart = now + startOffset;
      const pulseEnd = pulseStart + duration;
      const pulseGain = audioContext.createGain();
      const primaryTone = audioContext.createOscillator();
      const secondaryTone = audioContext.createOscillator();

      pulseGain.gain.setValueAtTime(0.0001, pulseStart);
      pulseGain.gain.exponentialRampToValueAtTime(0.14, pulseStart + 0.025);
      pulseGain.gain.exponentialRampToValueAtTime(0.07, pulseStart + duration * 0.55);
      pulseGain.gain.exponentialRampToValueAtTime(0.0001, pulseEnd);
      pulseGain.connect(masterGain);

      primaryTone.type = "triangle";
      primaryTone.frequency.setValueAtTime(primaryFrequency, pulseStart);
      primaryTone.frequency.linearRampToValueAtTime(primaryFrequency * 0.985, pulseEnd);
      primaryTone.connect(pulseGain);
      primaryTone.start(pulseStart);
      primaryTone.stop(pulseEnd);

      secondaryTone.type = "sine";
      secondaryTone.frequency.setValueAtTime(secondaryFrequency, pulseStart);
      secondaryTone.frequency.linearRampToValueAtTime(secondaryFrequency * 1.015, pulseEnd);
      secondaryTone.connect(pulseGain);
      secondaryTone.start(pulseStart);
      secondaryTone.stop(pulseEnd);
    };

    void audioContext.resume().catch(() => undefined);

    compressor.threshold.setValueAtTime(-18, now);
    compressor.knee.setValueAtTime(18, now);
    compressor.ratio.setValueAtTime(8, now);
    compressor.attack.setValueAtTime(0.003, now);
    compressor.release.setValueAtTime(0.2, now);
    masterGain.gain.setValueAtTime(0.9, now);
    masterGain.connect(compressor);
    compressor.connect(audioContext.destination);

    // Layered pulses make the alert feel closer to a ringtone than a single beep.
    scheduleRingPulse(0.0, 0.18, 1046.5, 1318.5);
    scheduleRingPulse(0.24, 0.18, 1046.5, 1568);
    scheduleRingPulse(0.5, 0.18, 1318.5, 1760);
    scheduleRingPulse(0.92, 0.18, 1046.5, 1318.5);
    scheduleRingPulse(1.16, 0.18, 1046.5, 1568);
    scheduleRingPulse(1.42, 0.22, 1318.5, 1760);

    window.setTimeout(() => {
      void audioContext.close().catch(() => undefined);
    }, 2200);
  } catch {
    // Ignore sound playback failures so notifications still render.
  }
}

const adminDesktopNotificationPromptStorageKeyPrefix = "support-admin-desktop-notification-prompted";

function getAdminDesktopNotificationPromptStorageKey(username: string) {
  return `${adminDesktopNotificationPromptStorageKeyPrefix}:${username.toLowerCase()}`;
}

function browserDesktopNotificationsSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

function shouldDispatchAdminDesktopNotification() {
  if (!browserDesktopNotificationsSupported() || typeof document === "undefined") {
    return false;
  }

  if (window.Notification.permission !== "granted") {
    return false;
  }

  return document.visibilityState !== "visible" || !document.hasFocus();
}

function formatBytes(value: number) {
  if (!value) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size.toFixed(size >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

// Display-only: the stored subcategory value stays "AI Team" (routing, team
// assignment and webhooks all depend on it); only the user-facing label changes.
function formatTechnicalSubcategoryDisplay(technicalSubcategory: string) {
  return (technicalSubcategory || "").trim() === "AI Team" ? "Tech team" : technicalSubcategory;
}

function formatCategoryLabel(category: string, technicalSubcategory: string) {
  if (category === "Technical" && technicalSubcategory) {
    return `${category} - ${formatTechnicalSubcategoryDisplay(technicalSubcategory)}`;
  }

  return category;
}

type RequesterDisplaySubject = {
  requesterName?: string | null;
  learnerName?: string | null;
  email?: string | null;
};

type DashboardRequesterSummarySubject = RequesterDisplaySubject & {
  technicalSubcategory?: string | null;
  documentation?: Pick<AdminDocumentation, "inquiry"> | null;
};

function getRequesterDisplayName(subject: RequesterDisplaySubject | null | undefined, fallback = "Requester") {
  const candidates = [subject?.requesterName, subject?.learnerName, subject?.email];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  return fallback;
}

function getDashboardRequesterColumnSummary(
  ticket: DashboardRequesterSummarySubject | null | undefined,
  options?: { preferCoverageInquiry?: boolean },
) {
  const defaultPrimaryText = getRequesterDisplayName(ticket);
  const defaultSecondaryText = ticket?.email?.trim() || "";

  if (!options?.preferCoverageInquiry || ticket?.technicalSubcategory !== "Coverage") {
    return {
      primaryText: defaultPrimaryText,
      secondaryText: defaultSecondaryText,
      searchTerms: [defaultPrimaryText, defaultSecondaryText].filter(Boolean),
    };
  }

  const parsedInquiry = parseCoverageInquiry(ticket?.documentation?.inquiry || "");
  const tutor = parsedInquiry?.tutor?.trim() || "";
  const moduleName = parsedInquiry?.module?.trim() || "";
  const primaryText = tutor || defaultPrimaryText;
  const secondaryText = moduleName || defaultSecondaryText;

  return {
    primaryText,
    secondaryText,
    searchTerms: [primaryText, secondaryText, tutor, moduleName, defaultPrimaryText, defaultSecondaryText].filter(Boolean),
  };
}

type DashboardRelatedPersonSummarySubject = Pick<
  TicketSummary,
  "technicalSubcategory" | "subject" | "inquiryPreview" | "aiTeamRequest" | "aiTeamPersonName" | "documentation"
>;

type DashboardRelatedPersonSummary = {
  primaryText: string;
  primaryTooltip?: string;
  secondaryText: string;
  tertiaryText: string;
  detailLines: string[];
  searchTerms: string[];
  isMuted?: boolean;
};

function shouldShowDashboardRelatedPersonSummary(ticket: Pick<TicketSummary, "technicalSubcategory"> | null | undefined) {
  return (
    ticket?.technicalSubcategory === "AI Team"
    || ticket?.technicalSubcategory === "Coverage"
    || ticket?.technicalSubcategory === "LMS"
    || ticket?.technicalSubcategory === "Aptem"
    || ticket?.technicalSubcategory === "Teams"
    || ticket?.technicalSubcategory === "Enrolment"
    || ticket?.technicalSubcategory === "Quality"
    || ticket?.technicalSubcategory === "Operation"
    || ticket?.technicalSubcategory === "Curriculum"
  );
}

function getDashboardGenericTechnicalRelatedPersonSummary(
  ticket: DashboardRelatedPersonSummarySubject,
): DashboardRelatedPersonSummary | null {
  const subject = (ticket.subject || "").trim();
  const inquiry = (ticket.inquiryPreview || "").trim();
  if (!subject && !inquiry) {
    return null;
  }
  const primaryText = subject || inquiry.split("\n")[0]?.slice(0, 120) || "";
  const issueLine = buildDashboardRelatedPersonLine("Issue", inquiry.split("\n")[0]?.slice(0, 160));
  return {
    primaryText,
    secondaryText: issueLine,
    tertiaryText: "",
    detailLines: [],
    searchTerms: [primaryText, issueLine],
    isMuted: !subject,
  };
}

function buildDashboardRelatedPersonLine(label: string, value: string | null | undefined) {
  const normalizedValue = (value || "").trim();
  return normalizedValue ? `${label}: ${normalizedValue}` : "";
}

function uniqueDashboardSummaryValues(values: string[]) {
  const seenValues = new Set<string>();
  return values.flatMap((value) => {
    const normalizedValue = value.trim();
    const normalizedKey = normalizedValue.toLowerCase();
    if (!normalizedValue || seenValues.has(normalizedKey)) {
      return [];
    }

    seenValues.add(normalizedKey);
    return [normalizedValue];
  });
}

function getCoverageRelatedPersonName(card: Pick<CoverageWorkflowCard, "tutor" | "coach">) {
  return card.tutor.trim() || card.coach.trim();
}

function getCoverageRelatedSessionNumbers(card: Pick<CoverageWorkflowCard, "selectedSessionIds" | "sessionFiles" | "sessionDetails">) {
  const selectedSessionFiles = filterCoverageSessionGroupsByCardSelection(card, card.sessionFiles || []);
  const sessionNumbers = uniqueDashboardSummaryValues(
    selectedSessionFiles.map((group) => normalizeCoverageSessionNumberValue(group.number || "")),
  );
  if (sessionNumbers.length > 0) {
    return sessionNumbers;
  }

  return uniqueDashboardSummaryValues(
    Array.from((card.sessionDetails || "").matchAll(/\bNo\.?\s*([A-Za-z0-9-]+)/gi))
      .map((match) => match[1] || ""),
  );
}

function sortDashboardSessionNumbers(values: string[]) {
  return [...values].sort((a, b) => {
    const numericA = Number(a);
    const numericB = Number(b);
    if (Number.isFinite(numericA) && Number.isFinite(numericB)) {
      return numericA - numericB;
    }

    return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
  });
}

const DASHBOARD_RELATED_PERSON_LIST_VISIBLE_LIMIT = 3;

function formatDashboardRelatedPersonList(values: string[]) {
  const uniqueValues = uniqueDashboardSummaryValues(values);
  if (uniqueValues.length === 0) {
    return "";
  }
  if (uniqueValues.length <= DASHBOARD_RELATED_PERSON_LIST_VISIBLE_LIMIT) {
    return uniqueValues.join(", ");
  }

  const visibleValues = uniqueValues.slice(0, DASHBOARD_RELATED_PERSON_LIST_VISIBLE_LIMIT);
  const remainingCount = uniqueValues.length - visibleValues.length;
  return `${visibleValues.join(", ")} + ${remainingCount} more`;
}

function getDashboardCoverageRelatedPersonSummary(
  ticket: DashboardRelatedPersonSummarySubject,
): DashboardRelatedPersonSummary {
  const relatedCards = sortCoverageWorkflowCardsForDisplay(ticket.documentation?.coverageCards || [])
    .filter((card) => card.type === "tutor_choice" && getCoverageRelatedPersonName(card));

  if (relatedCards.length === 0) {
    return {
      primaryText: "No tutor card yet",
      secondaryText: "Coverage details pending",
      tertiaryText: "",
      detailLines: [],
      searchTerms: ["No tutor card yet", "Coverage details pending"],
      isMuted: true,
    };
  }

  const acceptedCards = relatedCards.filter((card) => normalizeCoverageTutorRequestStatus(card.requestStatus) === "accepted");
  const requestedCards = relatedCards.filter((card) => normalizeCoverageTutorRequestStatus(card.requestStatus) === "requested");
  if (acceptedCards.length > 0) {
    const acceptedNames = uniqueDashboardSummaryValues(acceptedCards.map(getCoverageRelatedPersonName));
    const acceptedTutorLines = acceptedNames.map((name) => {
      const sessionNumbers = sortDashboardSessionNumbers(
        uniqueDashboardSummaryValues(
          acceptedCards
            .filter((card) => getCoverageRelatedPersonName(card) === name)
            .flatMap((card) => getCoverageRelatedSessionNumbers(card)),
        ),
      );
      return sessionNumbers.length > 0 ? `${name}: ${sessionNumbers.join(", ")}` : name;
    });
    const pendingNames = uniqueDashboardSummaryValues(requestedCards.map(getCoverageRelatedPersonName));
    const pendingSessionNumbers = sortDashboardSessionNumbers(
      uniqueDashboardSummaryValues(requestedCards.flatMap((card) => getCoverageRelatedSessionNumbers(card))),
    );
    const primaryText = buildDashboardRelatedPersonLine("Accepted", formatDashboardRelatedPersonList(acceptedNames));
    const primaryTooltip = buildDashboardRelatedPersonLine("Accepted", acceptedNames.join(", "));
    const pendingLine = pendingNames.length > 0
      ? `Pending: ${formatDashboardRelatedPersonList(pendingNames)}${pendingSessionNumbers.length > 0 ? ` for ${pendingSessionNumbers.join(", ")}` : ""}`
      : "";

    return {
      primaryText,
      primaryTooltip,
      secondaryText: "",
      tertiaryText: pendingLine,
      detailLines: acceptedTutorLines,
      searchTerms: [
        primaryText,
        pendingLine,
        ...acceptedTutorLines,
        ...acceptedNames,
        ...pendingNames,
        ...pendingSessionNumbers,
        ...acceptedCards.flatMap((card) => [card.tutorEmail, card.coachEmail]),
        ...requestedCards.flatMap((card) => [card.tutorEmail, card.coachEmail]),
      ],
    };
  }

  const relatedCard = requestedCards[0] || relatedCards[0];
  const personName = getCoverageRelatedPersonName(relatedCard);
  const sessionNumbers = sortDashboardSessionNumbers(getCoverageRelatedSessionNumbers(relatedCard));
  const sessionLine = sessionNumbers.length > 0 ? `Session number: ${sessionNumbers.join(", ")}` : "";
  const statusLabel = getCoverageTutorCardStatusLabel(
    relatedCard.requestStatus,
    normalizeCoverageTutorEmailDeliveryStatus(relatedCard.emailDeliveryStatus),
  );
  const statusLine = buildDashboardRelatedPersonLine("Status", statusLabel);

  return {
    primaryText: personName,
    secondaryText: sessionLine,
    tertiaryText: statusLine,
    detailLines: [],
    searchTerms: [personName, sessionLine, statusLine, relatedCard.tutorEmail, relatedCard.coachEmail],
  };
}

function getDashboardAiTeamRelatedPersonSummary(
  ticket: DashboardRelatedPersonSummarySubject,
): DashboardRelatedPersonSummary {
  const personName = (ticket.aiTeamRequest?.personName || ticket.aiTeamPersonName || "").trim() || "Tech team request";
  const subjectLine = buildDashboardRelatedPersonLine("Subject", ticket.subject);
  const issueLine = buildDashboardRelatedPersonLine("Issue", ticket.inquiryPreview);

  return {
    primaryText: personName,
    secondaryText: subjectLine,
    tertiaryText: issueLine,
    detailLines: [],
    searchTerms: [personName, subjectLine, issueLine],
    isMuted: personName === "Tech team request",
  };
}

function getDashboardRelatedPersonSummary(
  ticket: DashboardRelatedPersonSummarySubject | null | undefined,
): DashboardRelatedPersonSummary | null {
  if (!ticket) {
    return null;
  }

  if (ticket.technicalSubcategory === "AI Team") {
    return getDashboardAiTeamRelatedPersonSummary(ticket);
  }

  if (ticket.technicalSubcategory === "Coverage") {
    return getDashboardCoverageRelatedPersonSummary(ticket);
  }

  // Technical tickets that carry a subject + inquiry preview (chatbot-opened
  // LMS / Aptem / Teams, and the department categories) surface them in the
  // Related Person column so the admin can read the problem at a glance.
  if (
    ticket.technicalSubcategory === "LMS"
    || ticket.technicalSubcategory === "Aptem"
    || ticket.technicalSubcategory === "Teams"
    || ticket.technicalSubcategory === "Enrolment"
    || ticket.technicalSubcategory === "Quality"
    || ticket.technicalSubcategory === "Operation"
    || ticket.technicalSubcategory === "Curriculum"
  ) {
    return getDashboardGenericTechnicalRelatedPersonSummary(ticket);
  }

  return null;
}

function getDashboardRelatedPersonSearchTerms(ticket: DashboardRelatedPersonSummarySubject | null | undefined) {
  return getDashboardRelatedPersonSummary(ticket)?.searchTerms || [];
}

function formatTicketHeaderCategoryLabel(category: string, technicalSubcategory: string) {
  if (category === "Technical" && technicalSubcategory) {
    return formatTechnicalSubcategoryDisplay(technicalSubcategory);
  }

  return formatCategoryLabel(category, technicalSubcategory);
}

const ADMIN_SIDEBAR_TRIGGER_CLASS_NAME = "h-9 rounded-[9px] border border-transparent bg-transparent px-3 text-[13px] font-medium text-foreground/80 shadow-none transition-colors hover:bg-[#F7F4FF] hover:text-foreground data-[state=active]:border-[#C4B5FD] data-[state=active]:bg-[#F0E9FF] data-[state=active]:font-medium data-[state=active]:text-primary data-[state=active]:shadow-none";

const MANAGEMENT_TAB_TRIGGER_CLASS_NAME = "shrink-0 gap-2 rounded-none border-b-2 border-transparent bg-transparent px-3 py-3 text-sm font-medium text-muted-foreground shadow-none hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none";

// Static class names so Tailwind generates them.
const DASHBOARD_KPI_GRID_COLUMNS: Record<number, string> = {
  3: "xl:grid-cols-3",
  4: "xl:grid-cols-4",
  5: "xl:grid-cols-5",
  6: "xl:grid-cols-6",
  7: "xl:grid-cols-7",
  8: "xl:grid-cols-8",
};

function dashboardKpiGridColumnsClassName(cardCount: number) {
  return DASHBOARD_KPI_GRID_COLUMNS[cardCount] || "xl:grid-cols-7";
}

function getTicketTransferRowClassName(
  ticket: Pick<TicketSummary, "pendingTransferRequest" | "latestTransferDecision" | "status" | "statusReason" | "slaStatus"> & Partial<Pick<TicketSummary, "ticketState" | "isQuickTicket">>,
) {
  // SLA state is shown in the SLA column ("Breached"), not as a row colour.
  // Quick tickets are labelled under the status pill; they are too common to
  // tint the whole row (most AI Team tickets are quick tickets).
  if (isDashboardEscalationTicket(ticket)) {
    return "bg-amber-50/70 hover:bg-amber-50";
  }

  if (ticket.pendingTransferRequest) {
    return "bg-amber-50/70 hover:bg-amber-50";
  }

  if (ticket.latestTransferDecision?.status === "accepted") {
    return "bg-sky-50/70 hover:bg-sky-50";
  }

  // Ticket status is shown by the status pill; rows are not tinted by status.
  return "hover:bg-[#F7F4FF]";
}

function getAssignedAgentBadgeLabel(
  assignedAgentName: string,
  statusReason: string,
  documentation?: Pick<AdminDocumentation, "escalationAgentId" | "escalationAgentName"> | null,
  pendingEscalationNotification?: PendingEscalationNotification | null,
  latestEscalationClosure?: LatestEscalationClosure | null,
  latestTransferDecision?: LatestTransferDecision | null,
) {
  const currentAssignedAgentName = assignedAgentName || "Unassigned";

  if (
    pendingEscalationNotification?.fromAgentName
    && pendingEscalationNotification.toAgentName
  ) {
    return `From ${pendingEscalationNotification.fromAgentName} -- To ${pendingEscalationNotification.toAgentName}`;
  }

  if (
    latestEscalationClosure?.fromAgentName
    && latestEscalationClosure.toAgentName
  ) {
    return `From ${latestEscalationClosure.fromAgentName} -- To ${latestEscalationClosure.toAgentName}`;
  }

  if (
    statusReason === "Escalation"
    && currentAssignedAgentName
    && currentAssignedAgentName !== "Unassigned"
    && documentation?.escalationAgentName
  ) {
    return `From ${currentAssignedAgentName} -- To ${documentation.escalationAgentName}`;
  }

  if (
    latestTransferDecision?.status === "accepted"
    && sanitizeAssignedAgentName(latestTransferDecision.toAgentName) === sanitizeAssignedAgentName(currentAssignedAgentName)
    && sanitizeAssignedAgentName(latestTransferDecision.fromAgentName)
    && sanitizeAssignedAgentName(latestTransferDecision.fromAgentName) !== sanitizeAssignedAgentName(currentAssignedAgentName)
  ) {
    return `Assigned from ${latestTransferDecision.fromAgentName} to ${currentAssignedAgentName}`;
  }

  return currentAssignedAgentName === "Unassigned" ? "Awaiting pickup" : `Assigned to ${currentAssignedAgentName}`;
}

function humanizeEvent(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

type ActivityPayloadEntryKind = "text" | "mono" | "link" | "multiline";

interface ActivityPayloadEntry {
  key: string;
  label: string;
  value: string;
  kind: ActivityPayloadEntryKind;
}

const activityEventLabels: Record<string, string> = {
  resolution_review_requested: "Marked fixed for review",
  resolution_review_returned: "Fix rejected",
  resolution_review_approved: "Fix approved",
  assignment_changed: "Assignment Updated",
  chat_history_synced: "Chat History Synced",
  coverage_attachment_added: "Coverage Attachment Added",
  coverage_card_created: "Coverage Card Created",
  coverage_card_updated: "Coverage Card Updated",
  coverage_sla_alert: "Coverage SLA Alert",
  follow_up_ticket_created: "Follow-up Ticket Created",
  internal_note: "Internal Note",
  closure_evidence_added: "Closure Evidence Added",
  progress_evidence_added: "Progress Evidence Added",
  closure_email_requested: "Closure Email Queued",
  closure_email_skipped: "Closure Email Skipped",
  documentation_attachment_added: "Documentation Attachment Added",
  documentation_card_created: "Documentation Card Created",
  documentation_card_updated: "Documentation Card Updated",
  live_chat_requested: "Live Chat Requested",
  sla_changed: "SLA Updated",
  status_changed: "Status Updated",
  status_reason_changed: "Status Reason Updated",
  support_session_booking_failed: "Session Booking Failed",
  support_session_cancelled: "Session Cancelled",
  support_session_requested: "Session Requested",
  support_session_scheduled: "Session Scheduled",
  support_session_unavailable: "Session Unavailable",
  team_transferred: "Team Transferred",
  ticket_created: "Ticket Created",
  ticket_updated: "Ticket Updated",
  coverage_ticket_operations_notified: "Operations Notified",
  coverage_ticket_operations_notification_failed: "Operations Notification Failed",
  ticket_created_operations_notified: "Operations Notified",
  ticket_created_operations_notification_failed: "Operations Notification Failed",
  coverage_tutor_requested: "Tutor Requested",
  coverage_tutor_follow_up_sent: "Tutor Files Sent",
  coverage_tutor_follow_up_webhook_delivered: "Tutor Files Delivered",
  coverage_tutor_follow_up_webhook_failed: "Tutor Files Delivery Failed",
  coverage_tutor_acceptance_mail_failed: "Tutor Acceptance Mail Failed",
  coverage_tutor_acceptance_mail_notified: "Tutor Acceptance Mail Sent",
  coverage_tutor_refusal_mail_failed: "Tutor Refusal Mail Failed",
  coverage_tutor_refusal_mail_notified: "Tutor Refusal Mail Sent",
  coverage_tutor_request_email_failed: "Tutor Request Email Failed",
  coverage_tutor_request_email_pending: "Tutor Request Email Pending",
  coverage_tutor_request_email_retry: "Tutor Request Email Retry",
  coverage_tutor_request_email_sent: "Tutor Request Email Sent",
  coverage_tutor_request_webhook_delivered: "Tutor Request Delivered",
  coverage_tutor_request_webhook_failed: "Tutor Request Delivery Failed",
  coverage_tutor_response: "Tutor Reply",
  coverage_session_confirmed: "Session Confirmed",
  learning_plan_ticket_transfer_notified: "Learning Plan Transfer Notified",
  learning_plan_ticket_transfer_notification_failed: "Learning Plan Transfer Notification Failed",
  quick_ticket_confirmation_email_sent: "Requester Confirmation Sent",
  quick_ticket_confirmation_email_failed: "Requester Confirmation Failed",
  quick_ticket_closed_email_sent: "Requester Closure Sent",
  quick_ticket_closed_email_failed: "Requester Closure Failed",
  live_agent_unavailable_operations_notified: "Operations Alert Sent",
  live_agent_unavailable_operations_notification_failed: "Operations Alert Failed",
  escalation_closed: "Escalation Closed",
  escalation_notified: "Escalation Notified",
  teams_call_requested: "Teams Call Requested",
  ticket_archived: "Ticket Archived",
  transfer_requested: "Transfer Requested",
  transfer_request_accepted: "Transfer Accepted",
  transfer_request_rejected: "Transfer Declined",
  ticket_unarchived: "Ticket Restored",
};

const activityPayloadLabels: Record<string, string> = {
  calendarEventId: "Calendar Event ID",
  category: "Category",
  chatId: "Chat ID",
  cardId: "Card ID",
  cardKind: "Card Area",
  cardTitle: "Card Title",
  cardType: "Card Type",
  closedAt: "Closed At",
  closedById: "Closed By ID",
  closedByName: "Closed By",
  closedByUsername: "Closed By Username",
  closedStatusReason: "Closed Status Reason",
  evidence_count: "Evidence Files",
  addedAttachmentCount: "Added Attachments",
  addedAttachments: "Added Attachment Details",
  allAttachments: "All Attachment Details",
  alertLevel: "Alert Level",
  attachmentCount: "Total Attachments",
  cardDetails: "Full Card Details",
  changedFields: "Changed Fields",
  currentValues: "Current Values",
  fileCount: "Files",
  fileNames: "File Names",
  followUpFrom: "Follow-up From",
  from: "From",
  fromAgentId: "Previous Agent ID",
  liveChatRequestedAt: "Live Chat Requested",
  message: "Message",
  module: "Module",
  message_count: "Message Count",
  meetingJoinUrl: "Teams Join Link",
  note: "Internal Note",
  queuedAt: "Queued At",
  requested: "Requested",
  requestedDate: "Requested Date",
  requestedTime: "Requested Time",
  requesterEmail: "Requester Email",
  requesterName: "Requester",
  requesterRole: "Requester Role",
  sessionRequestId: "Session Request ID",
  slaAttentionRequired: "SLA Attention Required",
  slaStatus: "SLA Status",
  status: "Status",
  statusReason: "Status Reason",
  technical_subcategory: "Technical Subcategory",
  to: "To",
  toAgentId: "Assigned Agent ID",
  toAgentName: "Assigned Agent",
  fromAgentName: "From Admin",
  fromAgentUsername: "From Username",
  previousValues: "Previous Values",
  reason: "Transfer Reason",
  replyText: "Reply",
  requestedAt: "Requested At",
  respondedAt: "Responded At",
  sessionDetails: "Session Details",
  sessionCount: "Session Count",
  tutor: "Tutor",
  tutorEmail: "Recipient E-mail",
  targetLabel: "Teams Target",
  fromTeam: "From Team",
  toAgentUsername: "To Username",
  toTeam: "To Team",
  webhookDelivered: "Webhook Delivered",
  webhookStatus: "Webhook Status",
  webhookConfigured: "Webhook Configured",
  emailDeliveryStatus: "Email Delivery Status",
  emailDeliveryMessageId: "Email Message ID",
  emailDeliveryThreadId: "Email Thread ID",
  emailDeliveryError: "Email Delivery Error",
  emailDeliveryRetryCount: "Email Retry Count",
  previousEmailDeliveryError: "Previous Email Error",
};

function getActivityEventLabel(eventType: string) {
  return activityEventLabels[eventType] || humanizeEvent(eventType);
}

function getActivityEventTone(eventType: string) {
  if (eventType === "escalation_closed") {
    return {
      dotClassName: "bg-emerald-500",
      badgeClassName: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }

  if (eventType.includes("failed") || eventType.includes("unavailable")) {
    return {
      dotClassName: "bg-destructive",
      badgeClassName: "border-destructive/20 bg-destructive/10 text-destructive",
    };
  }

  if (eventType.includes("cancelled")) {
    return {
      dotClassName: "bg-slate-400",
      badgeClassName: "border-border bg-secondary text-muted-foreground",
    };
  }

  if (eventType.includes("scheduled") || eventType.includes("created") || eventType.includes("requested")) {
    return {
      dotClassName: "bg-emerald-500",
      badgeClassName: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }

  return {
    dotClassName: "bg-primary",
    badgeClassName: "border-primary/15 bg-primary/8 text-primary",
  };
}

function getActivityEventSummary(item: HistoryItem) {
  const fromValue = getActivityPayloadTextValue(item.payload.from);
  const toValue = getActivityPayloadTextValue(item.payload.to);
  const fromAgentName = getActivityPayloadTextValue(item.payload.fromAgentName);
  const assignedAgentName = getActivityPayloadTextValue(item.payload.toAgentName);
  const closedByName = getActivityPayloadTextValue(item.payload.closedByName);
  const requestedDate = getActivityPayloadTextValue(item.payload.requestedDate);
  const requestedTime = getActivityPayloadTextValue(item.payload.requestedTime);
  const requesterName = getActivityPayloadTextValue(item.payload.requesterName);
  const tutor = getActivityPayloadTextValue(item.payload.tutor);
  const cardTitle = getActivityPayloadTextValue(item.payload.cardTitle);
  const cardType = getActivityPayloadTextValue(item.payload.cardType);
  const addedAttachmentCount = getActivityPayloadTextValue(item.payload.addedAttachmentCount);
  const fileCount = getActivityPayloadTextValue(item.payload.fileCount);

  switch (item.eventType) {
    case "resolution_review_requested": {
      const reviewer = getActivityPayloadTextValue(item.payload.reviewerName);
      return reviewer ? `Fix sent to ${reviewer} for review` : "Marked fixed for review";
    }
    case "documentation_card_created":
      return cardTitle ? `Documentation card created: ${cardTitle}` : "Documentation card created";
    case "documentation_card_updated":
      return cardTitle ? `Documentation card updated: ${cardTitle}${formatChangedFieldSummary(item.payload.changedFields)}` : `Documentation card updated${formatChangedFieldSummary(item.payload.changedFields)}`;
    case "documentation_attachment_added":
      return `${addedAttachmentCount || fileCount || "New"} documentation attachment${addedAttachmentCount === "1" || fileCount === "1" ? "" : "s"} added`;
    case "coverage_card_created":
      return cardType ? `Coverage ${humanizeActivityFieldLabel(cardType)} card created` : "Coverage card created";
    case "coverage_card_updated":
      return cardType ? `Coverage ${humanizeActivityFieldLabel(cardType)} card updated${formatChangedFieldSummary(item.payload.changedFields)}` : `Coverage card updated${formatChangedFieldSummary(item.payload.changedFields)}`;
    case "coverage_attachment_added":
      return `${addedAttachmentCount || fileCount || "New"} coverage attachment${addedAttachmentCount === "1" || fileCount === "1" ? "" : "s"} added`;
    case "status_changed":
      if (fromValue || toValue) {
        return `Status moved from ${fromValue || "Empty"} to ${toValue || "Empty"}`;
      }
      break;
    case "status_reason_changed":
      if (fromValue || toValue) {
        return `Reason updated from ${fromValue || "Empty"} to ${toValue || "Empty"}`;
      }
      break;
    case "sla_changed":
      if (fromValue || toValue) {
        return `SLA changed from ${fromValue || "Empty"} to ${toValue || "Empty"}`;
      }
      break;
    case "assignment_changed":
      if (fromAgentName && assignedAgentName) {
        return `Reassigned from ${fromAgentName} to ${assignedAgentName}`;
      }
      if (assignedAgentName) {
        return `Picked up by ${assignedAgentName}`;
      }
      if (fromAgentName) return `${fromAgentName} released the ticket`;
      break;
    case "team_transferred":
      if (getActivityPayloadTextValue(item.payload.fromTeam) || getActivityPayloadTextValue(item.payload.toTeam)) {
        return `Moved from ${getActivityPayloadTextValue(item.payload.fromTeam) || "Unassigned"} to ${getActivityPayloadTextValue(item.payload.toTeam) || "Unassigned"}`;
      }
      return "Ticket team changed";
    case "transfer_requested":
      if (assignedAgentName) {
        return `Transfer requested for ${assignedAgentName}`;
      }
      return "Transfer requested";
    case "escalation_notified":
      if (fromAgentName && assignedAgentName) {
        return `Escalation notice sent from ${fromAgentName} to ${assignedAgentName}`;
      }
      if (assignedAgentName) {
        return `Escalation notice sent to ${assignedAgentName}`;
      }
      return "Escalation notice sent";
    case "teams_call_requested":
      if (requesterName) {
        return `Teams call requested by ${requesterName}`;
      }
      return "Teams call requested";
    case "escalation_closed":
      if (closedByName) {
        return `Escalated ticket closed by ${closedByName}`;
      }
      return "Escalated ticket closed";
    case "transfer_request_accepted":
      if (assignedAgentName) {
        return `Transfer accepted by ${assignedAgentName}`;
      }
      return "Transfer accepted";
    case "transfer_request_rejected":
      if (assignedAgentName) {
        return `Transfer declined by ${assignedAgentName}`;
      }
      return "Transfer declined";
    case "support_session_requested":
      return requestedDate || requestedTime
        ? `Support session requested for ${[requestedDate, requestedTime].filter(Boolean).join(" at ")}`
        : "Support session requested";
    case "coverage_ticket_operations_notified":
      return "Operations team notified about this coverage ticket";
    case "coverage_ticket_operations_notification_failed":
      return "Operations team notification could not be delivered";
    case "coverage_tutor_requested":
      return tutor ? `Tutor request sent to ${tutor}` : "Tutor request sent";
    case "coverage_tutor_follow_up_sent":
      return tutor ? `Follow-up files sent to ${tutor}` : "Follow-up files sent";
    case "coverage_tutor_acceptance_mail_notified":
      return tutor ? `Tutor acceptance update sent for ${tutor}` : "Tutor acceptance update sent";
    case "coverage_tutor_acceptance_mail_failed":
      return tutor ? `Tutor acceptance update failed for ${tutor}` : "Tutor acceptance update failed";
    case "coverage_tutor_refusal_mail_notified":
      return tutor ? `Tutor refusal update sent for ${tutor}` : "Tutor refusal update sent";
    case "coverage_tutor_refusal_mail_failed":
      return tutor ? `Tutor refusal update failed for ${tutor}` : "Tutor refusal update failed";
    case "quick_ticket_confirmation_email_sent":
      return "Requester confirmation email sent";
    case "quick_ticket_confirmation_email_failed":
      return "Requester confirmation email could not be delivered";
    case "quick_ticket_closed_email_sent":
      return "Requester closure email sent";
    case "quick_ticket_closed_email_failed":
      return "Requester closure email could not be delivered";
    case "live_agent_unavailable_operations_notified":
      return "Operations team notified that live chat has no available agent";
    case "live_agent_unavailable_operations_notification_failed":
      return "Operations live chat alert could not be delivered";
    case "coverage_tutor_response":
      return tutor
        ? `${getActivityPayloadTextValue(item.payload.outcome) === "accepted" ? "Tutor accepted" : "Tutor rejected"}: ${tutor}`
        : "Tutor reply received";
    case "coverage_session_confirmed":
      return tutor ? `Coverage session confirmed with ${tutor}` : "Coverage session confirmed";
    case "internal_note":
      return "Internal note recorded";
    case "closure_evidence_added":
      return "Closure evidence image saved on the ticket";
    case "progress_evidence_added":
      return "Progress evidence image saved on the ticket";
    case "closure_email_requested":
      return "Closure email requested by the resolving agent";
    case "closure_email_skipped":
      return "Ticket closed without a requester email";
    default:
      break;
  }

  return getActivityEventLabel(item.eventType);
}

function getAdminNotificationLogDetail(item: AdminNotificationLogItem) {
  const reason = getActivityPayloadTextValue(item.payload.reason);
  const note = getActivityPayloadTextValue(item.payload.note);
  const closedByName = getActivityPayloadTextValue(item.payload.closedByName);
  const decidedByName = getActivityPayloadTextValue(item.payload.decidedByName);
  const targetAgentName = getActivityPayloadTextValue(item.payload.toAgentName);
  const sessionDetails = getActivityPayloadTextValue(item.payload.sessionDetails);
  const replyText = getActivityPayloadTextValue(item.payload.replyText);

  switch (item.eventType) {
    case "resolution_review_returned":
      return getActivityPayloadTextValue(item.payload.returnReason);
    case "transfer_requested":
      return reason;
    case "escalation_notified":
      return note;
    case "teams_call_requested":
      return note;
    case "escalation_closed":
      if (closedByName && note) {
        return `${closedByName} closed this escalated ticket. Note: ${note}`;
      }
      if (closedByName) {
        return `${closedByName} closed this escalated ticket.`;
      }
      return note;
    case "transfer_request_accepted":
      return targetAgentName ? `Transferred to ${targetAgentName}.` : "Transfer request accepted.";
    case "transfer_request_rejected":
      return decidedByName ? `${decidedByName} declined this transfer request.` : "Transfer request declined.";
    case "coverage_tutor_requested":
      return sessionDetails;
    case "coverage_tutor_acceptance_mail_notified":
      return "Operations team was notified that the tutor accepted this request.";
    case "coverage_tutor_acceptance_mail_failed":
      return "Operations team notification failed after the tutor accepted this request.";
    case "coverage_tutor_refusal_mail_notified":
      return "Operations team was notified that the tutor refused this request.";
    case "coverage_tutor_refusal_mail_failed":
      return "Operations team notification failed after the tutor refused this request.";
    case "coverage_tutor_response":
      return [sessionDetails, replyText].filter(Boolean).join(" ");
    case "coverage_session_confirmed":
      return getActivityPayloadTextValue(item.payload.confirmedByName)
        ? `Confirmed by ${getActivityPayloadTextValue(item.payload.confirmedByName)}.`
        : "Coverage session confirmed.";
    default:
      return "";
  }
}

function formatActivityActorLabel(item: HistoryItem) {
  const actorLabel = (item.actorLabel || "").trim();
  if (actorLabel && item.actorType !== "system") return actorLabel;
  return humanizeEvent((actorLabel || item.actorType || "system").replace(/\s+/g, "_"));
}

function buildActivityPayloadEntries(payload: Record<string, unknown>) {
  return Object.entries(payload)
    .filter(([, value]) => hasMeaningfulActivityValue(value))
    .sort(([leftKey], [rightKey]) => getActivityPayloadSortRank(leftKey) - getActivityPayloadSortRank(rightKey))
    .map(([key, value]) => {
      const formattedValue = formatActivityPayloadValue(key, value);
      return formattedValue
        ? {
            key,
            label: activityPayloadLabels[key] || humanizeActivityFieldLabel(key),
            value: formattedValue,
            kind: getActivityPayloadKind(key, formattedValue),
          }
        : null;
    })
    .filter((entry): entry is ActivityPayloadEntry => Boolean(entry));
}

function hasMeaningfulActivityValue(value: unknown) {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (typeof value === "object") {
    return Object.keys(value as Record<string, unknown>).length > 0;
  }

  return true;
}

function getActivityPayloadSortRank(key: string) {
  const activityPayloadOrder = [
    "from",
    "to",
    "status",
    "statusReason",
    "toAgentName",
    "toAgentId",
    "fromAgentId",
    "fromTeam",
    "toTeam",
    "category",
    "technical_subcategory",
    "cardKind",
    "cardType",
    "cardTitle",
    "changedFields",
    "previousValues",
    "currentValues",
    "cardDetails",
    "attachmentCount",
    "addedAttachmentCount",
    "fileCount",
    "fileNames",
    "addedAttachments",
    "allAttachments",
    "requestedDate",
    "requestedTime",
    "queuedAt",
    "liveChatRequestedAt",
    "sessionRequestId",
    "chatId",
    "meetingJoinUrl",
    "calendarEventId",
    "message",
    "note",
  ];
  const rank = activityPayloadOrder.indexOf(key);
  return rank === -1 ? activityPayloadOrder.length + 1 : rank;
}

function getActivityPayloadTextValue(value: unknown) {
  return typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";
}

function formatChangedFieldSummary(value: unknown) {
  const fields = Array.isArray(value)
    ? value
        .filter((field): field is string => typeof field === "string" && field.trim().length > 0)
        .map((field) => humanizeActivityFieldLabel(field))
    : [];
  if (fields.length === 0) {
    return "";
  }
  return ` (${fields.join(", ")})`;
}

function humanizeActivityFieldLabel(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatActivityPayloadValue(key: string, value: unknown): string {
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "number") {
    return String(value);
  }

  if (typeof value === "string") {
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return "";
    }

    if (looksLikeActivityDateTime(key, trimmedValue)) {
      return formatDateTime(trimmedValue);
    }

    if (looksLikeActivityDateOnly(key, trimmedValue)) {
      return formatDateShort(trimmedValue);
    }

    return trimmedValue;
  }

  if (Array.isArray(value)) {
    if (value.some((item) => typeof item === "object" && item !== null)) {
      return JSON.stringify(value, null, 2);
    }
    return value
      .map((item) => formatActivityPayloadValue(key, item))
      .filter(Boolean)
      .join(", ");
  }

  return JSON.stringify(value, null, 2);
}

function getActivityPayloadKind(key: string, value: string): ActivityPayloadEntryKind {
  if (/^https?:\/\//i.test(value)) {
    return "link";
  }

  if (
    key === "message"
    || key === "note"
    || key === "cardDetails"
    || key === "previousValues"
    || key === "currentValues"
    || key === "addedAttachments"
    || key === "allAttachments"
    || value.length > 120
  ) {
    return "multiline";
  }

  if (key.toLowerCase().endsWith("id") || value.startsWith("KBC-")) {
    return "mono";
  }

  return "text";
}

function looksLikeActivityDateTime(key: string, value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}t\d{2}:\d{2}/i.test(value)
    || key.toLowerCase().endsWith("at")
  ) && !Number.isNaN(Date.parse(value));
}

function looksLikeActivityDateOnly(key: string, value: string) {
  return key.toLowerCase().endsWith("date")
    && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value));
}

function humanizeChatState(value: string) {
  const normalizedValue = value.trim().toLowerCase();
  if (normalizedValue === "closed") return "Closed";
  if (!normalizedValue) return "Open";
  return normalizedValue.charAt(0).toUpperCase() + normalizedValue.slice(1);
}

function getSuggestedAiAction(ticket: TicketDetail, attachmentCount: number) {
  if (ticket.slaStatus === "Breached") {
    return "This case is outside SLA. Review the transcript, contact the learner, and escalate through the admin workflow as needed.";
  }

  if (ticket.status === "Pending") {
    return "The learner is waiting on a support meeting or follow-up. Confirm the next action and keep documentation up to date.";
  }

  if (attachmentCount === 0) {
    return "Ask the learner for supporting screenshots, documents, or error captures before closing the case.";
  }

  return "Review the learner details, transcript, and attachments, then decide whether the ticket should stay open or move to closed.";
}

function getAgentDisplayName(agent: Pick<AdminAgent, "fullName" | "username">) {
  return agent.fullName || agent.username || "Support Agent";
}

function formatKnownRoleLabel(value: string | null | undefined, fallback: string) {
  const normalizedValue = (value || fallback).trim().toLowerCase();
  if (!normalizedValue) {
    return fallback;
  }

  const knownLabels: Record<string, string> = {
    superadmin: "Super Admin",
    admin: "Admin",
    coach: "Coach",
    employer: "Employer",
    user: "User",
    agent: "Agent",
  };

  return knownLabels[normalizedValue] || (normalizedValue.charAt(0).toUpperCase() + normalizedValue.slice(1));
}

function formatAdminRoleLabel(value: string | null | undefined) {
  return formatKnownRoleLabel(value, "Admin");
}

function formatRequesterRoleLabel(value: string | null | undefined) {
  return formatKnownRoleLabel(value, "User");
}

function getRequesterRoleBadgeLabel(role: string | null | undefined, source?: string | null) {
  const normalizedRole = (role || "").trim().toLowerCase();
  const normalizedSource = (source || "").trim().toLowerCase();

  if (normalizedRole === "coach") {
    return "Coach";
  }

  if (normalizedRole === "employer") {
    return "Employer";
  }

  if ((!normalizedRole || normalizedRole === "user") && ["kbc_users_data", "legacy_kbc_users_data", "lms_learners"].includes(normalizedSource)) {
    return "Learner";
  }

  return formatRequesterRoleLabel(normalizedRole);
}

function RequesterRoleBadge({
  role,
  source,
  className,
}: {
  role: string | null | undefined;
  source?: string | null;
  className?: string;
}) {
  const label = getRequesterRoleBadgeLabel(role, source);
  if (!label) {
    return null;
  }

  return (
    <span className={cn(
      "inline-flex items-center rounded-full border border-primary/15 bg-primary/5 px-2.5 py-1 text-[11px] font-medium text-primary",
      className,
    )}>
      {label}
    </span>
  );
}

function getAssignedAgentAccent(assignedAgentId: number | null, assignedAgentName: string): AssignedAgentAccent {
  if (!assignedAgentId && !sanitizeAssignedAgentName(assignedAgentName)) {
    return {
      badgeClassName: "border-slate-200 bg-slate-50 text-slate-700",
      dotClassName: "bg-slate-400",
      stripeClassName: "bg-slate-300",
    };
  }

  const palettes: AssignedAgentAccent[] = [
    {
      badgeClassName: "border-sky-200 bg-sky-50 text-sky-700",
      dotClassName: "bg-sky-500",
      stripeClassName: "bg-sky-400",
    },
    {
      badgeClassName: "border-emerald-200 bg-emerald-50 text-emerald-700",
      dotClassName: "bg-emerald-500",
      stripeClassName: "bg-emerald-400",
    },
    {
      badgeClassName: "border-amber-200 bg-amber-50 text-amber-700",
      dotClassName: "bg-amber-500",
      stripeClassName: "bg-amber-400",
    },
    {
      badgeClassName: "border-violet-200 bg-violet-50 text-violet-700",
      dotClassName: "bg-violet-500",
      stripeClassName: "bg-violet-400",
    },
    {
      badgeClassName: "border-rose-200 bg-rose-50 text-rose-700",
      dotClassName: "bg-rose-500",
      stripeClassName: "bg-rose-400",
    },
    {
      badgeClassName: "border-cyan-200 bg-cyan-50 text-cyan-700",
      dotClassName: "bg-cyan-500",
      stripeClassName: "bg-cyan-400",
    },
    {
      badgeClassName: "border-orange-200 bg-orange-50 text-orange-700",
      dotClassName: "bg-orange-500",
      stripeClassName: "bg-orange-400",
    },
    {
      badgeClassName: "border-lime-200 bg-lime-50 text-lime-700",
      dotClassName: "bg-lime-500",
      stripeClassName: "bg-lime-400",
    },
  ];

  const normalizedName = sanitizeAssignedAgentName(assignedAgentName);
  const seed = typeof assignedAgentId === "number" && Number.isFinite(assignedAgentId)
    ? assignedAgentId
    : normalizedName.split("").reduce((total, char) => total + char.charCodeAt(0), 0);

  return palettes[Math.abs(seed) % palettes.length];
}

function sanitizeAssignedAgentName(value: string | null | undefined) {
  const normalizedValue = (value || "").trim();
  return normalizedValue && normalizedValue.toLowerCase() !== "unassigned" ? normalizedValue : "";
}

function normalizeAdminSelectableConsoleStatus(value: string | null | undefined): AdminSelectableConsoleStatus {
  return normalizeAdminConsoleStatus(value) === "Off" ? "Off" : "Available";
}

function normalizeAdminConsoleStatus(value: string | null | undefined): AdminConsoleStatus {
  return adminConsoleStatuses.includes(value as AdminConsoleStatus)
    ? (value as AdminConsoleStatus)
    : "Off";
}

function getAgentConsoleStatusRank(status: AdminConsoleStatus) {
  if (status === "Available") return 0;
  if (status === "Busy") return 1;
  return 2;
}

function presenceDotClassName(status: AdminConsoleStatus) {
  if (status === "Busy") return "bg-amber-500";
  if (status === "Off") return "bg-slate-400";
  return "bg-emerald-500";
}

const slaPolicyLabels: Record<string, string> = {
  archived: "Archived",
  awaiting_support_meeting: "Awaiting support meeting",
  closed: "Closed",
  coverage_session_deadline: "Coverage session deadline",
  open_review: "Open review",
  pending_age: "Pending age limit",
};

const slaAttentionReasonLabels: Record<string, string> = {
  coverage_session_deadline: "Coverage session deadline",
  meeting_over_3_days: "Meeting overdue",
  pending_over_3_days: "Pending over 3 days",
};

function humanizeSlaToken(value: string | null | undefined) {
  return (value || "")
    .trim()
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatTicketSlaPolicyLabel(value: string | null | undefined) {
  const normalizedValue = (value || "").trim().toLowerCase();
  if (!normalizedValue) return "";
  return slaPolicyLabels[normalizedValue] || humanizeSlaToken(normalizedValue);
}

function formatTicketSlaAttentionReason(value: string | null | undefined) {
  const normalizedValue = (value || "").trim().toLowerCase();
  if (!normalizedValue) return "";
  return slaAttentionReasonLabels[normalizedValue] || humanizeSlaToken(normalizedValue);
}

function formatSlaDateShort(value: string | null | undefined) {
  if (!value || Number.isNaN(Date.parse(value))) {
    return "";
  }

  return formatDateShort(value);
}

function getTicketSlaContextLabel(ticket: Pick<
  TicketSummary,
  "slaStatus" | "slaAttentionReason" | "slaPolicyKey" | "slaDueAt" | "slaBreachedAt" | "slaResolvedAt"
>) {
  const dueAtLabel = formatSlaDateShort(ticket.slaDueAt);
  const breachedAtLabel = formatSlaDateShort(ticket.slaBreachedAt);
  const resolvedAtLabel = formatSlaDateShort(ticket.slaResolvedAt);
  const attentionReasonLabel = formatTicketSlaAttentionReason(ticket.slaAttentionReason);
  const policyLabel = formatTicketSlaPolicyLabel(ticket.slaPolicyKey);

  if (ticket.slaStatus === "Breached") {
    if (breachedAtLabel) return `Breached ${breachedAtLabel}`;
    if (dueAtLabel) return `Due ${dueAtLabel}`;
    return attentionReasonLabel || "Attention required";
  }

  if (resolvedAtLabel) {
    return `Resolved ${resolvedAtLabel}`;
  }

  if (dueAtLabel) {
    return `Due ${dueAtLabel}`;
  }

  return policyLabel;
}

function getTicketSlaDetailSummary(ticket: Pick<
  TicketSummary,
  "slaStatus" | "slaAttentionReason" | "slaPolicyKey" | "slaDueAt" | "slaBreachedAt" | "slaResolvedAt" | "slaOutcomeStatus"
>) {
  const parts = [
    ticket.slaStatus,
    formatTicketSlaPolicyLabel(ticket.slaPolicyKey),
    getTicketSlaContextLabel(ticket),
    formatTicketSlaAttentionReason(ticket.slaAttentionReason),
    ticket.slaOutcomeStatus ? `Outcome ${ticket.slaOutcomeStatus}` : "",
  ].filter(Boolean);

  return [...new Set(parts)].join(" - ") || ticket.slaStatus;
}

function slaStatusClassName(value: TicketSummary["slaStatus"]) {
  if (value === "Breached") return "inline-flex items-center rounded-full border border-[#FBD0DA] bg-[#FFF1F3] px-2 py-0.5 text-[#BE123C]";
  if (value === "On Track") return "text-[#16803C]";
  return "text-[#B86A0A]";
}

export default AgentDashboard;
