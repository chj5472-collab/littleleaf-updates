# 돌아오지 않는 아버지 · 개발판

전사 1차 전직 후 보리여울 개방, 레벨 18 이상에서 농장주 브루노에게 말을 건다. 메인 의뢰를 먼저 수락하거나 보고해야 하는 경우에는 다시 말을 건다. 밤의 흡혈귀 망토 장비 레벨은 기존 장비 데이터와 같다.

- dist/events/albert-story.js의 LeafFather가 서브 퀘스트와 전용 장면을 담당한다. dist/events/harvest-errands.js의 기존 대화, 필드 표식, 물리 드롭, 가방, 퀘스트 목록에 연결된다.
- side:albert-1 ~ side:albert-7은 캐릭터별 journal.entries에 저장한다. 각 완료 시 receipt로 중복 정산을 막는다. 마지막 보고에서만 장비가 필요하며, 가방이 꽉 찬 경우 비우고 다시 보고한다.
- 기존 side:boar-glen과 side:shadow-cloak은 이미 받은 캐릭터만 계속 진행한다. 가람이 먼저 지급한 망토는 브루노가 다시 지급하지 않는다. 브루노에게 먼저 받은 경우 기존 가람의 의뢰는 경험치와 500코인으로 정산한다.
- barleyFarmNight와 moonlitForest는 1280×720 퀘스트 전용 장면이다. 공개 월드의 맵 번호와 필드 좌표는 변경하지 않는다. 밤 농장 왼쪽은 마을 복귀, 오른쪽은 숲 입장, 숲 왼쪽은 농장 복귀다. 양쪽 이동은 단서 개수와 무관하다. 방향키로 이동하고 Space로 조사한다. Esc로 돌아온 뒤 브루노와 대화하면 진행 중인 단서나 보스전, 재회 장면에서 재개한다. 하워드 회상 도중 나간 경우 하워드와 다시 대화한다.
- 전투는 캐릭터의 최대 체력과 기본 공격, 장비 보너스, 치명타 및 방어를 사용하고 전용 체력으로 진행한다. X 기본 공격, Space 점프, 왼쪽 Shift 회피. 50%와 20%에서 공격 중단, 5%에서 재회로 전환한다. 패배 시 Space로 재도전한다. 필드 스킬 및 소비 아이템은 이 장면에서 사용하지 않는다.
- 컷신은 Space로 다음 장면, Enter로 해당 컷신만 건너뛴다. 단서 조사와 보스전은 건너뛸 수 없다.
- 원본 art-source/albert, 게임용 dist/assets/story/albert. 모션은 ALBERT.md 참조. 전용 배경 두 장과 삽화의 디코딩 용량 합계는 약 18 MiB이며 첫 장면부터 캐시한다.
- 검사 명령은 story-dev에서 node --test albert-story.test.cjs warrior-harvest.test.cjs map-quality.test.cjs cutscene-walk.test.cjs voyage.test.cjs 이다.
