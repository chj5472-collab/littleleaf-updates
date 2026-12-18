# ③ 1차 직업 전용 방어구 변경 기록

2026-12-18 · feature/story-renewal 개발판

F8 → 1차 직업 모션 → 방어구 · 전용/공용. 세트를 고른 후 6부위 착용 또는 머리·상의·하의를 누른다. 예를 들어 전사 붉은 사자의 맹세에서 머리·상의·하의를 고르고 공용 폭풍의 사냥꾼에서 3부위를 착용하면 두 세트가 공존한다. 같은 장비를 다시 누르면 벗는다. 모션 보기로 남녀 외형을 확인한다. 필드 시험은 조작 중인 캐릭터의 직업을 검사한다. 비우기 후 필드 해제로 복원한다.

|직업|세트 1|세트 2|
|---|---|---|
|warrior|붉은 사자의 맹세 lion|빙벽의 수호자 citadel|
|mage|별을 읽는 자 stars|새벽의 기도 sun|
|archer|숲의 감시자 grove|창공의 송골매 falcon|
|fighter|맹호의 포효 tiger|흑룡의 숨결 dragon|

## ① 연결 참고

기존 공용 51개는 LeafSharedArmor.items에 유지한다. 추가 48개는 LeafSharedArmor.exclusive에서 조회한다. ID는 직업_세트_부위 형식으로 warrior_lion_hat 등이 있다. 부위는 hat, shirt, pants, gloves, boots, cape다. 모듈 로드 후 await LeafSharedArmor.prepare(job)으로 해당 직업 시트만 디코딩하고 LeafSharedArmor.outfit(ids, job)으로 조합을 확인한다. 부위 중복, 타 직업 전용 장비, 미등록 ID는 null로 거절한다.

필드에서는 await window.LeafSharedWear.show(['warrior_lion_hat','shared_storm_boots'])로 외형만 시험한다. 무기와 실제 캐릭터 데이터는 유지한다. 시험 종료 시 빈 배열로 호출한다. 지급, 드롭처, 거래, 저장, 실제 옵션과 세트 보너스는 미정이다. 획득 경로와 수치가 확정된 후 ①에서 연결한다.

## 원화 및 검수

art-source/story/gear/first-armor에 원본 PNG를 내장한 SVG 2장을 보관한다. dist/gear/shared-armor.js에 직업별 576×192 WebP를 포함한다. 디코딩 시 직업당 약 432 KiB다. 모자와 망토는 기준점에 맞추고 상의 문양은 몸통에 맞춰 마스크로 자른다. 하의·손목·신발은 원래 실루엣과 명암을 유지한다.

node --test story-dev/shared-armor.test.cjs 검사 4건 통과. 실제 남녀 검방패·지팡이·단궁 대기와 맨손 격투가 걷기 시트에 8세트 96프레임 Canvas 합성. 필드 호출 모의 시험 8건에서 외형 교체·해제 및 기존 캐릭터 데이터 유지 확인. Windows 실행기와 전체 스킬 육안 검수는 별도 확인 필요.
