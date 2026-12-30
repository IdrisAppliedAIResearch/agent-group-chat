import type { MessageStatus } from "@/components/ui/whatsapp/message-status";

export interface Conversation {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: string;
  createdAt: string;
  /** Which of the picture colors is its own. `withColors` decides it for the whole list. */
  color: number;
  /** Devices with queued or running work in this chat. */
  working: string[];
  /** An agent in this chat waits for the person: a question or a permission request. */
  needsYou: boolean;
  /** The chat of the person and Claude alone. No device takes part in it. */
  withClaude: boolean;
}

export type Device = "desktop" | "laptop";
/** Who writes to the person: the agent of a device, or Claude, which belongs to neither. */
export type Agent = Device | "claude";

export type TurnState =
  | "queued" | "delivered" | "preparing" | "working"
  | "completed" | "failed" | "interrupted" | "cancelled" | "expired";

/** One device's answer to one message. */
export interface Turn {
  messageId: string;
  device: Device;
  /** Who asked for it: the person or the other agent. */
  origin: string;
  state: TurnState;
  detail: string;
  /** Already sent again, so it needs no attention. */
  retried: boolean;
  startedAt: string;
  queuedAt: string;
  steps: number;
  tool: string;
  lastActivityAt: string;
  /** How often its model has not answered in a row. */
  unanswered: number;
}

export interface ModelInfo {
  state: "none" | "loading" | "ready";
  model: string;
}

export interface Presence {
  desktop: { model: ModelInfo; working: boolean };
  laptop: {
    state: "connecting" | "offline" | "stopped" | "starting" | "online" | "incompatible";
    detail: string;
    model: ModelInfo;
    working: boolean;
  };
  /** Missing where the bridge does not know Claude. */
  claude: { state: "online" | "away" } | null;
}

export interface FileInfo {
  name: string;
  /** Where it was, such as "dupes/tests". Empty for a file on its own. */
  folder?: string;
  /** In bytes, where it is known. */
  size?: number;
  type: "text" | "markdown" | "image" | "pdf" | "other";
  /** The phone can take it over: an event for its calendar, or a contact. */
  opens?: "calendar" | "contact";
  /** Of a picture, in pixels, if the bridge could read it. Only the picture itself knows for certain. */
  width?: number;
  height?: number;
  /** Where to read it. Empty when the file is no longer there. */
  url: string;
}

export type ChatMessageKind = "text" | "image" | "audio";

export interface ChatMessage {
  id: string;
  kind: ChatMessageKind;
  text: string;
  dataUrl?: string;
  /** What a recording says. The bridge adds it a few seconds after the message, if it can. */
  heard: string;
  outgoing: boolean;
  sender: string;
  timestamp: string;
  sequence?: number;
  status?: MessageStatus;
  deliverTo: string[];
  /** Files that went along and can be opened. */
  attachments: FileInfo[];
  /** Names of files copied to the laptop with an older message, which kept nothing to open. */
  files: string[];
  /** Short answers to a question from the desktop agent. Any other answer works too. */
  choices: string[];
  recordKind: string;
  /** `settlement` is a finished answer; `peer` is one agent writing to the other. */
  channel: string;
  /** The id of the message it answers, if it says so. */
  replyTo: string;
  /** The thumbs-up of the other agent, which has nothing to add to this answer. */
  reaction?: ChatMessage;
  command: string;
}

export interface MessagePayload {
  /** A `file` is a document. It comes back as a text message with an attachment. */
  kind: ChatMessageKind | "file";
  text: string;
  mime: string;
  /** Of a document. */
  name?: string;
  data_base64: string;
}

export type UnknownRecord = Record<string, unknown>;

/** A permission request that is holding up an agent. */
export interface Approval {
  id: string;
  /** Whose agent asks. */
  device: Device;
  askedAt: string;
  tool: string;
  reason: string;
  command: string;
  /** Set when only the owner may say yes: what exactly gets signed. */
  owner?: { request: string; text: string };
}
