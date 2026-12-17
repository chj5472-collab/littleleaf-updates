# 모험가 장비 연동 규격

③의 독립 모형 b490583과 [①의 연결 기준](../equipment-link/AGREEMENT.md)을 통일했다. [연결 시험](bridge.cjs)은 메모리 안에서만 실행한다. 실제 게임 저장, 전투, 아이템 지급과 소급 지급은 연결하지 않는다.

## 1. 무기와 퀘스트

| 구분 | 값과 처리 |
|---|---|
| Lv.1 낡은 단검 | 장착 칸 `blade`가 null일 때 원본 단검을 그린다. `worn_dagger`는 그림 선택용 키다. 아이템 생성, 공격력, 판매, 분해, 도감 등록은 없다. |
| Lv.3 무쇠 단검 | 아이템 ID `iron_dagger` · 퀘스트 ID `knife` · 보상 키 `story.knife` · 1개 |
| 직접 착용 | 가방에 지급한 다음 무기 칸에 해당 장비의 uid를 직접 선택한다. 자동 착용하지 않는다. 해제하면 낡은 단검이 보인다. |
| 빈손 연출 | `weaponVisible:false`일 때 낡은 단검과 착용한 단검을 모두 숨긴다. 장착 칸, 도감, 능력치는 그대로 유지한다. |

1. ①은 정상 보고 가능 여부를 확인한 뒤 `Story.complete`의 보상 기록, 단계 교체, 코인 반영과 `gainXP`보다 먼저 `link.startKnife({quest:'knife', slot, force, replay}, p)`를 호출한다. 내부에서 beforeComplete를 한 번 호출한다. 지급할 수 없는 상태에서 먼저 진행도를 저장하면 재시도할 수 없다.
2. ③의 `grantOnce({slot, rewardKey:'story.knife', quantity:1})`가 동기적으로 `granted`, `alreadyGranted`, `retry`를 돌려준다. 정상 보고에서 앞의 두 경우만 진행한다. 가방이 가득 차면 같은 보고 단계에서 재시도한다. F8 강제 진행과 대사 다시 보기에는 지급하지 않는다. 반환된 status가 pass이고 lesson이 있으면 해당 uid로만 직접 착용 안내를 진행한다. 기존 구매품 보유와 퀘스트 보상 수령은 별개다.
3. ①은 지급과 퀘스트 완료를 같은 캐릭터 본문에 저장한다. 경험치 지급 함수도 저장을 유발하므로 그 전에 상태를 완성한다. 코인과 경험치는 기존 스토리 보상 경로에서만 지급한다. 단검 지급 뒤 직접 착용 수업을 시작하는 시점과 재접속 시 수업 복원은 ①이 담당한다.
4. 장비 수업 성공 기준은 지급 직후의 자동 선택 없이 직접 무쇠 단검을 착용한 상태다. 장비실에서는 별도 실습 객체에서 일괄 착용을 막고 직접 장착을 검사한다. Lv.6 레온의 장비 비교 완료 여부와 구분한다.

## 2. 캐릭터별 데이터

①은 활성 캐릭터 저장 본문의 `p.gear`를 저장·복구한다. ③은 해당 객체 안의 구조와 장비 조작을 담당한다. 프로토타입은 독립된 메모리 객체로 같은 형태를 시험한다. 아래는 Lv.3 지급 직후의 예다.

```json
{
  "version": 1,
  "equipped": {"blade":null,"hat":null,"shirt":null,"pants":null,"gloves":null,"boots":null,"cape":null},
  "inventory": [{"uid":"g1","itemId":"iron_dagger","enhance":0,"options":[]}],
  "collection": ["iron_dagger"],
  "claimed": {"story.knife":true}
}
```

- `equipped`는 보유 개체의 uid를 참조한다. `inventory`가 소유 개체의 원본 목록이다. 착용할 때 복제하지 않는다. 같은 장비를 두 개 보유하면 uid는 서로 다르다.
- `collection`은 최초 획득한 itemId의 중복 없는 목록이다. `claimed`는 장비 보상 키별 지급 이력이다. 판매 후에도 유지한다. 기존 스토리의 경험치·코인 이력과 구분한다.
- 구버전에 `p.gear`가 없으면 빈 객체를 캐릭터마다 새로 만든다. 삭제 후 같은 슬롯에 새 캐릭터를 만들면 이력을 상속하지 않는다. 실제 복구 구현 시 uid 중복, 끊어진 참조와 버전을 검사한다. 소급 대상은 정상 완료 이력 `p.story.history.knife`에 유효한 xp·coins가 있고 장비 지급 이력이 없는 경우다. 이번에는 자격만 검사하고 지급하지 않는다.
- 기존 `p.equipment`, `p.loot`, `p.story`를 장비 저장에 사용하지 않는다. 코인은 `p.coins` 하나만 사용한다. 전직할 때 기존 직업 장비 처리와 스킬을 유지한다.

## 3. 드롭 판정

[② 지역 정보](../../story-dev/FIELD-LINKS.md)의 키를 사용한다. ①은 `Story.killed`에서 사망을 확인한 뒤 진행도 변경·저장·개체 제거 전에 `link.defeated`를 호출한다. 현재 퀘스트의 권장 레벨을 `dropLevel`에 전달한다. 실제 개체의 `level`과 다를 수 있다.

