# To Be a Native Speaker

한 가지 주제로 30분 동안 영어로 프리토킹하고, 종료 후 개인 리포트를 받는 독립 웹앱입니다. 기존 MY OWN VISION 코드와 `jaehyeokheo.com` 루트 사이트는 변경하지 않습니다.

## 사용자 흐름

1. 이메일 링크로 로그인합니다. 에이전트가 수준과 관심 목표에 맞는 오늘의 주제를 제안하며, 사용자는 바꿀 수 있습니다.
2. 마이크를 켜고 30분 동안 자연스럽게 대화합니다. 시험 파트와 대화 중 채점은 없습니다. 타이머가 끝나면 자동 종료되며 수동 종료도 가능합니다.
3. 완료된 대화의 전사와 발화 시간을 바탕으로 **OPIc 유사 잠정 등급**을 표시합니다. 충분한 발화 근거가 없으면 등급을 보류합니다. 이는 공식 OPIc 성적이 아니며 발음과 음성 유창성은 아직 평가하지 않습니다.
4. 같은 리포트에서 **오늘의 문장 1개, 영단어 5개, 실제 발화에 근거한 고칠 문장 3개**를 보여줍니다. 리포트는 전용 DB에 저장합니다.

[등급 추정 방식과 한계](docs/OPIC-LIKE-ASSESSMENT.md) · [남은 작업](docs/GAP-ANALYSIS.md)

## 구현 상태

- React 화면, 주제 추천, 30분 카운트다운, OpenAI Realtime WebRTC 연결 코드, 종료 리포트 화면과 검증 로직이 있습니다.
- Cloudflare Pages Functions는 사용자 인증을 확인한 후 대화 발화를 저장하고, 종료 시 한 번만 구조화된 리포트를 생성합니다. 원본 음성 파일은 앱 DB에 저장하지 않습니다.
- Supabase 프로젝트 `tobe-a-native-speaker`를 `jhheo51-프로젝트` 무료 조직에 생성했습니다. 프로젝트 참조는 `xadsejskaxmuonvoxzwn`입니다. 네 개 테이블과 사용자별 RLS 정책을 적용하고 DB에서 RLS 활성화와 정책 개수를 확인했습니다. Cloudflare Pages에 브라우저용 Supabase URL/공개 키와 인증 리디렉션 주소를 설정했습니다.
- Cloudflare Pages의 별도 프로젝트를 `codex/opic-free-talk` 브랜치에서 빌드해 배포했습니다. `https://speak.jaehyeokheo.com`에서 사이트 화면 로딩을 확인했습니다. 기존 루트 도메인 프로젝트는 변경하지 않았습니다. **실제 이메일 로그인, 마이크→음성 응답→전사→DB→리포트 왕복은 아직 확인하지 않았습니다.** Pages에 서버용 `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`가 없어 대화 API는 아직 작동하지 않습니다.
- 현재 음성 경로는 **유료 OpenAI API** 코드입니다. [무료 등급 후보](docs/FREE-TIER-VOICE-DECISION.md)는 조사했지만 연결하지 않았으므로 30분 무료 이용을 보장하지 않습니다.

## 구조

```text
Browser (React + WebRTC) ──▶ OpenAI Realtime (단기 토큰)
            │
            ├──▶ Pages Functions ──▶ OpenAI Responses (종료 리포트 1회)
            │       │
            └───────┴─────────────▶ Supabase Auth + Postgres/RLS
```

배포 주소는 `https://speak.jaehyeokheo.com`이며 별도 Cloudflare Pages 프로젝트에서 제공합니다. `jaehyeokheo.com` 루트 사이트는 변경하지 않았습니다.

## 로컬 실행 및 배포 설정

Node.js 20.19+ 또는 22.12+에서 `npm ci`, `npm test`, `npm run build`, `npm run preview`를 실행합니다. `.env.example`의 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`는 브라우저용입니다. Pages 서버에는 `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`가 필요합니다. 비밀 값은 Git에 넣지 않습니다. 새 전용 Supabase 프로젝트에는 두 migration 파일을 순서대로 적용합니다. 현재 프로젝트에는 같은 스키마를 SQL Editor로 적용했습니다. Pages 빌드 명령은 `npm run build`, 출력은 `dist`입니다.

## 검증할 항목

실계정 로그인, DB의 사용자 간 격리, 마이크·스피커 왕복, 30분 세션 자동 종료, 전사 누락과 리포트 근거, 모바일 연결, 공급자 비용·한도, 데이터 보존·삭제, 별도 서브도메인 격리를 확인해야 합니다. 코드와 모의 테스트만으로 운영 준비가 끝났다고 판단하지 않습니다.
