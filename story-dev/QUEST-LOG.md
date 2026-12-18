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
- quests는 표시 가능한 목록의 복사본이다. 미공개 단계와 가짜 서브 퀘스트는 넣지 않는다. type은 main, side, job이다.
- status는 available 수락 가능, active 진행 중, ready 보고 가능, completed 완료다. 진행 탭에는 active와 ready를 함께 표시한다. 원본 story.status의 ready는 수락 전이므로 직접 읽지 않는다.
- id, title, level, description, npc, region, map을 사용한다. npc는 이름이며 초상화는 해당 이름으로 기존 그림을 연결한다. map은 목적지 맵 번호다. 위치 보기에서 사용하고 직접 이동시키지 않는다.
- objectives는 label, count, total 목록이다. guidance는 현재 메인 동선 안내다. 직업 체험과 전직 전당, 도감 사냥 등 기존 특수 안내를 유지한다.
- reward는 xp, coins, 선택적인 potions와 items(장비 ID 배열)를 제공한다. null이면 보상 줄을 숨긴다. 단검과 비교 무기는 수락 중 제공되는 장비다. claimed는 보고 보상 기록이며 UI가 아이템이나 경험치를 지급하지 않는다.
- tracked는 순서가 있는 ID 배열이다. 빈자리가 있으면 현재 메인 또는 첫 직업 훈련을 자동 추적한다. 해제한 같은 단계는 다시 켤 때까지 제외한다. 최대 3개이며 완료 항목은 추적할 수 없다. track이 false이면 최신 목록을 다시 확인한다.
- training: 및 replay: 항목은 일시적인 안내다. 완료 목록에는 원래 기록만 남는다. first: 항목은 현재 직업의 첫 훈련이다.

## ① 콘텐츠 스크립트

기존 메인은 Story, 첫 직업 훈련은 기존 필드 시스템이 수락과 지급을 담당한다. 새로 등록하는 콘텐츠만 아래 함수를 사용한다.

- register({id,type,title,level,map,npc,description,objectives,reward,job,requires})로 로딩당 한 번 등록한다. ID는 side: 또는 job: 뒤에 영문 소문자, 숫자, 밑줄, 붙임표를 사용한다. map은 수락과 보고 장소다. job은 선택 직업 제한, requires는 선택 선행 메인 또는 등록 퀘스트 ID 배열이다.
- objectives는 label과 양의 정수 total로 구성한다. 저장 후 ID와 목표 순서를 유지한다. 신규 보상은 음수가 아닌 정수 xp, coins, potions를 지원한다.
- 실제 NPC 대화에서 accept(id,slot), 검증된 목표 달성 이벤트에서 progress(id,목표인덱스,누적값,slot), 보고 대화에서 report(id,slot)을 호출한다. 인덱스는 0부터 시작한다. 누적값은 증가할 때만 반영한다. 지급 기록은 경험치 증가 전에 남긴다.
- 캐릭터의 p.story.journal에 신규 진행과 추적 설정을 저장한다. 기존 history와 questAccepted, mapKills, rewards를 이관하거나 덮어쓰지 않는다. 기록이 없는 예전 단계는 완료로 추정하지 않는다.