```js
// ①의 연결 코드가 ③에 전달할 이벤트 예시
equipment.onDefeat({
  slot:0, source:'story', monsterId:'grass_slime', scene:'hill', quest:'stone',
  dropLevel:2, boss:false, kind:'rock', level:1
})
```

| monsterId | scene / quest / dropLevel | boss |
|---|---|---|
| `grass_slime` | farm / grass / 1, hill / stone / 2, wind / rage / 5, training / skill / 6 | false |
| `mushroom_slime` | mushroom / hunt / 7 | false |
| `crystal_slime` | crystal / test / 9 | false |
| `corrupted_crystal_slime` | cave / boss / 9 | true |

- ①은 동일한 연결 객체를 유지해 처치 개체별 한 번만 전달한다. `source === 'story'`인 자연 생성과 보충 소환만 포함한다. F8 직접 소환은 제외한다. 기존 `dropRewards`를 중복 호출하지 않는다.
- ③은 전달받은 이벤트 객체의 재사용을 한 번 더 검사한다. `source`나 `dropLevel` 누락, 지역·퀘스트·종류·보스 여부 불일치는 지급 없이 종료한다. 매번 새 이벤트 객체를 만들어 보내는 경우의 개체 중복 차단은 ①이 담당한다.
- ③은 일치한 표에서 코인을 한 번 더하고 장비를 한 번 추첨한다. 가방이 가득 찼을 때는 `inventory`에서 해당 개체에 `pending:true`를 표시한다. 공간 확보 후 `collectPending()`으로 수령할 때 도감 등록이 가능하다. 그전에는 장착할 수 없다. 퀘스트 단검은 대기열을 사용하지 않는다.
- 실제 장비 목록과 확률은 미확정이다. 기본 표는 비어 있다. 시험 시에만 `trialDrops(지역별 아이템 ID)`로 ①의 제안값을 넣는다. 무쇠 단검은 제외한다. 코인 범위에서 정수 하나를 균등 추첨하고 장비 추첨은 별개로 처리한다.

| 지역 | 농장 | 언덕 | 숲 | 수련장 | 버섯숲 | 수정숲 | 동굴 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 장비 시험 확률 | 5% | 5% | 7% | 7% | 8% | 10% | 100% |
| 코인 시험 범위 | 1~2 | 1~3 | 2~4 | 2~5 | 3~6 | 4~7 | 15~25 |

## 4. 능력치

`getBonuses(slot)`은 항상 `{attackFlat, attackPct, walkPct}`를 반환한다. 슬롯 불일치나 적용 효과가 없을 때 각 값은 0이다. 퍼센트 5는 5%다. ③은 장비 자체와 옵션, 조건을 충족한 세트와 도감 보상 단계별 기여분을 한 번씩 합산한다. 고정 무기 공격력은 `attackFlat`에 포함한다. 기존 직업 무기나 직업 버프는 반환값에 포함하지 않는다.

```text
공격력 = (기존 직업 배율 적용 전 기본값 + attackFlat) × 기존 직업 배율 × (1 + attackPct / 100)
보행 속도 = 기존 일반 보행 속도 × (1 + walkPct / 100)
```

①은 기존 무기 공격력과 신규 무기 고정치를 같은 무기에 이중 적용하지 않는다. 전직 후 모험가 무기분을 기존 직업 무기에 더하지 않는다. 점프, 이동기, 넉백, 투사체에 보행 보너스를 적용하지 않는다. 무기용 별도 공격력 함수는 필요 없다. 일반 7종에 자동 세트 효과를 넣지 않았다. `trial:true`일 때만 ①이 제시한 무쇠 단검 +4, 착용 공격력 15% 및 보행 10% 상한, 도감 7종마다 공격력 +1%p(최대 4%)를 시험한다. 직업이 있으면 착용 효과를 제외하고 도감 효과를 유지한다. 화면의 +4와 도감 +1%는 시험값이다.

## 5. 상점과 장비 비교

기존 `link.interact` 호출 규격을 유지한다. 상점과 장비 비교창의 실제 구현은 후속 작업이다.

| 진입점 | ①의 입력 | ③의 창 요청 |
|---|---|---|
| 던컨의 대장간 | `Story.shopAt()`의 village / duncan | `openShop({shop:'duncan'})` |
| 모닥불 야영지 | `Story.shopAt()`의 camp / camp | `openShop({shop:'camp'})` |
| Lv.6 레온 | training / leon / gear | `openCompare({quest:'gear'})` |

창 열기의 true는 열기에 성공했다는 뜻이다. ①의 `link.onWindowClosed(listener)`를 통해 창마다 한 번 통지한다. 독립 연결 시험은 장비창·상점·비교창을 한 번에 하나만 열고 닫기, 취소, 확인과 구독 해제를 검사한다. 실제 UI와 월드 입력 복원은 후속 작업이다. 비교 취소·닫기는 `compared:false`다. 열 때와 같은 캐릭터 및 단계에서 비교 확인을 마친 경우에만 `compared:true`로 검사한다.
