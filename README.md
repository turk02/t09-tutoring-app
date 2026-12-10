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
1. Enter your name and goals; save and continue.
2. Explore the communication framework in **Information**, then choose a strategy in
   **A Little Learning Before Practice** directly below it. Continue and start practice.
3. Choose **Listen and Speak**, **Work Through My Scenario**, or **Read and Type**.
   The middle card lets you enter a situation and rehearse three conversational steps.
4. Respond in your own words. Review each response, revise if you want, then continue.
   Switching between voice and text preserves the situation, current prompt, and draft.
5. View your saved responses and reflection prompts, then save your closing reflection.
   Practice Again creates a new attempt and preserves the previous responses/reflection.

Voice uses browser speech synthesis and continuous speech recognition. Voice quality
and microphone support depend on the browser/device. Scenarios are read in short,
paced segments; dictation enters free-form words, not option letters. Unsupported or
denied microphone access leaves text entry available. Your browser’s speech provider
may process audio. Real microphone transcription needs testing on a supported device.

## What is stored
Profiles, sessions, own-word responses, and reflections are saved in local files for
development or private Vercel Blob in production (see deployment configuration above).
This is a shared, no-account workspace: visitors can see the same saved profile and
practice data. Use sample details, not private family information.

## Content and feedback
Information presents the six-domain, 15-strategy Developmental Communication Framework;
there are no material-upload controls in this flow. Authored framework practice uses
five open-ended situations. Custom practice keeps the parent’s situation across three
prompts about connection, values/life skills, and a collaborative next step.

Responses receive reflection prompts, not an automated right/wrong score, model answer,
or prediction of a real teen’s reaction. Existing completed multiple-choice attempts
remain readable in their original results view; unfinished ones convert to open prompts.

Optional provider configuration is documented in `.env.example`. Keep names out of AI
requests; do not commit keys. Normal framework/custom practice uses in-app reflection.
Keep the deployment mock-only: the inherited evaluation API can still grade saved
drafts if invoked directly and needs a separate kit-core authorization/consent change
before enabling a real provider.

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
