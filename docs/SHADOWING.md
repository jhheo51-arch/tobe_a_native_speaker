# 로컬 섀도잉

## 사용 방법

1. 왼쪽 메뉴에서 **섀도잉**을 엽니다.
2. 본인이 가진 오디오 또는 동영상 파일을 선택합니다.
3. 같은 자료에 맞는 `.srt` 또는 `.vtt` 자막을 선택합니다.
4. 문장 목록을 선택해 해당 위치부터 듣거나 현재 문장 재생을 누릅니다. 자막 문장 종료 시 멈추는 옵션은 기본으로 켜져 있습니다. 현재 자막 문장도 녹음해 비교할 수 있습니다.
5. 단계별 레슨에서 A1–B2 수준을 고르고 **듣고 익히기 → 바로 따라 말하기 → 뜻으로 떠올리기** 순서의 세 단계를 선택합니다. 첫 단계는 느린 음성으로 문장을 익히고, 둘째는 원문을 들으며 따라 말한 뒤 녹음과 비교합니다. 셋째는 영어 문장을 가린 채 한국어 뜻으로 먼저 말하고, 영어를 열어 확인합니다. 단계마다 자체 제작 레슨 두 개, 레슨마다 영어 문장 네 개가 있습니다.
6. 원문을 듣고 **따라 말하기 녹음**을 눌러 자기 목소리를 녹음합니다. 원문과 녹음을 각각 재생해 비교하고, 다시 녹음할 수 있습니다.

## 개인정보와 범위

- 미디어는 브라우저의 object URL로 열고 자막 텍스트와 단계별 레슨 녹음은 브라우저 메모리에서 처리합니다. 이 기능은 파일이나 녹음을 서버·외부 AI 서비스로 보내지 않습니다.
- 녹음은 섀도잉 화면에서 나가면 사라집니다. 기록·자동 발음 점수·음소 분석은 제공하지 않습니다.
- 사용자에게 파일 사용 권리가 있는지 확인해야 합니다. 저장소에는 샘플 영상이나 자막을 넣지 않습니다.
- 단계별 코스는 A1, A2, B1, B2 각각 3단계·6레슨으로 구성됩니다. CEFR 버튼은 공식 시험 판정이 아니라 연습 난이도 선택입니다.
- 지원 자막은 SubRip (`.srt`)과 WebVTT (`.vtt`)의 표준 타임코드입니다. 잘못된 구간과 빈 캡션은 건너뜁니다.

## 참고한 제품 패턴

- [TideSparrow/shadowing-english](https://github.com/TideSparrow/shadowing-english): 로컬 영상·자막과 문장 반복 흐름을 확인했습니다. 저장소는 MIT를 표시합니다. 기능 방향만 참고했습니다.
- [alisolphp/EchoTalk](https://github.com/alisolphp/EchoTalk): 브라우저 안의 문장 녹음·반복·복습 흐름을 참고했습니다. 저장소는 MIT를 표시합니다. 코드는 복사하지 않았습니다.
- [b0yblake/shadowinge](https://github.com/b0yblake/shadowinge): Vosk 단어 신뢰도 기반 점수 설명을 확인했습니다. ASR 신뢰도는 실제 발음 정확도와 같지 않으므로 이 앱에는 점수 기능을 가져오지 않았습니다.
- [AriyanD/SpeakCoach](https://github.com/AriyanD/SpeakCoach): 저장소에 라이선스 파일이 없어 코드·자산을 사용하지 않았습니다.
- [Yurikada/ai-english-conversation-tutor](https://github.com/Yurikada/ai-english-conversation-tutor), [sunpcm/EchoTalk](https://github.com/sunpcm/EchoTalk), [CipherCraze/SpeakGenie-AI-Tutor](https://github.com/CipherCraze/SpeakGenie-AI-Tutor): 음성 대화·피드백 방향을 확인했습니다. 현재 Gemini 실시간 회화와 대화 후 근거 기반 리포트가 있어 이번 섀도잉 변경에서 코드나 서비스를 가져오지 않았습니다.

이 구현은 기존 React/Vite 환경의 File API, object URL, HTML media 요소만 사용합니다. 외부 코드나 신규 의존성은 추가하지 않았습니다.
