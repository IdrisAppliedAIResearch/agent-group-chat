import { Brain, Cpu, FilePen, FileText, FoldVertical, Globe, Laptop, MessageCircleQuestion, Monitor, RotateCw, Search, Send, SquareTerminal, TriangleAlert, Wrench, type LucideIcon } from "lucide-react";
import type { MessageStatus } from "@/components/ui/whatsapp/message-status";
import { formatElapsed } from "./format";
import type { Agent, ChatMessage, Device, ModelInfo, Presence, Turn, TurnState } from "./types";

export const DEVICES: Record<Device, { name: string; icon: LucideIcon; color: string }> = {
  desktop: { name: "Desktop", icon: Monitor, color: "text-wa-purple-300" },
  laptop: { name: "Laptop", icon: Laptop, color: "text-wa-cobalt-300" },
};
export const DEVICE_IDS: readonly Device[] = ["desktop", "laptop"];
export const isDevice = (id: string): id is Device => id in DEVICES;

export const AGENTS: Record<Agent, { name: string; color: string }> = {
  ...DEVICES,
  claude: { name: "Claude", color: "text-wa-orange-300" },
};
export const isAgent = (id: string): id is Agent => id in AGENTS;

const RUNNING: ReadonlySet<TurnState> = new Set(["delivered", "preparing", "working"]);
const FAILED: ReadonlySet<TurnState> = new Set(["failed", "interrupted", "expired"]);
export const isFailed = (turn: Turn): boolean => FAILED.has(turn.state);

/** What a device is doing in this chat right now. The oldest is the one worked on; the rest wait behind it. */
export function runningTurn(turns: Turn[], device: Device): Turn | undefined {
  const mine = turns.filter((turn) => turn.device === device && RUNNING.has(turn.state));
  return mine.find((turn) => turn.state === "working") ?? mine[0];
}
export const hasOpenTurn = (turns: Turn[], device: Device): boolean =>
  turns.some((turn) => turn.device === device && (turn.state === "queued" || RUNNING.has(turn.state)));

/** The tool a turn sits in while the agent waits for the person's answer. */
const ASK = "ask_user_question";
/** The agent has what it runs on restarted. Until that is back it says nothing, and goes on by itself. */
const RESTART = "restart_service";
/** Not a tool: the harness sums up a session that has become long. With a slow model that takes minutes without a word. */
const SUMMING_UP = "compaction";
/** So often a model may leave a request unanswered before that is worth a word. It is, for example, away for half a minute when it is started again. */
const UNANSWERED = 4;

/** The question of the desktop agent or of Claude that is still open. One without choices looks like any message, so there the waiting agent gives it away. */
export function openQuestion(messages: ChatMessage[], turns: Turn[], asker: Agent): ChatMessage | undefined {
  const waiting = runningTurn(turns, "desktop")?.tool === ASK;
  return messages
    .slice(messages.findLastIndex((message) => message.outgoing && message.deliverTo.includes(asker)) + 1)
    .findLast((message) => message.sender === asker && (message.choices.length > 0 || (waiting && message.deliverTo.includes("human"))));
}

/** What one agent writes for the other: a task, or the report on it. */
export function isBetweenAgents({ sender, channel, deliverTo, replyTo }: ChatMessage, messages: ChatMessage[], turns: Turn[]): boolean {
  if (!isDevice(sender)) return false;
  // Work that the laptop goes on with by itself has a turn, but no message that asked for it.
  const asker = messages.find(({ id }) => id === replyTo)?.sender ?? turns.find(({ messageId }) => messageId === replyTo)?.origin ?? "";
  return (isDevice(asker) && asker !== sender) || (channel !== "settlement" && deliverTo.length === 1 && isDevice(deliverTo[0]));
}

/** The laptop comes second in a message to both: its turn starts by itself once the desktop has answered. */
const comesSecond = (turn: Turn): boolean => turn.state === "queued" && turn.detail.startsWith("After the desktop");

/** The ticks of a message. With two recipients the one that is furthest behind counts, as in any group chat, unless it is not its turn yet. */
export function messageStatus(message: ChatMessage, turns: Turn[]): MessageStatus | undefined {
  const mine = turns.filter((turn) => !turn.retried && !comesSecond(turn));
  if (message.status === "sending" || mine.length === 0) return message.status;
  if (mine.some(isFailed)) return "failed";
  if (mine.some((turn) => turn.state === "queued")) return "sending";
  return mine.some((turn) => turn.state === "delivered" || turn.state === "preparing") ? "delivered" : "read";
}

