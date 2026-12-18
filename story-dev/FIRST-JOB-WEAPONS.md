# ③ 1차 직업 전용 무기 원화 및 검수 목록

기존 FIRST-JOB-ARMOR.md의 8개 전용 세트와 FIRST-JOB-EQUIPMENT.md의 13개 모션 키를 조합한 26종의 무기 원화다.

- 전사 lion / citadel: 대검, 쌍검, 검과 방패 (6)
- 마법사 stars / sun: 지팡이, 마법서, 디스턴스 스태프, 마력 보주 (8)
- 궁수 grove / falcon: 단궁, 장궁, 쇠뇌 (6)
- 격투가 tiger / dragon: 붕대, 가죽 권갑, 철제 권갑 (6)

F8 → 장비실 · 가방 · 도감 → 전용 무기에서 직업 필터와 장비 ID를 확인한다.
아틀라스는 384×768 RGBA PNG, 96×96 타일이다. 도트 원화의 투명 영역과 배치 좌표를 보존한다.
원화 생성기 및 전체 시안은 art-source/story/gear/first-weapons에 보관한다.
LeafFirstWeapons.list(job) / get(id, job)는 읽기 전용이다.
ID는 직업_세트_기존무기키로 구성되고 kit는 기존 애니메이션 키이다.
쌍검·검방패·권갑은 각각 한 아이템 정의이며 인벤토리나 전투 시스템 수정은 없다.
공격력, 요구 레벨, 드롭처, 세트 보너스와 실제 장착 연동은 미정이다.
현재 그림은 아이콘 원화로, 프레임별 손잡이·시위·방패·손가락 가림 합성은 후속 검수 대상이다.
게임 저장, p.equipment.weapon, p.gear, 퀘스트, 기존 몬스터·스킬에는 변경이 없다.
개발판 자동 갱신은 story-dev/update.cjs가 dist 파일의 Git blob 해시로 확인한다. 정식판 배포 대상과 별개이다.

검사: 생성기 26개 고유 ID 및 알파, node --test story-dev/gear-first-weapons.test.cjs.
DOM 모의 환경에서 전체 26종, 마법사 8종, 상세 선택 확인. 실제 Chromium 실행 환경에는 브라우저 바이너리가 없어 Windows 실행판/실제 프레임 확인은 미실시.
