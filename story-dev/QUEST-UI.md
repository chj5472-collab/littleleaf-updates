# ③ 퀘스트 일지와 소비 아이템 UI

feature/story-renewal 전용. [퀘스트 공통 규격](QUEST-LOG.md) 및 ①의 2555f15을 기준으로 연결한다.

## 퀘스트

- dist/gear/world-map.js가 journal.css, journal.js, supplies.js를 불러온다. 기존 questPanel, questTitle, questText, questProgress와 HUD 가림 처리를 유지한다.
- 공통 questLog 동작(기본 Q)이 보내는 leaf:quest-toggle을 사용한다. 별도 Q 입력 처리가 없다. 메뉴에서 LeafQuestUI.open(id), close(), toggle(), isOpen(), refresh(true)를 사용할 수 있다. id를 생략하면 현재 선택으로 연다.
- LeafQuestLog.snapshot()으로 목록, 세부 목표, 이력과 보상을 읽고 track(id, on, slot)으로 최대 세 건을 추적한다. 보상 지급과 진행 판정은 ①이 담당한다. 서브와 직업 목록은 등록 전까지 비어 있으며 일일 항목이 있을 때만 일일 탭을 표시한다.
- 위치 확인은 기존 월드맵의 탐험 기록을 따른다. 미방문 지역을 강제로 밝히지 않는다. 경로 안내, 사냥 여행 등 특수 상태에서는 기존 안내를 우선한다.

## 소비와 상점

- LeafConsumables.catalog(), snapshot()에서 설명, 가격, 수량, 남은 공용 대기시간과 판매 목록을 읽는다. 사용과 거래는 use(id, slot), buy(id, quantity, slot), sell(id, quantity, slot) 결과로 갱신한다. 별도 저장이나 귀환 경로 계산을 하지 않는다.
- 인벤토리 소비 탭에서 선택 후 사용하거나 더블 클릭한다. 퀵슬롯에는 기존 키 설정을 이용한다. 혼합 물약은 potion을 유지하고 나머지 supply_<아이템 ID>는 비어 있는 키에 등록할 수 있다.
- 베론 및 야영지에서 공통 판매 목록에 따라 잡화를 연다. 구매·판매 수량, 최대치, 합계와 거래 후 잔액을 표시한다. 기존 장비 21종의 가격과 거래 단위는 그대로다.
- 바람결 마을의 맵 ID는 windhaven이다. 귀환 주문서 ID는 return_windhaven이며 기존 키와 임시 이미지 파일명에는 return_windvale을 유지한다. 과거 수량과 방문 기록 변환은 ①이 처리한다.
- Story.shopAt()의 target이 windhaven_general이고 snapshot().shop이 windhaven이면 잡화 화면을 연다. windhaven_weapon과 windhaven_armor는 각각 무기와 나머지 부위 중 host.price가 승인한 상품만 보인다. windhaven_smith는 host.forge만 연다. 기존 NPC의 거래 권한을 빌리지 않는다.
- ①의 [바람결 상점 규격](WINDHAVEN-SHOPS.md)으로 상호작용, host.open, 가격·거래 및 강화 허용 범위를 연결했다. ②에서 NPC별 이름과 위치, 초상화 경로를 제공한다. 실제 맵 생성 전에는 독립 브라우저에서 임시 상점 좌표와 실제 거래 코드를 사용해 검사한다. 좌표는 UI에 고정하지 않는다.
- 퀘스트 창과 HUD는 objectives의 monsterId를 우선한다. 일반 3종은 512×512 시트에서 128×128, 보스는 896×1792에서 224×224 첫 프레임을 표시한다. 미등록 몬스터 그림은 생략한다. 인물 목표는 targetNpcId로 기존 초상화를 표시한다.
- 월드맵이 공개한 windhaven 지점만 퀘스트 배경으로 assets/story/world-atlas/views/windhaven.webp(448×224)를 사용한다. 월드맵 자체의 96×96 아이콘과 지점 추가는 ②에서 진행한다.
- 소비 탭 선택 영역에 사용·귀환 버튼과 수량, 물약 효과 또는 LeafConsumables.previewReturn(id, slot)의 목적지와 실패 사유를 표시한다. 대기시간 중에는 해당 그룹의 버튼을 잠근다. 실제 사용 시에는 공통 API에서 다시 검사한다.
- 캐릭터 객체별로 마지막 선택을 메모리에서만 기억한다. 소진한 아이템을 다른 항목으로 자동 교체하지 않는다.

## 재현 방법

- sharp가 있는 환경에서 node story-dev/gear-tools/consumable-icons.cjs --check 로 art-source/story/gear/consumables/items.png와 실행 아이콘 8개를 대조한다. 재생성 시 --check를 뺀다.
- Playwright와 Chromium을 준비하고 LEAF_TEST_DIST를 정식판 v1.0.675의 원본 dist 절대 경로로 지정한다. 필요하면 CHROME_BIN을 지정하고 node story-dev/gear-tools/check-journal.cjs 를 실행한다. 임시 브라우저와 로컬 서버에서만 세 건 추적용 시험 데이터를 등록한다.
- Q 열기·닫기, 키 변경, 추적 저장, 보상 수령 이력, 빈 목록, 지도, 세 건 추적, 구매·판매, 더블 클릭, 대기시간과 터치 사용을 검사한다. 실제 캐릭터 저장 파일을 사용하지 않는다.
