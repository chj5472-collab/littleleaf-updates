# ③ 장비실과 개발판 연결 안내

공통 규격은 `e144e21`의 [AGREEMENT.md](../prototypes/equipment-link/AGREEMENT.md)와 [SYSTEM-LINK.md](../prototypes/starter-wardrobe/SYSTEM-LINK.md)를 그대로 사용한다. 실제 지급·저장·전투·드롭·퀘스트 연결은 ① 담당이다. 이 문서의 호출 예는 개발판 시작 시 실행되지 않는다.

## 확인 방법

1. 개발판을 완전히 종료하고 기존 `Start-Story.cmd`를 다시 실행한다. 업데이트 완료 또는 개발판 최신 표시를 확인한다. F8에 표시되는 8자리 값은 파일 목록 해시다.
2. 플레이 중 **F8 → 장비실 · 가방 · 도감**을 누른다. 캐릭터·인벤토리·스킬 창의 **장비실 · 시험**도 같은 화면으로 연결된다. 대화, 이벤트 연출과 레온 전직 체험을 먼저 마친다.
3. **모험가 장비실 → 고급 → 고급 전체 착용**으로 7종을 모두 입는다. **일반**과 **고급**을 전환해 원하는 부위만 교체한다. 같은 장비를 다시 누르면 해제한다. 오른쪽 위 **장비 실험실**에서는 별도의 시험 캐릭터로 획득, 판매, 도감, 단검 수업과 레온 비교를 시험한다. 가방에서 착용 후 **남녀 착용 모습 보기**를 누르면 선택한 외형만 미리보기로 복사한다.
4. **필드에서 입어보기**를 누르면 현재 모험가의 성별에 맞춰 7동작 42장을 준비하고 필드로 돌아간다. 세트 외형 화면도 같은 방식을 쓴다. **F8 → 필드 외형 해제**로 원래 모습으로 돌아간다. 외형은 게임에 저장되지 않는다. 장비실 전체를 닫으면 시험용 가방과 코인도 사라진다.
5. **상점 원화**에는 일반·고급 14종의 이름과 남녀 원화가 있다. **UI 시안**은 브레이커 예시 캐릭터로 장비, 스킬, 스탯, 전투 HUD와 퀵슬롯을 확인한다. 실제 메뉴에는 나무·금색·양피지 테마만 적용한다. F8의 **새 UI 켜짐**을 누르면 기존 스타일로 돌아간다.

## 야영지 고급 장비

[① 통합 전 가격·효과 검토와 재현 방법](GEAR-BALANCE.md) · 제안 수치는 미적용 상태이며 아래 표는 현재 실험실 값이다.

**장비 실험실 → 야영지**에서 구매한 뒤 **내 가방 → 착용 → 남녀 착용 모습 보기**로 확인한다. `duncan`은 일반 7종, `camp`는 아래 고급 7종을 취급한다. 200코인과 14칸은 시험 화면에서만 사용한다. 일반 전체 54코인과 고급 전체 108코인을 사용하면 38코인이 남는다. ①과 가격과 능력치를 확정하기 전에는 실제 캐릭터에게 판매·지급하지 않는다.

| 부위 | 이름 | 아이템 ID | 시험 가격 | 시험 효과 |
|---|---|---|---:|---|
| blade | 강철 사냥칼 | `steel_hunting_knife` | 24 | 고정 공격력 +6 |
| hat | 여행자의 가죽모자 | `traveler_leather_hat` | 10 | 없음 |
| shirt | 단단한 가죽 조끼 | `sturdy_leather_vest` | 16 | 없음 |
| pants | 사냥꾼의 가죽 바지 | `hunter_leather_pants` | 16 | 없음 |
| gloves | 사냥용 가죽 장갑 | `hunting_leather_gloves` | 12 | 공격력 +1% |
| boots | 여행자의 부츠 | `traveler_boots` | 12 | 일반 보행 +1% |
| cape | 숲길 망토 | `forest_cloak` | 18 | 없음 |

