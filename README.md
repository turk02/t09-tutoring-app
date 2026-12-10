# Speaking Teen: A Parent’s Guide

A four-screen practice app for parents of teenagers. It teaches Anthony’s
[Developmental Communication Framework](https://docs.google.com/document/d/1AtdKdS6_NxZjvmfSpoZqwloHfb_awNf_51vfRkDMuJk/edit?usp=sharing):
15 strategies across Understand, Connect, Regulate, Guide, Empower, and Develop.

## Run
Use Node.js 20.9 or newer (verified with Node.js 24).
```sh
npm install
npm run dev
```
Open the local development server at port 3000. No API keys or account are needed.

## Persistent Vercel hosting

[Open Speaking Teen](https://t09-tutoring-app.vercel.app/onboard) — no sign-in required.

Production uses the project's **private Vercel Blob store**, not the function's
filesystem. Profiles, complete session JSON (including answers, results, and
reflections), and uploaded JPEG pages live outside deployments and survive
redeploys. There is no automatic expiration configured.

- Connect the same private store to each production deployment and set
  `STORE_BACKEND=blob`. Vercel supplies `BLOB_READ_WRITE_TOKEN`; never commit it.
- The exact `@/lib/store` alias in `tsconfig.json` selects the compatible
  `src/features/persistent-store.ts` extension for pages, actions, and jobs.
  The original locked store and all other kit core files remain unchanged.
- Reads bypass Blob's CDN cache and framework fetch memoization, and request
  identity encoding to preserve strong ETags. Session writes use compare-and-swap with
  bounded retries, so simultaneous saves do not silently erase each other.
- Production uses the stable `speaking-teen/v1/production/` namespace; previews
  use `preview/`. `STORE_NAMESPACE` can isolate a test workspace explicitly.
- Offline local runs retain the kit filesystem store. The walkthrough sandbox's
  explicit `DATA_DIR` also retains local, disposable storage (outside Vercel).
- **This is a shared practice workspace, not private user accounts.** Anyone
  using the public app can see the saved profile, practices, and reflections.
  Use fictional examples. A private Blob store prevents direct public file access,
  but does not add application-level authentication.

The Vercel project was created separately from GitHub because the Vercel account
does not yet have the GitHub integration installed. Production is deployed from
the repository snapshot; pushes do **not** automatically deploy. To enable that,
connect only `turk02/t09-tutoring-app` in the project's Git settings. Keep this
repository private and do not change the upstream starter.

To verify the real storage adapter without touching learner data, obtain the
project's local env file securely, then run:

```sh
RUN_STORAGE_INTEGRATION=1 node --env-file=.env.local --conditions=react-server --import=tsx --test src/features/persistent-store.integration.test.ts
```

This checks profile and session round trips, concurrent saves, reflections,
results, and page bytes in a random namespace, then deletes only that test data.

## Try it
1. Tell the app your name, learning goal, and experience level; save and continue.
2. Use the sample framework or attach notes/pages; review the learning material.
3. Choose **Read & Type** or **Listen & Speak** first. Explore a strategy and its
   what/why/when/examples, then start with it, try random scenarios, or use the current five.
4. Select or type A–D, check your response, try a hint or retry, and complete all five.
5. Submit answers, review your score and simulated teen reactions, and save a reflection.
   Practice again or try without hints; each repeat saves a new attempt and preserves
   the earlier score and reflection, accessible from the next Results screen.

Voice uses browser speech synthesis/recognition. Support varies; microphone denial
and missing speech APIs leave the complete text interaction available. Dictation
selects option letters, not open-ended AI grading; transcripts can be matched by
selecting a response. Your browser’s speech provider may process audio.

## What is stored
The starter stores the profile and sessions in local `data/` files, including
responses, first attempts, hint use, and the editable reflection. It is a single-device
workshop app, not a multi-user service. There is no account separation.

## Content and offline behavior
The default mock provider uses the supplied framework fixtures, **not arbitrary uploaded
material**. Notes and uploaded pages are saved and can be reviewed in their session;
they do not change offline questions. The fixed current set is generated through the kit’s
practice pipeline. Strategy-first and random sets are drawn from 15 authored scenarios.
Each set contains five distinct scenarios; “start with this strategy” includes that strategy
first and four others. Examples and simulated reactions are teaching adaptations, not
predictions of a real teen’s behavior. Results derive from actual responses, not fixture
praise; improvement is shown only when recorded attempts or completed sessions support it.

Optional provider configuration is documented in `.env.example`. Keep names out of AI
requests; do not commit keys. Real-provider material extraction uses the starter pipeline;
the explicit framework/random controls still select authored framework scenarios.

## Structure and checks
Four stages stay in order: `/onboard` → `/sessions/new` and
`/sessions/[id]/material` → `/sessions/[id]/practice` → `/sessions/[id]/results`.
New interactions live in `src/features/`; kit core is unchanged.
```sh
npm run check
npm run build
npm run start
```
The demo video warning is expected until the separately approved shipping stage.

## Walkthrough (after shipping approval)
`npm run demo:record` uses the same four-screen hooks and standard
`submission/demo.webm` / `screenshots/step-*.png` outputs as the kit,
with an unlocked, prototype-aware driver in `src/features/record-demo.mjs`.
It includes the required mode choice, sequential scenarios/retry, results, and
saved reflection without modifying the kit’s locked script. After `npm run build`,
`npm run demo:record -- --verify` starts a temporary, isolated mock server to
validate this flow without recording or writing into your saved practice history.
Verification ignores `DEMO_URL` and removes its temporary data when finished.
