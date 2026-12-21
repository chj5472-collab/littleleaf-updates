# 생명의 샘
## ② 맵 및 연출
- MAPS의 해당 맵에 spring 객체를 둔다. id, x, y, rangeX, rangeY가 필수이며 x와 y는 서 있는 발 좌표, rangeX와 rangeY는 상호작용 중심에서 양쪽까지의 거리다. dry가 참이면 사용하지 못한다. 마을마다 고유한 ID를 사용한다.
- village에는 spring_sunleaf를 등록했다. fire와 ruins에는 같은 ID의 마른 샘이 있다. windhaven은 spring_windhaven으로 등록한다. 일반 입장과 레온 위치는 별도다. 대화 범위가 상인이나 의뢰인과 겹치지 않게 배치한다.
- window.LeafSprings.snapshot()은 샘이 없으면 null이며 있으면 id, mapId, x, y, state, active, near를 반환한다. leaf:spring 이벤트의 detail도 같은 구조다. 최초 진입과 상태 전환 시에만 이벤트를 보낸다. 맵이 바뀌면 기존 연출은 정리한다.
- idle, near, activate, heal, return, revive, dry를 사용한다. activate와 heal은 1.2초, return과 revive는 1.4초 후 거리 상태로 복귀한다. 최초 등록의 시각 효과는 3.12초간 이어지며 실제 회복·저장 시간과는 별개다. 새로 추가하는 샘을 포함해 모든 샘은 최초 등록 시 공통 렌더러의 새싹 축복 연출(leafBlessing)을 사용한다. 맵이나 샘 ID로 등록 연출을 분기하지 않는다. 샘 이름과 상호작용 안내는 Windhaven.canPrompt()가 참일 때만 표시한다. idle, near, dry에서는 효과음과 물의 반복음을 재생하지 않는다. activate, heal, return, revive의 직접 사용 효과음만 이벤트마다 한 번 재생한다.
## ① 게임 규칙
- 대화 키로 최초 활성화와 HP·MP 전체 회복을 함께 처리한다. 이후 부족할 때 다시 회복한다. 미아 수업은 물약 사용을 우선한다.
- p.story.springs.active에 활성화한 ID를 기록한다. last는 마지막 활성화 또는 회복에 사용한 샘이다. 주문서 도착만으로 활성화하거나 회복하지 않는다.
- 1장 진행 중 유효한 마지막 샘으로 부활한다. 미활성, 폐쇄, 마른 샘, 직업 체험, 습격 및 폐허, 장비 회수 중 또는 reviveBlocked 맵은 기존 입구 처리를 유지한다. 귀환 주문서의 returnBlocked와는 별도다.

