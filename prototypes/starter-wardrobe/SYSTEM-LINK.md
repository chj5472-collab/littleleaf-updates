# ① 메인 및 시스템 개발실에 전달하는 모험가 장비 연동 규격

③ 장비 및 인터페이스 개발실 · 1차 규격 · 장비실 기준 `1c6ada1` · 개발판 확인 `be30022`

[① 연동 초안](../equipment-link/README.md)과 [연결 코드](../equipment-link/story-equipment.js)의 기존 함수명과 반환값을 유지한다. [② 상점 및 몬스터 정보](../../story-dev/FIELD-LINKS.md)를 사용한다. 현 장비실은 외형 확인용이다. 아래 ID와 저장 구조는 ③이 구현할 기준이며 실제 지급이나 저장은 아직 실행되지 않는다.

| 항목 | ①에 요청하는 내용 |
|---|---|
| 필요한 작업 | 캐릭터 저장 본문에 장비 필드 포함, 정상 퀘스트 완료와 실제 처치 시점 연결, 상호작용과 창 종료 시 입력 처리, 전투 보너스 1회 반영 |
| 필요한 이유 | 전직이나 퀘스트 진행에 의한 장비 초기화, 보상 중복, 창을 열자마자 수업이 끝나는 문제 방지 |
| 이미지 규격 및 적용 조건 | 새 이미지 불필요. ③ 모듈이 준비될 때까지 현 개발판 진행을 유지한다. 장비가 없는 기존 저장 파일도 열려야 한다. |
| 우선순위 | 먼저 저장 위치와 창 종료 통지에 합의한다. 실제 호출은 ③ 구현 후 함께 검증한다. |

## 1. 무쇠 단검과 저장

| 용도 | 키 | 의미 |
|---|---|---|
| 퀘스트 | `knife` | Lv.3 던컨의 나만의 작은 검 |
| 보상 기록 | `story.knife` | 캐릭터당 한 번 지급하는 퀘스트 보상 |
| 아이템 정의 | `adv_iron_dagger` | 무쇠 단검. 같은 장비를 구매해도 아이템 ID가 같다. |
| 착용 칸 | `blade` | 장비실의 무기 칸. 장비 개체의 uid를 참조한다. |
| 저장 경로 | `p.adventurerGear` | 현재 캐릭터 저장 본문 안의 독립 필드. 첫 버전은 1이다. |

아래는 지급 직후 자동 착용하지 않은 상태의 예다. `g1`은 예시 개체 ID다.

```json
{
  "version": 1,
  "items": [{"uid":"g1","itemId":"adv_iron_dagger","enhance":0,"options":[]}],
  "equipped": {"blade":null,"hat":null,"shirt":null,"pants":null,"gloves":null,"boots":null,"cape":null},
  "catalog": ["adv_iron_dagger"],
  "grants": {"story.knife":true},
  "pendingDrops": []
}
```

- ①은 개발판의 기존 캐릭터 저장 함수가 명시적으로 나열하는 `p` 필드에 `adventurerGear`를 추가한다. ③은 필드가 없는 캐릭터를 위해 새 빈 객체를 만들고, 버전과 참조를 검사한다. 새 캐릭터마다 배열과 객체를 새로 만든다. 슬롯 번호만으로 외부 지급 기록을 만들지 않는다.
- `p.equipment`는 전직과 직업별 초기화 과정에서 다시 설정된다. `p.story`도 퀘스트 완료 시 교체된다. 두 객체와 기존 재료 보관용 `p.loot`는 그대로 둔다. 코인은 기존 `p.coins`를 사용한다.
- `items`에는 소유한 개체를 한 번씩 보관한다. 같은 종류의 두 단검은 서로 다른 uid를 받는다. 장착 시 복제하지 않는다. 판매해도 도감과 퀘스트 지급 이력은 유지한다. 도감은 itemId별 1회 등록한다. 세트 효과와 도감 합산 수치는 매번 원본 정보에서 계산한다.
- 기존에 `knife`를 끝낸 캐릭터의 소급 지급은 ①과 협의 전까지 보류한다. 전직 후 기존 직업 무기와 모션을 유지한다. 장비실에서 무기 해제 시 보이는 원본 단검은 도감 등록이나 공격력 지급의 근거가 되지 않는다.