- `LeafEquipment.ids`는 기존 7종, `campIds`는 같은 부위 순서의 고급 7종, `itemIds`는 전체 14종이다. 보유한 고유 ID가 7개면 도감 공격력 +1%, 14개면 +2%다. 세트 효과는 없다. 중복 구입과 판매로 등록 수가 달라지지 않는다.
- ①은 기존 상점 ID, UID와 장비 칸을 그대로 사용한다. `iron_dagger`의 지급 기록과 직접 착용 수업은 강철 사냥칼로 대체할 수 없다. 실험실의 지급·가격·효과는 실전에서 활성화하지 않았다. 고급 장비는 드롭 표에 넣지 않았다.
- `equippedMask()`의 하위 7비트 규격은 유지한다. `visualMask()`는 ③의 착용 화면에서만 상위 7비트에 부위별 고급 여부를 추가한다. 착용 칸을 적용하는 예로 일반 전부는 127, 고급 전부는 16383이다. 저장은 버전 1의 개체 ID와 UID로만 처리한다.
- ②의 원화와 좌표를 그대로 사용한다. 남녀 필드 84장과 프롤로그 96장에 적용한다. 수면·기상·손바닥·일어서기는 빈손으로 표시한다. ②에서 추가로 제작할 그림은 없다.

## 프롤로그 장비 검수

개발판에서 대화와 이벤트를 마친 뒤 **F8 → 장비실 · 가방 · 도감 → 프롤로그 검수**를 연다. **내 착용 보기**를 누르면 현재 모험가의 성별과 프롤로그용 일반·고급 혼합 조합을 불러온다. 이 탭에서는 비교용으로 부위를 켜고 꺼도 가방이나 필드 외형을 변경하지 않는다. 캐릭터 초기화 없이 다시 볼 수 있다. 남녀를 전환하고 장면이나 프레임을 고른 뒤 기본 복장과 시험 착용을 비교한다. 등급별 전체 착용 버튼과 부위 버튼으로 조합을 바꾼다. 마스크 표시에서 노랑은 가까운 손, 분홍은 반대 손이다. 좌우 반전은 완성된 화면에 한 번 적용한다. [주요 장면 비교표](../prototypes/starter-wardrobe/prologue-review.webp)는 부위 확인을 위해 자세에 따라 확대율을 달리했다. 마지막 마스크 행에서는 모자를 껐다.

| [② 원화 및 좌표](MOTION-LINKS.md) | 장비실의 확인 지점 |
|---|---|
| 수면 0–11 · 3600ms | 뺨 아래 받친 손, 모자챙과 등 뒤 망토의 지면 경계. 수면 0과 기상 0의 착용 그림 일치 |
| 기상 0–23 · 2400ms | 8→9의 어깨 전환과 망토 자락, 14→15의 반대 손 가림. 15–23은 반대 손 장갑을 그리지 않음 |
| 손바닥 0–4 · 1100ms | 기상 23과 손바닥 0의 착용 그림 일치. 남성 1–5는 가까운 손, 여성 1–5는 반대 손으로 손바닥을 봄 |
| 일어서기 5–11 · 900ms | 표시 이름 `rise`는 계속 `palm`의 일부. 6–10은 무릎과 허벅지 앞의 손, 11은 반대 손 가림 |

③의 [검수 화면](dist/gear/prologue.html)은 성별 하나의 게임 시트와 기존 상점 원화를 사용한다. [마스크 생성기](gear-tools/prologue.cjs)는 남녀 한 줄 원화 6장과 게임 묶음 2장의 알파 및 보이는 픽셀을 대조한다. 투명도 0인 픽셀 안의 RGB는 비교에서 제외한다. 장비 영역은 이 원화의 색과 프레임별 신체 좌표로 결정한다. 가려졌거나 추정값인 반대 손은 남자 16장, 여자 11장에서 제외한다. 모자챙과 망토는 자세에 따라 별도로 배치하고, 옷깃은 원화의 천 영역만 바꾼다. 누운 자세에서 기존 필드의 무릎 패치, 끈, 앞 잠금 장식을 그대로 덧그리지 않는다. 고급 장비의 어깨·무릎·손·신발 장식은 신체 좌표를 따라 움직이며 보이는 옷감에만 그린다. 별도 세트 외형은 검수 대상에 포함하지 않았다.

