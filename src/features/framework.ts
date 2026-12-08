/** Teaching content adapted from Anthony's Developmental Communication Framework.
 * The when-to-use notes, scenarios and worked examples are practice examples,
 * not additional claims from the source document. */
export const FRAMEWORK_URL = "https://docs.google.com/document/d/1AtdKdS6_NxZjvmfSpoZqwloHfb_awNf_51vfRkDMuJk/edit?usp=sharing";
export const domains = ["Understand", "Connect", "Regulate", "Guide", "Empower", "Develop"] as const;
export type Domain = (typeof domains)[number];
export interface Strategy {
  id: string; title: string; domain: Domain; what: string; why: string; when: string;
  example: string; scenario: string; choices: Record<string, string>; answer: string;
  reasons: Record<string, string>; feeling: string;
}
export const strategies: Strategy[] = [
  {
    id: "perspective", domain: "Understand", title: "Adopt the teen’s perspective",
    what: "Consider developmental readiness, social pressures, motivations, and emotions before interpreting behavior.",
    why: "Your teen may experience the same situation differently. Perspective-taking reduces assumptions and strengthens empathy.",
    when: "When a reaction seems out of proportion or you are tempted to assume the worst.",
    example: "‘Being left out of that chat must feel really public. Help me see what it’s like for you.’",
    scenario: "Your teen is devastated about not being invited to a group outing. You think it is only one afternoon. What do you say first?",
    choices: { A: "It’s just one afternoon. You’ll get over it.", B: "Being left out can feel huge. What does this mean to you?", C: "I’ll call their parents and arrange an invitation.", D: "You should stop being friends with all of them." }, answer: "B", feeling: "Understood",
    reasons: { A: "Calling it ‘just one afternoon’ minimizes the social meaning for your teen.", B: "You recognize the social pressure without assuming what it means, inviting their perspective.", C: "Taking over before understanding can leave your teen feeling powerless.", D: "Deciding for them skips their perspective and may shut down the conversation." },
  },
  {
    id: "curiosity", domain: "Understand", title: "Lead with curiosity",
    what: "Ask authentic, open-ended questions without assuming motives or deciding the answer in advance.",
    why: "Curiosity reduces defensiveness and helps teens explore their own thinking.",
    when: "When you do not yet understand a decision, change in behavior, or disagreement.",
    example: "‘What has been making it hard to get started?’ rather than ‘Why are you so lazy?’",
    scenario: "Your teen has stopped going to a club they used to enjoy. How do you open the conversation?",
    choices: { A: "You never stick with anything.", B: "You’re going back, and that’s final.", C: "I’ve noticed you haven’t gone lately. What has it been like for you?", D: "It must be because of your new friends." }, answer: "C", feeling: "Safe to share",
    reasons: { A: "A label invites defensiveness instead of helping you understand.", B: "A decision before a conversation leaves no space to learn what changed.", C: "An observation and an open question invite an honest answer without assuming motives.", D: "Assuming the reason turns a question into an accusation." },
  },
  {
    id: "listen", domain: "Connect", title: "Listen to understand",
    what: "Listen attentively without interrupting, correcting, planning a rebuttal, or rushing to solve the problem.",
    why: "Being genuinely heard builds trust and makes underlying concerns easier to share.",
    when: "When your teen starts telling you something difficult or asks you just to listen.",
    example: "Put your phone down. ‘I’m listening. What happened next?’ Then leave room for an answer.",
    scenario: "Your teen starts describing an argument with a friend and says, ‘Please don’t give me advice yet.’ What do you do?",
    choices: { A: "Put your phone aside and say, ‘I’m listening. Tell me more.’", B: "Interrupt with the solution you already know.", C: "Explain why the friend is probably right.", D: "Keep scrolling while saying you are listening." }, answer: "A", feeling: "Heard",
    reasons: { A: "Your attention and willingness to wait show that their perspective matters.", B: "Even helpful advice interrupts the understanding your teen asked for.", C: "Taking sides before listening can feel like a judgment.", D: "Divided attention can communicate that the conversation is not important." },
  },
  {
    id: "validate", domain: "Connect", title: "Validate without necessarily agreeing",
    what: "Acknowledge your teen’s feelings and experiences without endorsing every conclusion, decision, or behavior.",
    why: "Validation can reduce escalation. You can respect an emotion and still maintain a boundary.",
    when: "When your teen feels overwhelmed, withdrawn, or upset; connect before you question or advise.",
    example: "‘You look really frustrated. That must be tough.’ Pause before asking what happened.",
    scenario: "Your 15-year-old comes home from school, slams their backpack down, and says ‘Nobody gets me.’ They look upset and avoid eye contact. What do you do first?",
    choices: { A: "Validate their feelings: ‘That sounds really hard. I’m here.’", B: "Ask immediately: ‘What happened at school today?’", C: "Give advice: ‘Here’s what I’d do in that situation…’", D: "Walk away without saying anything." }, answer: "A", feeling: "Heard",
    reasons: { A: "Naming the emotion offers connection without agreeing with ‘nobody gets me.’ You can discuss behavior once they feel heard.", B: "A direct question can feel like an interrogation when a teen is emotionally flooded. Validation opens the door first.", C: "Advice comes too soon when the immediate need is to feel understood.", D: "Space can help, but leaving without reassurance may feel like disconnection. Acknowledge the feeling and offer to check in." },
  },
  {
    id: "connection", domain: "Connect", title: "Create opportunities for connection",
    what: "Make regular, low-pressure time together that is not centered on correction, performance, or responsibilities.",
    why: "Everyday positive interactions build belonging and trust beyond instructions and reminders.",
    when: "When most conversations have become reminders, corrections, or questions about school.",
    example: "‘Want to choose the music while we make a snack?’ Let the moment be about being together.",
    scenario: "You realize that almost every conversation this week has been about chores or grades. What could you try tonight?",
    choices: { A: "Schedule another review of unfinished work.", B: "Ask about grades during every quiet moment.", C: "Wait until your teen earns time with you.", D: "Invite them to make a snack together with no performance questions." }, answer: "D", feeling: "Connected",
    reasons: { A: "Another review keeps the relationship centered on performance.", B: "Quiet moments can be opportunities for connection, not more checking.", C: "Belonging should not depend on earning a reward.", D: "Low-pressure shared time builds connection without a corrective agenda." },
  },
  {
    id: "repair", domain: "Connect", title: "Repair relationship ruptures",
    what: "Acknowledge your own mistakes, apologize appropriately, and intentionally restore the relationship.",
    why: "Repair models humility and accountability and shows that disagreement does not threaten belonging.",
    when: "After you have hurt, dismissed, or spoken unfairly to your teen.",
    example: "‘I raised my voice. That wasn’t okay. I’m sorry. Can we start again?’",
    scenario: "You snapped at your teen earlier and realize your words were unfair. How do you reopen the conversation?",
    choices: { A: "Pretend nothing happened.", B: "I was unfair and raised my voice. I’m sorry. Can we start again?", C: "I’m sorry, but you made me do it.", D: "Buy a gift instead of acknowledging the hurt." }, answer: "B", feeling: "Valued",
    reasons: { A: "Avoiding the rupture leaves the hurt unacknowledged.", B: "You take responsibility without shifting blame and invite reconnection.", C: "Adding blame undermines the apology and models avoiding responsibility.", D: "A gift cannot replace acknowledging your part in the interaction." },
  },
  {
    id: "regulate", domain: "Regulate", title: "Regulate before responding",
    what: "Notice personal triggers and deliberately regulate your tone, language, expression, and body before responding.",
    why: "A calmer response makes a constructive conversation possible and models emotional regulation.",
    when: "When you feel your voice rising, your body tensing, or an urge to win the argument.",
    example: "‘I’m getting heated. I need ten minutes to calm down. I’ll come back so we can talk.’",
    scenario: "Your teen says ‘You never listen!’ You feel your voice rising and want to argue back. What is your best next move?",
    choices: { A: "Raise your voice so they know you are serious.", B: "End the conversation forever.", C: "Name that you need a pause, calm yourself, and agree to come back.", D: "List every time they have failed to listen." }, answer: "C", feeling: "Safer",
    reasons: { A: "Escalating your voice can intensify the conflict rather than model calm.", B: "A pause needs a return plan; permanent withdrawal does not repair the conversation.", C: "A regulated pause with a clear return protects connection and models the skill you want to teach.", D: "Keeping score shifts the focus to winning rather than understanding." },
  },
  {
    id: "respect", domain: "Regulate", title: "Communicate with respect and dignity",
    what: "Address the behavior without sarcasm, humiliation, labels, comparisons, or personal attacks.",
    why: "Respect preserves dignity and keeps attention on accountability rather than shame.",
    when: "When you need to address a mistake, broken agreement, or difficult behavior.",
    example: "‘The dishes are still here. Our agreement was to clear them after dinner. What happened?’",
    scenario: "Your teen forgot a household task. You want to hold the boundary without humiliating them. What do you say?",
    choices: { A: "You’re so irresponsible, unlike your sister.", B: "Everyone look at how lazy they are.", C: "I’ll use sarcasm so they remember next time.", D: "The task isn’t done. Let’s talk about our agreement and how you’ll follow through." }, answer: "D", feeling: "Respected",
    reasons: { A: "Labels and comparisons attack identity rather than address the task.", B: "Public humiliation damages trust and distracts from accountability.", C: "Sarcasm can communicate contempt even when you intend a lesson.", D: "You name the behavior and expectation while preserving dignity." },
  },
  {
    id: "structure", domain: "Guide", title: "Create structure and predictability",
    what: "Set clear expectations, explain their purpose, maintain boundaries, and follow through consistently.",
    why: "Predictability reduces uncertainty and supports self-discipline and responsibility.",
    when: "When expectations are unclear or a repeated conflict needs a consistent agreement.",
    example: "‘Let’s agree on a check-in time before you go, and what happens if plans change.’",
    scenario: "Weekend check-in times have been unclear, leading to arguments. What is the most useful next step?",
    choices: { A: "Agree on a clear check-in time, its safety purpose, and consistent follow-through.", B: "Invent a new consequence each time.", C: "Expect them to guess when you want a message.", D: "Remove every boundary to avoid another argument." }, answer: "A", feeling: "Secure",
    reasons: { A: "A clear, explained agreement makes expectations predictable rather than arbitrary.", B: "Changing consequences unpredictably makes the expectation harder to understand.", C: "Unspoken expectations invite avoidable misunderstandings.", D: "Removing guidance does not teach predictable responsibility." },
  },
  {
    id: "coach", domain: "Guide", title: "Coach rather than lecture",
    what: "Use reflective questions, guided discovery, modeling, and constructive feedback instead of simply supplying answers.",
    why: "Coaching builds independent judgment, problem-solving, and internal motivation.",
    when: "When your teen faces a manageable problem and is ready to think through options.",
    example: "‘What have you tried? What could you do differently next time?’",
    scenario: "Your teen missed a deadline and asks how to avoid it next time. What response builds their judgment?",
    choices: { A: "Give a long lecture about your own school years.", B: "What got in the way, and what plan could you try for the next deadline?", C: "Take over all their planning permanently.", D: "Say they will never learn." }, answer: "B", feeling: "Capable",
    reasons: { A: "A lecture can leave little room for your teen to develop a plan.", B: "You invite reflection and support them in building their own next step.", C: "Taking over removes the practice that develops independent judgment.", D: "A fixed negative label undermines confidence and growth." },
  },
  {
    id: "strengths", domain: "Guide", title: "Reinforce strengths and growth",
    what: "Recognize specific effort, progress, character, sound judgment, perseverance, and contributions.",
    why: "Meaningful recognition connects actions with values and builds competence and a positive identity.",
    when: "When you notice effort, a thoughtful choice, or improvement, even if the outcome is imperfect.",
    example: "‘You kept practicing even after that setback. That took perseverance.’",
    scenario: "Your teen studied steadily but did not get the grade they hoped for. What feedback recognizes growth?",
    choices: { A: "Only the final grade matters.", B: "You’re just naturally smart, so this should be easy.", C: "I noticed you stuck with your study plan. What helped, and what might you adjust?", D: "Your friend got a higher score." }, answer: "C", feeling: "Encouraged",
    reasons: { A: "Focusing only on the outcome misses effort and learning.", B: "A fixed-ability label does not identify the actions that support growth.", C: "You recognize specific perseverance and invite the next step without ignoring the outcome.", D: "Comparison shifts attention away from their own growth." },
  },
  {
    id: "choice", domain: "Empower", title: "Provide voice and choice",
    what: "Invite your teen’s perspective and offer meaningful choices within appropriate boundaries.",
    why: "Voice and choice develop ownership and decision-making without removing parental guidance.",
    when: "When the boundary is clear but there is flexibility in how your teen meets it.",
    example: "‘Homework needs time tonight. Would you rather start before dinner or after?’",
    scenario: "Homework needs to be done tonight, but your teen wants a say in the plan. Which response offers meaningful choice?",
    choices: { A: "Do it right now because I said so.", B: "You decide whether homework matters at all.", C: "Pretend to offer a choice, then reject either answer.", D: "Homework needs time tonight. Would starting before or after dinner work better?" }, answer: "D", feeling: "Trusted",
    reasons: { A: "A command misses an opportunity for age-appropriate ownership.", B: "Removing the expectation is not the same as choice within a boundary.", C: "A false choice undermines trust.", D: "The expectation stays clear while your teen has a real say in how to meet it." },
  },
  {
    id: "collaborate", domain: "Empower", title: "Collaboratively solve problems",
    what: "Explore both perspectives, generate options together, and agree on solutions that address legitimate needs.",
    why: "Shared problem-solving teaches negotiation, empathy, and flexibility while reducing power struggles.",
    when: "When a recurring disagreement involves real needs on both sides and everyone is calm enough to talk.",
    example: "‘You want time with friends; I need to know you’re safe. What could work for both?’",
    scenario: "You and your teen repeatedly clash over evening phone use. What approach supports a workable agreement?",
    choices: { A: "Explore their wish to connect and your sleep concerns, then develop a plan together.", B: "Declare a rule without hearing their concerns.", C: "Give up your sleep concern entirely.", D: "Let the argument decide who gets their way." }, answer: "A", feeling: "Included",
    reasons: { A: "Both legitimate needs are named, and your teen participates in finding an agreement.", B: "A unilateral answer skips the opportunity to develop shared problem-solving.", C: "Collaboration includes your legitimate concerns as well as your teen’s.", D: "A power struggle does not teach negotiation or a durable agreement." },
  },
  {
    id: "reflection", domain: "Develop", title: "Teach through reflection",
    what: "Help your teen examine decisions, motivations, consequences, values, and possible alternatives.",
    why: "Reflection turns experience into learning and connects choices with values and future action.",
    when: "After emotions have settled and your teen is ready to think about an experience.",
    example: "‘What mattered to you in that moment? What would you keep or change next time?’",
    scenario: "After a conflict with a friend, your teen is calm and wants to talk. Which question helps them learn from it?",
    choices: { A: "Have you finally learned that I’m always right?", B: "What mattered to you, how did your choice affect them, and what might you try next time?", C: "Why can’t you be more like your cousin?", D: "Let me tell you exactly what your values should be." }, answer: "B", feeling: "Thoughtful",
    reasons: { A: "A victory statement closes down honest reflection.", B: "You connect motivation, impact, and a future action without supplying all the answers.", C: "Comparison invites shame rather than insight.", D: "A lecture replaces your teen’s own work of examining values and choices." },
  },
  {
    id: "responsibility", domain: "Develop", title: "Gradually release responsibility",
    what: "Adjust supervision, support, and decision-making authority as readiness and competence grow.",
    why: "Manageable challenges and practice help teens build confidence, judgment, and independence.",
    when: "When your teen has shown readiness for a new responsibility, with support still available.",
    example: "‘You’ve managed your schedule well. Try planning this week, and we’ll check in on Sunday.’",
    scenario: "Your teen has consistently managed their school schedule with your help. How can you support their next step toward independence?",
    choices: { A: "Keep making every decision for them.", B: "Remove all support and never check in.", C: "Let them plan the next week, agree on a check-in, and stay available for help.", D: "Give them responsibilities far beyond their current readiness." }, answer: "C", feeling: "Trusted",
    reasons: { A: "Unchanging supervision can prevent the practice that builds independence.", B: "Gradual release includes appropriate support, not abandonment.", C: "You match a manageable challenge to demonstrated readiness while staying available.", D: "Responsibility should grow with readiness rather than jump beyond it." },
  },
];
export const defaultStrategyIds = ["regulate", "validate", "choice", "curiosity", "reflection"];
export function strategyForQuestion(q: { prompt: string }) {
  return strategies.find((s) => s.scenario === q.prompt);
}
export function frameworkQuestion(strategy: Strategy, index: number) {
  return {
    type: "multiple_choice" as const, key_idea_id: `k${domains.indexOf(strategy.domain) + 1}`,
    prompt: strategy.scenario, choices: strategy.choices, answer: strategy.answer,
    explanation: strategy.reasons[strategy.answer], hint: `${strategy.domain}: ${strategy.what}`,
    position: index + 1,
  };
}
