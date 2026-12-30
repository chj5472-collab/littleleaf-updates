# 355aa190 · 진행 및 복귀 검수

## 실행 파일

GitHub에 로그인한 상태에서 다운로드한 뒤 ZIP 전체를 풀어 주세요. 아래 두 파일은 2027년 1월 13일 만료 예정입니다. 정식판 v1.0.675와는 저장 공간이 분리된 개발판입니다.

|파일|실행 방법|SHA-256|
|---|---|---|
|[LittleLeaf-Windows-Review.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52721281289/artifacts/18229436671)|Windows에서 `LittleLeaf.exe` 실행|`712f5ce37a6824df57335d759c7e12f7512d6dc8f53262e60a6636d0dd5e0ed2`|
|[LittleLeaf-Dev-Tester.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52721281289/artifacts/18229341819)|v1.0.675가 설치된 PC에서 `Start-Story.cmd` 실행|`b1047466d08d3f0d6e99cce7bc7c1495e7b331a4deffeb4062034dc4ce7bbc02`|

[게임 코드](https://github.com/chj5472-collab/littleleaf-updates/tree/3cf3d443da35779088d4b63cdf979f0cf1bf87f0/story-dev) · [업데이트 및 실행 검증](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52721281289) · [플레이 안내](../../FINALE.md) · [보상과 시간표](pace/README.md) · [준비 저장 기록](roads-355aa190/snapshots.json)

## 확인한 내용

- Windows 자동 검사 2,446건 통과, 실패 0건, 생략 0건. e31b8aa6에서 달라진 7개 파일 406,296바이트를 받아 355aa190로 이동했다. 재실행과 최신 상태 확인 시 추가 파일을 받지 않았다. 별도 Windows 작업에서 두 패키지를 다시 내려받아 997개 파일씩 대조하고 개발판 창을 각각 띄웠다.
- 전사가 19레벨 늙은 참나무 골짜기, 21레벨 비탈 성벽, 23레벨 마지막 구름다리에 있을 때 이전 버전에서는 저장한 사냥터에서 이탈했다. 마을 진입 조건과 사냥터 권장 레벨을 구분해 세 사례와 24레벨 대조군에서 위치, 진행과 경험치 보존을 확인했다. 이전에 이미 지워진 위치를 추정해서 자동으로 옮기지 않는다.
- 준비 저장을 이용해 마법사·궁수·격투가로 첫 마을에서 두 번째 마을로 포탈을 타고 마렌의 수첩을 열었다. 이전 마을의 탁본과 수호자 기록은 수락해도 경험치 변화가 없었다. 재접속하고 보고하자 각각 420 EXP가 지급됐다. 메인과 핀은 유지됐고 다시 접속한 뒤 같은 기록을 중복해서 받을 수 없었다. 첫 전직의 13개 마을에서 별도로 일반 의뢰 표시 순서와 선택 동작을 확인했다.
- 기공사 34레벨과 그림자궁수 59레벨 준비 저장에서 퀘스트 창, 월드맵, 포탈을 확인했다. 35레벨까지 790.5 EXP가 남은 경우와 60레벨까지 0.5 EXP가 남은 경우를 시험했다. 조사와 동행의 필요한 구간 수가 달랐으며 후자의 네 선택지에는 각각 0.5 EXP가 표시됐다.
- 실제 게임을 연 검사는 브라우저 입력을 자동화했으며 시작 진도, 경험치, 접근 위치는 시험용으로 설정했다. 일반 유저 조건의 전체 소요 시간은 미확정이다. [네 캐릭터의 별도 연결 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52722928157)는 새 슬롯을 사용하고 반복 사냥, 경험치 부족분, 일부 이동과 피해를 보조한다. 시간 측정에는 쓰지 않는다.

## 재현

플레이 도구는 준비된 개발판에 GAME, Chromium 실행 경로에 CHROME, 별도 출력 폴더에 OUTPUT을 지정해 실행한다. 기존 사용자의 저장 폴더는 필요하지 않다.

- `node checks/continuity/travel-notes.cjs`
- `node checks/continuity/village-offers.cjs`
- `node checks/continuity/ashgate-resume.cjs`
- `node checks/continuity/finale-catchup-play.cjs`