### 실제 프롤로그 표시

[장비 표시 코드](dist/gear/story-outfit.js)는 앞뜰의 `dream` 단계에서 `prologue === 'wake'`인 동안만 작동한다. 게임에서는 ①의 `StoryEvents.art()`와 ②의 `StoryMotionArt.pose()`가 정한 ID와 k를 따른다. 검수용 연속 재생 8초에는 대사 대기가 포함되지 않는다. 스토리와 별도 시계를 동시에 돌리지 않는다.

- `p.gear.version === 1`이면 `equipped`의 UID를 같은 캐릭터의 `inventory`에서 찾아 부위, 아이템 ID, 수령 대기 여부를 확인한다. 착용 정보, 직업 장비, 능력치, 코인, 저장 데이터를 갱신하지 않는다. 캐릭터의 장비 데이터가 있으면 항상 우선한다.
- `p.gear`가 없는 테스트 캐릭터는 같은 캐릭터·슬롯·성별의 **모험가 장비실 → 필드에서 입어보기**로 선택한 일반·고급 장비를 표시할 수 있다. 별도 세트는 적용 대상에서 제외한다. 착용한 방어구나 시험 외형이 없으면 ②의 기본 복장과 빈손이 그대로 나온다. 새 캐릭터에게 임의의 장비를 지급하지 않는다.
- 망토와 뒤쪽 챙 → 빈손 원화의 보이는 부위별 색 → 앞쪽 모자 순으로 그린다. 원본 (200,380)은 합성 칸 (280,472)에 맞춰 한 번만 이동하고, 완성된 모습만 좌우 반전한다. 반대 손 가림 또는 추정값 표시는 장갑을 생략한다. 낡은 단검, 무쇠 단검, 강철 사냥칼은 보이지 않는다. 필드용 단검 제거 및 주먹 보정도 실행하지 않는다.
- ②의 이미지 캐시에서 사용 중인 성별 시트를 공유하고, 모자는 착용 등급에 맞는 이미지 하나만 읽는다. 가죽모자는 1070×378 무손실 WebP를 사용한다. 파일은 약 427 KiB이고 디코딩한 RGBA는 약 1.54 MiB다. 현재 칸과 다음 칸만 560×520으로 보관한다. 보조 400×400 한 칸까지 합친 캔버스의 RGBA 메모리 추산은 약 2.83 MiB다. 다음 칸은 브라우저가 유휴 처리를 지원할 때 미리 준비한다. 대사 대기 중 같은 프레임을 다시 합성하지 않는다.
- 정상 종료 또는 Esc로 `walk`가 되면 다음 그리기부터 합성 버퍼를 해제하고 기존 필드 출력으로 돌아간다. ①은 장비 저장 및 전투 통합 시 기존 `p.gear`만 제공하면 된다. 연출용 장비 해제·복원이나 보너스 재계산은 필요 없다. 일반 필드에서 실제 보유 장비를 상시 표시하는 정식 연동과는 별도의 경로다.

**재검사** · 원화, 시계, 색상, 신체 좌표 또는 일반·고급 장비 그리기가 바뀌면 아래 명령을 실행하고 마스크 경계를 다시 살핀다. 생성에는 sharp, 픽셀 비교에는 추가로 @napi-rs/canvas가 필요하다. 게임에는 두 패키지가 필요 없다. 마스크 데이터와 검수 화면은 `dist/gear`에서 자동 업데이트한다. 원화와 검수표는 설치판에 넣지 않는다.

