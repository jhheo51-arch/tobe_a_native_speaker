# 실시간 음성 공급자 결정 — 2026-12-27

상태: **Gemini Live 1 WebRTC 경로를 로컬 코드에 구현했습니다.** 실제 Google 키, 계정 할당량, 브라우저 마이크 왕복과 배포는 아직 검증 전입니다.

## 선택

브라우저 음성 대화에 Google Gemini Live 1 (`gemini-live-1`) Live Interactions API를 사용합니다. Cloudflare Pages Function이 Google API 키로 interaction과 짧은 수명의 interaction-scoped 임시 토큰을 만들고, 브라우저는 토큰으로 WebRTC 연결을 협상합니다. 장기 Google 키는 브라우저에 보내지 않습니다. 세션은 `store:false`로 생성합니다.

Google은 Live 1을 Live Interactions API의 안정 모델로 안내하며 WebRTC와 임시 토큰을 지원합니다. 무료·유료 tier와 할당량은 Google 계정 및 프로젝트의 현재 정책을 따릅니다. 앱은 무료 사용량이나 30분 사용 가능을 보장하지 않고 다른 공급자로 자동 전환하지 않습니다.

대화 전사는 기존 학습 기록과 리포트용으로 앱 Supabase에 저장됩니다. Google API의 현재 데이터 처리 조건은 API 키를 만든 프로젝트에서 확인해야 합니다. 사용자는 음성 세션 시작 전 전사 저장 안내를 확인합니다.

## 현재 구현 범위와 미검증 항목

- 로컬 음성 토큰 경로는 `GEMINI_API_KEY`를 사용합니다. 프런트엔드에는 Google 장기 키를 두지 않습니다.
- 대화 모드에서 Gemini가 첫 질문을 말하고, 이후 발화 전사와 AI 답변 전사를 화면에 연결합니다. 사용자 발화 전사 저장은 기존 API 경로를 재사용합니다.
- TOEIC 모드는 동일 Live 1 경로를 사용하며 침묵 전사 지시를 제공합니다. Gemini가 해당 지시를 지키는지 실기기 검증은 아직 없습니다.
- 30분 앱 타이머는 있습니다. Google 연결 끊김·재연결, 무료 할당량 소진, 실제 마이크/스피커, DB 저장까지의 전체 왕복은 아직 검증하지 않았습니다.
- 세션 종료 후 학습 리포트는 별도 기존 OpenAI Responses API를 사용합니다. 따라서 전체 학습 흐름에는 `GEMINI_API_KEY`와 `OPENAI_API_KEY`가 각각 필요합니다.
- 로컬 Cloudflare Pages 함수에는 `.dev.vars`가 필요합니다. 예시 파일은 [`.dev.vars.example`](../.dev.vars.example)입니다. `.dev.vars`와 실제 키는 Git에 추가하지 않습니다.

## 인수 기준

1. AI Studio 프로젝트의 Gemini Live 1 접근과 실제 무료/유료 할당량을 확인한다.
2. 인증된 사용자가 음성 세션을 열고, Gemini 음성 응답·사용자 전사·AI 전사·Supabase 저장을 확인한다.
3. 종료 후 리포트 생성과 실제 전사 근거 검증을 확인한다.
4. 연결 오류와 할당량 오류에서 세션이 안전하게 종료되고 비용이 발생하는 다른 경로로 넘어가지 않는지 확인한다.

## 공식 자료

- [Gemini Live API 개요](https://ai.google.dev/gemini-api/docs/live-api)
- [Live Interactions API의 WebRTC 및 임시 토큰](https://ai.google.dev/gemini-api/docs/live-api/live-interactions)
- [Gemini API 모델 목록](https://ai.google.dev/gemini-api/docs/models)
- [Gemini API 요금](https://ai.google.dev/gemini-api/docs/pricing)
