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