```sh
node story-dev/gear-tools/prologue.cjs
node --test story-dev/gear-prologue.test.cjs story-dev/gear.test.cjs prototypes/starter-wardrobe/equipment.test.cjs
node story-dev/gear-tools/check-prologue.cjs
```

**수면 시계** · 화면이 밝아진 뒤 0ms가 수면 0번이다. 기존 1300ms 보정은 사용하지 않는다. `526a7b8`에서 `motion-art.test.cjs`도 같은 기준으로 바뀌었다.

## 적용 범위

| 작업 | 개발판에서 사용하는 파일 | 적용 조건 |
|---|---|---|
| 일반·고급 장비 7부위와 무기 숨김 | `gear/starter.html` | 원본 모험가의 남녀 84프레임. 모션·공격 판정·스킬 변경 없음 |
| 왕실 수비대와 단풍 탐험대 | `gear/sets.html` | 머리카락을 포함한 8부위 외형. 세트 능력치와 소유 기록 없음 |
| 부위별 합성 결과 | `gear/entry.js` | 선택한 착용 모습에 한해 기존 필드 모션 시계와 발 기준점을 이용. 기본 머리·기본 옷의 전직 전 모험가만 지원 |
| 일반·고급 상점 자료 | `gear/catalog.html` | 원화와 품목표. 야영지 구매와 혼합 착용은 장비 실험실에서 확인 |
| 인벤토리, 도감, 던컨·야영지, 소급 시험 | `gear/starter.html`, `gear/model.js` | 가방 14칸과 200코인으로 시작. 품목, 가격, 장갑·신발 효과와 지역별 방어구는 시험값 |
| 장비·인벤토리·스킬·스탯·HUD·퀵슬롯 | `gear/theme.css`, `gear/ui.html` | 기존 게임 메뉴의 기능과 배치를 유지하고 외관만 변경. 4개 화면 전체 시안은 독립 실행 |

필드 미리보기는 현재 캐릭터와 슬롯을 모두 확인한다. NPC, 정면 초상, 전직 직업, 지원하지 않는 자세, 프롤로그 이외의 대화와 연출은 원래 그리기로 넘긴다. 모션 중에는 완성된 그림만 그린다. 기존 필드 7동작 이미지 묶음은 장비실을 열 때만 읽는다. 필드 그림은 표시 높이 176 기준으로 미리 합성한다. 장비실을 닫을 때 화면을 제거하며 필드 미리보기에는 해당 성별·조합 하나만 남긴다. 게임을 종료하거나 캐릭터를 교체하면 다시 적용해야 한다.

## ①의 향후 연결 순서

개발판은 `gear/entry.js`, `gear/theme.css`와 프롤로그 표시 전용 `prologue-data.js`, `prologue.js`, `story-outfit.js`를 사용한다. ①의 저장 연동에서 `gear/model.js`와 `gear/ledger.js`를 게임에 한 번씩 로드한다. [모형 소스](../prototypes/starter-wardrobe/equipment.js)와 [① 연결 코드](../prototypes/equipment-link/story-equipment.js)가 한 파일에 들어 있다. 동일한 코드를 중복 로드하지 않는다.

아래는 시험 객체 사용 예다. 실제 캐릭터를 넘기는 시점부터 해당 객체의 장비와 코인을 직접 변경하므로 저장 연결 전에는 시험 객체를 쓴다.

```js
const player = {coins:200,job:null};
const slot = 0;
const equipment = LeafEquipment.create({
  player, slot, capacity:14, trial:true,
  stats:{cotton_gloves:{attackPct:1},worn_leather_shoes:{walkPct:1},
         hunting_leather_gloves:{attackPct:1},traveler_boots:{walkPct:1}}
});
const link = createStoryEquipmentLink(equipment);
const unsubscribe = link.onWindowClosed(event => {
  // ①에서 창을 연 캐릭터와 현재 캐릭터, 슬롯, 창 종류와 퀘스트를 검사한다.
});
```

