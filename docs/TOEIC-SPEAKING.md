# TOEIC Speaking practice mode

The TOEIC Speaking tab is a separate, original-content mock practice flow. It does not replace the 30-minute free-talk/OPIc-like practice.

## Exam flow

The runner presents 11 timed tasks in the public test order: read aloud (Q1–2), picture description (Q3–4), respond to questions (Q5–7), answer from provided information (Q8–10), and express an opinion (Q11). Prep and response timers follow the published Korean test instructions. The browser reads question prompts aloud with its local English speech voice; Q10 is repeated twice. Test directions and transition screens are shortened, so total practice time is shorter than the official appointment. All passages, scene cards, and event information in the app are original practice material, not ETS questions.

## Evidence and feedback

- A TOEIC session has `mode='toeic'` and `topic_id='toeic-speaking'`; its transcript report is stored in that session's `daily_report`. Free-talk reports remain separate in the same column.
- Each saved response includes its task number in `practice_turns.timing.task_number`.
- The post-session report uses cautious task-specific practice ratings for Q3–10 (0–3) and Q11 (0–5), exact transcript evidence, strengths, next priorities, and up to three grounded corrections.
- Q1–2 pronunciation and delivery are **not rated** because only transcripts are retained. No 0–200 ETS scaled score is generated: the official score conversion cannot be reproduced from the public rubric alone.
- These are unofficial learning estimates, not ETS ratings or test results. Audio is streamed for live transcription, is not stored by this app, and must not be used to infer accent, stress, or intelligibility from text.

## Data migration

Apply `supabase/migrations/0003_toeic_speaking_mode.sql`, `0004_practice_session_mode_constraint.sql`, and `0005_session_timestamp_constraint_cleanup.sql` in order to the dedicated `tobe-a-native-speaker` Supabase project before starting TOEIC sessions. Migration 0005 renames only the verified legacy `ended_at >= started_at` check and preserves its behavior. Do not apply these migrations to the unrelated MY OWN VISION project.

## Runtime requirements

The mode reuses the app's authenticated Realtime token and `/api/turn` transcript storage, plus a new authenticated `/api/toeic-report` endpoint. Cloudflare Pages must have its existing Supabase bindings and `OPENAI_API_KEY` report/realtime configuration. The current branch can be build-checked locally; microphone, live transcription, report generation, and database roundtrip require those production bindings and an authenticated browser session.

## References

- [Korean TOEIC Speaking public test structure](https://www.toeicswt.co.kr/common/template/viewContents.php?contentsCode=72)
- [ETS TOEIC Speaking & Writing Examinee Handbook](https://www.me.ets.org/pdfs/toeic/toeic-speaking-writing-examinee-handbook.pdf)
- [Open-source timing simulator](https://github.com/SunggaP/toeic-speaking-simulator/tree/880b0b0ec704936677d3f3796dea24666425833a), reviewed at immutable MIT revision `880b0b0ec704936677d3f3796dea24666425833a`; referenced for task/timer UX, not copied into this app.
