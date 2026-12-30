# Bridge API

What the app asks of its server, the [conversation bridge](https://github.com/IdrisAppliedAIResearch/dsh-idris/tree/idris/packages/experimental/conversation-bridge). Any server that answers these requests will do; `qa/mock.js` shows the data.

| Request | Purpose |
| --- | --- |
| `GET /api/state?conversation=&since=&wait=` | Chats, messages, turns and device status, and in `presence.claude` whether Claude is there. Held open until something changes. |
| `POST /api/conversations` `{title}`, `DELETE /api/conversations/{id}` | Create or delete a chat |
| `POST /api/conversations/{id}/messages` `{id, kind, text, mime, name, data_base64}` | Send. The kind is `text`, `image`, `audio`, or `file` with a `name`. The device selector adds the `@` tag. A message that comes again with the same `id` counts once. |
| `GET /api/files/{message}/{n}` | One of a message's `attachments` `{name, size, type, url}`, pictures also with `{width, height}`; `?download=1` saves it. |
| `POST /api/conversations/{id}/interrupt` `{device}` | Stop |
| `POST /api/conversations/{id}/retry` `{message_id, device}` | Retry |
| `POST /api/conversations/{id}/approvals/{approval}` `{allow}` | Answer a permission request. Each of the chat's `approvals` names the `device` that asks. |
| `POST /api/laptop/wake`, `POST /api/laptop/release` | Get the laptop ready, or free it |
| `POST /api/login` `{token}` | Sign in when login is on |

Messages render as Markdown with GFM, and a line break stays a line break; raw HTML is ignored. Media is sent as base64 JSON: photos and recordings up to 20 MB per request, documents up to 25 MB each. The app is dark by default and installable; the service worker never touches `/api/`.
