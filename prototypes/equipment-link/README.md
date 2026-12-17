# 모험가 장비 독립 연결 시험

[공통 기준](AGREEMENT.md)과 [③의 모형](../starter-wardrobe/SYSTEM-LINK.md)을 함께 사용한다. 이 폴더는 게임 실행기에 등록되지 않는다. 실제 저장·전투·소급 지급은 꺼져 있다.

- ①은 캐릭터와 퀘스트 상태, 처치 시점, 수업 진행을 관리한다. ③은 아이템 개체, 장착, 도감, 드롭 표와 창을 관리한다.
- 캐릭터당 연결 객체 하나를 사용한다. 창 종료 구독은 캐릭터를 교체할 때 해제한다.
- 저장소 루트에서 아래 명령으로 두 모형의 규격을 함께 검증한다.

```sh
node --test prototypes/equipment-link/link.test.cjs prototypes/starter-wardrobe/bridge.test.cjs prototypes/starter-wardrobe/equipment.test.cjs
```