- 진입 시 캐릭터별로 모델과 연결 객체를 한 번 만든다. 종료·슬롯 변경 전에 `unsubscribe()`를 호출하고 미완료 창을 정리한다. `player.gear` 버전 1의 `inventory`, `equipped`, `collection`, `claimed`를 기존 캐릭터 저장 본문에 포함한다. 재진입 시 모델이 UID·착용 칸·중복·수령 대기를 검사한다. 코인은 `player.coins`만 쓴다. `player.equipment`는 기존 직업 전용이다.
- 던컨의 정상 수락 대화 종료 시 `link.startKnife({quest:'knife',slot,force,replay},player)`를 한 번 호출한다. `retry`면 진행을 보류한다. 신규 지급이면 `lesson.uid`를 저장하고 `equipment.protectLesson(lesson.uid)`를 호출한다. 수동 착용 직후 `lesson.confirm({player,slot,uid,source:'manual'})`가 성공하면 보호를 `equipment.protectLesson(null)`로 해제하고 진행도를 저장한다. UID는 보고 시 다음 퀘스트로 넘어가며 지운다. 재접속 시 `link.knifeLesson(player,slot,uid)`로 복원한다. 개체 ID는 `iron_dagger`, 착용 칸은 `blade`, 지급 키는 `story.knife`다. 현재 ①의 `events/lessons.js` 연습 판정과 보상 경로를 이중으로 실행하지 않는다.
- 소급은 `link.knifeBackfill(player)`가 참일 때만 `equipment.grantOnce({slot,rewardKey:'story.knife',quantity:1})`로 시도한다. 정상 영수증이 없거나 수령한 경우 생략한다. 공간 부족 시 재시도한다. 자동 장착과 경험치·코인 재지급은 없다.
- 처치마다 실제 개체를 `link.defeated(mob,{slot,scene,quest,source:mob.source,dropLevel,kind,monsterId:mob.monsterId})`로 전달한다. 기존 스토리 보상과 이중 지급하지 않는다. 출처는 `story`, 권장 레벨은 퀘스트 기준이다. 가방이 차면 `inventory[].pending`을 유지하고 `equipment.collectPending()`으로 받는다.
- 월드 입력을 잠그기 전 장비창은 `equipment.openEquipment()`, 상점은 `link.interact({scene,target,quest,replay})`에 `village/duncan` 또는 `camp/camp`, 레온은 `training/leon`과 `quest:'gear'`를 전달한다. 성공 시에만 해당 창을 표시한다. [시험 화면 코드](../prototypes/starter-wardrobe/panel.js)와 [창 관리 예시](../prototypes/starter-wardrobe/lab.js)를 참고한다. 모델은 창 상태와 통지를 담당한다. 실제 화면에는 ①이 같은 모델을 전달해야 한다. 시험용 가방을 게임으로 복사하지 않는다.
- 닫기와 취소는 `equipment.closeWindow()`, 실제 비교 확인만 `equipment.closeWindow(true)`를 사용한다. 종료 이벤트에서 슬롯, 창, 같은 퀘스트와 캐릭터를 확인하고 `link.beforeComplete({quest:'gear',slot,compared:true})`로 완료를 검사한다.
- `link.bonus(slot,player.job)`의 `attackFlat`을 직업 배율 전 한 번만 더한다. 이후 공격력에 `1+attackPct/100`, 일반 보행에만 `1+walkPct/100`을 적용한다. 무쇠 단검 +4, 강철 사냥칼 +6, 착용 합계 15%·10%, 도감 공격력 7종마다 +1%p, 최대 +4%다. 자동 세트 보너스는 없다. 전직 후에는 도감만 유지한다. `trial:true`는 협의한 수치와 예시 드롭 품목을 켜는 시험 옵션이다. 최종 가격과 테이블을 확정한 뒤에 실전 경로를 켠다.

