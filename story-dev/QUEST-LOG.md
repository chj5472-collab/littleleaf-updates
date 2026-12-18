# 퀘스트 목록 및 HUD 연결 규격

## ③ 인터페이스

개발판에서 story.js 다음에 events/quest-log.js를 로드한다. 화면을 열 때와 진행 상태가 바뀌었을 때 새로 조회한다. 매 프레임 전체 목록을 만들지 않는다.

```js
const log = window.LeafQuestLog;
const view = log.snapshot();
const rows = view.tracked.map(id => view.quests.find(q => q.id === id));
// 클릭 시 화면을 그릴 때의 슬롯을 전달한다.
function toggle(id) {
  const ok = log.track(id, !view.tracked.includes(id), view.slot);
  return {ok, view: log.snapshot()};
}
```

- slot이 null이면 캐릭터 미선택, 로딩, 체험 중이므로 이전 화면의 정보를 지운다.
- quests는 표시 가능한 목록의 복사본이다. 미공개 단계와 가짜 서브 퀘스트는 넣지 않는다. type은 main, side, job, daily다.
- status는 available 수락 가능, active 진행 중, ready 보고 가능, completed 완료다. 진행 탭에는 active와 ready를 함께 표시한다. 원본 story.status의 ready는 수락 전이므로 직접 읽지 않는다.
- id, title, level, description, npc, region, map을 사용한다. npc는 이름이며 초상화는 해당 이름으로 기존 그림을 연결한다. map은 목적지 맵 번호다. 위치 보기에서 사용하고 직접 이동시키지 않는다.
- objectives는 label, count, total 목록이다. guidance는 현재 메인 동선 안내다. 직업 체험과 전직 전당, 도감 사냥 등 기존 특수 안내를 유지한다.
- reward는 xp, coins, 선택적인 potions와 items(장비 ID 배열)를 제공한다. null이면 보상 줄을 숨긴다. 단검과 비교 무기는 수락 중 제공되는 장비다. claimed는 보고 보상 기록이며 UI가 아이템이나 경험치를 지급하지 않는다.
- tracked는 순서가 있는 ID 배열이다. 빈자리가 있으면 현재 메인 또는 첫 직업 훈련을 자동 추적한다. 해제한 같은 단계는 다시 켤 때까지 제외한다. 최대 3개이며 완료 항목은 추적할 수 없다. track이 false이면 최신 목록을 다시 확인한다.
- training: 및 replay: 항목은 일시적인 안내다. 완료 목록에는 원래 기록만 남는다. first: 항목은 현재 직업의 첫 훈련이다.

## ① 콘텐츠 스크립트

기존 메인은 Story, 첫 직업 훈련은 기존 필드 시스템이 수락과 지급을 담당한다. 새로 등록하는 콘텐츠만 아래 함수를 사용한다.

- register({id,type,title,level,map,targetMap,npc,npcId,description,objectives,reward,job,requires})로 로딩당 한 번 등록한다. ID는 side:, job:, daily: 뒤에 영문 소문자, 숫자, 밑줄, 붙임표를 사용한다. map은 수락과 보고 장소다. job은 선택 직업 제한, requires는 선택 선행 메인 또는 등록 퀘스트 ID 배열이다.
- objectives는 label과 양의 정수 total로 구성한다. 저장 후 ID와 목표 순서를 유지한다. 신규 보상은 음수가 아닌 정수 xp, coins, potions를 지원한다.
- 실제 NPC 대화에서 accept(id,slot), 검증된 목표 달성 이벤트에서 progress(id,목표인덱스,누적값,slot), 보고 대화에서 report(id,slot)을 호출한다. 인덱스는 0부터 시작한다. 누적값은 증가할 때만 반영한다. 지급 기록은 경험치 증가 전에 남긴다.
- 캐릭터의 p.story.journal에 신규 진행과 추적 설정을 저장한다. 기존 history와 questAccepted, mapKills, rewards를 이관하거나 덮어쓰지 않는다. 기록이 없는 예전 단계는 완료로 추정하지 않는다.

## ③ 퀘스트 창 단축키와 추가 필드

- 공통 입력 ID는 questLog, 기본 키는 KeyQ다. 기존 배정이 우선이며 충돌 시 공통 설정에서 빈 키를 선택한다. 표시는 bindings.questLog를 읽는다. 해제하면 키 설정의 미배정 목록에서 다시 선택할 수 있다.
- 창을 여닫는 쪽에서 아래 이벤트를 한 번 구독한다. 별도 keydown 처리는 필요 없다. 게임 입력의 Story.paused는 공통 키 처리를 막으므로 창을 띄울 때는 기존 메뉴 처리와 연동하고 menuOpen 값으로 questLog를 사용한다. Escape와 캐릭터 변경에서도 창을 정리한다.

```js
window.addEventListener('leaf:quest-toggle', event => {
  const view = window.LeafQuestLog.snapshot();
  if (view.slot !== null && event.detail.slot === view.slot) toggleQuestWindow(view);
});
```

toggleQuestWindow는 ③에서 제공할 화면 함수다. 이 이벤트 자체로는 창을 그리지 않는다.

- npcId와 npcName은 의뢰인의 고유 ID와 표시 이름이다. 이름만 있던 기존 npc 필드도 유지한다. 신규 의뢰인은 등록할 때 npcId를 제공한다. ID가 null이면 기본 초상화를 사용한다.
- requestRegionId와 targetRegionId는 의뢰 및 목표 지역이다. 스토리 지역은 village, farm 같은 storyId를 쓴다. 이외에는 map:번호를 조회용으로 제공한다. requestMap과 targetMap은 숫자 맵 인덱스다. 기존 map과 region은 현재 안내할 위치를 뜻한다.
- 신규 등록에서 map은 수락 및 보고 위치다. targetMap을 따로 지정하면 그곳에서만 진행도를 올릴 수 있다. 미지정 시 기존 진행 규칙을 유지한다.
- snapshot().completedIds는 완료 기록이 있는 ID 목록이다. dailyHistory는 일일 ID별 한국 날짜(YYYY-MM-DD) 배열이다. 기존 퀘스트의 완료 시각은 추정하지 않는다.
- daily는 한국 시간 자정에 다음 조회부터 다시 수락할 수 있다. 전날 미보고 진행도는 이월하지 않는다. 완료 내역은 남긴다. 날짜 기준은 기기 시계다. 테스트용 일일 의뢰는 게임에 등록하지 않았다.

소비 아이템과 상점 호출은 [CONSUMABLES.md](CONSUMABLES.md)를 참고한다.

## 목표 ID
- snapshot().quests 각 행과 objectives 각 항목에 targetNpcId와 monsterId가 있다. 값이 null이면 해당 아이콘을 생략한다. npcId는 기존 의뢰인이다. 도시락 심부름은 elina가 의뢰하고 veron이 받는다.
- register에서 두 ID를 선택적으로 지정한다. 목표별 ID가 퀘스트 기본값보다 우선한다. 여러 몬스터를 구분하려면 objectives를 순회한다. 진행 수치 갱신과 보상은 기존 규격을 따른다.
