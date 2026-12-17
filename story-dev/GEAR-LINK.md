# ③ 장비실과 개발판 연결 안내

공통 규격은 `e144e21`의 [AGREEMENT.md](../prototypes/equipment-link/AGREEMENT.md)와 [SYSTEM-LINK.md](../prototypes/starter-wardrobe/SYSTEM-LINK.md)를 그대로 사용한다. 실제 지급·저장·전투·드롭·퀘스트 연결은 ① 담당이다. 이 문서의 호출 예는 개발판 시작 시 실행되지 않는다.

## 확인 방법

1. 개발판을 완전히 종료하고 기존 `Start-Story.cmd`를 다시 실행한다. 업데이트 완료 또는 개발판 최신 표시를 확인한다. F8에 표시되는 8자리 값은 파일 목록 해시다.
2. 플레이 중 **F8 → 장비실 · 가방 · 도감**을 누른다. 캐릭터·인벤토리·스킬 창의 **장비실 · 시험**도 같은 화면으로 연결된다. 대화, 이벤트 연출과 레온 전직 체험을 먼저 마친다.
3. **모험가 장비실**에서 부위를 선택한다. 오른쪽 위 **장비 실험실**에서는 별도의 시험 캐릭터로 획득, 판매, 도감, 단검 수업과 레온 비교를 시험한다. 가방에서 착용 후 **남녀 착용 모습 보기**를 누르면 선택한 외형만 미리보기로 복사한다.
4. **필드에서 입어보기**를 누르면 현재 모험가의 성별에 맞춰 7동작 42장을 준비하고 필드로 돌아간다. 세트 외형 화면도 같은 방식을 쓴다. **F8 → 필드 외형 해제**로 원래 모습으로 돌아간다. 외형은 게임에 저장되지 않는다. 장비실 전체를 닫으면 시험용 가방과 코인도 사라진다.
5. **상점 원화**에는 일반·고급 14종의 이름과 남녀 원화가 있다. **UI 시안**은 브레이커 예시 캐릭터로 장비, 스킬, 스탯, 전투 HUD와 퀵슬롯을 확인한다. 실제 메뉴에는 나무·금색·양피지 테마만 적용한다. F8의 **새 UI 켜짐**을 누르면 기존 스타일로 돌아간다.

## 적용 범위

| 작업 | 개발판에서 사용하는 파일 | 적용 조건 |
|---|---|---|
| 일반 장비 7부위와 무기 숨김 | `gear/starter.html` | 원본 모험가의 남녀 84프레임. 모션·공격 판정·스킬 변경 없음 |
| 왕실 수비대와 단풍 탐험대 | `gear/sets.html` | 머리카락을 포함한 8부위 외형. 세트 능력치와 소유 기록 없음 |
| 부위별 합성 결과 | `gear/entry.js` | 선택한 착용 모습에 한해 기존 필드 모션 시계와 발 기준점을 이용. 기본 머리·기본 옷의 전직 전 모험가만 지원 |
| 일반·고급 상점 자료 | `gear/catalog.html` | 원화와 품목표. 고급 7종은 모션별 부위 그림과 밸런스가 미확정이라 지급·판매 대상에서 제외 |
| 인벤토리, 도감, 던컨·야영지, 소급 시험 | `gear/starter.html`, `gear/model.js` | 가방 7칸과 60코인으로 시작. 품목, 가격, 장갑·신발 효과와 지역별 방어구는 시험값 |
| 장비·인벤토리·스킬·스탯·HUD·퀵슬롯 | `gear/theme.css`, `gear/ui.html` | 기존 게임 메뉴의 기능과 배치를 유지하고 외관만 변경. 4개 화면 전체 시안은 독립 실행 |

필드 미리보기는 현재 캐릭터와 슬롯을 모두 확인한다. NPC, 정면 초상, 전직 직업, 지원하지 않는 자세, 대화와 연출은 원래 그리기로 넘긴다. 모션 중에는 완성된 그림만 그린다. 장비실을 열기 전에는 이미지 묶음을 읽지 않는다. 필드 그림은 표시 높이 176 기준으로 미리 합성한다. 장비실을 닫을 때 화면을 제거하며 필드 미리보기에는 해당 성별·조합 하나만 남긴다. 게임을 종료하거나 캐릭터를 교체하면 다시 적용해야 한다.

## ①의 향후 연결 순서

개발판 원본 페이지는 `gear/entry.js`와 `gear/theme.css`만 사용한다. 모델은 장비실 내부 문서에서만 불러온다. ①이 통합하는 시점에만 `gear/model.js`를 게임 쪽에 불러온다. [모형 소스](../prototypes/starter-wardrobe/equipment.js)와 [① 연결 코드](../prototypes/equipment-link/story-equipment.js)가 한 파일에 들어 있다. 동일한 코드를 중복 로드하지 않는다.

아래는 시험 객체 사용 예다. 실제 캐릭터를 넘기는 시점부터 해당 객체의 장비와 코인을 직접 변경하므로 저장 연결 전에는 시험 객체를 쓴다.

