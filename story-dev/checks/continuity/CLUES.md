# 리틀리프 개발판 1e89e0b6 · 부러진 북채와 남아 있는 소리

[Windows 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52821272084) · [검사 결과 및 파일 해시](clues-1e89e0b6/checks.json) · [개발판 소스](https://github.com/chj5472-collab/littleleaf-updates/tree/9666c3e5dfbdcfff1052576326316f101a9dcd7c/story-dev) · [백업과 자산](https://github.com/chj5472-collab/littleleaf-updates/archive/refs/heads/backup/continuity-1e89e0b6.zip)

## 실행 방법

현재 개발판을 완전히 닫고 온라인 상태에서 다시 실행한다. 첫 화면에 **1e89e0b6**가 표시된다. 새 PC에서는 GitHub에 로그인하고 아래 패키지 중 하나를 사용한다. 정식판은 v1.0.675를 유지했다.

| Windows x64 | 압축 파일 크기 | 실행 방법 | 만료 예정일 UTC |
| --- | ---: | --- | --- |
| [LittleLeaf-Dev-Tester.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52821272084/artifacts/18270990942) | 377.9 MB | v1.0.675 설치 PC에서 Start-Story.cmd | 2027-01-13 |
| [LittleLeaf-Windows-Review.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52821272084/artifacts/18270661554) | 1224.6 MB | 압축을 풀고 LittleLeaf.exe | 2027-01-13 |

| 기존 빌드 | 받은 파일 | 전송량 | 다시 열 때 |
| --- | ---: | ---: | ---: |
| 859cb30a | 3개 | 271,200 B | 0개 |
| 6b4a8893 | 15개 | 952,802 B | 0개 |

Node 자동 검사 2,646건이 통과했다. 두 패키지를 별도 Windows 환경에 내려받아 각 1,004개 파일을 대조한 뒤 게임 창을 열어 응답을 확인했다.

## 세 곳의 조사와 보고

| 직업 | 조사 장소 | 선택한 단서 | 보고 보상 |
| --- | --- | --- | ---: |
| 격투가 Lv.17 | 물굽이 도장 · 물풀 뜰 | 매듭을 당기는 힘 | 298 EXP |
| 격투가 Lv.22 | 잔불 투기장 · 관중석 아래 | 접힌 의자 또는 무대 울림판 | 426 EXP |
| 마법사 Lv.27 | 첫숨의 샘 · 메아리 과수원 | 아이가 스스로 움직인 순간 | 574 EXP |

부러진 북채를 쥔 모험가에게 연두가 숨을 고르라고 말한다. 둘이 바닥을 짚어 박수 사이에서 두 번 울리는 작은 소리를 찾아낸다. 강철이 한 대답은 해당 단서를 따라간 뒤에 듣는다. 다른 두 곳에서도 조사 전에 물풀이 먼저 일어서거나 아이가 손을 잡았다고 단정하던 대사를 수정했다.

[북채와 모험가](clues-1e89e0b6/echo.jpg) · [연두의 대답](clues-1e89e0b6/reply.jpg) · [풀린 매듭](clues-1e89e0b6/knot.jpg) · [첫숨의 샘](clues-1e89e0b6/voice.jpg)

[검사 코드](middle-clues.cjs)는 세 번째 단서를 확보한 임시 저장 슬롯을 만들고 캐릭터 선택 화면에서 불러온다. 각 장소에서 두 선택지를 따로 진행했다. 키보드 자동 입력으로 대화를 끝까지 읽고 인물과 순서를 대조했다. 선택 후 재접속해 같은 선택이 남아 있는지 확인하고 NPC에게 도움을 요청했다. 보고 후 다시 접속했을 때 단계가 6에서 7로 넘어가고 보상 경험치가 정확히 한 번만 반영되는지 확인했다. 전투와 현장까지 걷는 구간은 준비 상태로 설정했다.

[이전 빌드 제작, 고급 강화석 및 빠른 귀환 검수](CRAFTING.md)

## 2차 직업 궁극기

개발판에서 2차 전직 후 F8 → 캐릭터 → **궁극기 습득**으로 다크나이트, 드루이드, 헤비아쳐, 그림자궁수의 퀘스트 기술을 받을 수 있다. 30~49레벨이면 50레벨, 현재 EXP 0으로 바뀐다. 50레벨 이상이면 레벨과 경험치가 유지된다. [세부 절차](../../F8-GUIDE.md)를 확인할 수 있다.

각 기능을 확인한 구간별 기록이다. 4개 직업을 생성부터 엔딩까지 같은 저장으로 모두 직접 완주한 시간과 약 10시간 목표는 확인하지 않았다. [사냥 표본과 추정](visibility-6b4a8893/BALANCE.md) · [첫 장비 획득 확률과 재료](craft-859cb30a/ACQUISITION.md)

[조작 안내](../../FINALE.md) · [직업과 전직](../../CLASSES.md) · [지역](../../REGIONS.md) · [진행 검수](../../PLAYTEST.md)
