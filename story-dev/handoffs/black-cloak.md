# black_cloak · 검은 망토의 남자

개발판의 maps/black-cloak.js에서 window.LeafBlackCloak을 제공한다.
리소스는 story-dev/dist/assets/story/black-cloak/black_cloak.webp 한 장(1280×800)이다.
8열 5행, 160×160, 왼쪽 위 0번부터 행 우선. 원점은 발 중앙 (80,148).
0–38은 인물 및 망토, 마지막 칸 왼쪽 위 96×62는 폐허 수집용 잎 원본이다.

```js
const actor = window.LeafBlackCloak;
actor.image(); // 등장 전 한 번 로드
actor.draw(ctx, x, groundY, 'raise', elapsedMs, 1);
```

경과 시간은 각 동작 시작부터 밀리초다. 오른쪽 1, 왼쪽 -1. 이미지 준비 전에는 false를 반환한다.
각 동작의 실제 프레임 순서는 actor.clips[action][1]에 있다.

| 동작 | 호출 키 | 길이(ms) | 재생 |
|---|---|---:|---|
| 정면 대기 | front | 2000 | 반복 |
| 측면 대기 | side | 2000 | 반복 |
| 천천히 걷기 | walk | 1280 | 반복, 이동은 호출부에서 주기당 약 88px |
| 뒤돌아보기 | turn | 1080 | 뒷모습에서 시작 |
| 검은 잎 보이기 | raise | 1200 | 마지막 자세 유지 |
| 잎 놓기 | drop | 1680 | 잎이 바닥에 남음 |
| 옆으로 회피 | dodge | 600 | 자체 이동 124px |
| 망토 소멸 | vanish | 960 | 완료 시 투명 |

raise에서 drop으로 바꿀 때 경과 시간을 0으로 재설정한다.
회피 뒤 다음 동작의 x는 방향에 따라 124px만큼 조정한다.
기존 수확제 17번 인덱스의 회피용 escape(ctx,x,y,t)는 원래의 600ms와 이동 거리 300px를 유지하는 단축 조합이다.
다른 동작은 컷신 진행 담당자가 필요한 시점에 호출한다. 독립 NPC나 상호작용은 추가하지 않는다.

원화와 재생성 스크립트는 story-dev/art-source/black-cloak/에 있다.
story-dev에서 node art-source/black-cloak/build.cjs로 다시 만들 수 있다. Node와 sharp가 필요하다.
