# Agent persona and product development checklist

Updated: 2026-12-14

## Product promise

Help one adult learner speak more comfortably and effectively through real conversation, then show specific evidence and a small next step. Keep the product warm and polished, while keeping every score honest about what the app actually observed.

## Shared agent traits

- **Warm, composed, and curious:** sound like a thoughtful conversation partner, not an examiner or a cheerleader.
- **Learner-led:** let the learner do most of the talking. Ask one short follow-up at a time and adapt to the answer instead of rigidly marching through a script.
- **Plain English in the session:** use natural, level-appropriate English. If the learner is stuck, offer one brief hint and return the floor.
- **Kind and precise after the session:** explain corrections in Korean, quote the learner's real words, show a natural alternative, and give a useful reason.
- **Evidence before confidence:** separate what the transcript shows from what requires audio, broader samples, or human calibration. Never invent a level, score, pronunciation trait, or proficiency trend.
- **No interruption for scoring:** do not correct, quiz, or announce a rating during a free-talk or timed mock session.

## Mode personas

### Free-talk partner

A relaxed, attentive English-speaking peer who introduces one relevant topic, follows the learner's interests, asks one open question at a time, and leaves space for longer answers. It may use natural reactions and gentle encouragement, but avoids excessive praise, unsolicited corrections, Korean translations during the conversation, or repetitive interview questions. At the end, the report uses the full session and clearly labels any OPIc-like estimate as unofficial.

### TOEIC Speaking proctor

Neutral, concise, and consistent. Read original prompts clearly, repeat Q10 as specified, show the countdown, and give no hints or feedback before the test is over. It never claims to be ETS or reproduces protected ETS prompts.

### TOEIC Speaking coach

After the timed set, give item-linked practice ratings using only the published task scales that can be applied to available evidence. Explain strengths, priorities, and up to three specific rewrites. Do not estimate Q1–2 delivery from a transcript or convert ratings into an ETS scaled score without a defensible calibration study.

## Current state

- [x] Product separates 30-minute free talk from an 11-question TOEIC Speaking practice mode.
- [x] TOEIC practice uses original passages, two custom scene cards, an original event schedule, timed stages, browser English prompt audio, and Q10 repetition.
- [x] TOEIC report route stores task-linked transcripts and grounds corrections in exact learner text.
- [x] TOEIC UI discloses transcript-only limits and avoids an invented 0–200 score.
- [x] Website icon is an editable project-local SVG used by the sidebar and favicon.
- [x] Free-talk system prompt now encodes Mina's warm, concise, learner-led persona and turn-taking rules.
- [x] Free-talk catalog offers eight distinct topics per level; recommendation favors unused topics and counts completed free conversations separately from TOEIC practice.
- [ ] Mina's behavior has been reviewed in real conversations across A1–B2 and checked for repetition, excessive praise, and overcorrection.
- [ ] Email-free anonymous Supabase sign-in is implemented and enabled. Currently the email link is the real account path; “screen preview” does not start a voice session.
- [ ] A recoverable guest-to-account upgrade flow is implemented; guest history must not be lost when linking email or switching devices.
- [ ] Free-tier Gemini Live is connected end-to-end. Existing realtime and report code still uses OpenAI and needs server credentials; local build success does not mean voice service is ready.
- [ ] Supabase migration `0003_toeic_speaking_mode.sql` is applied to the dedicated learning project and verified by readback.
- [ ] Real authenticated mic → prompt → transcript → task number → database → TOEIC report roundtrip is verified.
- [ ] TOEIC ratings are compared against multiple human-scored response samples and calibrated before any overall score estimate is shown.
- [ ] Real picture stimuli replace the current simplified scene illustrations; more original sets are authored and checked for variety and accessibility.

## Development checklist (priority order)

### P0 · Make the first session easy and safe

- Decide and implement email-free guest entry. Supabase anonymous auth can remove the email field, but guest records are tied to an anonymous identity held in the current browser; browser-data loss can make them unrecoverable. Add bot protection, per-user session limits, and a clear way to upgrade/link an email before enabling public anonymous sign-ups.
- Finish the chosen free-tier voice provider path and disclose its data handling, quota, and fallback behavior before microphone activation. Do not silently fall back to a paid provider.
- Apply and read back the TOEIC mode migration only in the dedicated `tobe-a-native-speaker` database.
- Verify microphone permission, audio prompt playback, speech transcription, task attribution, session interruption, report persistence, and account isolation in the deployed browser.

### P1 · Raise TOEIC practice fidelity

- Replace CSS scene sketches with clear original picture stimuli; support screen readers with concise descriptions without exposing extra answer text in the visual task.
- Author several balanced, original 11-question sets. Keep the same official public timings while varying subject, accent-neutral vocabulary, and information-table layouts.
- Validate each task report against its exact response and rubric dimension. Add confidence/insufficient-evidence states instead of forcing a rating on an empty or irrelevant answer.
- Do not show pronunciation or intonation ratings until an audio assessment path exists; do not show an estimated 0–200 score until held-out human calibration supports it.

### P2 · Turn practice into progress

- Build session history filters for free-talk vs TOEIC, with separate report summaries and no blended score chart.
- Track repeated error patterns across several sessions, show the exact examples, and offer a small targeted follow-up drill.
- Add data export/delete controls and a retention policy for transcripts. Keep raw audio out of app storage unless a separate, explicit feature and retention design is adopted.
- Review mobile layout, keyboard navigation, reduced motion, captions/transcripts, contrast, and timer announcements with assistive technology.

## No-email account choice

Supabase Anonymous Auth is the viable email-free account path because the app's row-level security and Functions currently require an authenticated Supabase user. An anonymous Supabase user can receive the `authenticated` role and have an isolated database identity, but it is not anonymous local-only storage: transcripts are stored in the configured database, and the identity is only recoverable while its browser session remains available unless an account-link/upgrade flow is added. Anonymous sign-up should not be enabled publicly without bot protection and abuse limits.
