# 전사 15~20레벨 지도와 전투 연동

② 맵·몬스터 개발실  /  개발 브랜치 `feature/story-renewal`

기존 `EastRoad.install`과 `LeafRoads.install` 다음에 `LeafHarvestMaps.install(MAPS, Story.ids)`를 실행한다. ①의 `LeafHarvest.link()`가 뒤따른다. `MAPS[Story.ids[id]].harvest`에서 배치 후보 `npc`, 연출 구간 `stage`, 출입구 `links`, 조사 지점 `objects`를 읽을 수 있다. 기존 세이브의 숫자 인덱스를 보존하기 위해 신규 필드 3개만 맨 뒤에 덧붙인다. 사냥터 높이는 2160, 카메라 상단은 -1440이다. 숨은 사냥터는 없다.

## 배치와 구간

수치는 모두 월드 좌표다. 기본 발밑 Y는 574다. 컷신 열은 인물 배치에 쓸 수 있는 X 구간이다. 사냥터에서의 정지와 대사 진행은 ①의 이벤트가 관리한다.

|맵 ID|지역|폭|NPC 후보 X|컷신 X|
|---|---|---:|---|---|
|boriyeoul|보리여울 마을|3152|380, 620, 805, 1000, 1140, 1590, 1840, 2490, 2700, 2870|2330~2780|
|barleyWaves|황금물결 보리밭|4500|395, 4090|1970~2490|
|windmillHill|풍차 언덕|4720|410, 4320|2000~2650|
|brookwoodTrail|여울목 숲길|4380|408, 3980|1740~2390|
|ashgate|잿빛 관문|2880|450, 990, 1350, 1660|1060~1720|
|ag_road|수레바퀴 고개|4560|415, 1240|476~1290|
|ag_wall|비탈 성벽|4820|460, 4330|1940~2630|
|ag_lock|옛 권양소|4480|395, 1450|660~1330|
|ag_under|성벽 아래 마을|1672|414, 810, 1020, 1284|660~1320|
|ag_span|마지막 구름다리|4640|412, 4200|1940~2700|
|ag_keep|문지기의 심장|1672|365, 1350|420~1220|

③의 `LeafGateCast` 시트를 별도 인물로 표시한다. 마을의 에밀 380, 브루노 620, 베티 805, 루시 1000, 테오 1140, 하워드 1840, 마르타 2700, 로지 2870이 기본 자리다. 하워드는 수확제 단계에서 2490으로 이동한다. 카일은 ①이 그린다. 언덕 전망대는 X 1254~1425, Y 245, 밧줄 X 1300이다. 잡화·물약 매대는 오른쪽의 X 2870~2940이다. 실제 매매나 NPC 대화는 자동으로 추가하지 않는다. 샘은 `spring_boriyeoul` X 2180, `spring_ashgate` X 542다.

관문에 오토 990, 에다 1350, 린 1660을 배치했다. 부상 마부는 ①의 조건부 표시를 유지한다. 퀘스트 ID는 `ren`, 표시 ID는 `ren_injured`다. 구조 대상과 검은 망토의 남자는 이벤트 소유다. 주민과 몬스터는 원화에 포함되지 않는다.

## 포탈

각 항목은 출발 X → 도착 맵 ID(도착 X)다. 일반 포탈은 퀘스트와 독립적으로 작동하고 `ag_keep`으로 들어가는 포탈은 빨갛다. 잿빛 관문에서는 ①의 기존 직행 포탈도 유지한다.

|출발 맵|연결|
|---|---|
|barleyFields|150 → boriyeoul(2832), 기존 귀로 유지|
|boriyeoul|3002 → barleyFields(320), 150 → barleyWaves(4180)|
|barleyWaves|4350 → boriyeoul(320), 150 → windmillHill(4400)|
|windmillHill|4570 → barleyWaves(320), 150 → brookwoodTrail(4060)|
|brookwoodTrail|4230 → windmillHill(320), 150 → ashgate(510)|
|ashgate|126 → brookwoodTrail(320), 800 → ag_road(4240), 1155 → ag_wall(4500), 1510 → ag_lock(4160), 1865 → ag_under(1352), 2220 → ag_span(4320), 2575 → ag_keep(1352)|
|ag_road|4410 → ashgate(570), 150 → ag_wall(4500)|
|ag_wall|4670 → ag_road(320), 150 → ag_lock(4160)|
|ag_lock|4330 → ag_wall(320), 150 → ag_under(1352)|
|ag_under|1522 → ag_lock(320), 150 → ag_span(4320)|
|ag_span|4490 → ag_under(320), 150 → ag_keep(1352)|
|ag_keep|1522 → ag_span(320)|

월드맵의 보리여울은 칼데온 일대에 남고, 이후 방문한 10개 맵은 ‘보리여울 너머’에 표시된다. 미니맵은 공통 `LeafMinimap`과 `LeafRoads.miniMarkers`를 사용한다.

## 몬스터와 전투

