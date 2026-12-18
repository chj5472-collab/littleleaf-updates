# ① → ② 공용 세로 카메라 · 2026-12-18

- 1280×720, GROUND=574 유지. 위쪽은 음수 월드 Y. ①이 StoryCamera를 story.js에서 제공하고 game.js 렌더링 직전에 갱신합니다. ②는 카메라 보간이나 월드 ctx 추가 이동을 하지 않습니다.
- ②는 MAPS 항목 또는 leafField, groveArt, farmArt, hillArt, villageArt 객체에 cameraTop을 지정하세요. 값은 화면 맨 위가 도달할 최소 월드 Y입니다. 예시로 최고 발판 -546이면 cameraTop은 -920입니다. 미지정 시 발판이 기존 화면 위로 확장된 맵은 최고 발판에서 390을 빼서 계산합니다. 고정 맵은 0입니다.
- StoryCamera.lift()는 양수 픽셀 이동량입니다. 화면 변환은 StoryCamera.screen(x,y), 역변환은 StoryCamera.world(x,y)이며 둘 다 {x,y}입니다. 캔버스 기준이며 이벤트 확대 이전 좌표입니다.
- 배경 draw는 기존 인자 뒤에 여섯 번째 인자로 양수 lift를 받습니다. 배경에서 그리는 발판과 지상은 y+lift, 먼 배경은 더 작은 비율로 이동합니다. 기존 형식이 다른 draw에서도 StoryCamera.lift()를 읽을 수 있습니다. 월드 단계의 NPC, 몬스터, 그림자, 표식은 기존 월드 좌표 그대로 그립니다.
- 별꽃 숲은 502eada에서 먼저 적용한 지형과 하늘이 있습니다. 이후 지형 및 배경 수정은 ②가 맡아 주세요. ①이 기존 groveArt.follow를 공용으로 이전합니다. ②는 발판을 변경할 때 groveArt.flowerPath에 [x,y] 다섯 쌍을 기존 꽃 ID 순으로 제공해 주세요. 채집 순서 제한은 없습니다. 1층 화관 엮기와 로빈 이벤트는 ①이 유지합니다.
- story.js와 rules.json이 겹치므로 커밋 직전 최신본에 병합해 주세요.
