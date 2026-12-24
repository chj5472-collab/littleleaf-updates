# 카일 컷신 모션 9종

개발판 전용. 캐릭터 ID는 kyle을 유지한다. 이 모듈은 화면에만 그리며 동료·사냥 AI·충돌·피해를 등록하지 않는다.

```js
const a = window.LeafKyleAct;
a.image('run'); // 필요할 때만 시트 준비
a.draw(ctx, x, groundY, 'run', elapsedMs, direction, distance);
```

시간은 동작 시작부터 밀리초, 방향은 오른쪽 1과 왼쪽 -1이다. 좌표는 발 중앙이며 이동 경로는 호출부가 결정한다.
선택 인자 distance는 카메라 이동을 뺀 누적 이동량이다. sackWalk는 96px, run은 166px마다 한 주기를 재생한다.
draw는 그리기 성공 시 true, 로딩 중이거나 모르는 이름이면 false다.

| 동작 | 키 | 길이(ms) | 재생 |
|---|---|---:|---|
| 포대 대기 | sackIdle | 1800 | 반복 |
| 포대 보행 | sackWalk | 880 | 반복 |
| 포대 내려놓기 | setDown | 800 | 마지막 자세 유지 |
| 팔짱 | fold | 760 | 팔짱 후 호흡 |
| 목검 대련 | spar | 1120 | 기존 카일 검술 16칸의 검만 목검으로 변경 |
| 언덕에 앉기 | rest | 4800 | 반복 |
| 급히 달려오기 | run | 560 | 반복 |
| 테오 부축 | assist | 1600 | 기존 두 인물 32칸 반복 |
| 들보 버티기 | brace | 880 | 들어 올린 뒤 버티기 |

- 새 시트는 story-dev/dist/assets/story/kyle-act/kyle.webp, 8열 8행 160×160이다. 발 기준점 (80,148). 대련은 기존 프레임별 원점을 pose에서 반환한다.
- 부축은 story-dev/dist/assets/story/remorse/Kyle-Theo.webp, 8열 4행 320×288을 160×144로 표시한다. 원점은 표시 좌표 (80,135)이다.
- 실제 순번은 clips[key][2], 프레임과 들보 높이는 pose(key, elapsedMs, distance)로 조회한다. 들보도 함께 그리므로 중복 추가하지 않는다.
- 기존 수확제 0, 1, 7, 20번 장면에서 scene이 각각 포대 3종, 팔짱, 대련, 들보를 그린다. 기존 장면 시간에 맞춰 내려놓기는 350ms, 대련은 640ms로 재생한다. 휴식과 달리기는 배치하지 않았다. 부축은 동부 야영지 연출을 유지한다.
- story-dev에서 node art-source/kyle-act/build.cjs로 무손실 원화와 원래 검술 시트를 게임용으로 다시 처리한다. 제작에만 sharp가 필요하다.
