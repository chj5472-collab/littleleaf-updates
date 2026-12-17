# 스토리 연출과 조작 안내

개발판에서 스토리 지역 평지에 서서 F8 → 연출 미리보기. Space, Enter, 대화 키, 자막 클릭으로 다음 대사를 본다. Esc로 미리보기를 종료하면 시작 위치와 방향으로 돌아온다. F8 → 조작 안내로 기본 안내와 추가 안내를 함께 켜고 끈다. 설정은 개발판에 저장한다.

## 맵 연결 예시

맵 로딩과 기존 대화가 끝난 뒤 스토리 진행 코드에서 한 번 호출한다. 좌표는 월드 좌표다. 아래 door는 맵에서 받은 출입구 정보로, 실제 입장 처리와 판정은 맵 로직이 맡는다.

```js
async function callFromHome(door) {
  const result = await StoryEvents.play([
    {type:'focus', x:p.x, zoom:1.35, ms:500},
    {type:'say', who:'player', line:'꿈이었나…?'},
    {type:'say', who:'???', line:'얘야, 아침 먹으러 오렴!'},
    {type:'focus', x:door.x, zoom:1, ms:700}
  ]);
  if (result !== 'complete' && result !== 'skip') return;
  return StoryTutorial.direct(hero => door.contains(hero)
    ? {key:'dropThrough', text:'집에 들어가기', x:door.x, y:door.y-180}
    : {key:hero.x<door.x?'right':'left', text:'집으로 이동', x:door.x, y:door.y-180});
}
```

- play는 complete, skip, cancel, busy 중 하나를 반환한다. 완료와 스킵 시에만 스토리 단계를 한 번 기록한다. 재접속 시 저장된 단계에서 안내를 다시 등록한다.
- walk는 평지 전용이며 x, ms와 선택 사항 follow를 받는다. face는 dir을 1 또는 -1로 지정한다. fade는 opacity 0 또는 1과 ms, wait는 ms, leaf는 x와 ms를 받는다. 연출은 포탈 진입이나 보상 지급을 직접 처리하지 않는다.
- direct는 현재 안내를 해제하는 함수를 반환한다. 맵 이동 시 자동 해제된다. 콜백은 매 프레임 읽기만 하고 값을 생략하면 기본 퀘스트 안내로 돌아간다. key는 게임 조작 ID로 지정한다.
- 외부 맵 연결 시 맵 ID, 시작점, 문 좌표와 진입 조건, 실내 도착점, 카메라가 돌아볼 나무 위치를 확인한다. 장비와 상점은 각 시스템의 완료 이벤트에 연결한다.

## 엘리나의 집 외부 연결 준비

외부 맵이 등록된 뒤 캐릭터 생성 전에 ①이 한 번 호출한다.

```js
StoryPrologue.connect({mapId, spawn, door, tree});
```

- mapId는 Story.ids에 등록된 외부 맵의 문자열 ID다. 기존 home은 실내 전용이다. spawn과 door는 {x,y} 형태의 월드 발 좌표로 현재 평지 GROUND 기준이다. tree는 잎이 내려앉을 나무 밑동의 {x,y}다. 출입 판정은 가로 거리 140 미만, 높이 차 20 이하로 안내와 동일하다.
- 연결 전에는 기존 실내 시작을 유지한다. 연결 후 새 캐릭터만 dream 퀘스트 안에서 wake → walk → inside → entered로 진행한다. 영상 종료와 영상 스킵은 같은 진입점을 쓴다. 독백과 부름은 자막이다. 전용 모션과 음성은 별도 리소스가 필요하다.
- 걸어가는 동안 재접속하면 나무 아래에서 이동 안내를 재개한다. 집 문에서 입장 키를 누르면 나무로 카메라가 돌아가 잎이 검게 물드는 장면을 보인 뒤 home으로 이동한다. Esc로 연출을 건너뛰어도 실내 대화가 이어진다. 대화 완료 시 기존 규칙으로 meal을 시작한다.
- 기존 실내 세이브와 F8의 dream 단계 바로 가기는 원래 진행을 유지한다. 테스트용 좌표를 개발판에 넣지 않는다.
