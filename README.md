# Specwright

Specwright helps developers turn client conversations into a specification their team can build from. It guides you through the project brief, interview questions, workflow mapping, and testable requirements before you move on to client approval and handoff.

![Specwright project overview showing the example project, progress cards, and project checklist](docs/screenshots/specwright-overview.webp)

[Client interview](docs/screenshots/specwright-interview.webp) · [Mobile workspace](docs/screenshots/specwright-mobile.webp)

## Try the example

1. Open **Meridian Studio Booking Portal** from the project picker. The overview shows what's been covered and what still needs attention.
2. Choose **Continue interview** to see the outstanding question about payments. The project includes prompts, sample notes, and linked requirements.
3. Open **Specification** to review the working draft. You can download Markdown or use the print dialog to save a PDF.
4. Choose **New project** to start your own brief. The core workflow works without an account and saves your work in the browser.

## Run locally

```sh
bun install --frozen-lockfile
bun run dev
```

Open [localhost:3000](http://localhost:3000). Google sign-in and cross-device sync use Firebase. To enable optional drafting from interview notes, set `GEMINI_API_KEY` on the server using the example environment file.

```sh
bun run lint
bun test lib/spec-metrics.test.ts firestore.rules.test.ts
bun run build
```
