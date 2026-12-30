import { ChatHeader } from "@/components/ui/whatsapp/chat-header";
import type { Approval, ChatMessage, Conversation, Device, MessagePayload, Presence, Turn } from "../lib/types";
import type { OnAnswer } from "./ApprovalBubble";
import { ChatMenu } from "./ChatMenu";
import { ChatTitle, ClaudeTitle } from "./ChatTitle";
import { Composer } from "./Composer";
import { MessageHistory } from "./MessageHistory";
import type { OnStop } from "./StopButton";

interface ChatPanelProps {
  conversation: Conversation;
  messages: ChatMessage[];
  turns: Turn[];
  presence: Presence | null;
  notice: string;
  approvals: Approval[];
  /** The title of another chat that has work for a device. */
  busyIn: Partial<Record<Device, string>>;
  /** Another chat needs the person. */
  needsYouElsewhere: boolean;
  onAnswer: OnAnswer;
  offline: boolean;
  actionError: string;
  onDismissError: () => void;
  onRetryTurn: (turn: Turn) => void;
  onStop: OnStop;
  onWake: () => void;
  onRelease: () => void;
  onDelete: () => void;
  loading: boolean;
  error: string;
  sending: boolean;
  onBack: () => void;
  onSend: (payload: MessagePayload) => Promise<void>;
  /** Answer the desktop agent's question with one of its choices. */
  onReply: (text: string) => void;
  onRetry: () => void;
}

export function ChatPanel({
  conversation, messages, turns, presence, notice, approvals, busyIn, needsYouElsewhere, onAnswer, offline, actionError, onDismissError, loading, error, sending,
  onBack, onSend, onReply, onRetry, onRetryTurn, onStop, onWake, onRelease, onDelete,
}: ChatPanelProps) {
  const { withClaude } = conversation;
  const situation = { presence, turns, asking: approvals.map(({ device }) => device), busyIn, working: conversation.working };
  return (
    <section className="chat-open @container flex h-full min-h-0 w-full flex-col bg-wa-panel-bg text-wa-text-primary" aria-label={`Conversation ${conversation.title}`}>
      <ChatHeader onBack={onBack} attention={needsYouElsewhere} actions={<ChatMenu devices={!withClaude} presence={presence} onWake={onWake} onRelease={onRelease} onDelete={onDelete} />}>
        {withClaude ? <ClaudeTitle chat={conversation} situation={situation} offline={offline} /> : <ChatTitle chat={conversation} situation={situation} offline={offline} onStop={onStop} />}
      </ChatHeader>
      <MessageHistory withClaude={withClaude} messages={messages} situation={situation} approvals={approvals} notice={notice} onAnswer={onAnswer} onReply={onReply} sending={sending} onStop={onStop} onRetryTurn={onRetryTurn} loading={loading} error={error} onRetry={onRetry} />
      <Composer addressed={!withClaude} sending={sending} onSend={onSend} problem={actionError} onDismissProblem={onDismissError} />
    </section>
  );
}
