# SEJ Services × Salesforce, Agentforce & Claude

An interactive microsite prepared for SEJ Services leadership. It shows three things working together:

- **Claude + Salesforce**: ask leadership questions in plain English and see the answer as a rich artifact. A live "behind the scenes" panel shows every Salesforce query, guardrail check and approval.
- **Agentforce on Salesforce Mobile**: the *SEJ Field Assistant* turns a rep's 20-second voice note into a logged visit, a follow-up task and a deal next step.
- **Guardrails**: the *Prior Outreach Guard* matches every lead to existing accounts by domain and flags anyone another SEJ rep has touched in the last 90 days, before an Engage send goes out.

All figures come from a snapshot of the SEJ demo Salesforce org (`src/data/snapshot.json`). Agent replies are verbatim from the live agent (`src/data/agent_transcripts.json`). The interactions are scripted replays so the demo never fails live. Data is illustrative.

## Develop

```bash
npm ci --include=dev
npm run dev      # local dev server
npm run build    # single self-contained dist/index.html
```

Published to GitHub Pages from the `gh-pages` branch (the built `dist/index.html`).
