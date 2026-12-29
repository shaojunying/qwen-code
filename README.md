# Workflow origins · author-side UI verification for QwenLM/qwen-code #20964

[PR](https://github.com/QwenLM/qwen-code/pull/20964) · [Head `34f451496029688290cf4f4c891b70e04940e619`](https://github.com/QwenLM/qwen-code/commit/34f451496029688290cf4f4c891b70e04940e619) · [Base `74ad98968424b755d5185f4ab3569c5f26e5856d`](https://github.com/QwenLM/qwen-code/commit/74ad98968424b755d5185f4ab3569c5f26e5856d)

29 December 2026, 19:02 Beijing · Web Shell · Chromium, Playwright 1.61.1, Node 24.11.1, Linux. Local author-side evidence for [the closeout request](https://github.com/QwenLM/qwen-code/pull/20964#issuecomment-8089131276). Independent reviewer verification and hosted CI remain separate. No maintainer verdict is implied.

This run follows the required [#23055 lint gate sync](https://github.com/QwenLM/qwen-code/actions/runs/51967813204/job/162390706459). The 16-file patch has the same additions, removals and context as [5cf76083](https://github.com/shaojunying/qwen-code/blob/fb460a3177843055a177d1dc3cadc7837fbbdb6c/README.md). Main moved the replay hunks, so the approval gate's offset-sensitive comparison changed. These measurements do not establish that any approval carries over.

The checkout was detached at the full head above. The Vite production preview reused the build from the same Git tree (`f654daa1e75d5d317ef8e2d09e10d733d6b99e53`). No tracked source edits were made. [Measurements and assertion outputs](measurements.json) distinguish the two environments below.

## Live daemon, local deterministic model

The Web Shell connected to a local Qwen Code daemon through Vite preview. The model endpoint was the repository's fake OpenAI server. This arm used real daemon requests and transcript reads, with a disposable workspace and synthetic prompts. No external model was called.

1. Launch a background Workflow in turn 1. Hold its child until a later prompt has been cancelled. Let the child read a synthetic file, then prompt again to allow delivery of the completion notification. The daemon observed two child requests and one notification.
2. Open Trajectory in Chromium. Two child requests under turn 2 refer to turn 1. With one record per page, the loader read 16 pages. Five partial windows containing both requests but no parent kept both unresolved. Once the launch was present, both origins returned.
3. Collapse the first turn. Both child requests remain visible. Browser transcript reads stayed at 2 before and after folding. This parent transcript did not include a separate child tool row, which is covered by the replay fixtures below.

| Check | Result | Evidence |
| --- | --- | --- |
| [Narrow turn number](https://github.com/QwenLM/qwen-code/pull/20964#discussion_r5011411530) at 390 px | PASS · Turn 1, 34 px available / 34 needed | [390 px](live-390.png) |
| 479 px | PASS · Turn 1, 34 / 34 px | [479 px](live-479.png) |
| 480 px | PASS · Workflow · Turn 1, 95 / 95 px | [480 px](live-480.png) |
| Fold independence | PASS · 2 of 2 child requests visible | [Expanded](live-480.png) · [Collapsed](live-folded.png) |

Widths refer to the records list. At each width, the title and accessible name contained `Workflow · Turn 1 — Parent call ID: dwbg-workflow-call`. No page errors were observed. The screenshots are unedited captures of the running panel.

## Controlled replay with a mock daemon transport

The application and Chromium were real. Controlled input permits cases a live model cannot reliably generate. The display-ID cases use the paged ACP replay machine. The backward cases use separately replayed records through `replayTranscriptRecordPage` with backward direction, followed by synthetic child frames. Each sequence went through projection and layout, then through the Web Shell test transport for browser checks. The fixture connection indicator is not evidence of a live server. The full unresolved message is checked in the DOM even where the existing UI truncates its visible text.

| Check | Result | Evidence |
| --- | --- | --- |
| [Recorded ID ambiguity](https://github.com/QwenLM/qwen-code/pull/20964#discussion_r5011411525) | PASS · two recorded `call_0` launches leave both the recorded and replay-allocated IDs unresolved | [Collision](collision.png) |
| Different IDs and literal `call_0:2` | PASS · the local worker stays grouped. Later requests identify turns 1 and 2 respectively | [Distinct IDs](distinct.png) · [Literal control](measurements.json) |
| [R6-1](https://github.com/QwenLM/qwen-code/pull/20964#discussion_r5056720944) | PASS · a result before a later same-ID start retains both source records but supplies no origin to either child, including after a subsequent result | [Result first](result-first.png) · [Event inputs](workflow-origin-evidence.json) |
| Start then result | PASS · request and tool both retain turn 1. A name-only lifecycle frame before the start still allows a valid origin | [Normal order](normal.png) |

## Recheck in a disposable checkout

Use the pinned head, install the frozen dependencies and build as documented upstream. The checked-in regressions can be run directly from the repository root.

```sh
(cd packages/acp-bridge && ../../node_modules/.bin/vitest run src/replay/transcript-replay.test.ts src/replay/transcript-replay.result-correlation.test.ts)
(cd packages/serve && ../../node_modules/.bin/vitest run src/support/acp-integration/session/history-replay-page.test.ts)
cd packages/web-shell
../../node_modules/.bin/vitest run --config vitest.config.ts projectTrajectoryWindow.test.ts buildTrajectoryLayout.test.ts TrajectoryPanel.regressions.test.tsx
WEB_SHELL_E2E_USE_PREVIEW=1 ../../node_modules/.bin/playwright test --project=chromium web-shell.trajectory.spec.ts -g 'shows the Workflow turn'
```

For a repeatable browser replay of the ten controlled cases, copy [the additional Playwright spec](workflow-origin-evidence.spec.ts) and [its synthetic inputs](workflow-origin-evidence.json) together into `packages/web-shell/client/e2e/` in that checkout. From `packages/web-shell` run the following with Chromium installed.

```sh
WEB_SHELL_E2E_USE_PREVIEW=1 ../../node_modules/.bin/playwright test --project=chromium workflow-origin-evidence.spec.ts --workers=1
```

The focused suites passed 177 ACP tests, 42 server paging tests and 65 Web Shell tests. All ten controlled sequences passed projection/layout checks and the browser driver. The three list-width checks also passed with the repository's synthetic scenario. The extra spec replays the controlled cases only. The live-daemon arm used a local extension of the [background workflow integration scenario](https://github.com/QwenLM/qwen-code/blob/34f451496029688290cf4f4c891b70e04940e619/integration-tests/cli/daemon-workflow-background.test.ts) following the steps above.
