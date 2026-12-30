# Look

The look is WhatsApp's dark theme and is meant to stay that way. Its colors and components come from [froggy1014/wa-ui](https://github.com/froggy1014/wa-ui) (MIT), copied into `src/vendor/wa-ui` and cut down to what this app uses. Everything special to this app takes a form a chat app already has:

| What | Where |
| --- | --- |
| Pictures of the agents | `Avatar.tsx`: beside the last bubble of a run, before each device's status under the chat name, and in the device details. |
| Pictures of the chats | In the list and the header. The title decides the drawing, the chat the color. |
| Files | Cards in the bubble, like documents. A tap opens the file in the app, on a phone over the whole screen. A calendar entry or a contact has one button there, which hands it over to the phone. The person sends them with the paperclip, several as one message each. Photos and recordings chosen there go as such. |
| Picture from an agent | Like a photo the person sends, in the place where the text names it (`![…](path)`), otherwise below the text. From four on they form an album. A tap opens the picture. |
| Formula | LaTeX between `$…$`, `$$…$$`, `\(…\)` or `\[…\]`, drawn as mathematics. A wide one scrolls in the bubble. Prices stay text. |
| Voice message | The player, and under it in small type what was said, as soon as the bridge has written it down (`heard`). |
| Long message | From about one and a half phone screens on, its beginning and "Read more". What the agents write to each other, tasks and reports, folds after about four lines. It opens in place and stays open until the chat is left. Files, choices and permission requests are never folded away. |
| Agent at work | A live incoming bubble with dots, an icon for the activity and the elapsed time. The button beside it stops the agent. Work typed in the agent's own app has no turn, so only the dots show. |
| Device status | Under the chat name: green ready, dots working, amber busy or starting, grey off, red broken, shield or question mark needs you. A tap shows the details. |
| Message state | Clock waiting, grey ticks delivered, blue ticks taken up, red mark failed. The reason sits in the bubble; a tap on it tries again. In a message to both the laptop comes second: until the desktop has answered, the ticks follow the desktop and the laptop's icon is dimmed. |
| Reaction | The 👍 of an agent that has nothing to add to the other one's answer. It hangs on the edge of that answer with the agent's picture, instead of a bubble of its own. |
| Permission request | An incoming bubble from the agent that asks, with the whole command and two reply buttons. Characters that nobody can see are shown by their number, with a warning. A long command scrolls inside the bubble, so the buttons never leave the screen. If the question carries `owner`, an Allow takes the owner's proof along: `window.ownerLock`, which [owner-lock](https://github.com/IdrisAppliedAIResearch/owner-lock) provides in front of the page, asks for Face ID or the password. If both ask, there are two. An amber button leads there when they are out of view. If an answer does not get through, the bubble says why. |
| Question from the desktop | A normal message with its choices as reply buttons, until it is answered. |
| Recipients | The two device icons in the message field. At least one is always on; typing `@laptop` or `@desktop` also works. |
| Chat with Claude | A chat of two, which the bridge marks `with: "claude"`: a speech bubble with a face as its picture, "online", "typing…" or "away" under the name, no names or pictures at the bubbles, nobody to choose in the message field. Blue ticks mean Claude has read it. While Claude is away, a system message says that what was written waits. |
| Link to a chat | `/group/?chat=<id>` opens it, for example from a notification. An open chat is an entry in the browser's history, so going back leads to the list. |
| Limits and pauses | A system message in the middle of the chat. |

Icons come first and a word follows only where the icon is not enough. Every control is at least 44 px to tap. `src/lib/devices.ts` turns the bridge's data into these states.

**Chat pictures** come from `src/lib/pictures.ts`. Each line has the words that call for it and a drawing on a 40 × 40 circle: white shapes, dark details, light from above, like the two robots. The first line that fits the title wins, so narrow subjects stand above wide ones; a title that fits none gets a friendly face. A chat keeps its color in that browser for good, and no two share one until all ten are taken.

**Files** are untrusted. `FileViewer.tsx` shows text as text and Markdown without HTML, and leaves PDF to the browser. Text above 1 MB and unknown types can only be downloaded. Every window (`Modal.tsx`) has its own entry in the browser history, so going back closes it and stays in the chat.

**Formulas** are turned into MathML by [Temml](https://temml.org) (MIT, see `THIRD-PARTY-NOTICES.md`), which is loaded with the first formula, and drawn by the browser itself. `src/lib/formulas.ts` decides what is a formula; when in doubt it is text. Commands that define others, link or load something are refused, and what cannot be read is shown as it was written. Temml also has a small font. It must not be used commercially, so it is left out.

**Recordings** become a plain WAV before they are sent: 16 kHz, mono, 16 bit, at most two minutes. The recognizer on the desktop takes nothing else. What the browser cannot decode, or what is longer, goes as it is, and the agent gets the file. `src/lib/recording.ts` lets the browser decode at 16 kHz directly; playing the sound into a second audio context instead leaves false tones in it.

The app icon is `public/icons/icon.svg`, the green logo from the chat list. The PNG files and `favicon.ico` are drawn from it: `apple-touch-icon` opaque and square, `maskable-*` with a wider margin. After a change, raise the `?v=` number in `index.html` and `manifest.webmanifest`; Safari keeps old icons otherwise. The bridge also serves `apple-touch-icon.png` and `favicon.ico` at the root of the site.

## On an iPhone's home screen

iOS 26 and later blur the top of a home screen app. WebKit leaves that out when the page starts below the status bar and an opaque, `sticky` or `fixed` element spans its upper edge; the bar then takes that element's color. So `index.html` sets no `apple-mobile-web-app-status-bar-style` (Apple has retired `black-translucent`), and every top bar has the class `safe-top`.

iOS reads that setting only when the app is added to the home screen. A copy added earlier still runs under the status bar, stays blurred there and is 47 px short at the bottom ([301994](https://bugs.webkit.org/show_bug.cgi?id=301994), [313800](https://bugs.webkit.org/show_bug.cgi?id=313800)). `index.css` keeps its content below the blur and colors the strip like the message field above it. Removing the app from the home screen and adding it again cures both.

Heights use `100dvh`: in a home screen app `100vh` and `100lvh` are the whole screen, even where the page is shorter ([316008](https://bugs.webkit.org/show_bug.cgi?id=316008)).
