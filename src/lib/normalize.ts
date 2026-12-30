import type { MessageStatus } from "@/components/ui/whatsapp/message-status";
import { apiUrl } from "./api";
import type {
  Approval,
  ChatMessage,
  ChatMessageKind,
  Conversation,
  Device,
  FileInfo,
  ModelInfo,
  Presence,
  Turn,
  TurnState,
  UnknownRecord,
} from "./types";

export function asRecord(value: unknown): UnknownRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function stringValue(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
}

function booleanValue(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === 1 || value === "1") return true;
  if (value === "false" || value === 0 || value === "0") return false;
  return undefined;
}

function numberValue(value: unknown, fallback = 0): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function collectionFrom(payload: unknown, keys: string[]): UnknownRecord[] {
  if (Array.isArray(payload)) return payload.map(asRecord).filter((item): item is UnknownRecord => Boolean(item));
  const root = asRecord(payload);
  if (!root) return [];
  for (const key of [...keys, "items", "results", "data"]) {
    const value = root[key];
    if (Array.isArray(value)) {
      return value.map(asRecord).filter((item): item is UnknownRecord => Boolean(item));
    }
  }
  return [];
}

export function normalizeConversation(raw: UnknownRecord, index: number): Conversation {
  const lastValue = raw.last_message ?? raw.lastMessage ?? raw.preview;
  const lastRecord = asRecord(lastValue);
  const lastMessage = lastRecord
    ? stringValue(lastRecord.text ?? lastRecord.message ?? lastRecord.caption)
    : stringValue(lastValue);

  return {
    id: stringValue(raw.id ?? raw.conversation_id ?? raw.uuid, `conversation-${index}`),
    title: stringValue(raw.title ?? raw.name, "Untitled conversation"),
    lastMessage,
    timestamp: stringValue(
      raw.updated_at ?? raw.updatedAt ?? raw.last_message_at ?? raw.created_at ?? raw.createdAt,
    ),
    createdAt: stringValue(raw.created_at),
    color: 0,
    working: Array.isArray(raw.working) ? raw.working.map((item) => stringValue(item)).filter(Boolean) : [],
    needsYou: raw.needs_you === true,
    withClaude: raw.with === "claude",
  };
}

const TURN_STATES: readonly string[] = [
  "queued", "delivered", "preparing", "working", "completed", "failed", "interrupted", "cancelled", "expired",
];

export function normalizeTurn(raw: UnknownRecord): Turn[] {
  const device = stringValue(raw.device);
  const state = stringValue(raw.state);
  if ((device !== "desktop" && device !== "laptop") || !TURN_STATES.includes(state)) return [];
  const progress = asRecord(raw.progress) ?? {};
  return [{
    messageId: stringValue(raw.message_id),
    device: device as Device,
    origin: stringValue(raw.origin),
    state: state as TurnState,
    detail: stringValue(raw.detail),
    retried: raw.retried === true,
    queuedAt: stringValue(raw.queued_at),
    startedAt: stringValue(raw.started_at),
    steps: numberValue(progress.steps),
    tool: stringValue(progress.tool),
    lastActivityAt: stringValue(progress.last_activity_at),
    unanswered: numberValue(asRecord(progress.retrying)?.tries),
  }];
}

export function normalizeApproval(raw: UnknownRecord): Approval {
  const owner = asRecord(raw.owner);
  return { id: stringValue(raw.id), device: raw.device === "laptop" ? "laptop" : "desktop", askedAt: stringValue(raw.asked_at), tool: stringValue(raw.tool), reason: stringValue(raw.reason), command: stringValue(raw.command), ...(owner ? { owner: { request: stringValue(owner.request), text: stringValue(owner.text) } } : {}) };
}

function normalizeModel(value: unknown): ModelInfo {
  const raw = asRecord(value) ?? {};
  const state = stringValue(raw.state);
  return { state: state === "ready" || state === "loading" ? state : "none", model: stringValue(raw.model) };
}

export function normalizePresence(value: unknown): Presence | null {
  const desktop = asRecord(asRecord(value)?.desktop);
  const laptop = asRecord(asRecord(value)?.laptop);
  const claude = asRecord(asRecord(value)?.claude);
  if (!desktop || !laptop) return null;
  return {
    desktop: { model: normalizeModel(desktop.model), working: desktop.working === true },
    laptop: {
      state: stringValue(laptop.state, "offline") as Presence["laptop"]["state"],
      detail: stringValue(laptop.detail),
      model: normalizeModel(laptop.model),
      working: laptop.working === true,
    },
    claude: claude && { state: claude.state === "online" ? "online" : "away" },
  };
}

export function createdConversationFrom(payload: unknown): Conversation | null {
  if (Array.isArray(payload)) {
    const first = asRecord(payload[0]);
    return first ? normalizeConversation(first, 0) : null;
  }
  const root = asRecord(payload);
  if (!root) return null;
  const nested = asRecord(root.conversation) ?? asRecord(root.data);
  const candidate = nested ?? root;
  if (!candidate.id && !candidate.conversation_id && !candidate.uuid) return null;
  return normalizeConversation(candidate, 0);
}

function normalizeStatus(value: unknown): MessageStatus | undefined {
  const status = stringValue(value).toLowerCase();
  if (status === "sending" || status === "pending" || status === "queued") return "sending";
  if (status === "sent") return "sent";
  if (status === "delivered" || status === "received") return "delivered";
  if (status === "read") return "read";
  if (status === "failed" || status === "error") return "failed";
  return undefined;
}

