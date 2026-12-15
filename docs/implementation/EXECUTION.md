# Running one specification in Persistent mode

These are instructions for the person starting a run and the agent executing it. The prompts work with the repository documents in context. The files do not schedule jobs, grant host access or start a run.

## Before every run

1. Read [AGENTS.md](../../AGENTS.md), the [guide](README.md), [Progress](PROGRESS.md) and the named spec. Check the human instruction, current status, unresolved blockers and preceding acceptance. Check the host checkout’s instructions before host work.
2. Match the approval to one ID and the current scope. Record the human decision and date in Progress. A startup message explicitly approving the named assignment is sufficient. A template, prior acceptance, elapsed time or a completed test run cannot approve a spec.
3. Identify both workspaces and their revisions. Inspect working changes including untracked files. Record the starting diff and relevant prior accepted changes so an uncommitted earlier assignment is preserved. If the approved workspace is unavailable, mark the assignment Blocked, record the missing dependency and stop.
4. Read [Architecture](ARCHITECTURE.md), [Visual direction](VISUAL-DIRECTION.md) and [Review](REVIEW.md). For 01–08, require accepted discovery and verify relevant host findings still apply. Resolve routine implementation details using host conventions. Escalate a changed contract that alters scope or user behavior.

## During the run

- Move the approved row to **In progress**. Work only on the named assignment. For 00 inspect the host read-only and update the documentation here. For 01–08 implement in the verified host, keeping evidence and checkpoints accessible from this package.
- Test one observable behavior at a time. Reproduce failure, implement, rerun and check related regressions. Use isolated test accounts and synthetic data. Respect the existing test and permission boundaries. Keep the upstream snapshot intact.
- Checkpoint after each completed criterion and before a pause. Record changed paths, commands and results, remaining IDs, evidence locations and the exact next action. Never erase an existing decision or someone else’s changes.
- Recover routine failures within scope. When access, a product decision or an unavailable dependency prevents completion, finish independent checks, record **Blocked**, state the missing input and stop. A known failure or an unrun required check cannot count as passing.
- Once every applicable criterion passes, attach the [review packet](REVIEW.md#review-packet), set **Ready for review** and stop. Leave all work local and uncommitted. No automatic commits, pushes, issues, PRs, messages, deployments or next-spec work.

## Human decisions

| Current status | Human action or condition | Result |
| --- | --- | --- |
| Draft | Explicit approval of this ID with prerequisites met | Approved |
| Approved | Workspace unavailable at startup | Blocked |
| Approved | Agent starts the authorized assignment | In progress |
| In progress | Interruption | Retain checkpoint and resume the same ID |
| In progress | Unresolved dependency | Blocked |
| Blocked | Dependency resolved within approved scope | Resume In progress for the same ID |
| In progress | Complete evidence and passing checks | Ready for review |
| Ready for review | Human requests changes to this scope | In progress, then repeat review |
| Ready for review | Human explicitly accepts this ID | Accepted, then stop |

Record decisions as a transcription of the human instruction. If scope changes, document the change and obtain approval of the revised scope before implementing it. Acceptance never starts another assignment.

## Copyable prompts

Replace bracketed values before use. Supply a host checkout path accessible in the session.

### Host discovery

> I approve 00 only. Read AGENTS.md and docs/implementation/README.md, then follow EXECUTION.md and specs/00-host-discovery.md. Inspect the Pana host at [host path] read-only. Record verified sources, gaps, test commands and integration decisions in the documentation package. If access is missing, report the precise blocker. Leave changes uncommitted and stop for my review before any feature code.

### Start an approved specification

> Read AGENTS.md and docs/implementation/README.md. Follow EXECUTION.md and consult PROGRESS.md.
>
> Execute only specification [ID], which I have approved.
>
> Work autonomously within its documented scope. Implement all acceptance criteria, run the required checks, resolve failures and collect review evidence.
>
> Preserve existing functionality, user data and unrelated changes. Record progress so another session can resume accurately.
>
> Stop when the specification is ready for review or when a genuine blocker requires my decision. Leave changes uncommitted. Do not begin the next specification.

### Resume

> Resume approved specification [ID] only. Follow docs/implementation/EXECUTION.md. Reconcile its latest PROGRESS.md checkpoint with the actual workspaces and test evidence. The blocker, if any, was resolved by [resolution]. Verify completed work before repeating actions. Finish remaining criteria, update the review packet and stop for review with local changes uncommitted.

### Address review feedback

> Reopen [ID] for these changes only — [feedback]. Follow docs/implementation/EXECUTION.md. Preserve accepted behavior. Update affected checks and visual evidence, rerun regressions and record the revised review packet. Stop at Ready for review. Leave changes uncommitted.

### Accept a result

> I accept specification [ID] as reviewed in [review reference]. Record my decision in docs/implementation/PROGRESS.md, retain the evidence and stop. This does not approve or start another specification.
