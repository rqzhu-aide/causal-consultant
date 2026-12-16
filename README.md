# Causal Consultant

[![Version 9.4.3](https://img.shields.io/badge/version-9.4.3-blue)](SKILL.md)

An **interactive research skill** for developing causal questions, planning
studies, and interpreting evidence. It works with you through a conversation:
gathering context, exploring study designs, discussing useful next steps, and
revising recommendations as new information arrives.

## How the consultation works

[![Consultation loop linking the user, one assistant with Helper and Lead responsibilities, optional specialist work, and shared consultation memory.](assets/consultant-loop.png)](assets/consultant-loop.pdf)

- **Understand the study.** Clarify the research goal, intervention or exposure,
  population, outcomes, timing, and how treatment and data collection actually
  happen. This supports both planning a new study and assessing existing data.
- **Ask for context proactively.** Identify missing information that could change
  the design or interpretation. Ask for obtainable details, records, constraints,
  and preferences, and explain why they matter. Organize questions by the decision
  they help settle, such as data collection, measurement, processing, or analysis.
  Keep uncertainty explicit when information is unavailable.
- **Explore defensible approaches.** Consider plausible alternative explanations
  and different design or analysis routes. Explain their assumptions, tradeoffs,
  and what additional evidence could change the recommendation.
- **Plan data collection and precision.** Match sample-size or precision planning
  to the causal target, feasible comparison, measurement timing, and available
  resources. Investigate relevant methods when the design needs them, and keep
  numerical recommendations conditional on their planning assumptions.
- **Agree on what the estimate would mean.** Before fitting a model, settle
  the comparison, population and outcome with the consultant. If a new fact
  changes the analysis, revisit the affected choice and keep the rest of the
  agreement in place.

For example, suppose a school district asks whether tutoring worked. A study
that randomly offered places can estimate the effect of **being offered a
place**. If the district wants the effect of **attending tutoring**, the
consultant can ask who actually attended and explain what further assumptions
that comparison would need.

Each reply opens with 🔶 **[What has been done]**, a short summary. Answers,
questions and next steps appear when useful. You can answer just one question,
correct an assumption, pause, or return later. Project memory keeps track of
what you agreed to and what remains open. You can request a report at any point.

## Start a conversation

Install the `causal-consultant` folder in your assistant's skills directory and
ask explicitly to use it. For example:

> Please use causal-consultant. We are planning a program evaluation and have not
> settled the study design. Help me clarify the causal question, identify the
> context you need, and compare feasible approaches before choosing an analysis.

You can also start with existing data, a study protocol, or a question about
interpreting results. Share what you know; the consultation should help identify
what else would be useful.

**Node.js 18.18+ is required for local project memory.** The memory utility has
no runtime package dependencies.

## Interactive testing

We use the companion [interactive-test skill](https://github.com/rqzhu-aide/interactive-test)
to evaluate Causal Consultant through adaptive, multi-turn conversations. A
simulated user follows a defined study scenario and user role, shares information
gradually, and responds to the consultant's questions and proposed choices.
A coordinator records observed issues and supporting conversation evidence for
programmers to investigate scientific reasoning, useful recommendations, and
continuity across turns. The simulated user remains a separate agent.

We constructed three groups of cases:

- **Reusable synthetic problems:** tutoring study design, observational
  difference-in-differences, treatment-effect heterogeneity and policy, and
  data-quality problems.
- **Real-data investigation:** the RGGVY rural electrification study in
  Chhattisgarh, India, with a Research Coordinator seeking a defensible
  household-welfare report.
- **Prospective study planning:** four fictional studies of a mask campaign in
  France, rural assistance and forest clearing in Peru, medication and depression
  in England, and surgical outcomes by surgeon gender in South Africa. These
  test feasible data collection and conditional analysis planning before outcomes
  exist. The medication case also requests a conditional sample-size calculation.
  These planning cases do not require a saved report.

The four synthetic problems and RGGVY support **Standard**, **Novice (skill-on)**,
**Novice (skill-off)** and **Novice (simple-prompt)**. The four prospective
planning cases support **Standard** and **Novice (simple-prompt)**. In the
latter setting, an impatient planner answers selectively and truthfully, and the
runner adds a causal reminder to each follow-up with the consultant skill off.
The [tester README](https://github.com/rqzhu-aide/interactive-test#readme) gives the commands for each setting.

## Further details

See [the skill instructions](SKILL.md), [study and sample-size planning](references/study-planning.md),
[method guidance](references/method-catalog.md), and [project memory](references/memory.md).
The skill distinguishes evidence from assumptions and keeps limitations alongside
causal claims; saved records and successful computation do not by themselves
establish scientific validity.

`main` contains the current release. Backup branches preserve earlier major versions.
