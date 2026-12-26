# 소비 아이템 연결 규격

## ③ 인벤토리, 상점, 퀵슬롯

개발판 공통 모듈은 dist/events/consumables.js다. 아이템 정의는 읽기 전용이며 UI는 진입, 거래, 사용, 캐릭터 전환 시 snapshot()을 다시 읽는다. 화면을 열 때 받은 slot으로 요청한다.

```js
const api = window.LeafConsumables;
const catalog = api.catalog();
const view = api.snapshot();
const mixed = catalog.mixed_potion;
const count = view.counts[mixed.id] ?? 0;
const remaining = view.remainingMs[mixed.group];
const use = id => api.use(id, view.slot);
const buy = (id, n) => api.buy(id, n, view.slot);
const sell = (id, n) => api.sell(id, n, view.slot);
```

- catalog()는 ID를 키로 하는 객체다. 각 값에 id, name, buy, sell, hp, mp, town, group, maxStack, cooldownMs가 있다.
- snapshot()은 slot, counts, remainingMs, shop, stock 및 활성 캐릭터의 coins를 제공한다. slot이 null이면 화면의 이전 캐릭터 정보를 지운다. stock은 현재 구매 가능한 ID 배열이다.
- use, buy, sell은 동기 호출이며 {ok, code, message}를 반환한다. 실패한 거래를 재시도하거나 UI가 직접 차감하지 않는다. 수량은 양의 안전한 정수다. 상점 UI는 닫힌 창이나 이전 캐릭터의 콜백을 폐기한다.
- 실패 코드는 unavailable, unknown, quantity, shop, stack, lesson, coins, busy, empty, cooldown, blocked, route, move, full이다. message를 안내 문구로 쓸 수 있다.
- 물약은 대기 시간 없이 연속 사용하며 최대 999개다. 이전 저장의 until.potion 값은 무시한다. 주문서는 scroll 그룹 10초, 최대 99개다. remainingMs는 그룹별 남은 밀리초다. 재사용 시간은 캐릭터별 기기 시각을 기준으로 저장한다.
- 기존 potion 동작과 기존 물약 보상은 mixed_potion이다. 수량 원본은 p.potions 하나다. 기존 지급 수량은 임의로 잘라내지 않는다. 다른 수량, 만료 시각, 마을 방문은 p.story.consumables의 counts, until, visited에 저장한다. 별도 저장과 효과 처리는 필요 없다.
- 기존 퀘스트 reward.potions도 혼합 물약이다. 소비 탭에서 사용 시 menuOpen은 inventory다. 이동 성공 시 인벤토리를 닫는다.

| ID | 이름 | HP | MP | 구매 | 판매 |
|---|---|---:|---:|---:|---:|
| small_hp_potion | 작은 체력 물약 | 50 | 0 | 5 | 1 |
| small_mp_potion | 작은 마나 물약 | 0 | 50 | 5 | 1 |
| hp_potion | 체력 물약 | 150 | 0 | 10 | 3 |
| mp_potion | 마나 물약 | 0 | 150 | 10 | 3 |
| mixed_potion | 혼합 물약 | 50 | 50 | 8 | 2 |
| return_sunleaf | 햇살잎 마을 귀환 주문서 | 0 | 0 | 15 | 3 |
| return_windhaven | 바람결 마을 귀환 주문서 | 0 | 0 | 15 | 3 |
| return_caldeon | 칼데온 귀환 주문서 | 0 | 0 | 15 | 3 |
| return_boriyeoul | 보리여울 마을 귀환 주문서 | 0 | 0 | 15 | 3 |
| return_nearest | 가까운 마을 귀환 주문서 | 0 | 0 | 10 | 2 |

## 잡화상점

물약을 판매하는 상점은 앞으로도 **잡화상점**으로 표기한다. NPC 이름표는 이름을 먼저 쓰고 그 뒤에 업종을 붙인다. 모든 잡화상점에서 물약 5종과 가까운 마을 귀환 주문서를 판매한다. 마을별 추가 상품은 아래와 같다.

