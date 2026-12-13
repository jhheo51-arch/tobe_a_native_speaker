# To Be a Native Speaker

실시간 영어 대화를 연습하고, 실제 발화에 근거한 피드백을 기록하는 독립 웹앱입니다. 기존 MY OWN VISION 코드와 `jaehyeokheo.com` 메인 사이트를 사용하거나 변경하지 않습니다.

**새 제품 목표:** 하루 60분 무료 등급 프리토킹. 공식 가격·한도를 검토해 [Gemini 4 Live 무료 등급을 우선 후보로 선정](docs/FREE-TIER-VOICE-DECISION.md)했습니다. [IELTS Speaking 4영역·각 25%의 모의평가 기준](docs/ASSESSMENT-RUBRIC.md)을 설계하고 [현재 제품의 부족한 점](docs/GAP-ANALYSIS.md)을 점검했습니다. 음성 채점과 모의시험은 아직 코드에 연결·실측되지 않았습니다.

## 현재 구현과 검증 범위

- React 사이트: 로그인 화면, 수준·목표·주제 선택, 대화 화면, 발화 피드백, 복습 목록, 학습 기록.
- Cloudflare Pages Functions: 인증된 사용자를 위한 단기 Realtime 토큰 발급과 발화별 구조화 피드백 저장.
- 브라우저 WebRTC: 마이크 입력, 튜터 음성 응답, 발화 전사 이벤트 처리. 최대 15분 연결 제한.
- 별도 Supabase 프로젝트용 SQL: 사용자별 프로필·세션·발화·복습 데이터와 RLS.
- 자동 테스트·빌드 및 로그인 전 데스크톱·모바일 미리보기 확인. 실제 음성·인증·DB·배포는 별도 수용 시험이 필요합니다.

**아직 검증하지 않은 것:** 실제 Supabase 인증과 마이그레이션, 실제 OpenAI 음성 왕복 및 평가, Cloudflare 배포와 도메인 연결. 환경변수 미설정 시 사이트는 안전한 화면 미리보기만 제공하며 마이크/DB를 사용하지 않습니다. 실제 발음 평가와 공인 CEFR/IELTS 판정은 구현하지 않았습니다.

## 학습 흐름

1. 이메일 링크로 본인 로그인 후, 자기 선택 수준 A1–B2와 목표를 설정합니다.
2. 최근 연습과 복습 기한을 바탕으로 세 가지 수준별 과제 중 하나를 추천합니다. 사용자가 바꿀 수 있습니다.
3. 실시간 대화에서 튜터는 질문·후속 질문을 영어로 말합니다. 음성 제공자에게 마이크 음성이 전달됩니다. 원본 음성 파일은 앱 DB에 저장하지 않습니다.
4. 학습자 발화 전사가 완료되면 서버가 문법·어휘·응답 연결성의 1–5 연습 척도와 **전사 원문에서 가져온 짧은 근거**를 검사한 뒤 저장합니다. 전사가 불확실하면 신뢰도를 낮춥니다.
5. 3개 이상의 평가된 발화가 있을 때만 세션 평균을 연습용 추정치로 보여줍니다. 다음 연습 질문을 이틀 뒤 복습 목표로 저장할 수 있습니다.

전사는 오류가 있을 수 있습니다. 현재 말의 속도 계산도 충분한 길이의 발화에서만 가능한 참고값이며, 유창성·발음 평가는 아닙니다. 억양과 발음은 음성의 별도 근거와 평가 검증이 준비된 후에만 도입합니다.

## 구조

```text
Browser (React + WebRTC) ──▶ OpenAI Realtime (단기 토큰)
            │
            ├──▶ Cloudflare Pages Functions ──▶ OpenAI Responses (근거 기반 평가)
            │                │
            └────────────────┴───────────────▶ Supabase Auth + Postgres/RLS
```

계획 도메인은 `speak.jaehyeokheo.com`입니다. Cloudflare Pages 프로젝트와 DNS에서 **이 서브도메인만** 연결하면 기존 루트 사이트를 건드릴 필요가 없습니다. 배포 전 `jaehyeokheo.com` 및 `www`의 현재 DNS/라우팅을 읽어 분리 여부를 재확인해야 합니다.

## 로컬 실행

Node.js 20.19+ 또는 22.12+에서 `npm ci`, `npm test`, `npm run build`, `npm run preview`를 실행합니다. `.env.example`의 공개 Supabase URL/anon key를 `.env`에 설정해야 실제 로그인이 열립니다. `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`는 Cloudflare Pages 서버 환경에 설정하며 Git에 넣지 않습니다. 서비스 역할 키는 서버의 평가 저장에서만 사용하고 브라우저에는 노출하지 않습니다. SQL은 **새로 만든 전용 Supabase 프로젝트**에 `supabase/migrations/0001_learning_core.sql`로 적용합니다. Cloudflare Pages 빌드 명령은 `npm run build`, 출력 디렉터리는 `dist`입니다. Pages Functions는 `functions/`에서 배포됩니다.

## 근거와 참고 프로젝트

- [CEFR Companion Volume](https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4): 말하기 상호작용 과제 설계의 참고 자료.
- [IELTS Speaking Key Assessment Criteria](https://ielts.org/cdn/ielts-guides/ielts-speaking-key-assessment-criteria.pdf): 문법·어휘·유창성·발음이라는 평가 차원을 참고하되, 이 앱은 전사만으로 유창성·발음을 점수화하지 않습니다.
- [OpenAI Realtime WebRTC](https://developers.openai.com/api/docs/guides/voice-webrtc), [Realtime conversations](https://developers.openai.com/api/docs/guides/realtime-conversations), [Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs): 연결과 JSON 출력 방식.
- [AyaSareej/Realtime-English-Tutor](https://github.com/AyaSareej/Realtime-English-Tutor), [mauroturner/local-ai-english-tutor](https://github.com/mauroturner/local-ai-english-tutor), [JuhongPark/mcp-server-pronunciation](https://github.com/JuhongPark/mcp-server-pronunciation): 학습 모드·대화 후 피드백·발음 훈련 아이디어를 검토했습니다. 코드를 가져오거나 설치 스크립트를 실행하지 않았습니다.

## 다음 수용 기준

전용 DB의 실제 RLS 격리 시험, 로그인 링크 수신, 마이크→튜터 음성→전사→근거 검증→DB 저장의 한 세션, 세션 종료와 15분 제한, 모바일 브라우저, 비용 한도와 보존·삭제 정책을 실제 계정에서 확인한 뒤 운영 배포를 판단합니다. 현재 UI와 자동 테스트만으로 이 항목을 통과했다고 간주하지 않습니다.
