# f77e843a 재현용 입력 기록

격리된 Windows 검수 환경에서 실행한다. 본인 캐릭터 저장 폴더는 사용하지 않는다. 검증한 v1.0.675 리소스를 새 폴더에 복사한 뒤 개발판 dist를 그 폴더에 덮고 patch.cjs를 적용한다. `GAME`은 이 검수 폴더, `CHROME`은 Chrome 실행 파일이다. Node 24와 Playwright 1.56.1을 사용했다.

- [수치와 실행 ID](evidence.json)에서 원본 검사를 찾을 수 있다.
- [네 직업 55레벨 사냥](hunt55.cjs)은 최초 직업명과 장 번호를 받아 마지막 장에서 148초 이하의 전투를 준비한다. 예를 들어 `node hunt55.cjs archer-5`를 실행한다. 지원하는 직업 인수는 warrior, mage, archer, fighter다.
- [2차 직업 네 가지](../../guardian-gear-play.cjs)도 같은 인수로 각각 다크나이트, 드루이드, 그림자궁수, 기공사를 준비한다.
- [나머지 아홉 직업](second-boss.cjs)은 `node second-boss.cjs paladin-5`처럼 직업을 지정한다.
- [엘리멘탈 마스터 재검](elemental-order.cjs)은 `node elemental-order.cjs elementalMaster-5`로 속성을 먼저 부여하는 공격 순서를 사용한다.
- 보스전은 지급한 55레벨 장비의 추가 옵션과 적 행동, 키 입력 간격에 따라 결과가 달라진다. 단일 실행 기록의 전투 시간과 같아야 한다는 조건은 없다.
