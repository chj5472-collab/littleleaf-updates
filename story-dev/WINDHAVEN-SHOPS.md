# 바람결 마을 상점 연동
## ② 맵 데이터
storyId가 windhaven인 맵의 shops 배열에 아래 필드가 있는 객체를 하나씩 등록한다. 좌표와 상호작용 거리는 맵에서 제공한다. 기존 단일 shop 맵도 유지한다.

```js
{scene:'windhaven', target:'windhaven_weapon', name:'무기 상점', x, y, rangeX, rangeY}
```

기존 상점 기준으로 좌우 80px, 상하 20px를 권장한다. 경계를 포함한다. 상호작용 범위가 겹치면 가장 가까운 상점을 선택하고 같은 거리면 배열 앞쪽이 우선한다. 샘, 레온과 다른 퀘스트 대상의 대화 범위는 피한다.

## ③ 거래 및 UI
| target | 구매 | 판매 및 서비스 |
| --- | --- | --- |
| windhaven_weapon | 고급 무기 1종 | 일반·고급·사냥 무기 매각 |
| windhaven_armor | 고급 방어구 6종 | 모자·상의·하의·장갑·신발·망토 매각 |
| windhaven_general | 물약 5종, 바람결·가까운 마을 주문서 | 공통 소비 아이템 8종 매각 |
| windhaven_smith | 상품 없음 | 장비 강화만 제공 |

- 개발판 기본값으로 야영지 고급 장비와 기존 가격을 사용한다. 사냥 장비는 구매할 수 없다. 판매 보호, 수업용 장비, 보유 코인과 가방 용량 검사는 그대로 유지한다.
- Story.shopAt()은 현재 위치의 상점 객체 또는 null을 반환한다. 기존 대화 키와 상점 버튼은 window.LeafGearUI.openShop()을 사용한다. 인자로 NPC ID를 주지 않는다. 퀘스트 대화와 연출이 우선이며 창이 열리지 않으면 false다.
- 장비 창은 host.open(at), host.price(kind, at.target, itemId), host.perform(kind, detail), host.close()를 사용한다. 구매는 shop, itemId, quoted를 전달하고 판매는 shop, uid, quoted를 전달한다. 가격이 null이면 거래할 수 없다. 대장간은 host.forge를 사용한다.
- 잡화는 LeafConsumables.snapshot().shop이 windhaven일 때 stock을 읽고 buy 또는 sell을 호출한다. 각 창의 기존 슬롯 및 캐릭터 검증을 유지한다. UI에서 코인이나 저장 데이터를 직접 수정하지 않는다.
- 상점 위치와 NPC 그림은 맵 등록 후 확인한다. 전직 전 모험가의 기존 거래 조건을 유지한다.
