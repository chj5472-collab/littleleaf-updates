# 바람결 마을 메인 퀘스트 24개

개발판의 events/windhaven-quests.js가 24개 정의와 진행 API를 제공한다. events/chapter.js가 검은 잎새 보고부터 전망대 전직 보고까지 필드와 진행을 연결한다. 기존 레온 의뢰를 이미 시작한 캐릭터는 기존 경로를 유지한다. 두 경로의 보상을 동시에 지급하지 않는다.

## 저장과 호환

story.js의 state()가 기존 퀘스트를 바꾸면서 id, status, count를 초기화하고 journal을 이어받는다. 기존 items의 검은 잎 또는 history.ash가 있으면 새 경로를 조회할 수 있다. 기존 캐릭터를 임의로 재배치하지 않는다. 첫 수락부터 p.story.journal.windhaven에 version 1, index, active.counts, active.seen, items, history를 저장한다. 보고 기록과 함께 p.story.history에 windhaven:01~24 보상 영수증을 저장한다. 레벨은 권장치이며 19번에서 10레벨을 검사한다.

## ② 필드와 ① 진행 처리

- LeafWindhaven.list()는 전체 정의 사본을 반환한다. giverMapId와 npcId는 수락, objectives의 mapId는 진행, reportMapId와 reportNpcId는 보고 위치다. player는 독백이다. hall, mentor, ridge는 전당, 교관 방, 전망대의 논리 ID다.
- LeafWindhaven.accept(slot,id,npcId), record(slot,id,{kind,key,objectId,npcId}), report(slot,id,npcId)는 성공 시 true를 반환한다. 실제 맵은 p.map에서 읽는다. 호출자는 거리와 이벤트 발생 여부를 확인하고 한 사건당 한 번 호출한다. 대화가 곧 목표나 보고인 경우 같은 대화에서 순차 호출한다.
- 같은 phase는 순서가 자유롭다. 다음 phase는 이전 목표를 모두 채우면 열린다. inspect에는 ②가 정한 서로 다른 고정 objectId, deliver에는 레온 npcId가 필요하다. return은 주문서 이동 성공 후, trial은 모험가 복원 후 호출한다. 수집은 실제 획득마다 한 번 호출한다.
- 17~20번 레온의 의뢰와 보고 거점은 야영지 X480이다. 오염된 수정 조사 시작은 수정숲이다. 20번은 동굴에서 자체 보고하고 21번에 마을에서 레온에게 보고한다.

## ③ 화면과 인벤토리

LeafWindhaven.snapshot()은 시작 조건 충족 시 slot, current, items, history를 반환한다. current는 available, active, ready 순서로 변하고 마지막 보고 뒤 null이다. targetMapId는 다음 행동 위치다. 레벨 달성 목표는 장소 제한이 없다. 여러 목표는 objectives의 count, total, phase를 읽는다. 새 경로에서는 퀘스트 목록과 추적창이 현재 목표와 완료한 의뢰를 표시한다.

LeafQuestItems.snapshot()은 5종의 id, name, count, sellable, usable 사본을 반환한다. count가 양수인 항목만 표시한다. 버섯갓 10개는 보고 시 오염된 버섯갓으로 바뀌고 레온 보고 시 소진된다. 수정 파편은 보고 시 소진하며 두 잎새는 보존한다. 일반 인벤토리와 코인에 영향을 주지 않는다.

## 개발판 진행 기준

- 5~9레벨은 레벨별 필요 경험치를 해당 레벨 의뢰 수로 나누며 정수 나머지를 포함한다. 10레벨 의뢰는 코인만 지급한다. 코인은 권장 레벨에 5를 더한 수치다. 19번 자유 수련은 수정방울 한 마리당 4 EXP다.
- 6번 수락 시 레벨 5에서도 훈련장에 진입한다. 7번은 체력 또는 정신에 수련 포인트 1점을 직접 투자하며 전직 후에도 유지한다. 8번은 가방에서 단검 두 자루를 비교하고 강한 무기를 직접 장착한다.
- 12번은 지급한 주문서로 귀환해야 한다. 13번과 17번의 수집은 실제 줍기 완료 시 집계한다. 18번은 수정 3곳과 입구 발견을 별도로 기록하고 20번 수락 후 동굴을 연다.
- 23번은 체험 중 적중 후 모험가로 복귀해야 한다. 24번은 전당, 전망대, 교관 방에서의 전직을 거쳐 전망대 레온에게 보고한다.
- chapter.test.cjs는 화면 입력과 대화 종료 등을 모의 실행한다. 실행기 기준 파일 검사와 실제 윈도우 플레이는 별도 검증 대상이다.
