# 제1장 화면 연동 · ③

feature/story-renewal 전용. ①의 [바람결 퀘스트](WINDHAVEN-QUESTS.md), [생명의 샘](SPRINGS.md), [상점 권한](WINDHAVEN-SHOPS.md)을 사용한다.

## ① 진행 제어에서 호출하는 방법

게임의 공통 스크립트 및 현재 맵 로딩이 끝난 뒤 호출한다. 최초 방문·챕터 시작·완료 조건과 저장, 일시정지, 카메라 및 입력 잠금은 기존 진행 제어에서 맡는다. ③은 연출만 담당한다. 화면이 필요한 시점에 아래 호출 중 하나를 선택한다.

```js
const ui = await window.LeafChapterReady;
if (ui) {
  const result = await ui.region(); // 바람결 마을 5초
}
```

| 시점 | 호출 | 기본 시간 |
| --- | --- | --- |
| 제1장 시작 | await ui.chapter() | 5초 |
| 바람결 최초 진입 | await ui.region() | 5초 |
| 제1장 완료 | await ui.chapter({end:true}) | 7초 |
| 다른 지역 | await ui.region(title, subtitle) | 5초 |
| 다른 장 | await ui.chapter({number:2, title, ending, end}) | 시작 5초, 완료 7초 |

완료 문구의 줄바꿈은 문자열의 \n을 사용한다. 반환값은 complete, cancelled, replaced 중 하나다. 다른 연출을 시작하면 기존 호출은 replaced로 종료한다. 건너뛰기는 ui.stop()으로 처리한다. 캐릭터·맵 변경 시 중단한다. 기존 연출과 겹치지 않게 각 호출을 기다리고, UI가 없을 때도 진행 제어를 풀어야 한다. UI 종료 자체로 보상 지급이나 방문 처리를 하지 않는다.

- 일반 게임의 지역·챕터 자동 재생은 ①이 위 호출을 넣는 시점부터 동작한다. 기본 호출은 현재 화면 위에 그리며 자체적으로 키 입력을 막지 않는다.
- F8의 1장 UI 행에서 실제 진행과 무관하게 일곱 장면을 재생한다. 클릭 또는 Esc로 닫는다. 개발 도구 자체의 일시정지는 그대로 유지한다.

## 중복 방지와 호환

- 인벤토리 퀘스트 탭은 LeafQuestItems.snapshot()에서 수량이 양수인 5종을 표시한다. 이름과 수량은 API에서, 관련 제목은 LeafWindhaven.list() 및 기존 ash에서 가져온다. 별도 지급, 저장, 판매, 버리기, 강화, 사용, 장착 동작은 없다. 기존 검은 잎은 ①의 호환 조회를 사용한다.
- 퀘스트 목록의 objectives[].itemId로 해당 아이콘을 조회한다. ①이 신규 24개 경로를 전환할 때 LeafQuestLog.snapshot() 쪽에서 단일 목록과 추적 상태를 제공한다. ③은 진행, 수락 및 보고를 호출하지 않는다.
- 샘은 leaf:spring과 같은 호출에서 발생하는 기존 toast를 꾸민다. 별도 알림이나 사운드를 추가하지 않는다. ①에서 기존 msg를 생략하거나 별도 UI 함수를 중복 호출할 필요가 없다. 메시지 문구나 호출 순서를 바꿀 경우 ③과 맞춘다. 일치하지 않으면 기본 메시지를 유지한다.
- ②의 실제 바람결 마을 shops 등록 후 현장에서 대화, 상호작용 범위와 출구를 확인한다. 강제로 맵을 등록하지 않는다.

## 재현

원본은 art-source/story/gear/quest/chapter-one.png, 실행 아이콘은 dist/gear/quest 아래 112×112 WebP 6개다. 원본 대조는 node prototypes/windhaven-ui/icons.cjs --check 로 수행한다. 승인 시안은 prototypes/windhaven-ui에 별도로 보존한다.

[검사 방법](QUEST-UI.md)에 따라 gear-tools/check-journal.cjs를 실행한다. 독립 브라우저의 임시 데이터로 빈 탭, 검은 잎 호환, 5종, 수량 불변, 4개 해상도, F8, 연출 완료·교체·취소, 샘 알림 및 실제 귀환을 검증한다.