|필드|첫 번째 종|두 번째 종|
|---|---|---|
|barleyWaves|15 보리쥐 `barleyMouse` · 낟알|16 통통참새 `plumpSparrow` · 부채꼴 깃털|
|windmillHill|16 밀짚너구리 `strawRaccoon` · 구르기|17 돌뿔염소 `stoneGoat` · 도약 후 충격파|
|brookwoodTrail|17 밤송이고슴도치 `chestnutHedgehog` · 가시 방사|18 숲갈기멧돼지 `maneBoar` · 돌진|
|ag_road|17 쇠머리산양 `ram` · 들이받기|18 투구까마귀 `beak` · 검은 깃털|
|ag_wall|18 녹슨 창병 `rust` · 전진 찌르기|18 투구까마귀 `beak`|
|ag_lock|18 톱니지네 `coil` · 톱니 구르기|19 잿더미 사냥개 `hound` · 도약 물기|
|ag_span|19 잿더미 사냥개 `hound`|20 사슬기병 `pike` · 사슬 돌격|
|ag_keep|20 문지기 아르덴 `arden`|단독 보스|
|ag_under|스토리 전용|몬스터 없음|

시트는 `dist/assets/story/harvest/{monsterId}.webp`에 있다. 4×4 셀에서 0~3 대기, 4~7 이동, 8~9 일반, 10~11 특수, 12 피격, 13~15 사망이다. 일반 셀은 144, 아르덴 셀은 320이다. 기본 접촉, 공격, 투사체는 공통 무적 시간을 따른다. 레벨별 경험치 공식, 퀘스트 보상과 드롭률 설정은 변경하지 않았다. 몬스터 도감은 80행의 기존 장비 분배 목록과 분리해 확장했다.

## 조사와 수확제

|맵|조사 ID와 X|동작|
|---|---|---|
|boriyeoul|bori_treasure_1 225, bori_treasure_2 1180, bori_treasure_3 1870|① 보물 조사|
|ag_road|ag_wreck 600, ag_cargo 910, ag_tracks 1190|① 마차 조사|
|ag_under|ag_rescue_1 410, ag_rescue_2 905, ag_rescue_3 1450|① 구조 조사|
|ag_wall|ag_post 2670|경비 초소|
|ag_lock|ag_winch 580|권양기|
|ag_span|ag_chain 550|사슬|

①의 조사 지점은 해당 의뢰에서 수집에 성공할 때만 `leaf:harvest-inspect`를 보낸다. 나머지는 지상에서 X 거리 92 이내로 접근해 대화 키를 누르면 같은 이벤트가 발생한다. `detail`에는 `mapId, slot, key, x, y, label`이 들어간다. 추가 조사 지점은 이벤트만 보내고 퀘스트 진행도나 보상을 기록하지 않는다.

수확제 장면의 `LeafHarvest.festival()`이 참이면 농장과 광장 양쪽에 전용 밤 배경을 그린다. 컷신 종료와 스킵 시 장면 상태에 따라 낮으로 돌아간다. 강제 미리보기는 캐릭터별 메모리에서만 유지된다.

```js
await LeafHarvestMaps.setFestival(true)
// 미리보기 종료 후 자동 전환으로 복귀
await LeafHarvestMaps.setFestival(false)
```

## 보스 연동

- `leaf:harvest-enter`는 지역 진입을, `leaf:arden-enter`는 보스방 진입을 알린다. 이벤트의 `detail.mapId`와 `detail.slot`을 확인한다. 입장과 소환은 별개다.
- ①의 `LeafHarvest.boss()`가 참인 상태에서만 토벌용 아르덴이 등장한다. 현재 조건은 전사 20레벨, 선행 진행 충족, `journal.harvest.i === 19`, 수락 완료, 미처치다. 강제 시작, 자동 퇴장과 처치 후 컷신은 없다.
- 체력이 50% 이하가 되면 예고 중인 공격을 마친 뒤 다음 패턴부터 강화한다. 성문 압착 후 지면 충격, 사슬 견인 추가 왕복 타격, 철창 교대 추가 압박이 들어간다.
- `LeafRoads.killed`에서 유효한 처치만 `Story.scatter`를 거쳐 ①의 `LeafHarvest.roll`에 전달한다. 일반 처치 이벤트는 `leaf:harvest-kill`이다. 아르덴 사망 시 저장 후 `leaf:arden-clear`를 한 번 보낸다. `detail`은 `mapId, slot, monsterId, rematch`를 담는다. 처치 수와 보상을 다시 더하지 않는다.
- 대화, 후속 보고, 조사 보상과 장면은 ①이 소유한다. 맵 모듈은 별도로 스토리를 진행하지 않는다.

## 회귀 검사

```sh
node --test story-dev/map-quality.test.cjs story-dev/harvest-maps.test.cjs story-dev/warrior-harvest.test.cjs story-dev/gate-cast.test.cjs
```

게임 코드와 캔버스에서 확인한 결과다. Windows 설치판의 전체화면 전환, 개별 PC의 성능과 자동 업데이트 수신은 별도 확인 대상이다.
