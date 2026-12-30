# Agent group chat

[![CI](https://github.com/IdrisAppliedAIResearch/agent-group-chat/actions/workflows/ci.yml/badge.svg)](https://github.com/IdrisAppliedAIResearch/agent-group-chat/actions/workflows/ci.yml)

One chat with two coding agents: the one on your desktop and the one on your laptop. The desktop agent leads and hands work to the laptop agent. You see the exchange, and step in from your phone whenever you like.

<p align="center">
  <img src="docs/images/chats.png" width="250" alt="The list of chats. Each has a picture for its subject; one says that it needs you, another that the laptop is working.">
  &nbsp;
  <img src="docs/images/working.png" width="250" alt="A chat in which the laptop reports two bugs, the desktop has fixed them, and both agents are at work.">
  &nbsp;
  <img src="docs/images/permission.png" width="250" alt="The desktop agent asks for permission to delete a file, with the exact command and the buttons Deny and Allow.">
</p>
<p align="center"><sub>All pictures show the sample data of this repository.</sub></p>

- Write to one agent, or to both: then the desktop answers first, and the laptop checks and completes it.
- See who works, on what and for how long, and stop either one.
- Answer an agent's question or permission request with one tap.
- Send photos, documents and voice messages. What a recording says is written below it.
- See the pictures and formulas the agents send, and open their files. An appointment or a contact goes into the phone with one more tap.
- Talk with [Claude Code](https://claude.com/claude-code) alone in a chat of its own, if you use it. The two agents see nothing of that.
- Install it on the phone's home screen. It reconnects by itself.

## Try it

No agents needed, only [Node.js](https://nodejs.org) 22 or later:

```bash
git clone https://github.com/IdrisAppliedAIResearch/agent-group-chat.git
cd agent-group-chat
npm ci
npm run demo
```

Open the address it prints. `?scene=files` shows another state; the scenes are in `qa/mock.js`.

## How it works

```text
phone or browser ──private network──▶ conversation bridge ──SSH──▶ laptop agent
  (this app)                          inside the desktop agent
```

The app is a static page made with React, TypeScript and Vite. The bridge serves it and answers its requests; it is a plugin for DeepSeek Harness (DSH) and lives in [our unofficial fork](https://github.com/IdrisAppliedAIResearch/dsh-idris/tree/idris/packages/experimental/conversation-bridge). The app keeps one request open and is answered when something changes.

| Folder | Contents |
| --- | --- |
| `src/components` | What you see |
| `src/lib` | From the bridge's data to states, colors and pictures |
| `src/vendor/wa-ui` | Colors and base components, from another project |
| `qa` | Sample data, demo, screenshots |
| `docs` | [What the chat is for](docs/design.md), [how it looks and why](docs/look.md), [the bridge's API](docs/bridge-api.md) |

## Use it with your agents

1. Set up the bridge and give it a folder for the app (`groupUiDir`).
2. Copy `.env.example` to `.env.local` and enter that folder as `RELEASE_DIR`.
3. Release:

   ```bash
   npm run release            # builds, says what would change
   npm run release -- apply   # copies it there; live at once
   npm run release -- back    # undoes the last release
   ```

4. Open the bridge's address on your phone and add it to the home screen.

## Work on it

```bash
git config core.hooksPath .githooks   # once: check every commit for secrets and private details
npm test                              # logic, scripts, and every scene on a phone and a desktop screen
npm run pictures                      # take the pictures above again
```

- One branch per change, small commits that say why, `main` always works.
- Tag what works: `git tag -a v1.1.0 -m "What is new"`. Only committed work can be released.
- To go back further than one release: `git switch --detach v1.0.0`, then `npm run release -- apply`.
- Raise `CACHE_NAME` in `public/sw.js` with every new design, so that phones update.
- Put your own names, hosts and addresses in a file called `.private-words`, one per line. Commits that contain them are refused.

## Security

**Everyone who can write in this chat can act on your computers.** As published, the laptop's agent has administrator rights on the laptop. It asks only before it deletes something, and whoever can write in the chat can answer that, too. If you do not want that, leave out `DSH_PERMISSION_MODE` in [step 8](https://github.com/IdrisAppliedAIResearch/dsh-idris/blob/idris/fork/bridge/playbook/README.md#step-8-the-chat) of the set-up.

- **Never put it on the internet.** Keep the bridge on `127.0.0.1` and share it over a private network such as Tailscale.
- **Leave the login on,** unless only your own devices are in that network. The bridge checks it, not the app.
- **For more than a login,** put [owner-lock](https://github.com/IdrisAppliedAIResearch/owner-lock) in front of it: it asks for Face ID or a password on the phone, and lets no Allow count without one of them.
- Messages and files from agents are not trusted: Markdown is shown without HTML, files as text, pictures or PDF.
- The login token stays in the browser's storage on your phone.

Please report a security problem privately, under *Security* → *Report a vulnerability*.

## License

**Dual licensed** by Idris Applied AI Research:

- [AGPL-3.0-or-later](LICENSE): free, for everyone. If others use your version, also over a network, they must be able to get its source.
- A [commercial license](COMMERCIAL-LICENSE.md), if you want to keep your changes private: write to [idrisappliedairesearch@gmail.com](mailto:idrisappliedairesearch@gmail.com).

Pull requests need a short [agreement](CONTRIBUTING.md#contributor-agreement), so that both licenses can cover them. Colors and base components come from [froggy1014/wa-ui](https://github.com/froggy1014/wa-ui) and stay under its [MIT license](src/vendor/wa-ui/LICENSE); the packages from npm, such as React and Temml, keep theirs. See the [notices](THIRD-PARTY-NOTICES.md). This project has no connection with WhatsApp or Anthropic.
