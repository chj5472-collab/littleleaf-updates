# 모험가 장비 연동 협의안 · ① → ③

③의 [SYSTEM-LINK.md](../starter-wardrobe/SYSTEM-LINK.md) b490583과 ①의 퀘스트 기록 d0ccf0d 기준. 독립 검증용이며 아래 수치는 플레이 테스트 후 조정한다. ③의 실제 모듈과 통합하기 전에는 호출, 저장 변경, 소급 처리를 실행하지 않는다.

## 저장과 창 종료

③의 p.gear 버전 1, 기존 p.coins, blade 칸, iron_dagger, story.knife를 채택한다. 기존 p.equipment는 직업용으로 유지한다. ①이 저장 필드를 연결하고 ③이 빈 데이터 초기화와 참조 검사를 맡는다.

- equipment.onWindowClosed(listener)는 구독 해제 함수를 반환한다. ①의 link.onWindowClosed가 이를 전달한다. 캐릭터 진입 시 한 번 구독하고 교체·종료 시 해제한다. 장비창은 kind=equipment, 상점은 kind=shop과 shop, 비교창은 kind=compare와 quest=gear, compared를 보낸다. 모두 slot을 포함한다.
- 열기 성공 시에만 ①이 해당 창 입력을 잠근다. ③은 최상위 창 하나만 열고 종료를 한 번 통지한 뒤 다음 열기를 허용한다. ①은 열 때의 캐릭터 객체, 슬롯, 창 종류, 상점 또는 퀘스트를 검사하고 해당 잠금만 해제한다. 거절·Esc·뒤로가기는 compared=false다. 실제 비교 확인 후 같은 퀘스트에서만 완료한다.

## 공격력과 이동속도

- ③의 getBonuses(slot)과 ①의 link.bonus(slot, p.job)은 attackFlat, attackPct, walkPct를 반환한다. 고정 공격력은 attackFlat으로만 전달하고 기존 직업 배율을 곱하기 전에 한 번 더한다. 기본 단검 +0, 무쇠 단검 +4를 제안한다. 전직 후 기존 직업 무기만 계산한다.
- 일반 7종에 자동 세트 효과를 부여하지 않는다. 효과가 명시된 장비만 공격력 +1% 또는 일반 보행 +1%로 먼저 시험한다. 향후 세트 포함 착용 합계는 공격력 15%, 보행 10% 상한이다. 모험가 장비 착용 효과는 전직 후 비활성화한다.
- 캐릭터별 서로 다른 도감 ID 7·14·21·28개마다 공격력 +1%p, 최대 4%를 제안한다. 판매와 전직 후에도 유지한다. 도감 보행 보너스는 0이다.
- ③은 출처별 상한 적용 후 getBonuses(slot)에 attackPct와 walkPct를 합산해 전달한다. ①은 각각 19%, 10%로 한 번 더 범위 검사한다. 고정 무기 공격력을 포함한 기존 공격력에 장비 배율을 한 번 곱한다. 일반 보행에만 속도를 적용한다.

## Lv.3 직접 착용 실습

- 정상 보고에 link.startKnife({quest:'knife',slot}, p)를 한 번 사용한다. 내부에서 beforeComplete를 호출하므로 같은 보고에 두 번 호출하지 않는다. retry이면 보고 단계에 머문다. 강제 진행과 다시 보기에서는 지급과 수업을 생략한다.
- 신규 지급 시 반환된 lesson.uid가 실습 대상이다. 기존 구매품과 구분한다. lesson.text는 안내창에 쓸 문구다. 통합 시 ①이 캐릭터별 미완료 수업 UID만 별도 보존하고 재접속 시 link.knifeLesson(p, slot, uid)로 복원한다. 실습 중 해당 개체의 판매를 막는다.
- ③에서 직접 착용한 직후 ①이 lesson.confirm({player:p,slot,uid,source:'manual'})을 호출한다. 해당 캐릭터의 blade 칸에 지급 개체가 있어야 성공한다. 완료 시 ①은 미완료 UID를 지우고 수업 객체를 폐기한다. 창 닫기, 일괄 착용, Lv.6 비교는 완료 조건이 아니다. 현재는 메모리로만 시험한다.

## 무쇠 단검 소급

link.knifeBackfill(p)는 정상 완료 영수증 p.story.history.knife가 있고 p.gear.claimed['story.knife']가 없는 경우만 참이다. F8 강제 완료, 단계 번호, 레벨, 구매 여부로 판단하지 않는다. 기록 도입 전 세이브는 자동 지급을 보류한다. 나중에 통합할 때만 최초 로드 시 grantOnce로 하나를 지급하고 가방이 가득 차면 재시도한다. 자동 착용과 경험치·코인 재지급은 없다. 판매해도 다시 주지 않는다.

## ③의 드롭 테이블 시험값

| 지역 / 퀘스트 | 권장 레벨 | 장비 1개 확률 | 코인 |
|---|---:|---:|---:|
| farm / grass | 1 | 5% | 1~2 |
| hill / stone | 2 | 5% | 1~3 |
| wind / rage | 5 | 7% | 2~4 |
| training / skill | 6 | 7% | 2~5 |
| mushroom / hunt | 7 | 8% | 3~6 |
| crystal / test | 9 | 10% | 4~7 |
| cave / boss | 9 | 100% | 15~25 |

②의 FIELD-LINKS.md에서 정한 몬스터와 지역·퀘스트가 일치하는 자연 생성 및 보충 개체만 대상이다. ①이 link.defeated에 개체의 source와 현재 퀘스트 권장 레벨 dropLevel을 제공한다. 출처 검사 후 두 필드 모두 onDefeat에 전달한다. ③은 일치하는 표만 적용한다. level은 실제 몬스터 레벨이다. 코인은 범위 내 정수를 균등하게 한 번 지급한다. 장비 추첨과 별개다. 튜토리얼용 무쇠 단검은 드롭에서 제외한다. 공간 부족 시 추첨 완료 장비만 p.gear.inventory에 pending=true로 보관한다. F8 직접 소환은 제외한다. 기존 퀘스트 완료 코인은 유지한다.
