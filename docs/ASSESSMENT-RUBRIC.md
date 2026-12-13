# IELTS Speaking 기준을 따르는 모의평가 설계

상태: **설계 및 점수 계산 검증 단계**. 실제 음성 채점기와 모의시험 UI는 아직 없다. 현재 작동하는 전사 기반 문법·어휘·응답 연결성 1–5점은 프리토킹 학습 피드백이며 IELTS 점수가 아니다.

## 공식 기준

IELTS Speaking은 공인 시험관이 11–14분 동안 3파트의 전체 말하기를 평가한다. 네 영역은 각각 25%다.

| 영역 | 가중치 | 확인할 근거 |
| --- | ---: | --- |
| Fluency and Coherence (유창성·응집성) | 25% | 발화의 연속성, 주저·반복·자기 수정, 생각의 전개와 연결. 실제 음성이 필요하다. |
| Lexical Resource (어휘 자원) | 25% | 어휘의 폭·정확성, 바꿔 말하기와 상황에 맞는 선택. 전사와 맥락을 대조한다. |
| Grammatical Range and Accuracy (문법 범위·정확성) | 25% | 문장 구조의 다양성과 정확성, 오류가 전달에 미치는 영향. |
| Pronunciation (발음) | 25% | 이해 가능성, 강세·리듬·억양·연결 발화. 실제 음성이 필요하다. 원어민 억양의 모방을 별도 목표로 삼지 않는다. |

각 영역은 [공개 밴드 기술표](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf)에 비추어 1–9 정수 밴드로 판단한다. 공식 점수 0은 시험에 응시하지 않은 경우이므로 완료된 모의시험의 영역 점수로 입력하지 않는다. 네 점수의 산술평균을 구하고, [IELTS가 발행한 연구 보고서](https://ielts.org/cdn/Research/investigation-into-double-marking-methods-nakatsuhara-et-al-2017.pdf#page=21)에 명시된 Speaking의 0.25·0.75 내림 관행에 따라 0.5 단위로 내린 값을 **모의 추정 밴드**로 표시한다. 이는 Listening·Reading·Writing·Speaking 네 섹션을 합치는 *overall test* 점수의 반올림 규칙과 다르다.

## 모의시험 조건

- Part 1: 익숙한 주제의 문답 4–5분.
- Part 2: 과제 카드, 준비 1분, 개인 발화 최대 2분을 포함한 3–4분.
- Part 3: Part 2와 연결된 추상적인 논의 4–5분.
- 전체 11–14분의 3파트가 끝나고, 네 영역마다 해당 음성 또는 음성·전사 근거가 있는 경우에만 모의 밴드를 계산한다. 실제 제품에서는 음성 구간 참조의 유효성·전사 신뢰도·잡음을 추가 검증해야 한다. 현재 순수 계산 함수의 `evidence` 문자열 검사는 형식 검증일 뿐 음성 자체를 검증하지 않는다.
- 자료가 부족하면 `근거 부족`을 반환한다. 프리토킹은 시간과 주제가 자유로운 별도 학습 모드이며 IELTS 모의 밴드로 환산하지 않는다.

## 피드백과 신뢰도

모의평가 결과에는 영역별 밴드, 발화·음성 구간, 해당 밴드를 택한 이유, 더 나은 표현, 다음 연습 과제를 붙인다. 잡음이나 전사 오류 때문에 판단이 불안정한 영역은 밴드를 보류한다. 같은 과제 난도에서 여러 세션과 인간 평가자의 독립 채점 자료를 모아 일치도·편향을 검증하기 전에는 정식 IELTS 점수 또는 공인 수준이라고 주장하지 않는다. 녹음 보존은 별도 동의와 보존·삭제 정책을 선행해야 한다.

## 공식 자료

- [IELTS Speaking 시험 구성](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-speaking)
- [IELTS Speaking 평가 영역과 동등 가중치](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail)
- [IELTS Speaking 공개 밴드 기술표](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf)
