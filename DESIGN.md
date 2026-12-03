---
version: 1.0
name: Proof of AI — 따뜻한 교무수첩
description: "잡지처럼 여백이 넉넉한 흑백 화면 위에, 선생님의 형광펜과 색연필이 조금 얹힌 학습 리포트."
colors:
  ink: "#111111"        # 제목, 주요 숫자, 주 버튼
  paper: "#FAFAF7"      # 배경 (따뜻한 종이색)
  white: "#FFFFFF"      # 카드
  stone: "#D8D3C7"      # 구분선, 얇은 테두리
  stone-soft: "#EFEBE3" # 옅은 면, hover
  muted: "#6F6B63"      # 보조 설명, 캡션 (원안 #77736B를 대비 AA에 맞게 살짝 진하게)
  ink-2: "#3A3833"      # 본문 보조
  marker: "#F6E7A8"     # 형광펜 강조 (한 화면에 한두 군데만)
  pencil: "#A0461F"     # 색연필 — 주의가 필요한 값, 의존도 높음
  pencil-soft: "#F6E6DC"
  sage: "#4F6B4A"       # 칭찬 — 의존도 낮음, 점수 상승
  sage-soft: "#E7ECDF"
typography:
  display: { fontFamily: Pretendard, fontSize: 3.5rem, fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.04em" }  # 모바일 2.25rem
  title:   { fontFamily: Pretendard, fontSize: 1.5rem, fontWeight: 700, lineHeight: 1.35, letterSpacing: "-0.025em" }
  body:    { fontFamily: Pretendard, fontSize: 1rem,   fontWeight: 500, lineHeight: 1.6 }
  caption: { fontFamily: Pretendard, fontSize: 0.875rem, fontWeight: 500, color: muted }
  number:  { fontVariantNumeric: tabular-nums, fontWeight: 800, letterSpacing: "-0.03em" }
rounded: { sm: 8px, md: 16px, lg: 28px }
spacing: { sm: 8px, md: 16px, lg: 28px, section: 56px }
components:
  button-primary: { backgroundColor: ink, textColor: white, rounded: lg, padding: 14px 28px }
  button-outline: { border: "1px solid ink", backgroundColor: transparent, rounded: lg }
  card:           { backgroundColor: white, border: "1px solid stone", rounded: md, padding: 24px }
---

## 한 줄 요약
학생 리포트는 **성적표가 아니라 선생님이 써 준 한 장의 코멘트**처럼 보여야 해요.
흑백과 여백으로 차분하게 정리하고, 정말 칭찬하고 싶은 곳에만 형광펜을 긋습니다.

## 원칙
1. **숫자 하나에 카드 하나.** 카드 맨 위에 작은 회색 라벨, 가운데 큰 숫자, 아래에 회색 설명 한 줄. 한 카드에 숫자를 둘 넣지 않아요.
2. **강조는 형광펜으로.** 파란 하이라이트나 그라데이션 대신 `marker` 색을 글자 아래쪽 40%에만 깔아요. 한 화면에 한두 군데만.
3. **색은 뜻이 있을 때만.** 기본은 흑백. 칭찬(상승·의존도 낮음)은 `sage`, 주의(하락·의존도 높음)는 `pencil`. 차트 선도 검정 하나만 써요.
4. **그림자 없이 선으로.** 카드는 1px `stone` 테두리로 구분하고, 섹션 사이는 56px 여백과 얇은 선으로 나눠요.
5. **주 버튼은 한 화면에 하나.** 검정 알약 버튼을 화면 아래에 고정하고, 나머지 행동은 얇은 테두리 버튼이나 밑줄 링크로 낮춰요.
6. **말투는 다정하고 짧게.** "~했어요", "~해 볼까요?". 평가가 아니라 피드백으로 들리게 써요. 느낌표와 이모지는 쓰지 않아요.

## 화면에 맞춘 컴포넌트
| 컴포넌트 | 쓰임 | 규칙 |
|---|---|---|
| **EditorialHead** | 각 화면 첫 영역 | 큰 제목(display)과 한두 줄 설명. 제목 옆이나 아래 여백에 작은 캡션(날짜, 반)을 둬요. 이미지 없이 글로만 표지를 만들어요. |
| **ScoreCard** | 핵심 지표 (참여 학생, 반 평균, 평균 성장…) | 숫자 하나. 라벨은 caption, 숫자는 40px/800, 설명은 caption. |
| **ScoreRow** | 기준별 점수, 비교 값 | 항목명은 왼쪽, 숫자는 오른쪽 끝에 고정폭(tabular-nums)으로 둬서 자릿수가 달라도 세로줄이 맞아요. |
| **NoteCard** | 잘한 점 · 다음에 해 볼 점 | 선생님 메모처럼 `paper` 바탕에 얇은 선. 항목 앞에 번호(01, 02)를 붙여요. |
| **Quote** | 근거가 된 학생 발화 | 왼쪽 2px 검정 선, 본문보다 한 단계 작은 글씨. |
| **StatusBadge** | AI 의존도, 비밀번호 상태 | 알약 모양(radius 28), 옅은 면색에 같은 계열의 진한 글씨. |
| **BottomCTA** | 화면의 다음 행동 하나 | 화면 아래 고정, 검정, 최대 폭은 본문과 같게. 모바일에서는 양옆 16px 여백. |
| **SidePanel** | 학생 한 명 상세 (교사) | 오른쪽에서 열리는 480px 패널, 모바일에서는 전체 화면. Esc와 닫기 버튼으로 닫혀요. |
| **PeriodFilter** | 차트 기간 (전체·3개월·1개월·2주) | 밑줄 탭. 선택된 탭만 검정 2px 밑줄. |

## 레이아웃
- 모바일 우선. 본문 최대 폭은 학생 화면 720px, 교사 화면 1120px.
- 세로 리듬: 요소 사이 8, 묶음 사이 16, 카드 안쪽 24~28, 섹션 사이 56.
- 한글 줄바꿈은 `word-break: keep-all`.

## 접근성
- 본문 대비: ink/paper 18:1, muted/paper 5.1:1 (AA 통과).
- 모든 버튼과 링크에 2px 검정 포커스 링(`outline-offset: 2px`).
- 색만으로 뜻을 전하지 않아요. 상승·하락에는 ▲▼ 기호와 글자를 함께 써요.
- 표는 `<table>`/`<th scope>`, 패널은 `role="dialog"` + `aria-modal`.

## 하지 않는 것
- 다른 서비스의 로고, 일러스트, 슬로건, 화면을 그대로 가져오지 않아요.
- 그라데이션, 유리 효과(blur), 네온 색, 과한 그림자, 장식용 아이콘을 쓰지 않아요.
