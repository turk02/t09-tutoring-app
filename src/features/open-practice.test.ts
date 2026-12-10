import assert from "node:assert/strict";
import { test } from "node:test";
import type { PracticeQuestion, Session } from "@/lib/store";
import { completeOpenPractice, customQuestions, openQuestion } from "./open-practice";
import { conversationSegments } from "./conversation-speech";

test("custom rehearsals keep the situation and existing opening, not invented next dialogue", () => {
  const situation = "My teen wants to skip homework to help a friend.";
  const questions = customQuestions(situation, ["one", "two", "three"]);
  assert.equal(new Set(questions.map(q => q.prompt.split("\n\n")[0])).size, 1);
  assert.ok(questions.every(q => q.prompt.startsWith(situation) && q.type === "scenario" && q.choices === null));
  assert.equal(new Set(questions.map(q => q.id)).size, 3);
  assert.equal(new Set(questions.map(q => q.prompt)).size, 1);
  assert.throws(() => customQuestions("   ", ["one", "two", "three"]));
});

test("own-word responses and reflection metadata are saved without invented right/wrong grades", () => {
  const questions = customQuestions("We disagree about chores.", ["one", "two", "three"]);
  const original = { status: "in_progress", practice: { status: "ready", questions }, answers: { __custom_scenario: "We disagree about chores.", __previous_session: "previous", __reflection: "Listen first." } } as unknown as Session;
  const words = { one: "I hear you. Tell me what feels unfair.", two: "Helping each other matters to me.", three: "What is one part you could take on?" };
  const completed = completeOpenPractice(original, words);
  assert.equal(original.status, "in_progress");
  assert.equal(completed.status, "completed");
  assert.equal(completed.results.status, "ready");
  assert.equal(completed.answers.one, words.one);
  assert.equal(completed.answers.__custom_scenario, original.answers.__custom_scenario);
  assert.equal(completed.answers.__reflection, "Listen first.");
  assert.ok(completed.results.items.every(item => item.result === "needs_look" && item.graded_by === "app"));
  assert.throws(() => completeOpenPractice(original, { one: words.one }), /every prompt/);
});

test("legacy unfinished choice questions convert without showing or mutating the old choices", () => {
  const legacy = { type: "multiple_choice", choices: { A: "Lecture", B: "Listen first" }, answer: "B", prompt: "Your teen is upset." } as unknown as PracticeQuestion;
  assert.equal(openQuestion(legacy).answer, "Listen first");
  assert.equal(openQuestion(legacy).choices, null);
  assert.equal(legacy.answer, "B");
});

test("read-aloud keeps the situation and current prompt, with short conversational segments", () => {
  const situation = "This is a long situation without sentence breaks ".repeat(25);
  const segments = conversationSegments(situation, "What would you say next?");
  assert.ok(segments.includes("What would you say next?"));
  assert.equal(segments.slice(1, -3).join(" "), situation.trim());
  assert.ok(segments.every(segment => segment.length < 200));
});
