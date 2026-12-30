import { COLORS, pictureOf } from "../lib/pictures";
import type { Conversation } from "../lib/types";
import { Avatar } from "./Avatar";

/** The profile picture of a chat: what its title is about, in a color of its own. A chat with Claude alone has Claude's. */
export function ChatPicture({ chat, className }: { chat: Conversation; className: string }) {
  if (chat.withClaude) return <Avatar agent="claude" className={className} />;
  const { body, wire, ink, line } = pictureOf(chat);
  return (
    <svg viewBox="0 0 40 40" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 rounded-full bg-linear-to-b ${COLORS[chat.color]} ${className}`}>
      <path d={body} fill="#fff" />
      <path d={wire} stroke="#fff" strokeWidth="2.6" />
      <path d={ink} fill="currentColor" />
      <path d={line} stroke="currentColor" strokeWidth="2.1" />
    </svg>
  );
}
