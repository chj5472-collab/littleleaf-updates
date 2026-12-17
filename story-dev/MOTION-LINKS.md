# 앞뜰과 NPC 모션 연동

② 맵 및 캐릭터 개발실 · 개발 브랜치 `feature/story-renewal` 전용

개발판을 완전히 닫고 `Start-Story.cmd`로 다시 연 뒤 **빈 슬롯에 새 모험가를 생성**한다. 오프닝 후 나무 아래에서 시작한다. 집은 오른쪽에 있다. 진행 중인 캐릭터는 기존 위치와 퀘스트를 유지한다. F8의 맵 이동으로 앞뜰 풍경을 확인할 수 있지만 프롤로그는 새로 시작하지 않는다. 기존 캐릭터의 단계 초기화는 필요 없다.

## ① 메인 및 시스템 개발실

| 구분 | 내용 |
|---|---|
| 필요한 작업 | 기상과 손바닥 연출의 대사 진행 속도 검수. 수면 한 주기를 온전히 보여 줄 경우 시작 시간 조정 |
| 이유 | 기존 첫 대사까지 약 1.3초이고 수면 한 주기는 3.6초다. Space를 빨리 누르면 다음 자세로 넘어간다. |
| 이미지 규격과 적용 조건 | 추가 원화 불필요. 앞뜰 `homeYard` 월드 (456,574), 문 (1756,574). 모션 표시는 `StoryEvents.art()`의 id와 ms를 사용한다. |
| 우선순위 | 프롤로그 연출 확정 전. 현재 게임에서 바로 재생할 수 있다. |

> ②에서 앞뜰과 엘리나 실내, 남녀 수면·기상·손바닥, NPC 6종을 연결했어. 기존 대사와 입력 처리, 퀘스트 진행은 유지했어. story-dev/MOTION-LINKS.md의 art 표시를 유지해 줘. 지금은 첫 대사 전 약 1.3초만 잠든 모습이 보여. 한 호흡을 온전히 보여 주려면 수면이 보이는 시간을 3.6초로 확보하고 수면 시작 오프셋을 0으로 맞춰 줘. 기상 중 빠른 대사 넘김과 Esc도 확인해 줘. NPC 그림은 이미 이동 거리를 따라가니 추가로 상하 이동이나 다리 회전을 넣지 않아도 돼.

[앞뜰 연결](ELINA-YARD.md)과 [상점·몬스터 키](FIELD-LINKS.md)를 참고한다. 활성 상태는 `dream` → `homeYard`의 `prologue='wake'`에서만 적용한다. 다음 표의 표시는 진행 데이터를 만들지 않는다.

| 기존 연출 | art | 시트와 재생 |
|---|---|---|
| 처음 화면이 열림 | sleep | 수면 주기의 2300ms 지점부터 재생해 첫 대사 직전에 날숨을 마침 |
| 첫 독백 | wake | 0–23. 마지막에 앉은 자세 유지 |
| 손바닥 독백 | palm | 0–4. k=4에서 다음 대사까지 손바닥을 봄 |
| 엘리나의 부름 | rise | 같은 palm 시트의 1100ms 지점인 k=5에서 재개. 5–11은 900ms로 일어나고 마지막에서 대기 |

`rise`는 연출 표시 이름이며 장비실의 모션 ID는 계속 `palm`이다. 대사를 넘기면 다음 표시로 바로 전환한다. 카메라 이동 중에도 현재 표시의 시계가 이어진다. Esc·완료·취소 시 장면의 표시가 해제된다. 이동할 때 기존 필드 모션으로 돌아간다. 현관에서 ↓를 누르면 기존 검은 잎 연출 후 `home` (220,574)으로 이동해 엘리나와 대화한다.

[표시 모듈](dist/maps/story-motion-art.js)은 장면별 시트를 준비한다. [이동 모듈](dist/events/actors.js)의 기존 그림자와 먼지 다음에 그린다. 전용 시트가 없거나 아직 준비되지 않은 자세는 원래 출력 경로를 사용한다. 이동은 거리 기준이며 대기는 시간 기준이다. 그림을 화면 밖에서 생략해도 이동과 완료 처리는 계속된다.

| [NPC 시트](../art-source/story/motions/sheets/npc) | 재생 | 확인 장면 |
|---|---|---|
| elina-walk.webp | 78px마다 한 걸음 주기 | 별꽃 의뢰 수락 후 귀가 |
| robin-idle.webp | 2.18초 | 작은 언덕, 다급한 외침 |
| robin-run.webp | 132px마다 한 달리기 주기 | 별꽃 완료 후 경보, 출발 |
| leon-idle.webp | 2.96초 | 바람이 머무는 숲, 수련장, 야영지 |
| leon-walk.webp | 78px마다 한 걸음 주기 | 분노 단계 완료 후 접근 |
| mia-idle.webp | 3.30초 | 다친 상처 |

NPC는 각 12프레임, 256×256, 기준점 (128,240), 오른쪽 원본이다. 로빈의 달리기 k=5,11은 양발이 뜬다. 엘리나 대기는 기존 원본을 쓴다. [접지 및 대기 시간](../art-source/story/motions/anchors/npc-motions.json)에 각 칸의 정보가 있다.

## ③ 장비 및 인터페이스 개발실