## 작업 검증

저장소 최상위에서 실행한다.

```sh
node prototypes/starter-wardrobe/camp-atlas.cjs
node story-dev/gear-tools/pack.cjs
node --test story-dev/gear.test.cjs prototypes/equipment-link/link.test.cjs prototypes/starter-wardrobe/*.test.cjs
node prototypes/starter-wardrobe/check.cjs
```

야영지 원화 추출에만 sharp가 필요하다. 마지막 그림 검사는 개발용 `@napi-rs/canvas`가 필요하다. 업데이트 묶음은 원본 이미지 90개를 9개 파일로 나누어 보관한다. 조합 화면·두 세트의 소스가 바뀌면 다시 생성한다. `prologue-data.js`는 마스크 생성기로 만들며 `story-outfit.js`, `prologue.js`, `prologue.html`, `entry.js`, `theme.css`, `catalog.html`은 직접 유지한다. `rules.json`은 장비용 파일을 불러오는 규칙과 필드와 프롤로그의 표시 경로만 연결한다.

현재 확인 범위는 Node 모의 창, Canvas 합성, v1.0.675 원본 해시가 일치하는 네 파일의 규칙 검사 및 별도 모의 업데이트다. 설치판 전용 `king-slime.js`는 모의 업데이트에서 대역 파일을 썼다. Windows 설치판의 실제 시작과 브라우저 레이아웃은 별도 확인이 필요하다.

## ① 저장과 조회 연결 · 2026-12-18

개발판 실행 시 캐릭터 저장 본문에 p.gear를 포함한다. 초기화 시 버전 1 기록의 보유 UID, 착용 칸, 수령 대기, 도감과 지급 기록을 확인한다. 기존에 장비가 없는 캐릭터는 빈 장비 기록을 만들지 않는다. 시험용 외형과 장비 실험실은 플레이어 장비에 쓰지 않는다. 다른 버전과 알 수 없는 품목은 원본을 보존한다.

F8 → 진행 기록 → 장비 저장 확인에서 현재 슬롯과 저장본을 비교한다. 장비가 있을 때 예상 보너스는 현재 시험표의 일반·고급 장갑과 부츠 각 1%, 무쇠 단검 +4, 강철 사냥칼 +6을 사용한다. trial:false와 빈 드롭 표로 분리한 복사본에서 착용 효과 상한을 적용한 뒤 고유 도감 7종마다 1%p를 한 번만 더한다. 전직 후에는 도감만 남는다. 거래, 실지급, 실전 보행과 전투 반영은 꺼져 있다. 제안된 가격과 효과는 별도 확정이 필요하다.

검증 명령은 `node --test story-dev/gear-ledger.test.cjs`다. 기존 실행기 3의 자동 업데이트 대상이며 오프라인 내장판만 실행하면 새 기능이 표시되지 않는다.

## ① 던컨의 무쇠 단검 지급 및 착용 연결 · 2026-12-18

이제 나만의 작은 검 수락 시 실제 단검을 한 번 지급한다. 장비창에서 지급된 개체를 착용하면 목표가 완료되며 보고 시 경험치와 코인만 지급한다. story.knifeUid와 gear.claimed를 같은 캐릭터에 저장한다. F8 수락은 이 단계에서 비활성화한다. 대사 재생과 강제 완료는 지급하지 않는다.

이전 연습 진행 중인 캐릭터는 맵 진입 시 단검을 받고 직접 착용해야 한다. 정상 보고 기록이 있으면 누락분만 지급하며 자동 착용하지 않는다. 시험 가방은 14칸으로 두고 공간이 없으면 수락 또는 맵 진입 시 재시도한다. 무기 비교와 호미 연습은 그대로 유지한다. 전직 장비, 필드 외형, 실전 수치, 상점 및 드롭은 변경하지 않았다.

검증은 node --test story-dev/progress.test.cjs story-dev/gear-ledger.test.cjs 로 진행한다.
