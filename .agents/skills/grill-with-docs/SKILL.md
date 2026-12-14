---
name: grill-with-docs
description: A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go.
disable-model-invocation: true
---

<!-- Adapted for Pana tricks from mattpocock/skills `skills/engineering/grill-with-docs` @ 1fffdf0 (MIT). See ../CREDITS.md. -->

Follow [grilling](../grilling/SKILL.md) for the interview and [domain-modeling](../domain-modeling/SKILL.md) for the glossary and ADRs.

## In this repo

For desktop work, identify the user action, screen states, Pana components, keyboard behavior, and acceptance tests. Record decisions that affect future work.

- Before the first round, read `docs/agents/domain.md`, `GLOSSARY.md` and any ADRs in `docs/adr/`.
- For a trick, the design tree's trunk is the trick design checklist in `build-trick`: id and name, data, events, queries, chat, screen.
- Platform facts (the SDK, Backstage, the host, the validator) are facts, not decisions: look them up in `docs/`, and when the docs are silent use the `ask-pana` skill. Never put them to Juan as a question and never guess.