| 구분 | 내용 |
|---|---|
| 필요한 작업 | 남녀 3개 ID를 등록하고 신체 마스크와 부위별 가림을 검수 |
| 이유 | 손이 상의나 무릎 앞을 지나며, 반대 손이 몸 뒤로 숨는 구간이 있다. |
| 이미지 규격과 적용 조건 | 무손실 투명 WebP 한 줄, 400×400, 기준점 (200,380), 오른쪽 원본. 합성 칸 560×520에서는 (80,92)를 한 번 더함 |
| 우선순위 | 장비 합성 연결 전. 현재 빈손 기본 복장 재생은 독립적으로 동작한다. |

> ②에서 남녀 sleep·wake·palm을 개발판에 연결했어. art-source/story/motions/sheets/adventurer/의 원화와 art-source/story/motions/anchors/의 각 ID별 JSON을 등록해 줘. rise는 palm 5–11번이야. 무기 값은 null, weaponVisible은 false이고 손잡이도 없어. 기존 단검 제거 보정을 적용하지 말고 착용 정보와 능력치는 유지해 줘. farHandHidden인 프레임은 반대 손을 그리지 말고, 남자는 가까운 손, 여자는 반대 손으로 손바닥을 보는 구간의 장갑·옷깃·머리카락 가림을 확인해 줘. 기존 필드 모션 7종은 유지해 줘.

| ID | [남녀 별도 시트](../art-source/story/motions/sheets/adventurer) | 프레임과 시간 | 칸별 좌표와 가림 |
|---|---|---|---|
| sleep | male-sleep.webp, female-sleep.webp | 각 12 · 3600ms 반복 | [sleep-anchors.json](../art-source/story/motions/anchors/sleep-anchors.json) |
| wake | male-wake.webp, female-wake.webp | 각 24 · 2400ms 단발 | [wake-anchors.json](../art-source/story/motions/anchors/wake-anchors.json) |
| palm | male-palm.webp, female-palm.webp | 각 12 · 2000ms 단발, 대사 대기 별도 | [palm-anchors.json](../art-source/story/motions/anchors/palm-anchors.json) |

- `motions[id][male 또는 female][k]`를 사용한다. k는 0부터 센다. 셀 안에서 오른쪽과 아래가 양수다. `startMs`는 시작 시점, `ms`는 칸의 지속 시간이다. 단위 배율은 124 × 0.85 ÷ 기준 높이(남 338, 여 334)이다. 최종 합성 후 왼쪽 방향만 한 번 반전한다.
- `brow` 머리, `cape` 목 뒤, `shoulder` 어깨, `elbow` 팔꿈치, `gripZone` 가까운 손, `freeHandZone` 반대 손, `hip` 골반, `knees` 양 무릎, `bootTops` 양 장화 윗단이다. `hatRad`, `shoulderRad`, 장화 각도는 라디안이다. 가려진 반대 손은 `farHandHidden=true`이며 `freeHandEstimated=true`인 좌표는 작화상 추정값이다. 보이는 장갑을 만들지 않는다.
- 합성 순서는 뒤쪽 장비(drawBack) → 빈손 기본 복장(base) → 부위별 외형(drawOutfit)이다. 무기 레이어는 생략한다. 세 동작 모두 `weaponVisible=false`, `guard=null`, `bladeRad=null`, `bladeLength=null`이다. 무기 장착 데이터를 지우지 않는다.
- 수면은 받친 팔 위로 뺨과 머리가 겹친다. 기상은 양손으로 바닥을 짚다가 k=15부터 반대 손이 몸 뒤로 들어간다. palm k=1–5에서 남자는 가까운 손이 상의 앞으로, 여자는 반대 손이 가슴 앞으로 올라온다. k=6–10은 무릎과 허벅지 앞의 손, k=11은 다시 가려지는 반대 손에 유의한다. sleep 0과 wake 0, wake 23과 palm 0은 각각 같은 그림이다.
- 원화와 좌표는 [제작 자료](../art-source/story/motions)에 따로 두었다. 배포용 묶음은 [생성 코드](../art-source/story/motions/pack.cjs)로 만들며, 디코딩한 픽셀이 원본과 일치하는지 검사한다. 게임은 현재 성별 또는 지역에 필요한 파일만 준비한다. 성별 파일 한 장은 RGBA 기준 약 29.3 MiB, NPC 묶음 한 장은 9 MiB다. `node --test story-dev/motion-art.test.cjs`로 시트 크기, 시간, 좌표, 무기 숨김, 이동과 대기 프레임을 대조한다.

## 개발판 자동 업데이트용 묶음

[게임용 WebP](dist/assets/story/motions) 4장을 사용한다. 원화와 좌표는 업데이트하지 않아 첫 실행의 파일 요청 수를 줄인다. ③은 위의 한 줄 시트를 사용하고, ①에서 묶음을 직접 참조할 경우에만 다음 시작점을 적용한다. 복원할 때는 이 저장소에서 Node.js와 sharp를 준비한 뒤 `node art-source/story/motions/pack.cjs`를 실행한다.

| 파일 | 크기 | 모션별 시트 시작 좌표 |
|---|---|---|
| male.webp, female.webp | 9600×800 | sleep (0,0) · wake (0,400) · palm (4800,0) |
| flowers.webp | 3072×768 | 엘리나 걷기 (0,0) · 로빈 대기 (0,256) · 달리기 (0,512) |
| village.webp | 3072×768 | 미아 대기 (0,0) · 레온 대기 (0,256) · 걷기 (0,512) |