| 지역 | 상인 | 거래 ID | 추가 귀환 주문서 |
|---|---|---|---|
| 햇살잎 마을 | 미아 | `mia` | 햇살잎 마을 |
| 야영지 | 타라 | `camp` | 바람결 마을 |
| 바람결 마을 | 네리 | `windhaven_general` | 바람결 마을 |
| 칼데온 시가지 | 노라 | `caldeon_potion` | 칼데온 |
| 보리여울 마을 | 로지 | `boriyeoul_general` | 보리여울 마을 |

보리여울 마을에 도착하면 캐릭터당 한 번 귀환 주문서 1장을 지급한다. 기존 방문자도 다음 입장 시 받는다.

새 잡화상점은 맵을 설치할 때 `map.shops`에 한 번 등록한다. `scene`은 맵의 `storyId`, `target`은 상점 고유 ID로 정하고 `generalStore: true`를 지정한다. `npc`는 맵에 배치한 상인과 같은 객체를 사용한다. `npc.role`은 잡화상점, `npc.line`은 거래 전에 표시할 인사말이다. 위치와 범위는 보리여울의 로지처럼 지정한다. 거래는 `LeafSupplyUI.market`과 `LeafMarket`을 사용한다.

## ② 마을과 이동 연결

- 현재 위치에서 거래할 수 있는 상점은 `Story.shopAt()`에서 확인한다. 상품 목록은 `LeafConsumables.snapshot().stock`을 사용한다.
- Story.arrive()가 마을 방문을 등록한다. storyId가 있는 맵의 returnLinks는 현재 개방된 단방향 포탈 목적지 배열이다. storyId 문자열 또는 숫자 맵 인덱스를 쓴다. 조건이 바뀌면 배열도 갱신한다. 양방향은 양쪽에 기록한다.
- 지정 마을 주문서는 포탈 연결과 무관하게 방문한 목적지로 귀환한다. 샘 등록 기록도 방문으로 인정하며, 예전 저장의 항해 도착 기록은 바람결 마을 방문으로 인정한다. closed 또는 returnBlocked 맵과 습격 이후의 햇살잎 마을은 제외한다.
- 가까운 마을 주문서는 칼데온 시가지를 포함해 방문한 마을을 개방된 포탈 수가 적은 순으로 찾는다. 경로가 끊긴 곳에서는 마지막으로 등록한 샘을 우선하고, 이용할 수 없으면 방문한 바람결 마을, 햇살잎 마을 순으로 확인한다.
- 귀환을 금지하는 필드는 returnBlocked를 true로 지정한다. 보스 동굴, 직업 체험, 연출, 사망, 로딩, 현재 마을 귀환은 제한한다. 목적지를 찾지 못하면 차감하지 않는다.
- 신규 마을과 실제 포탈 배치는 별도 맵 작업으로 연결한다. 귀환 시 [생명의 샘](SPRINGS.md) 위치로 이동한다. 기존 windvale 방문 기록과 return_windvale 잔량은 windhaven으로 합친다. 구 ID 호출과 포탈도 허용하며 UI에서는 새 ID만 사용한다.

## 귀환 예정지 조회
```js
const api = window.LeafConsumables;
const result = api.previewReturn('return_nearest', view.slot);
label.textContent = result.ok ? result.name : result.message;
```
- view는 창을 열 때 받은 snapshot()이다. 모든 귀환 주문서 ID 모두 지원한다. 성공 시 ok, code, map(숫자), mapId(지역 ID), name(마을 이름)을 반환한다. 햇살잎 마을의 mapId는 village다.
- 현재 실제로 사용할 수 있을 때만 목적지가 나온다. 실패 시 ok는 false이고 code와 message는 use와 동일하다. 주문서 외 아이템은 unknown이다. 슬롯, 재고, 공용 대기시간, 이동 제한, 방문 기록을 검사한다. 가까운 마을 주문서만 포탈 경로를 확인한다.
- 선택 또는 설명 표시 시 조회한다. 저장, 차감, 창 닫기, 이동을 하지 않는다. 실제 use(id, slot)는 최신 상태로 다시 판정한다. 조회 결과를 loadMap에 전달하지 않는다.
- [바람결 상점 규격](WINDHAVEN-SHOPS.md)을 참고한다.
