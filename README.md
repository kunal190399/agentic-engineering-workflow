# Agentic AI for Engineering Workflow Automation

Run a modular simulation, validation, and quotation workflow with a JSON API and an exportable audit trail.

![Project screenshot](media/workflow.png)

[Watch the working demo](media/workflow.webm)

## Run locally

Use Node.js 22 or newer.

```sh
npm ci
npm start
```

Open http://127.0.0.1:4173. Set `PORT` to use a different port.

## How it works

Supply a JSON payload using the built-in sample as a template. Each baseline simulation is evaluated at thickness multipliers 0.9, 1.0, and 1.1. The demo surrogate applies inverse-square stress and inverse-cube deflection scaling. Quote cost includes scaled material cost, machining at $58/hour, and $24 overhead. The agents are deterministic modules with a JSON API. The included simulator is a documented surrogate. Every evaluated candidate has simulation and validation events tied to a run ID and sequence number.

Local records are stored in `.data/`. Set `ENGINEERING_DATA_DIR` to use another location.

## HTTP API

- `GET /api/samples` returns the sample workflow payload.
- `POST /api/workflow` accepts JSON `{limits, alternatives}`.

## Verify the browser workflow

```sh
npx playwright install chromium
npm run capture -- --verify
```

Run `npm run capture` to regenerate the screenshot and recording. The verification uses synthetic sample inputs.
