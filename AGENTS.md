# For agents working in this repository

A static chat page (React, TypeScript, Vite) for one person and two coding agents. Its server, the conversation bridge, is in another repository. Read `README.md` first, and `docs/look.md` before you change anything visible.

- **Keep the look.** A new function takes a form that chat apps already have. Icons first, a word only where the icon is not enough. No new colors. Every control is at least 44 px to tap.
- **Look at your change:** `npm run demo`, or `qa/shots.mjs` at 360 × 740, 390 × 844, 768 × 1024 and 1440 × 900. A new state needs a scene in `qa/mock.js`; `npm test` draws them all.
- **Made-up data only**, in code, tests, pictures and commit messages. No real names, addresses, hosts, home folders or chats. The commit check refuses them. Never skip it with `--no-verify`.
- What belongs to one machine goes into `.env.local`, with an example in `.env.example`.
- Everything the bridge sends is untrusted. Never render HTML from a message or a file.
- Work on a branch and commit every finished step with a message that says why. Run `npm run build` and `npm test` first. Tag versions that work.
- Never edit the live folder. `npm run release` shows the difference. Release and push only when the user asks.
