# 리틀리프 2.0 장비와 인터페이스 작업 인계

개발판에서 **F8 → 장비실 · 가방 · 도감**을 선택하면 일반 장비실, 세트 외형, 상점 원화, UI 시안을 함께 볼 수 있습니다. [개발판 적용 범위와 ① 연동 방법](../story-dev/GEAR-LINK.md)을 확인하세요. 실제 캐릭터의 아이템과 능력치는 변경하지 않습니다.

현재 일반 장비 7종, 가방, 도감과 상점의 소스는 [starter-wardrobe](starter-wardrobe/README.md)에 있습니다. 두 상점의 원본은 [일반 장비](starter-wardrobe/village.png)와 [고급 장비](starter-wardrobe/camp.png)입니다. 아래 자료는 이전 작업을 재현하는 데 사용합니다.

## 장비 외형

세트 외형 원본은 Adventurer-Wardrobe.html입니다. 남녀 모험가와 동작을 고르고 왕실 수비대 또는 단풍 탐험대 세트를 선택합니다. 일시 정지와 방향 전환으로 프레임을 확인합니다. 무기, 상의, 하의, 신발, 장갑, 머리카락, 투구, 망토를 다룹니다.

대기 6장, 걷기 6장, 기본공격 7장, 정권지르기 6장, 돌 던지기 6장, 점프 7장, 피격 4장으로 성별당 42장입니다. 기존 외형의 일부를 교체하거나 겹쳐 그립니다. 옷 아래에 가려진 몸 전체를 복원한 모델은 없습니다.

GitHub의 wardrobe 폴더에는 최신 원본을 풀어 두었습니다. index.html은 kit 폴더의 이미지를 상대 경로로 읽습니다. 폴더 구조를 유지하세요. wardrobe/README.md에 부위별 좌표와 생성 방법이 있습니다. 독립 실행 파일은 wardrobe 폴더에서 python build.py로 다시 만들 수 있습니다.

## 인터페이스

LittleLeaf-UI.html을 열어 장비, 스킬, 스탯, 전투 탭을 확인합니다. LittleLeaf-UI.png는 네 화면을 모은 비교 이미지입니다. 예시 값은 실제 게임의 밸런스에 반영되지 않습니다.

## 수정 후 반영

저장소 최상위에서 `node story-dev/gear-tools/pack.cjs`로 개발판에 넣을 파일을 생성하고 `node --test story-dev/gear.test.cjs`로 검사합니다. `prototypes`의 소스만 변경하면 실행기에서 새 파일을 받지 못합니다. 결과를 확인한 다음 작업 소스와 `story-dev/dist/gear` 변경분을 같은 개발 브랜치 커밋에 포함하세요.