function normalizeDeliverTo(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => stringValue(item)).filter(Boolean);
  return stringValue(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

const FILE_TYPES: readonly string[] = ["text", "markdown", "image", "pdf", "other"];

function normalizeFile(raw: UnknownRecord): FileInfo[] {
  const [path, type, url] = [stringValue(raw.name), stringValue(raw.type), stringValue(raw.url)];
  if (!path) return [];
  const cut = path.lastIndexOf("/");
  return [{ name: path.slice(cut + 1), folder: path.slice(0, Math.max(0, cut)), size: numberValue(raw.size), type: (FILE_TYPES.includes(type) ? type : "other") as FileInfo["type"], ...((raw.opens === "calendar" || raw.opens === "contact") && { opens: raw.opens }), width: numberValue(raw.width), height: numberValue(raw.height), url: url && apiUrl(url) }];
}

export function normalizeMessage(raw: UnknownRecord, index: number): ChatMessage {
  const media = asRecord(raw.media) ?? {};
  const sender = stringValue(
    raw.sender ?? raw.source ?? raw.author ?? raw.from ??
      (booleanValue(raw.is_human ?? raw.isHuman) ? "human" : undefined),
    "system",
  );
  const rawKind = stringValue(raw.kind ?? raw.type, "text").toLowerCase();
  const mime = stringValue(raw.mime ?? raw.mime_type ?? raw.content_type ?? media.mime);
  const kind: ChatMessageKind = rawKind.includes("image") || mime.startsWith("image/")
    ? "image"
    : rawKind.includes("audio") || mime.startsWith("audio/")
      ? "audio"
      : "text";
  const dataBase64 = stringValue(raw.data_base64 ?? raw.dataBase64 ?? media.data_base64 ??
    ((kind === "image" || kind === "audio") ? raw.data : undefined));
  const explicitUrl = stringValue(
    raw.data_url ?? raw.dataUrl ?? raw.media_url ?? raw.mediaUrl ?? raw.url ?? media.url,
  );
  const dataUrl = explicitUrl || (dataBase64
    ? `data:${mime || "application/octet-stream"};base64,${dataBase64}`
    : undefined);
  const outgoing = booleanValue(raw.outgoing ?? raw.is_outgoing ?? raw.isOutgoing) ?? (
    ["human", "me", "self", "user"].includes(sender.toLowerCase()) || rawKind === "outgoing"
  );
  const textValue = raw.text ?? raw.caption ?? raw.message ?? raw.content;
  const text = asRecord(textValue)
    ? stringValue(asRecord(textValue)?.text ?? asRecord(textValue)?.message)
    : stringValue(textValue);

  return {
    id: stringValue(raw.id ?? raw.message_id ?? raw.uuid, `message-${index}`),
    kind,
    text,
    dataUrl,
    heard: stringValue(raw.heard),
    outgoing,
    sender,
    timestamp: stringValue(raw.created_at ?? raw.createdAt ?? raw.timestamp ?? raw.sent_at),
    sequence: raw.sequence === undefined && raw.rowid === undefined
      ? undefined
      : numberValue(raw.sequence ?? raw.rowid),
    status: normalizeStatus(raw.status ?? raw.delivery_status),
    deliverTo: normalizeDeliverTo(raw.deliver_to ?? raw.deliverTo),
    attachments: collectionFrom({ attachments: raw.attachments }, ["attachments"]).flatMap(normalizeFile),
    files: normalizeDeliverTo(raw.files),
    choices: Array.isArray(raw.choices) ? raw.choices.map((item) => stringValue(item)).filter(Boolean) : [],
    recordKind: rawKind,
    channel: stringValue(asRecord(raw.metadata)?.channel),
    replyTo: stringValue(asRecord(raw.metadata)?.reply_to),
    command: stringValue(asRecord(raw.metadata)?.command ?? raw.command),
  };
}

function messageTime(value: string): number {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Render stored sequence numbers first, with timestamps as a legacy fallback. */
export function sortMessages(messages: ChatMessage[]): ChatMessage[] {
  return messages
    .map((message, index) => ({ message, index }))
    .sort((left, right) => {
      const leftSequence = left.message.sequence;
      const rightSequence = right.message.sequence;
      if (leftSequence !== undefined && rightSequence !== undefined && leftSequence !== rightSequence) {
        return leftSequence - rightSequence;
      }
      if (leftSequence !== undefined && rightSequence === undefined) return -1;
      if (leftSequence === undefined && rightSequence !== undefined) return 1;
      const timeDifference = messageTime(left.message.timestamp) - messageTime(right.message.timestamp);
      return timeDifference || left.index - right.index;
    })
    .map(({ message }) => message);
}

const THUMB = /^\s*👍[\u{1F3FB}-\u{1F3FF}]?\s*$/u;

/** An agent with nothing to add to the other one's answer says 👍 and nothing else. That is a reaction to the answer, not a message. */
export function withReactions(messages: ChatMessage[]): ChatMessage[] {
  const answers = messages.filter(({ channel, replyTo }) => channel === "settlement" && replyTo !== "");
  const isThumb = ({ text, attachments, files }: ChatMessage) => THUMB.test(text) && attachments.length + files.length === 0;
  const reactions = new Map<ChatMessage, ChatMessage>();
  answers.forEach((thumb, place) => {
    // If neither says more than that, the first one is the answer.
    const answer = isThumb(thumb) && answers.findLast((other, at) => other.replyTo === thumb.replyTo && other.sender !== thumb.sender && (!isThumb(other) || at < place));
    if (answer) reactions.set(answer, thumb);
  });
  const given = new Set(reactions.values());
  return messages.filter((message) => !given.has(message)).map((message) => ({ ...message, reaction: reactions.get(message) }));
}
