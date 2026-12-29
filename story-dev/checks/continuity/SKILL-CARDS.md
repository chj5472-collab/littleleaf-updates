# 리틀리프 개발판 d57fa773 · 22레벨 스킬

[모험 안내서](../../FINALE.md) · [전체 직업](../../CLASSES.md) · [지역](../../REGIONS.md) · [수호자 준비와 엔딩 후 재회](COMPASS.md)

## Windows x64 적용판

- [Windows x64 전체 무설치판](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52620337858/artifacts/18186732172) · 1,201,355,151바이트 · 압축을 모두 풀고 LittleLeaf.exe 실행
  - SHA-256 `ffb27c1fa7cf3c7396a5756a66b13b0a3d2ba8abab3d16acbd47faa9fdf35c85`
- [v1.0.675가 설치된 PC용](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52620337858/artifacts/18186053218) · 354,706,686바이트 · 압축을 모두 풀고 Start-Story.cmd 실행
  - SHA-256 `844a01df4e9ace4cd65c493dc1496591eb87d80cd94e0cbdf2600a47731351c6`

GitHub 로그인이 필요할 수 있다. 한국 시간 2027-01-13 06:51까지 보관된다. 기존 개발판을 사용한다면 게임을 종료한 뒤 다시 실행하고 빌드 번호를 확인한다.

Windows 자동 검사 2,104건 통과. c33bfa29에서 게임 파일 1개를 받았고, 다시 열 때 추가 다운로드는 없었다. 개발판은 v1.0.675와 별도 저장을 사용한다.

## 두 스킬의 습득과 사용

| 직업 | 기술과 기본 키 | 적중 | 게임 화면 |
|---|---|---|---|
| 마법사 | 라이트닝 체인 · G | 가까운 적부터 최대 6마리, 4초 감전 | [스킬 창](compass/mage1280.jpg) · [시전](compass/magelive2.jpg) |
| 궁수 | 부채살 사격 · R | 화살 5발이 전방으로 퍼지며 최대 5마리 관통 | [스킬 창](compass/archer1280.jpg) · [시전](compass/archerlive1.jpg) |

두 기술은 전사 초승달 베기와 같은 22레벨부터 배운다. 5단계까지 공격력이 190%, 230%, 270%, 310%, 350%로 오른다. MP 18, 기본 재사용 시간 5초다. 한 적은 한 번만 피해를 받는다. 기존에 키를 바꿨다면 K에서 해당 스킬을 선택해 단축키를 확인한다. SP가 부족하면 다른 1차 기술의 2단계부터 1 SP를 회수할 수 있다. 격투가의 추가 기술은 보류했다.

## 검증

- [창 크기 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52618790137)에서 해상도를 바꾸고 포인터 위치의 실제 요소까지 확인했다. [마법사](compass/mage960.jpg)와 [궁수](compass/archer960.jpg)는 960×540에서도 6개 스킬과 투자·퀵슬롯 버튼이 보인다. 다음 단계의 긴 설명은 아래로 스크롤해 읽는다.
- [Windows 패키지 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52620337858)에서 21레벨 습득 제한과 22레벨 SP 회수 및 습득을 점검했다. 이전 세 가지 단축키 저장 형식을 두 번씩 다시 열었다. 두 기술의 일반 몬스터·보스 적중, 감전 뒤 원소 폭발과 공중 발사 후 폭탄 화살 연계를 확인했다. 무설치판은 Windows에서 실행해 창이 응답하는지 확인했다.
- 스킬 창 화면은 이번 스타일로, 전투 장면은 직전 개발판의 같은 전투 코드로 캡처했다. [검사 데이터](compass/controls.json)에 기록했다.

직전 개발판 c33bfa29로 [신규 캐릭터 진행 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52618200262)를 했다. 각자 분리된 프로필의 첫 슬롯에서 캐릭터를 새로 만들고, 각 직업에서 한 가지 2차 직업을 선택했다. 전직과 여섯 장을 거쳐 60레벨에서 엔딩을 본 뒤 같은 슬롯에 다시 접속해 레벨, 위치, 경험치, 코인, 샘과 완료 기록을 대조했다. 이번 버전의 게임 변경은 스킬 창 스타일 한 파일이다.

| 직업 | 캐릭터 | 2차 직업 | 30레벨 이후 포탈 사용 | 엔딩 저장 재접속 |
|---|---|---|---|---|
| 전사 | 여울 | 다크나이트 | 35 | 확인 |
| 마법사 | 나래 | 드루이드 | 35 | 확인 |
| 궁수 | 이슬궁 | 그림자궁수 | 35 | 확인 |
| 격투가 | 해강 | 기공사 | 35 | 확인 |

진행 검사는 Windows Chrome과 자동 키 입력을 사용하고 반복 사냥, 위치, 체력, 부족한 경험치 등을 보정한다. 첫 회차 약 10시간, 직업별 직접 조작 연속 완주, 음향 체감은 별도 검수가 필요하다. 정식판은 v1.0.675를 유지했다.

[전체 게임 소스](https://github.com/chj5472-collab/littleleaf-updates/tree/6af0d9d373df3a1ad45af9cfa5f68d031db5453d) · [변경 내용](https://github.com/chj5472-collab/littleleaf-updates/compare/15b582e44c43f1cf45afc22d5a10804660d5b1b5...6af0d9d373df3a1ad45af9cfa5f68d031db5453d) · [백업](https://github.com/chj5472-collab/littleleaf-updates/tree/backup/finale-d57fa773)
