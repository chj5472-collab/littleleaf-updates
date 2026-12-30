# 리틀리프 개발판 a41a98b8 · 현장 단서와 궁극기 검수

[Windows 검증](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52780959506) · [게임 소스와 리소스](https://github.com/chj5472-collab/littleleaf-updates/archive/ddf05b6a36b1e93c360087e5ae38abfebc6f4f15.zip) · [개발판 백업](https://github.com/chj5472-collab/littleleaf-updates/tree/backup/continuity-a41a98b8) · [패키지 해시와 검증 기록](field-clues-a41a98b8/windows.json)

## 설치와 업데이트

기존 개발판은 게임을 완전히 종료하고 인터넷에 연결한 뒤 다시 실행한다. 빌드 번호가 **a41a98b8**인지 확인한다. 처음 받는 경우 GitHub에 로그인해 PC 환경에 맞는 한 파일을 받고 압축을 모두 푼다. 별도 Windows 환경에서 두 패키지를 다시 내려받아 각각 개발판 파일 1,004개를 대조하고 오프라인으로 게임 창이 응답하는지 확인했다.

| 파일 | 용량 | 실행 방법 | 만료 예정 |
| --- | ---: | --- | --- |
| [LittleLeaf-Windows-Review.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52780959506/artifacts/18254615713) | 1213.4 MB | 새 PC에서 LittleLeaf.exe | 2027-01-13 |
| [LittleLeaf-Dev-Tester.zip](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52780959506/artifacts/18254382430) | 366.7 MB | 정식판 v1.0.675 설치 PC에서 Start-Story.cmd | 2027-01-13 |

| 업데이트 전 | 받은 파일 | 전송 바이트 | 재실행 시 추가 파일 |
| --- | ---: | ---: | ---: |
| dffbe6e7 | 1 | 169,418 | 0 |
| f2cabd19 | 5 | 357,123 | 0 |

## F8에서 궁극기 습득

F8에서 캐릭터를 열고 2차 전직을 선택한다. 이미 전직했다면 이 단계를 건너뛴다. 다시 F8을 열고 캐릭터의 [궁극기 습득](oath-plan-f2cabd19/f8-grant.jpg)을 누르면 해당 직업의 수련 퀘스트를 완료한 상태로 스킬을 배운다.

- **Lv.30~49**　레벨이 50으로 올라가고 현재 레벨의 EXP가 0이 된다. 레벨 상승분의 SP도 반영된다.
- **Lv.50 이상**　기존 레벨과 EXP가 유지된다. 두 경우 모두 습득에는 SP가 들지 않는다.
- **사용 키**　기존에 지정한 키는 유지된다. 새 슬롯에서 확인한 키는 H다. 빈칸이 없다면 K를 열어 직접 배치한다. 원래 상태로 돌아가려면 F8의 ‘변경 전 복원’을 이용한다.
- **다른 직업**　모험가, 1차 직업, 해당 수련 퀘스트가 없는 2차 직업 9종에서는 이 버튼이 비활성화된다. 일반 플레이의 습득 조건은 유지했다.

[새 캐릭터로 처음 사용한 기록](SECOND-ROAD.md) · [Windows에서 습득·시전·복원 검사](field-clues-a41a98b8/lab.json) · [시전 검사 코드](ultimate-grant.cjs)

### 최종 보스에서 사용한 결과

| 2차 직업 | 궁극기 | 사용 | 전투 시간 | HP 물약 | MP 물약 |
| --- | --- | ---: | ---: | ---: | ---: |
| 다크나이트 | [심연의 심판](field-clues-a41a98b8/darkKnight-battle.jpg) | 2회 | 105초 | 14개 | 16개 |
| 드루이드 | [세계수 강림](field-clues-a41a98b8/druid-battle.jpg) | 1회 | 71초 | 0개 | 8개 |
| 헤비아쳐 | [공성 행진](field-clues-a41a98b8/heavyArcher-battle.jpg) | 1회 | 75초 | 8개 | 19개 |
| 그림자궁수 | [그림자 군단](field-clues-a41a98b8/shadowArcher-battle.jpg) | 1회 | 76초 | 10개 | 10개 |

[전투별 장비와 소모량](field-clues-dffbe6e7/boss.json)은 dffbe6e7에서 별도로 준비한 60레벨 캐릭터의 기록이다. 55레벨 장비 일곱 부위와 단축키를 준비하고 F8으로 습득한 궁극기를 사용했다. 전투 중 무적이나 보스 체력 조작 없이 키 입력으로 네 번 모두 승리했다. 시간은 전투 내 경과 시간이다. 직업당 한 차례이므로 평균 처치 시간으로 보기는 어렵다.

## 토벌 후 진행이 끊기던 곳

- **묻힌 수레길**　[이전 안내](field-clues-dffbe6e7/cart-old.jpg)에서 대상이 불분명했다. 이제 90번째 적을 잡으면 [화면](field-clues-dffbe6e7/cart.jpg)과 [Q 창](field-clues-dffbe6e7/cart-journal.jpg)에 바닥에서 누를 키와 찾을 물건이 뜬다. 바퀴 자국을 조사하면 왼쪽 포탈이 바위 등성이로 이어진다.
- **유리 온실**　60번째 적을 처치한 후 [금 간 유리](field-clues-dffbe6e7/mage.jpg)를 찾는다. [유리 방울](field-clues-dffbe6e7/glass.jpg)에 기본 공격을 두 번 맞히고 유리공 윤에게 보고하면 [거꾸로 뜬 호수](field-clues-dffbe6e7/next.jpg)로 이동한다.
- **산허리 초소와 오래된 병영**　[볼트의 쪽지](field-clues-a41a98b8/letter.jpg)는 주인공이 읽는다. 쪽지에 찍힌 열쇠는 이가 하나 빠져 있다. 병영에 있는 멀쩡한 열쇠는 ‘병영 예비 열쇠’라고 표시한다. 낡은 군번줄, 예비 열쇠, 교대 일지는 순서에 상관없이 조사할 수 있다.
- **방향 화살표**　단서에 다가가면 이름과 키가 화살표에 [가려지던 현상](field-clues-a41a98b8/key-before.jpg)을 [수정했다](field-clues-a41a98b8/key-after.jpg). 1280×720에서 세 곳의 간격을 재니 각각 56·58·59픽셀이었다. 12픽셀 아래로 줄면 검사에서 검출한다.

[초소에서 동문 안뜰까지](field-clues-a41a98b8/dawn-note.json) 임시 저장 슬롯에서 위치와 피격을 보조하고 대화 9줄, 단서 3개, 선택 과제인 [등불 퍼즐](field-clues-a41a98b8/lantern.jpg), [긁힌 서명](field-clues-a41a98b8/signed.jpg)과 포탈 이동을 확인했다. 키 입력 35회, 추가 처치 0마리, 획득 경험치 1,788이었다. [재현 코드](dawn-note.cjs)

## 검증 범위와 남은 과제

- **a41a98b8**　자동 검사 2,617건을 로컬과 Windows에서 각각 통과했다. 첫 Windows 빌드는 개발판 갱신 직전에 직전 버전을 받아 일치 검사에서 멈췄다. 갱신 후 재실행한 검증 결과를 위에 기록했다. [별도 Windows 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52782169246)에서 원정 거점 여섯 곳의 상인과 대장간에서 물약을 구입하고 재접속 후 남은 코인과 보유량을 확인했다. 전사와 마법사의 현장 안내는 마지막 한 마리를 남긴 저장 상태부터 확인했다.
- **dffbe6e7**　[Windows 검증 기록](field-clues-dffbe6e7/windows.json)과 [원정 30개 맵의 오디오 재생 기록](field-clues-dffbe6e7/sound.json)을 남겼다. 재생 상태와 실제 신호를 검사했다. 모든 장면의 소리 크기와 연출 타이밍에 대한 청취 평가는 남아 있다.
- **f2cabd19**　[13개 경로의 Windows 진행 검사](https://github.com/chj5472-collab/littleleaf-updates/actions/runs/52778368724)에서 새 캐릭터로 시작해 10레벨과 30레벨에 전직하고 원정 여섯 곳을 거쳐 60레벨 엔딩을 봤다. [경로별 결과](field-clues-a41a98b8/campaign.json)에 후반 포탈 통과 455회, 엔딩 뒤 스킬 투자와 첫 원정지로의 귀환, 재접속이 기록됐다. 반복 처치와 경험치, 일부 위치와 피격을 보조했다. 이후 두 버전에서는 변경 구간과 기존 기능을 나누어 검증했다.
- **플레이 시간**　[이전 전투 표본과 지역 의뢰를 반영한 계산](SECOND-ROAD.md)으로는 전사 9시간 14분, 마법사 8시간 23분, 궁수 8시간 19분, 격투가 7시간 47분이다. 실제 완주 시간은 직업과 플레이 방식에 따라 달라진다. 10시간 목표와 직업별 편차, 전 구간의 화면·음향 검수는 미완료다. 정식판 v1.0.675는 변경하지 않았다.

[직업](../../CLASSES.md) · [지역](../../REGIONS.md) · [개발자 모드](../../F8-GUIDE.md) · [이전 전투 검사](COMBAT.md)