```js
const player = {coins:60,job:null};
const slot = 0;
const equipment = LeafEquipment.create({
  player, slot, capacity:7, trial:true,
  stats:{cotton_gloves:{attackPct:1},worn_leather_shoes:{walkPct:1}}
});
const link = createStoryEquipmentLink(equipment);
const unsubscribe = link.onWindowClosed(event => {
  // ①에서 창을 연 캐릭터와 현재 캐릭터, 슬롯, 창 종류와 퀘스트를 검사한다.
});
```

- 진입 시 캐릭터별로 모델과 연결 객체를 한 번 만든다. 종료·슬롯 변경 전에 `unsubscribe()`를 호출하고 미완료 창을 정리한다. `player.gear` 버전 1의 `inventory`, `equipped`, `collection`, `claimed`를 기존 캐릭터 저장 본문에 포함한다. 재진입 시 모델이 UID·착용 칸·중복·수령 대기를 검사한다. 코인은 `player.coins`만 쓴다. `player.equipment`는 기존 직업 전용이다.
- 정상 보고 시 `link.startKnife({quest:'knife',slot,force,replay},player)`를 한 번 호출한다. `retry`면 진행을 보류한다. 신규 지급이면 `lesson.uid`를 저장하고 `equipment.protectLesson(lesson.uid)`를 호출한다. 수동 착용 직후 `lesson.confirm({player,slot,uid,source:'manual'})`가 성공하면 보호를 `equipment.protectLesson(null)`로 해제하고 미완료 기록을 지운다. 재접속 시 `link.knifeLesson(player,slot,uid)`로 복원한다. 개체 ID는 `iron_dagger`, 착용 칸은 `blade`, 지급 키는 `story.knife`다. 현재 ①의 `events/lessons.js` 연습 판정과 보상 경로를 이중으로 실행하지 않는다.
- 소급은 `link.knifeBackfill(player)`가 참일 때만 `equipment.grantOnce({slot,rewardKey:'story.knife',quantity:1})`로 시도한다. 정상 영수증이 없거나 수령한 경우 생략한다. 공간 부족 시 재시도한다. 자동 장착과 경험치·코인 재지급은 없다.
- 처치마다 실제 개체를 `link.defeated(mob,{slot,scene,quest,source:mob.source,dropLevel,kind,monsterId:mob.monsterId})`로 전달한다. 기존 스토리 보상과 이중 지급하지 않는다. 출처는 `story`, 권장 레벨은 퀘스트 기준이다. 가방이 차면 `inventory[].pending`을 유지하고 `equipment.collectPending()`으로 받는다.
- 월드 입력을 잠그기 전 장비창은 `equipment.openEquipment()`, 상점은 `link.interact({scene,target,quest,replay})`에 `village/duncan` 또는 `camp/camp`, 레온은 `training/leon`과 `quest:'gear'`를 전달한다. 성공 시에만 해당 창을 표시한다. [시험 화면 코드](../prototypes/starter-wardrobe/panel.js)와 [창 관리 예시](../prototypes/starter-wardrobe/lab.js)를 참고한다. 모델은 창 상태와 통지를 담당한다. 실제 화면에는 ①이 같은 모델을 전달해야 한다. 시험용 가방을 게임으로 복사하지 않는다.
- 닫기와 취소는 `equipment.closeWindow()`, 실제 비교 확인만 `equipment.closeWindow(true)`를 사용한다. 종료 이벤트에서 슬롯, 창, 같은 퀘스트와 캐릭터를 확인하고 `link.beforeComplete({quest:'gear',slot,compared:true})`로 완료를 검사한다.
- `link.bonus(slot,player.job)`의 `attackFlat`을 직업 배율 전 한 번만 더한다. 이후 공격력에 `1+attackPct/100`, 일반 보행에만 `1+walkPct/100`을 적용한다. 무쇠 단검 +4, 착용 합계 15%·10%, 도감 공격력 7종마다 +1%p, 최대 +4%다. 자동 세트 보너스는 없다. 전직 후에는 도감만 유지한다. `trial:true`는 협의한 수치와 예시 드롭 품목을 켜는 시험 옵션이다. 최종 가격과 테이블을 확정한 뒤에 실전 경로를 켠다.

## 작업 검증

저장소 최상위에서 실행한다.

```sh
node story-dev/gear-tools/pack.cjs
node --test story-dev/gear.test.cjs prototypes/equipment-link/link.test.cjs prototypes/starter-wardrobe/*.test.cjs
node prototypes/starter-wardrobe/check.cjs
```

마지막 그림 검사는 개발용 `@napi-rs/canvas`가 필요하다. 업데이트 묶음은 원본 이미지 90개를 9개 파일로 나누어 보관한다. 조합 화면·두 세트의 소스가 바뀌면 다시 생성한다. 직접 유지하는 파일은 `entry.js`, `theme.css`, `catalog.html`과 `gear-tools` 아래의 제작 코드다. `rules.json`은 장비용 파일을 불러오는 규칙과 원본의 필드 그리기로 되돌아갈 수 있는 규칙만 추가한다.

현재 확인 범위는 Node 모의 창, Canvas 합성, v1.0.675 원본 해시가 일치하는 네 파일의 규칙 검사 및 별도 모의 업데이트다. 설치판 전용 `king-slime.js`는 모의 업데이트에서 대역 파일을 썼다. Windows 설치판의 실제 시작과 브라우저 레이아웃은 별도 확인이 필요하다.
