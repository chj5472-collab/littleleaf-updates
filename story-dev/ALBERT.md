# 돌아오지 않는 아버지

개발판 전용 파일은 story-dev/dist/assets/story/albert/ 아래에 있다. NPC 자동 배치나 전투 진행을 수행하지 않는다.

스크립트 albert.js를 로드하고 장면 진입 전에 아래처럼 준비한다.

```js
const cast = window.LeafAlbert
const art = await cast.load()
const cue = cast.sound('claw') // 패턴 시작 시 한 번만 호출
// 매 프레임 t는 동작 시작 후 초 단위 시간
cast.draw(ctx, art, 'boss', 'claw', t, x, groundY, dir, playerX)
// 장면 종료 또는 스킵 시 cue?.pause()
```

dir은 오른쪽 1, 왼쪽 -1이다. x와 groundY는 발밑 기준이다. NPC는 176×176 셀에 원점 (88,164), 보스는 288×288 셀에 (144,276)이다. walk와 story는 4열, 나머지는 3열이다. 인물의 위치 이동과 실제 타격 판정은 호출자가 맡는다. 각 동작이 끝나면 다음 동작으로 전환한다.

- father는 인간 알베르트, son은 젊은 브루노, vampire는 흡혈귀 알베르트, boss는 이성을 잃은 흡혈귀다.
- LeafAlbert.clips[role][action]에서 seq, step(밀리초), loop, seconds를 확인한다. 숫자는 해당 인물 시트의 0부터 시작하는 인덱스다. 문자열은 시트명과 인덱스다.
- claw가 시작된 뒤 0.4초와 0.8초에 두 번 타격한다. bats는 사라진 0.47~0.99초 사이에 대상 뒤로 이동시켜 방향을 돌리고 1.32초에 급습한다.
- drain은 대상의 시작 위치를 고정해 반경 103으로 표시하며 0.8초부터 2.4초까지 0.4초 간격으로 흡수한다. humanity는 공격을 중단하고 머리를 감싸 쥔다. 50%와 20%에 한 번씩 호출한다.
- 5%에 collapse 후 down 상태를 유지한다. 재회 장면에서 vampire의 kneel, rest, pat, farewell 순으로 전환한다.
- sound는 claw, bats, drain, humanity의 OGG를 재생한다. draw에 이펙트가 포함되며 별도 레이어가 필요하면 fx(..., true), sprite, fx(..., false) 순으로 그린다.

## father

idle, smile, walk, tie, inspect, lantern, lanternWalk, pat, bite, fallen

## son

idle, walk, run, wave, tie, scratch, rope, reach, kneel, harvest

## vampire

idle, walk, run, tie, sack, carry, lift, water, fill, lookBack, pain, kneel, rest, pat, farewell

## boss

idle, appear, claw, bats, drain, humanity, hit, collapse, down
