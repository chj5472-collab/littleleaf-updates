# 리틀리프 개발판 c33bfa29 · 수호자에게 가는 길

[게임 안내](../../FINALE.md) · [직업과 전직](../../CLASSES.md) · [지역별 안내](../../REGIONS.md) · [검사 기록](compass/results.json)

## Windows 실행 파일

- [Windows x64 전체 무설치판](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52617308666/artifacts/18186032806) · 1,201,353,894바이트 · 압축을 모두 풀고 LittleLeaf.exe 실행
  - SHA-256 `bb643e5689480a753eb40058db8bafc7b0e76f995d475586e7332f30715df98a`
- [v1.0.675가 설치된 PC용](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52617308666/artifacts/18184679937) · 354,705,765바이트 · 압축을 모두 풀고 Start-Story.cmd 실행
  - SHA-256 `864b16c6cd5e718f41cb943eca6b6ac67e8bdfb22d17fa2c3d6ce888502e4c09`

두 파일은 [Windows 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52617308666)에서 만들었다. GitHub 로그인이 필요할 수 있다. 보관 기한은 한국 시간 2027-01-13 06:42까지다. 기존 캐릭터는 개발판 계정을 사용한다. 정식판 v1.0.675는 그대로 유지했다.

기존 개발판 4112a687에서 13개 파일을 내려받았고, 다시 열 때 다운로드는 0건이었다. Windows에서 무설치판을 실행해 창의 응답을 확인했다.

## 마법사와 궁수

전사 초승달 베기와 같은 22레벨부터 최대 5단계까지 투자할 수 있다. 두 기술 모두 공격력 190%에서 350%까지 40%p씩 증가한다. MP 18을 소모하고 기본 재사용 시간은 5초다. 같은 적에게 한 번씩만 적중한다.

| 직업 | 스킬 창과 전투 | 동작 |
|---|---|---|
| 마법사 | [라이트닝 체인](compass/mageK.jpg) · [사냥](compass/magecombat.jpg) · [다른 층까지 연쇄](compass/magelive2.jpg) | 최대 6마리, 살아남은 적에게 4초 감전 |
| 궁수 | [부채살 사격](compass/archerK.jpg) · [사냥](compass/archerlive1.jpg) | 화살 5발이 퍼지면서 관통, 최대 5마리 |

- [스킬 창과 이전 저장](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52616367623)에서 21레벨 제한을 확인했다. 22레벨에 직업 SP를 모두 쓴 상태로 기존 기술에서 1 SP를 회수한 뒤 새 기술을 습득했다. 세 가지 저장 형식을 두 번씩 불러와 기존 키와 퀵슬롯을 대조했다. 미지정 키는 K에서 퀵슬롯 배치로 추가할 수 있다.
- [실제 사냥터 화면](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52617522639)은 검사용 캐릭터를 불러와 게임이 렌더링한 프레임을 캡처했다. 별도 전투 검사에서 공중에 뜬 궁수의 관통과 첫 적에게 붙는 폭탄 화살, 감전 뒤 원소 폭발과 감전이 끝난 뒤의 해제를 확인했다.
- [기존 22레벨 사냥 표본](level22-sample.json)은 마법사와 궁수가 약 5분씩 사냥한 기록이다. 각각 분당 181.07 EXP, 137.38 EXP였다. 몬스터 배치와 캐릭터 장비가 서로 다르다. 이번 짧은 실행은 입력과 적중을 재검사하는 데 사용했다.
- 격투가의 신규 기술은 보류했다.

## 여섯 원정지

![수호자 준비 창](compass/q0.jpg)

[큰 화면](compass/q1.jpg) · [보상 항목을 눌러 연 지도](compass/map.jpg) · [기억의 길](compass/small.jpg) · [마지막 샘에서의 대화](compass/leon.jpg)

- [퀘스트 창과 월드맵](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52615347698)에서 6개 장마다 검사 캐릭터를 따로 저장하고 다시 접속했다. 의뢰 단서 1개를 찾은 상태에서 2개와 보고분만 남는지 확인했다. 0.5 EXP가 부족하면 일반 몬스터 한 마리를 안내했다. 완료된 조사와 동행에는 보상이 다시 잡히지 않는다.
- [대장간과 재회 대화](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52616006470)는 6개 거점에서 입구 쪽과 반대편에 서서 각각 보급품을 구입했다. 엔딩 뒤에는 현재 거점 인물과 다시 대화해 저장한 선택, 편지, 보상이 바뀌지 않는지 대조했다. 960×540 화면에도 대화 버튼이 보인다.
- 피난길 12곳은 수락, 현장 목표, 출구 보고, 완료에 맞춰 미니맵 위치가 바뀐다. 교관과 중단한 던전의 거점 안내인도 표식을 표시한다. 직업별 옛 사냥터의 경로는 맵을 지정하고 실제 출구 목록과 대조했다.
- 첫 검사에서 대화 메뉴가 키 설정에 의존하던 문제와 브라우저가 없는 미니맵 검사에서의 전역 객체 접근 오류를 수정했다. 최종 Windows 자동 검사 2,104건이 모두 통과했다.

## 남은 검수

위 검사는 저장 상태를 준비하고 Chrome과 키보드 입력을 자동화했다. 긴 사냥을 매번 반복하지 않았다. 모든 직업의 신규 캐릭터부터 엔딩까지 직접 조작한 연속 기록, 초회 약 10시간의 체감과 음향·장비 전 조합 검수는 남아 있다. 이 빌드는 일부 화면에서 스킬창 하단 버튼이 처음에는 일부만 보여 스크롤해야 한다.

[게임 소스](https://github.com/chj5472-collab/littleleaf-updates/tree/7d68d035933e9149e83f460b035b85b0c21d12ee) · [수정 내용](https://github.com/chj5472-collab/littleleaf-updates/compare/3bec52380b3a5a35769c2445f4b6fa919438a7fe...7d68d035933e9149e83f460b035b85b0c21d12ee) · [이전 백업](https://github.com/chj5472-collab/littleleaf-updates/tree/backup/continuity-4112a687)
