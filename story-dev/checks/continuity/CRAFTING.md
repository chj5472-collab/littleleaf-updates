# 리틀리프 개발판 859cb30a · 첫 원정 무기 만들기

[개발판 소스](https://github.com/chj5472-collab/littleleaf-updates/tree/8bd018884d8cac7eef0d05a931efd5bca490b7a0/story-dev) · [전체 백업](https://github.com/chj5472-collab/littleleaf-updates/archive/refs/heads/backup/continuity-859cb30a.zip) · [패키지 제작](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52818080712) · [파일 대조 및 실행](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52820107134) · [검사 기록과 해시](craft-859cb30a/checks.json)

## 설치와 자동 업데이트

기존 개발판은 완전히 종료한 뒤 온라인 상태에서 다시 연다. 첫 화면에 **859cb30a**가 나타나는지 확인한다. 새 PC에서는 GitHub에 로그인하고 아래 파일 중 하나를 받는다. 정식판은 v1.0.675를 유지한다.

| Windows x64 | 크기 | 사용 방법 | 만료 예정일 UTC |
| --- | ---: | --- | --- |
| [LittleLeaf-Dev-Tester.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52818080712/artifacts/18268788029) | 377.0 MB | v1.0.675 설치 PC에서 Start-Story.cmd | 2027-01-13 |
| [LittleLeaf-Windows-Review.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52818080712/artifacts/18268214715) | 1223.6 MB | 압축을 풀고 LittleLeaf.exe | 2027-01-13 |

| 이전 빌드 | 갱신 파일 | 전송량 | 재실행 추가 다운로드 |
| --- | ---: | ---: | ---: |
| 6b4a8893 | 12개 | 681,602 B | 0개 |
| 9518d3aa | 17개 | 970,713 B | 0개 |

## 첫 부위 제작과 추적

P를 눌러 제작 탭에서 장비 옆 **재료 추적**을 누른다. 퀘스트 창 위쪽 안내를 따라가면 현재 채집할 수 있는 재료와 다음 이동 방향이 보인다. 주변 몬스터를 정리하고 대화 키를 눌러 작업한다. 3/3이 되면 안내를 눌러 바로 제작한다. 메인·일반 퀘스트와 재료 추적은 각각 유지된다.

31·35·40·45·50·55레벨마다 처음 제작하는 한 부위에만 광석·수정·마른 가지가 하나씩 든다. 기존 제작 이력도 반영한다. 60제와 심층 전설 제작 조건은 유지한다. [장비 획득 확률과 첫 제작 재료](craft-859cb30a/ACQUISITION.md)를 따로 계산했다.

[채광 장면](craft-859cb30a/crystal.jpg) · [기공사 무기](craft-859cb30a/wrap.jpg) · [다크나이트 무기](craft-859cb30a/sword.jpg) · [고급 강화석 제작](craft-859cb30a/high-stone.jpg)

## 검증한 범위

- 전체 자동 검사 2,646건 통과. 첫 실행 때 강화석 카드의 마지막 버튼을 제작으로 간주했던 테스트 한 건을 수정했다. 재료 추적만 할 때 수량이 그대로인지, 실제 제작 후 수량과 버튼 상태가 달라지는지도 검사했다.
- 31레벨 임시 저장에서 네 직업의 포탈 진입, 추적, 재료 세 종류 채집, 제작, 실제 착용 및 재접속을 키보드와 마우스 입력으로 자동 확인했다. 이 경로의 채집 중에는 피격 보호를 켰다.
- [기공사 전투와 채광](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52817295833)은 별도 실행했다. 맵 진입 보호가 끝난 후 전투를 시작해 HP 325에서 304가 됐다. 주변 나루토끼를 정리하고 바람 수정을 캤다. 재접속 후 토벌 1점, 수정 1개와 재료 추적을 확인했다.
- 전리품을 잃던 문제는 임시 캐릭터 앞에 장비와 7코인을 떨어뜨린 뒤 Z 입력 직후 귀환서를 써서 검사했다. 귀환 직후와 저장을 다시 읽은 뒤 각각 한 번 지급된 상태였다. 미수거, 범위 밖, 슬롯 변경, 중복 처리는 별도 자동 검사로 확인했다.
- F8에서 퀘스트로 배우는 궁극기 네 개를 습득하고 재접속 후 발동했다. [사용 방법과 레벨 변경](ULTIMATES.md)을 확인할 수 있다.
- Windows에서 두 패키지를 다시 내려받아 각각 1,004개 파일을 대조하고, 창이 열리고 응답하는지 확인했다. 화면 검사용 파일명에 빠진 접두어를 바로잡아 동일한 패키지로 실행 검사를 다시 했다.

네 직업의 신규 생성부터 엔딩까지 수동 완주와 약 10시간의 실제 플레이 시간은 아직 확인하지 않았다. [기존 사냥 표본과 추정치](visibility-6b4a8893/BALANCE.md)를 구분해 기록했다.

[조작 안내](../../FINALE.md) · [직업](../../CLASSES.md) · [지역과 콘텐츠](../../REGIONS.md) · [진행 검수](../../PLAYTEST.md)
