# Teen Speak: A Parent’s Guide

A four-screen practice app for parents of teenagers, deepening connection while
developing values, virtues, and life skills through everyday and difficult conversations. It uses Anthony’s
[Developmental Communication Framework](https://docs.google.com/document/d/1AtdKdS6_NxZjvmfSpoZqwloHfb_awNf_51vfRkDMuJk/edit?usp=sharing):
15 strategies across Understand, Connect, Regulate, Guide, Empower, and Develop.

## Run
Use Node.js 20.9 or newer (verified with Node.js 24).
```sh
npm install
npm run dev
```
Open the local development server at port 3000. The live framework requires an
internet connection and access to the maintained Doc. No paid AI account is needed:
without provider keys, practice remains available but AI feedback/reflections report unavailable.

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
1. Optionally enter your name and goals; save and continue. New-user fields are blank.
2. Explore the communication framework in **Knowledge**, with collapsed strategies grouped
   by domain in **A Little Learning Before Practice**. The top and bottom **Start Practice**
   buttons open the same setup, without a duplicate screen.
3. Choose **Listen and Speak**, **Work Through My Scenario**, or **Read and Type**.
   The middle card lets you type or dictate an editable situation. Choose 1–5 conversations (default 3).
4. Respond in your own words. Review each response, revise if you want, then continue.
   Switching between voice and text preserves the situation, current prompt, and draft.
5. Request **Suggest Next Step** without advancing. **Restart Practice** resets only
   the unfinished round; previous completed rounds/reflections stay saved.
6. Results shows only the selected completed round as a journal entry, without a reflection feed or grades. Recent-round links, newest first, let parents revisit earlier entries. Its saved
   reflection has an editable **Email Reflection to Myself** draft: its body contains
   only that selected reflection, never the full transcript. You choose the recipient
   and explicitly send from your email app. Practice Again preserves earlier rounds.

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

## Maintained framework and server-side coaching
The Google Doc is the maintained source for Knowledge, practice scenarios and suggested
next steps, not for AI response feedback or Results reflections. Every opening of Knowledge
and every next-step request refreshes it with `cache: no-store`. It must
parse into fifteen strategies across all six domains before being accepted. The
verified snapshot (including the complete introduction and revision hash) is persisted
in private Blob under `framework-cache/`, or `DATA_DIR/framework-cache/` locally.
Refresh failures use the last verified snapshot for that same Doc with a visible
status note. With no verified version, the app says guidance is temporarily unavailable;
there is no bundled teaching fallback or invented model response.

The owner supplied a link already readable without sign-in. By default the server
reads its text export using that existing sharing permission; **it does not make
the Doc public or change permissions**. For a private Doc, optionally configure
`GOOGLE_DOCS_CREDENTIALS_JSON` (or `GOOGLE_SERVICE_ACCOUNT_JSON`) with Google auth
credentials authorized to read it; these use the read-only Docs API instead. Authorized
user OAuth credentials are supported as well as service accounts. Secrets remain server-side.
If the Doc is made private without credentials, only a previously verified cache can be used.

After a completed round, **Want ideas for next time?** offers an optional
**Ask for AI suggestions** action and a follow-up question. Fresh opt-in is
required even if practice coaching was allowed. Only the selected round's scene,
responses and optional question are sent; the current profile name is redacted.
The latest suggestion and question are saved separately from reflections. An
unchanged question reuses that answer; a new question replaces it rather than
creating a chat history. A provider failure preserves the round and the last
saved suggestion. Suggestions must preserve stated limits and must not invent
previously agreed consequences.
No-key mode reports unavailable suggestions, never a simulated AI answer. As with
other coaching, use fictional details in this shared, no-account workspace.

Set server-only `GROQ_API_KEY` for Groq's OpenAI-compatible API. Groq is preferred
over OpenAI when both keys exist. The default model is `openai/gpt-oss-20b` hosted
by Groq (not OpenAI billing). Feedback/reflections use natural prose; framework next-step
guidance uses structured output. It was verified in the account's available-models API; Llama 3.3 is now
enterprise-only and returns 404 for this free account. The model can be
overridden through `GROQ_MODEL`. Production sets `GROQ_PARENTING_MODEL=openai/gpt-oss-120b`
for feedback and Results reflections only: the smaller model repeatedly inferred
unsupported history in live checks. This optional coaching-specific override leaves
framework next-step generation on its existing model. Both models are available on
the existing free Groq account; no paid plan was enabled. Optional `OPENAI_API_KEY` enables OpenAI when
Groq is absent; `REFLECTION_AI_PROVIDER=openai` selects it explicitly. An explicitly
selected Groq provider never silently falls through to a paid OpenAI key. OpenAI's
Responses API uses `store: false` and supports `OPENAI_REFLECTION_MODEL`.
No keys, or `REFLECTION_AI_PROVIDER=framework`, uses a deterministic, clearly labeled
source-based next step; AI feedback/reflections report unavailable, not a pretend AI answer. Provider errors preserve
the round and offer retry; they do not fabricate a framework response.

External coaching requires per-round consent. Feedback and Results reflections use Anthony's
direct parenting-coach prompt in `src/features/parenting-coach.ts`, with only paired scenarios,
teen openers and actual parent responses. They use the model's general knowledge directly:
no framework, strategy rubric, retrieved expert summaries, fixed reflection template or forced
JSON shape. The entered name is redacted before sending. Feedback discusses how the words
might land and offers gentle practical advice in natural prose. The model is the existing
Groq-hosted LLM, not Devin's internal model or a browser-native model. Suggested next steps
continue using framework context. The first saved generated reflection remains immutable;
older rounds remain in storage and appear only as dated, numbered links on Results, never as a feed of past reflections. Personal notes and
selected-reflection email drafts remain available for the displayed round.

Keep `AI_PROVIDER=mock`: the locked kit grading endpoints are separate from the new
coaching path and still have inherited authorization/consent limitations. Normal
Speaking Teen practice never calls those grading jobs. Kit fixtures only satisfy the
locked submission contract; they contain no duplicate framework teaching content.

### Verify live edits without a redeploy
Use a separate local text copy of the live export and a local HTTP server for it.
Set a distinct `GOOGLE_FRAMEWORK_DOCUMENT_ID=isolated-test-copy` and
`FRAMEWORK_TEST_SOURCE_URL=http://127.0.0.1:8099/framework.txt` before starting the app
with an isolated `DATA_DIR`. The override accepts only loopback URLs, requires a
non-production Doc ID, and is disabled on Vercel. Open Information and request a
next step, edit the served copy, then repeat both actions without restarting the app.
Restore the test text afterward. Never edit the owner's source for this test.

Unit verification (including refresh, persistent verified-cache fallback, no-source
unavailability, source body edits changing guidance, provider privacy, selected-only
email payloads, and newest-first round preservation):
```sh
node --conditions=react-server --import=tsx --test src/features/*.test.ts
```

## Brand artwork
`src/app/icon.svg` is the original approved **Teen Speak Two Voices (Option 03)**
[circular SVG](https://drive.google.com/file/d/1Q6npJTJL7j-HfS0yNbXc1_rtCFxl4Ukd/view),
downloaded from the [brand guide](https://docs.google.com/document/d/1gGKCejDhGsfrqEJ4QIKN1SnhvItcBCwMfgV8mI_bZTM/edit).
Its SHA-256 is `323ed74736e60de4d8f18bc4227dcffc8e66cdb865b589c47b08530deb7949a6`.
The header and favicon share these unchanged bytes: no crop, redraw, recoloring or
separate CG extraction. No dedicated compact export was supplied. The header adds
clear space exceeding the infinity capsule's height and readable adjacent text on
small screens. Keep the original Deep Blue G and white C intact. Existing app fonts
are intentionally preserved rather than replaced with the guide's typefaces.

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
