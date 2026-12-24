# 전사 15~20 컷신 소품과 단역

개발판 story-dev 기준. maps/harvest-props.js가 events/warrior-harvest.js보다 먼저 로드된다. 상호작용 NPC를 등록하지 않는다.

```js
const art = window.LeafHarvestProps
art.image() // 장면 시작 전 한 번
art.draw(g, 'guardRed', x, GROUND, performance.now()/1000, -1)
```

draw(g,id,x,y,seconds=0,dir=1)는 준비되지 않았거나 없는 ID이면 false를 반환한다. dir -1은 좌우 반전이다. dist/assets/story/harvest-props/scene.webp는 640×576, RGBA 약 1.41 MiB다. 5열 128×144 셀마다 단일 프레임, 발 중앙 원점 (64,136). 인물은 허리 위 0~2px 호흡 변위를 초 단위로 계산한다.

| 인덱스 | ID 순서 | 용도 |
|---|---|---|
|0–1|guardBlue, guardRed|들보 부상자, 예비 경비병|
|2–4|elder, traveler, boy|ag_under 구조 순서|
|5–8|baker, farmer, flowerGirl, fiddler|수확제 밤 배경|
|9–11|sack, basket, woodSword|보리 포대, 음식, 목검|
|12–13|chest, chestOpen|닫힌 상자, 열린 상자|
|14–17|cargo, wheel, tracks, rope|짐, 바퀴, 바퀴 자국, 구조 밧줄|
|18|blackLeaf|오프닝 ruined-village/ashes.webp (70,196,96,62) 그대로. 시트 (400,506,96,62), 표시 44×28, 표시 원점 (22,28)|

site(g,map,j,x,GROUND,seconds)는 보물, 마차 조사, 주민 구조 지점의 그림을 그리고 높이를 돌려준다. 기존 완료 기록으로 표시를 중단한다. festival(g,GROUND,seconds,cam,W)은 밤 연출 중에만 호출한다. 검은 잎은 기존 회전 중심에 맞춰 draw(g,'blackLeaf',0,14)를 호출한다.

guardRed, chestOpen, sack, woodSword는 별도 연출용이다. 카일 포대와 대련은 기존 일체형 동작을 유지한다. 별도 미리보기에서는 단역과 소품을 확대해 모아 보여준다.

원본과 변환기는 art-source/harvest-props에 있다. sharp 설치 후 node art-source/harvest-props/build.cjs로 재생성하고 node --test harvest-props.test.cjs로 검사한다.