## 2. 퀘스트와 몬스터 보상

### Lv.3 무쇠 단검

1. ①이 `Story.complete`의 정상 완료 조건을 확인하고 단계 교체 전에 `link.beforeComplete({quest:'knife', slot, force, replay})`를 호출한다. `slot`은 현재 활성 캐릭터 슬롯이다.
2. ③의 `grantOnce({slot, rewardKey:'story.knife', quantity:1})`가 동기적으로 지급 이력을 먼저 검사한다. 이미 받았다면 `alreadyGranted`, 정상 지급 시 `granted`, 공간 부족이나 슬롯 불일치 시 `retry`를 반환한다. 구매나 드롭으로 먼저 얻은 단검은 퀘스트 지급을 막지 않는다.
3. 정상 진행에서 `pass`이면 ①이 퀘스트를 진행하고 장비·도감·지급 기록과 함께 같은 저장 본문에 기록한다. `retry`이면 보고 가능한 단계에 머문다. 지급 도중 ③이 별도로 저장하지 않는다. F8 강제 완료와 다시 보기는 지급하지 않는다. `unavailable`은 연동 전 상태다.

### 실제 처치 시 드롭

①은 `Story.killed`에서 사망 판정 뒤, 진행도 증가·저장·개체 제거 전에 한 번 호출한다. 캐릭터를 플레이하는 동안 같은 연결 객체를 재사용해야 내부 WeakSet이 중복 호출을 막는다.

```js
link.defeated(m, {
  slot: activeCharacterSlot, scene: currentSceneId, quest: currentQuestId,
  source: m.source, kind, monsterId: m.monsterId
})
```

- `currentSceneId`와 `currentQuestId`는 호출 시점의 지역과 퀘스트 ID를 나타내는 예시 변수다. `m.storyMob`이 참이고 `m.alive === false`, `m.source === 'story'`인 개체만 처리한다. 자연 생성과 보충 소환은 포함하고 F8 직접 소환은 제외한다. 같은 종류의 새 개체는 새 보상 기회를 갖는다.
- 연결 코드가 출처를 검사한 다음 ③의 `onDefeat({slot, scene, quest, monsterId, kind, boss, level, x, y})`를 호출한다. 이 단계에는 `source`가 다시 전달되지 않는다. `true`는 처치 처리 요청을 전달했다는 뜻이다. 실제 장비 당첨 여부와 구별한다.
- ③은 몬스터 종류, 지역, 퀘스트, 보스 여부로 표를 선택하고 장비와 코인을 각각 한 번 판정한다. 임시 맵의 `m.level`만으로 보상 등급을 정하지 않는다. 표에 없는 조합은 보상을 만들지 않는다. 기존 `dropRewards`를 중복 호출하지 않는다.
- ③의 1차 지급 방식은 자동 획득이다. 코인은 즉시 잔액에 더한다. 장비는 가방에 넣고 도감에 등록한다. 공간이 부족하면 추첨이 끝난 장비를 `pendingDrops`에 저장하고 공간 확보 후 같은 개체를 수령할 때 도감에 등록한다. 재추첨하지 않는다. 퀘스트 단검은 이 대기열을 쓰지 않는다.

| monsterId | 지역과 퀘스트 쌍 | 권장 레벨 | 보스 |
|---|---|---|---|
| `grass_slime` | farm / grass, hill / stone, wind / rage, training / skill | 1, 2, 5, 6 | 아니요 |
| `mushroom_slime` | mushroom / hunt | 7 | 아니요 |
| `crystal_slime` | crystal / test | 9 | 아니요 |
| `corrupted_crystal_slime` | cave / boss | 9 | 예 |

## 3. 상점과 비교창

①이 대화·메뉴·다시 보기 중 입력을 거른 후 호출한다. 상점 좌표는 복사하지 않는다. 창 열기에 성공하면 월드 입력을 잠시 멈추고, 실패하면 잠그지 않는다.

