# English Speaking Studio

영어 프리토킹, TOEIC Speaking 형식 연습, 로컬 섀도잉을 제공하는 독립 웹앱입니다. 저장소 이름은 `tobe_a_native_speaker`입니다. 기존 MY OWN VISION 코드와 `jaehyeokheo.com` 루트 사이트는 변경하지 않습니다.

## 사이트

**[English Speaking Studio 열기](https://speak.jaehyeokheo.com)** · [Cloudflare Pages 주소](https://tobe-a-native-speaker.pages.dev)

페이지는 로그인 없이 접속할 수 있습니다. 프리토킹에서 로그인·실시간 음성·대화 저장·리포트를 쓰려면 Supabase와 Gemini/OpenAI 서버 설정이 필요합니다. 사이트가 열리는 것과 음성 기능이 연결된 것은 별개입니다. 이 저장소의 섀도잉 코스와 개인 미디어·자막 연습은 브라우저에서 사용할 수 있습니다.

## 사용자 흐름

1. 이메일 링크로 로그인합니다. 수준과 관심 목표에 맞는 오늘의 주제를 제안하며, 사용자가 한국어나 영어로 원하는 상황을 적으면 수준별 주제 중 가장 가까운 항목을 추천합니다. 목록에서 직접 고를 수도 있습니다.
2. 마이크를 켜고 30분 동안 자연스럽게 대화합니다. 시험 파트와 대화 중 채점은 없습니다. 타이머가 끝나면 자동 종료되며 수동 종료도 가능합니다.
3. 완료된 대화의 전사와 발화 시간을 바탕으로 **OPIc 유사 잠정 등급**을 표시합니다. 충분한 발화 근거가 없으면 등급을 보류합니다. 이는 공식 OPIc 성적이 아니며 발음과 음성 유창성은 아직 평가하지 않습니다.
4. 같은 리포트에서 **오늘의 문장 1개, 영단어 5개, 실제 발화에 근거한 고칠 문장 3개**를 보여줍니다. 리포트는 전용 DB에 저장합니다.

[등급 추정 방식과 한계](docs/OPIC-LIKE-ASSESSMENT.md) · [남은 작업](docs/GAP-ANALYSIS.md)

로그인 없이 화면을 보는 미리보기와 실제 대화는 다릅니다. 현재 대화 전사·리포트를 DB에 저장하려면 이메일 링크 로그인이 필요합니다. 이메일 없는 체험은 Supabase 익명 인증과 계정 연결·복구 흐름을 구현한 뒤 제공할 예정입니다. 현재 적용 범위와 개발 우선순위는 [에이전트 페르소나·체크리스트](docs/AGENT-PERSONA.md)에 기록합니다.

### TOEIC Speaking 모드

좌측 메뉴에서 별도로 진입합니다. 공개 시험의 11개 문항 형식과 준비·응답 시간을 따라 독자적인 연습 질문을 풀고, 종료 후 답변 전사에 근거한 문항별 피드백을 받습니다. 공개된 ETS 루브릭을 참고하지만 공식 환산 점수는 만들지 않습니다. 녹음 보존·발음 분석이 없으므로 Q1–2 발음·억양 점수는 평가하지 않습니다. [흐름·평가 기준과 제한](docs/TOEIC-SPEAKING.md)
### 로컬 섀도잉

좌측 메뉴의 **섀도잉**에서 A1–B2 각 수준의 3단계(듣고 익히기·바로 따라 말하기·뜻으로 떠올리기), 총 24개 레슨을 연습할 수 있습니다. 단계별 문장을 듣고 자기 목소리를 녹음해 원문과 비교할 수 있습니다. 직접 가진 오디오·동영상과 SRT/VTT 자막도 문장별로 이동·반복·녹음할 수 있습니다. 파일과 녹음은 브라우저 안에서만 처리하며 서버 전송·자동 발음 점수는 없습니다. [입력 형식과 제한](docs/SHADOWING.md)

## 구현 상태

- React 화면, 주제 추천, 30분 카운트다운, Gemini Live WebRTC 연결 코드, 종료 리포트 화면과 검증 로직이 있습니다.
- Cloudflare Pages Functions는 사용자 인증을 확인한 후 대화 발화를 저장하고, 종료 시 한 번만 구조화된 리포트를 생성합니다. 원본 음성 파일은 앱 DB에 저장하지 않습니다.
- Supabase 프로젝트 `tobe-a-native-speaker`를 `jhheo51-프로젝트` 무료 조직에 생성했습니다. 프로젝트 참조는 `xadsejskaxmuonvoxzwn`입니다. 네 개 테이블과 사용자별 RLS 정책을 적용하고 DB에서 RLS 활성화와 정책 개수를 확인했습니다.
- 페이지는 `https://speak.jaehyeokheo.com`과 `https://tobe-a-native-speaker.pages.dev`에서 열립니다. 공개 접속은 가능하지만, Cloudflare Pages 서버 secret이 설정되지 않은 상태에서는 프리토킹의 실시간 음성·저장·리포트 API가 동작하지 않습니다. 실제 마이크→음성 응답→전사→DB→리포트 왕복과 로그인 링크는 아직 운영 인수 검증을 마치지 않았습니다.
- 실시간 음성 대화는 Gemini Live 1 WebRTC와 서버 발급 세션 한정 임시 토큰을 사용합니다. Gemini API 무료/유료 한도와 요금은 계정·모델 정책을 따르며, 30분 세션의 무료 이용을 보장하지 않습니다. 세션 종료 리포트 생성은 별도 OpenAI Responses API를 사용합니다.

## 구조

```text
Browser (React + WebRTC) ──▶ Gemini Live 1 (임시 토큰)
            │
            ├──▶ Pages Functions ──▶ OpenAI Responses (종료 리포트 1회)
            │       │
            └───────┴─────────────▶ Supabase Auth + Postgres/RLS
```

배포는 별도 Cloudflare Pages 프로젝트 `tobe-a-native-speaker`에서 이루어지며, `speak.jaehyeokheo.com`은 기존 루트 사이트와 분리된 앱 도메인입니다. 프로젝트의 연결 브랜치에 변경이 반영되면 Cloudflare Pages가 빌드·배포합니다.

## 로컬 실행 및 배포 설정

Node.js 20.19+ 또는 22.12+에서 `npm ci`, `npm test`, `npm run build`, `npm run preview`를 실행합니다. `.env.example`의 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`는 브라우저용입니다. Pages 서버에는 `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, 실시간 음성용 `GEMINI_API_KEY`, 종료 리포트용 `OPENAI_API_KEY`가 필요합니다. 로컬에서 음성 API까지 쓰려면 서버 값을 `.dev.vars`에 두고 `npm run dev:full`로 실행합니다. 이 명령은 `127.0.0.1:4173`에 빌드 산출물과 Pages 함수 핸들러를 연결하는 Node 서버를 실행합니다. `npm run preview`는 화면 확인만 하는 정적 미리보기입니다. `.dev.vars`는 Git에 올리지 않습니다. 새 전용 Supabase 프로젝트에는 모든 migration 파일을 순서대로 적용합니다. 기존 Supabase 프로젝트에는 첫 두 migration을 이미 적용했고, TOEIC 세션 운영에는 `0003`, `0004`, `0005` migration을 순서대로 적용해야 합니다. `0005`는 알려진 종료 시간 검사만 명시적으로 이름 붙여 정리합니다. Pages 빌드 명령은 `npm run build`, 출력은 `dist`입니다.

## 검증할 항목

실계정 로그인, DB의 사용자 간 격리, 마이크·스피커 왕복, 30분 세션 자동 종료, 전사 누락과 리포트 근거, 모바일 연결, 공급자 비용·한도, 데이터 보존·삭제, 별도 서브도메인 격리를 확인해야 합니다. 코드와 모의 테스트만으로 운영 준비가 끝났다고 판단하지 않습니다.
