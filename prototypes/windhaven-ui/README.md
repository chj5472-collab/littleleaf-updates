# ③ 바람결 마을과 제1장 UI 협의안

index.html을 브라우저로 열면 여덟 가지 화면을 확인할 수 있다. 게임 실행 코드에서는 이 폴더를 불러오지 않는다. 확인 전까지 배경은 햇살잎 마을을 사용한다. 상단 버튼을 누르면 각 연출을 다시 볼 수 있다.

## 시안 검토 항목

- 퀘스트 가방은 인벤토리의 전용 탭이다. LeafQuestItems.snapshot()이 제공되면 수량이 양수인 항목만 표시한다. 독립 파일에는 수량 예시가 있으며 실제 적용 시 예시를 제외한다. 판매, 버리기, 강화, 장착 조작을 제공하지 않는다.
- ①의 acd19d0 기준으로 mushroom_cap, corrupted_mushroom_cap, crystal_fragment, corrupted_leaf, corrupted_leaf_core를 사용한다. 기존 검은 잎과 ash 이력 호환은 ①에서 처리한다. 샘플 문구와 관련 퀘스트는 표시용이다.
- 원본은 art-source/story/gear/quest/chapter-one.png다. sharp 설치 후 node prototypes/windhaven-ui/icons.cjs --check로 112×112 투명 WebP를 대조한다. 여섯 번째 그림은 챕터 장식이다.
- region(title,subtitle)은 5초짜리 지역 안내다. chapter(label,title,end)는 시작과 완료 연출이다. 최초 진입, 저장, 카메라 이동 및 진행 제어는 ①에서 담당한다. ③은 연출 화면과 종료 신호만 담당하도록 제안한다.

## 실제 개발판과 협의 사항

- journal.js는 기존 LeafQuestLog.snapshot()의 objectives를 사용한다. 전체 목록에서는 원래 순서대로 표시한다. HUD는 미완료 중 가장 앞 phase의 진행 수치가 있는 항목을 우선 표시한다. 한 건 추적 시 최대 두 항목, 두세 건이면 각 한 항목을 보여준다. 보고는 목표 수에 다시 합산하지 않는다.
- ①이 신규 24개 경로를 활성화할 때 LeafQuestLog.snapshot()에 표시할 행과 추적, 보고 이력, 보상 영수증을 제공하고 objectives의 phase 및 reportNpcId를 유지해 달라. 현재는 기존 27단계와 동시에 노출하지 않는다.
- 생명의 샘은 기존 leaf:spring 애니메이션 이벤트와 분리한다. ①이 기존 msg 위치에서 ③의 표시 함수에 활성화·회복·귀환·부활 종류와 지역 이름, 부활 지점 등록 여부를 전달하고, 처리 성공 시에만 기존 문구를 생략하도록 제안한다. 사망·귀환·회복 판정은 ①에서만 처리한다.
- 바람결 마을 상점은 실제 맵과 shops가 등록된 뒤 NPC별 대화 우선순위 및 거래 범위를 다시 확인한다. 브라우저 검사는 테스트 전용 임시 위치에 실제 상점 코드를 연결한다.