| 진입점 | ①이 호출 | ③이 받는 호출 |
|---|---|---|
| 던컨의 대장간 | `Story.shopAt()` 결과가 있을 때 `link.interact({scene, target, quest, replay})`로 village / duncan 전달 | `openShop({shop:'duncan'})` |
| 모닥불 야영지 | 같은 방식으로 camp / camp 전달 | `openShop({shop:'camp'})` |
| Lv.6 레온 | `link.interact({scene:'training', target:'leon', quest:'gear', replay:false})` | `openCompare({quest:'gear'})` |

**종료 통지 제안** — 현재 연결 코드가 전달하는 값은 창 열기 성공 여부뿐이다. ③의 장비 객체에 `equipment.onWindowClosed(listener)`를 추가하는 안을 제안한다. 기존 `link.interact`의 인수와 boolean 반환 형식을 유지할 수 있다.

- ①이 초기화 시 한 번 구독한다. 등록 결과로 받은 함수를 연결 해제 시 호출한다. ③은 창을 열 때 슬롯을 기록하고 동시에 한 창만 허용한다. 열린 창마다 닫힘을 한 번만 알린다.
- 상점 종료 예시는 `{kind:'shop', slot:0, shop:'duncan'}`이다. 비교 종료 예시는 `{kind:'compare', slot:0, quest:'gear', compared:true}`이다. 취소·뒤로가기·닫기는 `compared:false`다. 창 열기 자체는 비교 성공이 아니다.
- ①은 해당 창의 입력 잠금을 해제한다. 열 때의 캐릭터 객체, 슬롯, 퀘스트와 현재 상태가 같고 비교 확인까지 끝났을 때만 `link.beforeComplete({quest:'gear', slot, compared:true})`로 완료를 검사한다. 이전 창의 통지가 새 캐릭터나 다른 단계에 영향을 주면 안 된다.
- ③은 실제 비교 대상이 없을 때 지급·판매·도감 등록이 불가능한 수업용 예시를 제공한다. 비교 취소나 재접속 이후에도 재시도할 수 있게 한다.

## 4. 능력치 계산 경계

③의 `getBonuses(slot)`과 ①의 `link.bonus(slot)`은 모두 `{attackPct, walkPct}`를 사용한다. 5는 5%다. 유효한 각 효과의 기여분을 한 번씩 더하며, 같은 보상 단계나 같은 도감 항목을 중복 계산하지 않는다.

```text
attackPct = 활성 착용 효과의 공격력% 합 + 달성한 장비 도감의 공격력% 합
walkPct   = 활성 착용 효과의 일반 보행 속도% 합
공격력     = 기존 직업 배율까지 처리한 기본 공격력 × (1 + attackPct / 100)
보행 속도  = 장비 보너스 적용 전 일반 보행 속도 × (1 + walkPct / 100)
```

- 무기 자체의 고정 공격력은 기존 기본 공격력의 무기 항목에서 한 번만 반영한다. ③은 모험가용 고정 공격력을 읽는 `equipment.getWeaponAtk(slot)`를 별도 제안한다. 전직 후에는 기존 직업 무기 계산을 유지한다. 고정 공격력과 직업 버프를 `getBonuses`에 넣지 않는다.
- ①은 `basicPower`에서 한 번 적용하고 스킬·피해 표시에서 다시 곱하지 않는다. 일반 보행에만 적용하며 점프, 이동기, 넉백, 투사체에는 적용하지 않는다. 툴팁과 전투가 같은 계산 결과를 사용한다.
- 계산 검증 예시로 기본 공격력 100, 보행 260에 공격력 5%, 보행 2%를 적용하면 105와 265.2가 된다. 이는 테스트 입력이다. 일반 장비 7종은 자동으로 세트로 묶지 않는다. 착용 효과 발동 조건, 실제 수치와 상한, 드롭률, 코인 범위, 소급 지급은 ①과 협의한다.

①의 `link.test.cjs` 5개 테스트는 가상 장비 객체를 사용한다. 실제 통합 시에는 저장 후 재접속, 캐릭터 삭제와 슬롯 재사용, 가방이 찬 상태, 중복 처치, 비교 취소와 재시도까지 확인한다.
