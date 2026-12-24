# ③ 보리여울·잿빛 관문 필드 인물

개발판 rules.json에서 maps/gate-cast.js를 불러온다. 새 인물의 위치나 이벤트를 등록하지 않는다.
기존 수확제 의뢰인의 빈 자리와 roads30 기존 대화 대상에만 연결했다. ag_road에서 마부 렌은 부상 상태다.
퀘스트 ID는 ren을 유지하고 표시용으로만 ren_injured를 쓴다. 맵의 npcs 배열에 같은 id/npcId가 있으면 맵이 그리기를 담당한다.

- 보리여울 순서대로 하워드, 브루노, 에밀, 마르타, 루시, 테오, 베티, 로지
  `barley_howard barley_bruno barley_emil barley_marta barley_lucy barley_theo barley_betty barley_rosie`
- 잿빛 관문 순서대로 에다, 렌, 부상 렌, 린, 몰, 오토, 피오, 가람
  `edda ren ren_injured lin mol otto pio gara`

각 파일은 `story-dev/dist/assets/story/gate-cast/<id>.webp` 한 장이다. 시트는 896×304, 7열 2행, 128×152 단위, 원점 (64,144)이다.
0–2 정면, 3–5 측면은 각각 기본·들숨·눈감기, 6–13은 보행이다. 초 단위 시간으로 호출한다.
진행 방향은 1 오른쪽, -1 왼쪽이다. 이동 누적 거리(월드 px)를 생략하면 일반 10fps, 가람 8fps, 부상 렌 7fps다.

```js
const cast = window.LeafGateCast;
cast.image('barley_betty'); // 장면 진입 시 선택적으로 미리 읽기
cast.draw(ctx, 'barley_betty', x, groundY, performance.now()/1000, 1, 'front');
cast.draw(ctx, 'mol', x, groundY, t, -1, 'idle');
cast.draw(ctx, 'ren_injured', x, groundY, t, -1, 'walk', distance);
```

draw는 준비 전 또는 미지원 ID에 false, 그린 경우 true다. 위치 보간과 카메라 변환은 호출부가 맡는다.
원본과 생성기는 story-dev/art-source/gate-cast에 있다. ids.json 순번별 무손실 원화를 사용한다.
story-dev에서 Node와 sharp로 아래처럼 재생성하고 검사한다.

```sh
node art-source/gate-cast/build.cjs
node --test gate-cast.test.cjs npc-proportions.test.cjs map-quality.test.cjs warrior-harvest.test.cjs
```