const TOOLS: Array<[RegExp, LucideIcon]> = [
  [/pwsh|powershell|bash|shell|exec|terminal|command|job/i, SquareTerminal],
  [/write|edit|patch|create/i, FilePen],
  [/laptop|desktop|message|send|agent/i, Send],
  [/web|fetch|browse|http/i, Globe],
  [/grep|glob|search|find|list|ls/i, Search],
  [/read|view|open|cat/i, FileText],
];

/** Longest a model stays silent in normal use, including reading a long prompt. */
const QUIET_MS = 150_000;

/** What a running turn is busy with. `held` means nothing moves until the person looks. */
export function activity(turn: Turn, now: number): { icon: LucideIcon; label: string; held: boolean } {
  if (turn.tool === RESTART) return { icon: RotateCw, label: "Restarting", held: false };
  if (turn.state !== "working") return { icon: Cpu, label: turn.detail.startsWith("Getting the model") ? "Loading its model" : "About to start", held: false };
  if (turn.tool === ASK) return { icon: MessageCircleQuestion, label: "Waiting for your answer", held: true };
  if (turn.tool === SUMMING_UP) return { icon: FoldVertical, label: "Summing up a long chat", held: false };
  if (turn.tool) return { icon: TOOLS.find(([pattern]) => pattern.test(turn.tool))?.[1] ?? Wrench, label: `Running ${turn.tool}`, held: false };
  if (turn.unanswered >= UNANSWERED) return { icon: TriangleAlert, label: "Its model does not answer", held: true };
  if (turn.lastActivityAt && now - Date.parse(turn.lastActivityAt) > QUIET_MS) return { icon: TriangleAlert, label: `Silent for ${formatElapsed(turn.lastActivityAt, now)}`, held: true };
  return { icon: Brain, label: "Thinking", held: false };
}

export type Mark = "ready" | "working" | "permission" | "question" | "soon" | "off" | "problem";

/** One device's state: a mark, a word where the mark alone is not enough, and the same in full. */
export interface DeviceStatus { mark: Mark; word: string; sentence: string }

function modelStatus(model: ModelInfo): DeviceStatus {
  if (model.state === "ready") return { mark: "ready", word: "", sentence: "Ready" };
  if (model.state === "loading") return { mark: "soon", word: "loading", sentence: "Loading its model" };
  return { mark: "off", word: "standby", sentence: "No model loaded" };
}

function restingStatus(device: Device, presence: Presence): DeviceStatus {
  if (device === "desktop") return modelStatus(presence.desktop.model);
  const { state, detail, model } = presence.laptop;
  switch (state) {
    case "online": return modelStatus(model);
    case "starting": return { mark: "soon", word: "starting", sentence: detail || "Starting" };
    case "connecting": return { mark: "soon", word: "connecting", sentence: detail || "Connecting" };
    case "stopped": return { mark: "off", word: "standby", sentence: detail || "Starts when it is needed" };
    case "incompatible": return { mark: "problem", word: "update", sentence: detail || "Needs an update" };
    default: return { mark: "off", word: "off", sentence: detail || "Off" };
  }
}

export interface Situation {
  presence: Presence | null;
  turns: Turn[];
  /** Their agents are stopped until the person gives or denies a permission. */
  asking: Device[];
  /** The title of another chat that has work for a device. */
  busyIn: Partial<Record<Device, string>>;
  /** Devices at work in this chat, also on something typed in the agent's own app. That has no turn. */
  working: string[];
}

/** At work here on something that did not come through this chat, so nothing more is known about it. */
export const worksOnItsOwn = (device: Device, { presence, turns, busyIn, working }: Situation): boolean =>
  working.includes(device) && !runningTurn(turns, device) && (!hasOpenTurn(turns, device) || (presence?.[device].working === true && !busyIn[device]));

export function deviceStatus(device: Device, situation: Situation): DeviceStatus {
  const { presence, turns, asking, busyIn } = situation;
  if (asking.includes(device)) return { mark: "permission", word: "", sentence: "Needs your permission" };
  const turn = runningTurn(turns, device);
  if (turn) {
    const { label, held } = activity(turn, Date.now());
    if (turn.tool === ASK) return { mark: "question", word: "", sentence: label };
    return held ? { mark: "soon", word: "silent", sentence: label } : { mark: "working", word: "", sentence: label };
  }
  if (worksOnItsOwn(device, situation)) return { mark: "working", word: "", sentence: "Working" };
  if (!presence) return { mark: "off", word: "", sentence: "Unknown" };
  // Dots are for work in this chat only.
  if (presence[device].working) return { mark: "soon", word: "busy", sentence: busyIn[device] ? `Working in “${busyIn[device]}”` : "Busy" };
  return restingStatus(device, presence);
}
