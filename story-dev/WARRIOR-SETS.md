# ③ 남녀 1차 전사 장비 외형 5종

2026-12-18 · feature/story-renewal · 6933c49 위에 추가

## 확인 방법

1. Start-Story.cmd로 개발판을 열고 F8 → 장비실 → 1차 직업 모션 → 전사를 선택한다.
2. 무기와 동작을 고르고 전사 세트에서 바람결 개척자(wind), 은빛 늑대(wolf), 붉은 여명(dawn), 별빛 수정(star), 고대 수호자(guard) 중 하나를 고른다. 남녀를 함께 확인한다. 원본 레이어 검사와 기존 모자 검사는 따로 사용한다.
3. 현재 캐릭터가 1차 전사일 때 필드 시험을 누르고 창을 닫는다. 필드 무기는 현재 캐릭터가 실제로 든 종류를 유지한다. 기본 외형 → 시험 해제로 되돌린다. 첫 합성 중에는 원본이 잠시 보일 수 있다.
4. 직업·캐릭터 변경 또는 재시작 시 시험 외형이 유지되지 않는다. 소비, 구매, 전투 옵션, 소유권, 레벨 판정이나 저장을 변경하지 않는다.

## ① 연결 요청 · 실제 지급 전

장비의 소유권과 지급·회수·세트 효과는 ①에서 처리한다. 1차 전사 장비 UID를 해석한 뒤 다음 표시 함수를 장착·해제·불러오기 후 호출할 수 있다. 기존 무기 키는 그대로 둔다. 표시 함수는 비동기이며 true는 요청 수락을 뜻한다. 실제 시트 합성은 동작을 불러온 후 끝난다.

~~~js
await window.LeafWarriorWear.show('wind')
await window.LeafWarriorWear.show({hat:'wolf',shirt:'dawn',pants:'dawn',gloves:'guard',boots:'wind',cape:'star',weapon:'wolf'})
await window.LeafWarriorWear.show(null)
~~~

입력은 현재 표시할 전체 부위다. 누락 부위는 전사 기본 원화로 그린다. 수련복 해제와 일부 부위 혼합은 별도 협의가 필요하다. 독립 보유품과 함께 운영하기 전 시험 해제 시 실제 착용 외형 복원 호출을 연결한다.

## 변경 및 검수

- [승인 원화](../art-source/story/gear/warrior/sets-board.svg)에 PNG 원본을 보관했다. 저장소 루트에서 node story-dev/gear-tools/warrior-atlas.cjs 실행 시 strip.webp가 나온다. 실행용 그림은 warrior-sets.js의 WebP 데이터 URI에 포함했다.
- 모자·어깨·방패 문양은 승인 시안에서 분리했다. 의복과 무기는 원본 마스크와 명암을 활용하고 망토는 신체 기준점에서 그린다. 기존 검의 모양과 길이는 유지한다. 원화의 모든 장식을 그대로 재현하지는 않았다.
- 84개 원본 해시 확인, 남녀 542프레임 × 5종 합성 및 출력 크기 검사 통과. 동작별 대표 장면을 육안으로 확인했다. 프레임 경계에 가까운 모자는 공간에 맞춰 축소한다.
- gear-warrior.test.cjs 7건과 gear-warrior-sets.test.cjs 2건 통과. 필드 캐시 검사는 LEAF_TEST_DIST 설치본 리소스와 @napi-rs/canvas가 필요하다. F8 선택 이벤트는 모의 DOM으로 검사했다. Windows 실행기, 실제 브라우저 조작과 실기기 성능은 미확인이다.
