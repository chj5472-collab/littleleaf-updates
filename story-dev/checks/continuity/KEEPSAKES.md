# 리틀리프 개발판 bbaa15d2 · 원정 장신구

[Windows 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52825987688) · [검사 결과 및 파일 해시](keepsakes-bbaa15d2/checks.json) · [개발판 소스](https://github.com/chj5472-collab/littleleaf-updates/tree/4fa266182780647c50c363015900938efc2d6c12/story-dev) · [백업과 자산](https://github.com/chj5472-collab/littleleaf-updates/archive/refs/heads/backup/continuity-bbaa15d2.zip)

## 실행 방법

현재 개발판을 완전히 닫고 온라인 상태에서 다시 실행한다. 첫 화면에 **bbaa15d2**가 표시된다. 새 PC에서는 GitHub에 로그인하고 아래 패키지 중 하나를 사용한다. 정식판은 v1.0.675를 유지했다.

| Windows x64 | 압축 파일 크기 | 실행 방법 | 만료 예정일 UTC |
| --- | ---: | --- | --- |
| [LittleLeaf-Dev-Tester.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52825987688/artifacts/18271812352) | 379.0 MB | v1.0.675 설치 PC에서 Start-Story.cmd | 2027-01-13 |
| [LittleLeaf-Windows-Review.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52825987688/artifacts/18271468060) | 1225.7 MB | 압축을 풀고 LittleLeaf.exe | 2027-01-13 |

| 기존 빌드 | 받은 파일 | 전송량 | 다시 열 때 |
| --- | ---: | ---: | ---: |
| 1e89e0b6 | 8개 | 434,754 B | 0개 |
| 859cb30a | 10개 | 617,946 B | 0개 |

Node 자동 검사 2,648건이 통과했다. 두 패키지를 별도 Windows 환경에 내려받아 각 1,004개 파일을 대조한 뒤 게임 창을 열어 응답을 확인했다.

## 새 슬롯 네 개로 확인한 궁극기와 상점

[Windows 조작 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52826314248) · [게임 기록](keepsakes-bbaa15d2/fresh.json) · [재현 코드](fresh-ultimate.cjs)

캐릭터 생성 → [F8 전직 및 기술 습득](keepsakes-bbaa15d2/grant.jpg) → [원정 대장간](keepsakes-bbaa15d2/smith.jpg) → 린의 첫 의뢰 → [잡화상점](keepsakes-bbaa15d2/vendor.jpg) → [포탈 진입](keepsakes-bbaa15d2/portal.jpg) → 궁극기 시전 → [마을 복귀](keepsakes-bbaa15d2/return.jpg) → 재접속 → 이전 상태 복원 순으로 진행했다. 두 상점에서 구매·판매·재구매 버튼을 확인하고 각각 5개를 사서 잔액이 25코인씩 줄었는지 대조했다.

| 2차 직업 | 궁극기 | 재접속 후 첫 의뢰 점수 |
| --- | --- | ---: |
| 다크나이트 | [심연의 심판](keepsakes-bbaa15d2/judgment.jpg) | 6 / 95 |
| 그림자궁수 | [그림자 군단](keepsakes-bbaa15d2/legion.jpg) | 6 / 95 |
| 헤비아쳐 | [공성 행진](keepsakes-bbaa15d2/march.jpg) | 11 / 95 |
| 드루이드 | [세계수 강림](keepsakes-bbaa15d2/tree.jpg) | 6 / 95 |

[세계수가 사라진 뒤](keepsakes-bbaa15d2/tree-finish.jpg) · [그림자 군단의 공격 종료 후](keepsakes-bbaa15d2/legion-return.jpg)

Windows에서 키보드와 마우스를 자동으로 조작했다. 캐릭터를 새로 만들었고 전직, 기술 습득과 코인 지급에는 F8을 썼다. 첫 의뢰를 받은 뒤 전투 결과가 남는지만 확인했다. 점수는 몬스터 수나 궁극기의 타격 횟수가 아니다. 개발자 모드에서 변경 전 상태를 복원하면 그 뒤에 얻은 아이템과 진행도도 함께 되돌아간다.

## 수련 보상과 포탈 길 안내

2차 전직 뒤 Q에서 교관 수련을 열면 완료 보상에 배울 기술이 표시된다. 개발자 모드에서도 해당 수련을 진행 중일 때 보상 확인을 누르면 같은 기술명이 나온다. [그림자궁수의 7/20 수련](keepsakes-bbaa15d2/reward.jpg)과 헤비아쳐의 20/20 보고 대기 상태에서 각각 두 창의 기술명을 확인했다.

편지와 생활 의뢰에서 목표 지명만 보이던 문제를 고쳤다. [원정 2장 일반 의뢰](keepsakes-bbaa15d2/route.jpg)는 유리등 거리에서 다음 경유지인 넘치는 잉크 골목을 안내한다. 골목에서는 오른쪽 수정 배수로를 가리키고, 배수로에 도착하면 포탈 방향을 숨긴다. 지나쳐서 기억의 서고에 들어가면 왼쪽 포탈을 가리킨다. 여섯 원정 지역의 편지와 길돌 의뢰를 [검사 코드](../../expedition-guidance.test.cjs)로 대조했다. 게임 화면은 2장에서 임시 저장과 맵 전환을 이용해 검사했다.

## 원정 장신구

각 원정의 마지막 보고를 마치면 장비 창(O)에 있는 장신구 목록에서 해당 지역의 기념품을 선택할 수 있다. 먼저 보고를 마쳐 둔 캐릭터도 다시 퀘스트를 진행할 필요가 없다. 장신구는 한 개만 착용한다. 다른 장신구를 선택하면 이전 효과가 사라지며 장비 프리셋을 전환해도 선택은 유지된다.

| 마지막 보고 장소 | 기념품 | 효과 |
| --- | --- | --- |
| 물안개 종나루 | 종나루 방울 | 줍기 범위 +36 |
| 유리등 거리 | 유리등 봉인 | 물약 회복량 +8% |
| 바람잠 고개 | 밤나무 고리 | 채집·채광 속도 +20% |
| 옛 성벽 대피소 | 불씨 휘장 | 보스 피해 +4% |
| 새벽지기 야영지 | 새벽 문고리 | 이동 속도 +4% |
| 마지막 샘 | 잎맥 펜던트 | 공격력 +3% |

[보고 전](keepsakes-bbaa15d2/locked.jpg) · [첫 보상](keepsakes-bbaa15d2/first.jpg) · [3장 보고](keepsakes-bbaa15d2/half.jpg) · [6장 보고](keepsakes-bbaa15d2/all.jpg) · [펜던트 착용](keepsakes-bbaa15d2/end.jpg)

[장비 창 확인](keepsakes.cjs)은 네 직업에 보고 기록 0·1·3·6장을 각각 넣은 임시 저장을 사용했다. 캐릭터 선택 화면에서 불러온 후 O로 열고, 잠금과 착용, 교체와 해제 뒤 재접속을 확인했다. 960×540과 1280×720에서 검사했다. 장신구의 효과 계산과 저장 실패 시 복구는 [자동 검사](../../late-gear-expedition.test.cjs)에서 따로 대조했다. 이 검사에서 여섯 보고를 처음부터 연속 진행하지는 않았다.

[직전 빌드의 조사와 보고](CLUES.md) · [제작과 기본 장비](CRAFTING.md) · [이전 구버전 저장 확인](ULTIMATES.md)

## 2차 직업 궁극기

개발판에서 2차 전직 후 F8 → 캐릭터 → **궁극기 습득**으로 다크나이트, 드루이드, 헤비아쳐, 그림자궁수의 퀘스트 기술을 받을 수 있다. 30~49레벨이면 50레벨, 현재 EXP 0으로 바뀐다. 50레벨 이상이면 레벨과 경험치가 유지된다. [세부 절차](../../F8-GUIDE.md)를 확인할 수 있다.

각 기능을 확인한 구간별 기록이다. 4개 직업을 생성부터 엔딩까지 같은 저장으로 모두 직접 완주한 시간과 약 10시간 목표는 확인하지 않았다. [사냥 표본과 추정](visibility-6b4a8893/BALANCE.md) · [첫 장비 획득 확률과 재료](craft-859cb30a/ACQUISITION.md)

[조작 안내](../../FINALE.md) · [직업과 전직](../../CLASSES.md) · [지역](../../REGIONS.md) · [진행 검수](../../PLAYTEST.md)
