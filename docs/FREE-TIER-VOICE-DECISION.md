# 무료 등급 음성 모델 결정 — 2026-12-13

상태: **설계 결정, 구현 전**. 현재 앱의 실행 경로는 OpenAI Realtime이며 Gemini 연결을 끝냈다는 뜻이 아니다.

## 목표와 선택

하루 약 60분, 월 약 30시간의 영어 프리토킹을 별도 사이트에서 제공한다. 무료 API 등급에서 자연스러운 양방향 음성, 사용자 끼어들기, 전사, 대화 후 근거 기반 피드백을 우선한다.

**우선 후보: `gemini-4-live` (무료 등급).** Google의 공식 가격표는 Live 음성 입력·출력을 무료로 표시하고, 무료 등급 Live 한도를 65,000 TPM, 별도 RPD 미설정으로 표시한다. 이 수치는 무제한 사용 보장이 아니다. 프로젝트의 실제 자격·할당량, 지역, 모델 제공 상태를 계정에서 확인해야 한다. 무료 등급 콘텐츠는 Google 제품 개선에 사용될 수 있다. 사용자가 이 데이터 조건을 수락하지 않으면 무료 클라우드 모델 대신 로컬 음성 스택 또는 유료 비학습 등급을 선택한다.

OpenAI `gpt-realtime-2.1-mini`는 음성 대화 비용이 낮은 유료 대안이지만, 공식 모델 문서상 Free tier가 지원되지 않는다. 따라서 무료 우선 경로의 기본값이 될 수 없다.

## 60분 세션의 기술 조건

- Gemini Live는 한 WebSocket 연결이 약 10분, 압축 없는 오디오 전용 세션이 15분으로 제한된다. `sessionResumption`, `contextWindowCompression`을 구현해야 한다.
- 브라우저는 인증된 백엔드에서 **사용 횟수와 만료가 제한된 ephemeral token**을 받고 Gemini WebSocket에 직접 연결한다. 표준 API 키는 브라우저에 보내지 않는다.
- 끼어들기, 음소거, 연결 중단, 재연결, 마이크 권한 거절, 공급자 429를 실제 브라우저에서 검증한다. 60분 동안 끊김 없이 진행된 실측 결과가 수용 조건이다.
- 복습 및 평가용 텍스트 모델 후보는 무료 등급과 구조화 출력을 지원하는 `gemini-3.1-flash-lite`다. 전사 한 턴마다 무제한 호출하지 않고 세션 종료 시 배치 평가 및 제한된 턴별 힌트로 호출량을 관리한다.
- 무료 등급 사용량은 보장된 SLA가 아니다. 계정별 실측 한도에 도달하면 대화를 정직하게 중단하거나 로컬 모드로 전환한다. 유료 등급으로 자동 승격하지 않는다.

## 검증 게이트

1. 해당 Google AI Studio 프로젝트의 무료 등급 자격과 모델 접근을 확인한다.
2. 실제 60분 음성 연결에서 재연결·문맥 보존·전사 누락률을 측정한다.
3. 일주일간 매일 60분 사용해 할당량/429와 예상 밖 과금을 확인한다.
4. 무료 등급의 데이터 사용 조건을 사이트에 명시한다.

## 공식 자료

- [Gemini 4 Live 모델 가격](https://aistudio.google.com/docs/models/gemini-4-live#pricing)
- [Gemini 4 Live rate limits](https://aistudio.google.com/docs/rate-limits#gemini-4-live)
- [Live API session management](https://aistudio.google.com/docs/live-api/session-management)
- [Live API ephemeral tokens](https://aistudio.google.com/docs/live-api/ephemeral-tokens)
- [Gemini 3.1 Flash-Lite 모델](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite)
- [OpenAI gpt-realtime-2.1-mini 모델](https://developers.openai.com/api/docs/models/gpt-realtime-2.1-mini)
