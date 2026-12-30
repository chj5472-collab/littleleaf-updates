# 리틀리프 개발판 49def6ff · 두 갈래 조사와 궁극기 재사용

[Windows 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52837248955) · [검사 결과 및 파일 해시](choices-49def6ff/checks.json) · [개발판 소스](https://github.com/chj5472-collab/littleleaf-updates/tree/b18d9e256ab9d596be36d6cec2c833c5052ec8aa/story-dev) · [백업과 자산](https://github.com/chj5472-collab/littleleaf-updates/archive/refs/heads/backup/continuity-49def6ff.zip)

## 실행 방법

현재 개발판을 완전히 닫고 온라인 상태에서 다시 실행한다. 첫 화면에 **49def6ff**가 표시된다. 새 PC에서는 GitHub에 로그인하고 아래 패키지 중 하나를 사용한다. 정식판은 v1.0.675를 유지했다.

| Windows x64 | 압축 파일 크기 | 실행 방법 | 만료 예정일 UTC |
| --- | ---: | --- | --- |
| [LittleLeaf-Dev-Tester.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52837248955/artifacts/18277960912) | 381.4 MB | v1.0.675 설치 PC에서 Start-Story.cmd | 2027-01-13 |
| [LittleLeaf-Windows-Review.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52837248955/artifacts/18276799859) | 1228.0 MB | 압축을 풀고 LittleLeaf.exe | 2027-01-13 |

| 기존 빌드 | 받은 파일 | 전송량 | 다시 열 때 |
| --- | ---: | ---: | ---: |
| bbaa15d2 | 10개 | 272,462 B | 0개 |
| 1e89e0b6 | 18개 | 707,216 B | 0개 |

Node 자동 검사 2,659건이 통과했다. 두 패키지를 별도 Windows 환경에 내려받아 각 1,004개 파일을 대조한 뒤 게임 창을 열어 응답을 확인했다.

## 격투가의 조사와 귀환

| 장소 | 앞에서 확인한 단서 | 직접 해 보는 일 |
| --- | --- | --- |
| 붉은 탈의실 | 의자 소리 | 선반 밑으로 내려가 작은 나막신을 찾아 흰 자국에 맞춘다. |
| 붉은 탈의실 | 강철의 대답 | 창가의 겉옷을 걷어 나란히 걸고 건너편 소매 매듭을 살핀다. |
| 가마 마당 | 얼굴 탁본 | 젖은 그림을 들고 내려와 바람개비가 빛날 때 쳐서 종이를 말린다. |
| 가마 마당 | 출석부 뒷장 | 붓 한 자루를 들고 방석 높이로 내려가 작은 아이가 쓸 책상을 차린다. |

[나막신](choices-49def6ff/clogs.jpg) · [옷걸이](choices-49def6ff/coats.jpg) · [바람개비](choices-49def6ff/mill.jpg) · [붓통](choices-49def6ff/brush.jpg)

[현장 조작 검사](fighter-turns.cjs)는 토벌 완료와 앞선 선택을 임시 슬롯에 준비했다. 이후 게임에서 키보드 입력으로 층을 오르내리며 네 경로의 행동 열두 개를 진행했다. 소품을 든 순간과 보고 뒤에 각각 재접속해 선택과 진행도, 지급 경험치를 확인했다. 네 경우 모두 7단계에서 8단계로 넘어가며 해당 퀘스트 기준 경험치의 20%를 한 번만 받았다. 이전 선택이 없는 저장과 간단히 보기는 [분기 검사](../../trek.test.cjs)를 함께 사용했다.

## 두 번째 입력과 스킬 창

[그림자 군단](choices-49def6ff/volley.jpg) · [대천사 강림](choices-49def6ff/judgment.jpg) · [성장의 단비](choices-49def6ff/rain.jpg) · [퀘스트 보상](choices-49def6ff/journal.jpg)

[스킬 조작 검사](skill-cues.cjs)는 개발자 모드로 전직한 임시 캐릭터를 사용했다. 960×540과 1280×720 양쪽에서 군단의 사냥 중에는 **일제**, 대천사 변신 중에는 **심판**이 떴다. 같은 키를 다시 누르자 마무리 기술이 발동하고 남은 대기 시간으로 돌아갔다. 사용자 지정 키도 확인했다.

마스터 설명이 비어 있던 원인은 K 창을 연 채 필드 조작으로 돌아가면 늦게 실행되는 펼침 처리가 창을 닫은 것으로 보던 데 있었다. 현재 캐릭터와 슬롯, 스킬 탭과 선택이 일치할 때만 펼치도록 수정했다. 성장의 단비 1단계와 다음 단계, 마스터에 각각 17초, 16초, 8초가 뜨며 선플라워를 배우고 J에 지정한 뒤 연계 설명에 해당 키가 표시됐다. [장비 재사용 감소 및 다른 슬롯 차단 검사](../../gear-skills.test.cjs)

## 인벤토리와 장비 정보

[장비 관리 검사](bag-inputs.cjs)에서 모험가와 그림자궁수 각각 Shift+F10으로 창을 열고 Esc로 닫았다. 0.55초 펜 입력으로 설명을 고정해 즐겨찾기를 등록하고 우클릭으로 해제했다. 무기 목록과 착용, 코인에는 변동이 없었다. 타이머 도중에 가방을 닫았을 때 설명이 뒤늦게 열리지 않았다. 모험가는 장비 창에서 착용한 장비의 정보도 고정했다. Windows에서 브라우저 입력 자동화를 사용했으며 실제 펜 하드웨어는 시험하지 않았다.

[장비 정보 고정](choices-49def6ff/pinned.jpg) · [동일 빌드의 패키지 제작 전 화면 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52836302365)

## 전사 사냥량 추정

[확률 계산 및 구간별 가정](choices-49def6ff/PACE.md) · [전 단계 조사](CLUES.md) · [원정 장신구](KEEPSAKES.md)

사냥량 조사를 위해 토벌 수나 드롭 확률, 보상, 캐릭터의 능력치를 변경하지 않았다. 기존 짧은 사냥 표본 중 드루이드는 2차 SP 24점을 남겼고 단비와 선플라워를 쓰지 않았다. 이 결과만으로 직업 간 피해 차이를 판단하지 않았다.

## 2차 직업 궁극기

[새 슬롯 네 개의 실행 결과](choices-49def6ff/fresh.json) · [Windows 재검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52837274339)

다크나이트, 그림자궁수, 헤비아쳐, 드루이드마다 새 테스트 프로필로 캐릭터를 만들었다. F8에서 30레벨로 전직한 후 궁극기를 습득했다. 새벽의 마중뜰 전직관의 일반 수련 절차는 이 검사에서 건너뛰었다. 네 캐릭터 모두 물안개 종나루의 두 상점에서 구매·판매·재구매 탭을 확인하고 각각 물품 5개를 총 25코인에 샀다. 신호수 린의 의뢰를 받은 뒤 오른쪽 포탈로 걸어가 궁극기를 시전했다. 사냥 점수와 퀘스트 안내를 대조하고 재접속한 뒤 F8 복원으로 전직 전 레벨과 직업 등 비교 항목을 되돌려 다시 접속했다. 조작은 Windows의 Chrome에서 자동 입력했다.

개발판에서 2차 전직 후 F8 → 캐릭터 → **궁극기 습득**으로 다크나이트, 드루이드, 헤비아쳐, 그림자궁수의 퀘스트 기술을 받을 수 있다. 30~49레벨이면 50레벨, 현재 EXP 0으로 바뀐다. 50레벨 이상이면 레벨과 경험치가 유지된다. [세부 절차](../../F8-GUIDE.md)를 확인할 수 있다.

각 기능을 확인한 구간별 기록이다. 4개 직업을 생성부터 엔딩까지 같은 저장으로 모두 직접 완주한 시간과 약 10시간 목표는 확인하지 않았다. [사냥 표본과 추정](visibility-6b4a8893/BALANCE.md) · [첫 장비 획득 확률과 재료](craft-859cb30a/ACQUISITION.md)

[조작 안내](../../FINALE.md) · [직업과 전직](../../CLASSES.md) · [지역](../../REGIONS.md) · [진행 검수](../../PLAYTEST.md)
