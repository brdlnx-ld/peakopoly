# Scanner Memory playback repair

The old reveal deadline began on the server before the response reached the phone. Negative CSS animation delays skipped cues on slow requests; the automatic recall could hide the full sequence before it was seen.

Each round now waits for Watch sequence. A one-second local countdown precedes large letter scans: 900ms visible, 300ms blank between scans. Playback advances one phase per tick, so delayed frames extend rather than skip cues. The sequence disappears before recall. Leaving the scanner or backgrounding the app resets viewing. Each new round needs a ready press. Recall failures offer a manual retry without an automatic request loop.

Only presentation timing changed. Server session, round, sequence, recall minimum time, answers, attempt limits and rewards retain their existing validation.

Validation: 198 automated checks passed, including six dedicated playback regressions and existing server memory/reward tests. Real mobile-browser regression script prepared, but local Chromium could not launch and the browser download returned HTTP 403. No claim of visual browser validation is made.

Web app version 26, stylesheet 24, PWA cache 27. No database or backend deployment is required.
