# LaporKaki

Snap a photo of a public problem. AI names it, rates how serious it is and suggests which council or utility should fix it. A public dashboard shows how quickly each one responds.

**Live demo:** https://laporkaki.stillnotbald.com

Built for QodeFest 2026 in Kuala Lumpur (team Overclock, Reimagine Malaysia track).

**Status:** a hackathon prototype. It uses demo data only: 60 seeded tickets plus whatever is saved in your browser. Nothing is sent to a real council, and pledges are not real money.

## Who it is for

Residents of the Klang Valley who see a pothole, blocked drain or broken streetlight and do not know who to report it to, or what happened after they did.

<p>
  <img src="web/shots/phone/review-filled.png" width="250" alt="Checking the suggested title, category, severity and council before sending">
  <img src="web/shots/phone/report-sent.png" width="250" alt="Confirmation that the report was saved to the demo inbox">
  <img src="web/shots/phone/ticket-new.png" width="250" alt="Ticket with its council and progress from sent to fixed">
</p>

<!-- demo-flow:start -->
[![Application flow](assets/demo-flow.gif)](https://github.com/StillNotBald/laporkaki/releases/download/demo/demo.mp4)
<!-- demo-flow:end -->

## How it works

1. Take a photo of the problem. Use your location or type the place.
2. Qwen reads the photo and suggests a title, category, severity, possible fix and the responsible body. You can edit them.
3. Send. The report lands in that body's demo inbox as a ticket.
4. The ticket moves through sent, in progress and fixed.
5. The public dashboard shows, for each body, reports received, reports fixed and the time taken.

A volunteer screen records pledges toward a fix.

## Worth a look

- **The AI can fail safely.** If the model is unset, times out or returns something unreadable, the form falls back to manual entry ([`analyse/route.ts`](web/src/app/api/report/analyse/route.ts)).
- **The person decides.** The suggestion is labelled as unvetted and stays editable.
- **Guards on a public endpoint.** Images are checked by their file bytes and capped at 3 MB ([`image.ts`](web/src/lib/ai/image.ts)). AI calls are limited per address and per day ([`rate-limit.ts`](web/src/lib/ai/rate-limit.ts)). The counters live in memory, so they reset when the instance restarts.
- **A written build process.** Each worker had a brief naming the files it owned (below).

## Tech stack

Next.js 16, React 19, Tailwind CSS 4, Qwen vision on Alibaba Cloud Model Studio (OpenAI-compatible API), Cloudflare Workers via OpenNext, Vitest and Playwright.

## Run locally

Requires Node 24.

```sh
cd web
npm ci
npm run dev                 # http://localhost:3000
```

For AI suggestions, set these in `web/.env.local`: `OPENAI_BASE_URL` and `OPENAI_API_KEY` (an OpenAI-compatible Qwen endpoint). `QWEN_MODEL` and `QWEN_FAST_MODEL` are optional. Without a key the app asks you to fill in the details yourself.

```sh
npm test                    # 96 unit tests
npx next typegen            # once, on a fresh clone
npm run typecheck
npm run build
```

## Deploy

Set the secrets, then deploy to Cloudflare Workers:

```sh
cd web
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put OPENAI_BASE_URL
npm run deploy:cf
```

## How we used Qoder

The app was built by parallel Qoder CLI workers running on Qwen models. The lead wrote the briefs, reviewed the output and ran the checks.

- [`.qoder/agents/`](.qoder/agents/): builder, researcher, reviewer and copy checker
- [`.qoder/rules/`](.qoder/rules/): project rules the workers follow
- [`briefs/`](briefs/): the briefs, with the files each worker owns
- [`scripts/qw.sh`](scripts/qw.sh) runs one worker; [`scripts/qw-fan.sh`](scripts/qw-fan.sh) runs several in parallel
