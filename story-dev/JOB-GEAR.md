# 1차 직업 장비 분리 · 공통 규격, 전사 3단계, 마법사 4단계, 궁수 5단계, 격투가 6단계

2026-12-18 · 개발 브랜치 `feature/story-renewal` · ③ 장비 및 인터페이스

## 개발판에서 확인하기

`Start-Story.cmd`로 시작하고 F8 → **장비실 · 가방 · 도감** → **1차 직업 모션**을 연다. 직업, 무기 또는 무기 해제, 동작을 선택한다. 좌우 반전과 기준선을 켜고 남녀가 같은 순서의 프레임에서 발을 맞추는지 본다. 슬라이더와 ◀ ▶로 한 칸씩 점검한다. 초당 3·6·10장은 원본 칸을 차례로 보는 검수 속도다. 실제 동작의 반복 구간, 타격 시점, 공격 주기는 기존 게임이 정한다.

[검수 화면](dist/gear/jobs.html)은 선택한 시트의 SHA-256과 해상도를 확인한다. **원본 전체 검사**는 격투가 손 좌표표와 298장을 순서대로 확인하고 디코딩한 이미지를 즉시 해제한다. 중간에 검사를 멈출 수 있다. 오류가 나면 표시된 경로의 설치판 파일부터 확인한다. 검수 선택은 캐릭터에게 저장되지 않는다.

[자동 업데이트 규칙](rules.json)은 공통 합성기와 필드 연결을 불러온다. [격투가 필드 연결](dist/gear/job-field.js)은 1차 격투가의 기존 손 장비 그리기를 같은 원본과 좌표를 쓰는 공통 함수로 연결한다. [전사·마법사 필드 연결](dist/gear/warrior-field.js)은 1차 전사와 마법사의 기존 수련용 흉갑·로브 착용 상태를 읽어 외형을 바꾼다. [궁수 필드 연결](dist/gear/archer-field.js)은 1차 궁수의 수련용 가죽옷 착용 상태를 읽는다. 프레임 진행 시점은 기존 게임이 정한다. [격투 수련복](dist/gear/fighter-field.js)은 1차 격투가의 동작과 정면에 적용한다. 2차 전직 후에는 해당 직업의 원래 모습을 표시한다.

## 1단계 · 원본과 동작 목록

[정식판 v1.0.675](https://github.com/chj5472-collab/littleleaf-updates/releases/tag/v1.0.675)의 `LittleLeaf-Setup-1.0.675-x64.exe`에서 설치판 `resources/dist`의 아래 자료를 원래 바이트 그대로 추출했다. 설치 파일 SHA-256은 `cfaaa771bc3fe6e3923d2464345387c8d51845a7a1348d52e31a0f982457a488`이다.

| 직업 | 무기 키 | 남녀 WebP | 남녀 캐릭터 프레임 |
| --- | --- | ---: | ---: |
| [전사](../art-source/story/gear/first-jobs/assets/warrior) | greatsword, dualBlades, swordShield | 84 | 542 |
| [마법사](../art-source/story/gear/first-jobs/assets/mage) | staff, spellbook, distanceStaff, orb | 100 | 404 |
| [궁수](../art-source/story/gear/first-jobs/assets/archer) | shortbow, longbow, crossbow | 74 | 450 |
| [격투가](../art-source/story/gear/first-jobs/assets/fighter) | handWrap, leatherFist, ironFist | 40 | 160 |
| 합계 | 무기 13종과 직업별 무기 해제 | 298 | 1,556 |

- 정면과 측면 정지 이미지도 각각 한 칸으로 센다. 여러 기술에서 공유하거나 반복하는 칸은 한 번만 센다. 원본에 포함된 격투가 손 장비 6장은 별도 덧그림이므로 캐릭터 프레임 수에서 제외했다. [손 좌표표](../art-source/story/gear/first-jobs/fighter-hand-frames.js)는 별도로 보관한다.
- 네 직업의 무기 해제 키는 `unarmed`로 맞춘다. 마법사 원본 파일명의 `unequipped`도 같은 키로 조회한다. 격투가 무기별 정면은 각각의 완성 이미지를 쓰고, 나머지는 공용 몸에 손 장비를 그린다. 공용 동작을 무기별로 조회하면 남녀 한 쌍 기준으로 검수 항목이 185개다.
- WebP 합계는 124,172,280바이트다. 가장 큰 4,096 × 1,280 시트는 디코딩 시 RGBA 기준 한 장에 20 MiB를 사용한다. [검수 코드](dist/gear/job-viewer.js)는 선택이 바뀌면 이전 로딩을 취소하고 비트맵을 해제한다. 개발판 배포 경로에는 원본 사본을 넣지 않는다. F8에서 설치판의 `assets/`와 `fighter-hand-frames.js`를 읽는다.

## 2단계 · 남녀 공통 합성 규격 v1

[시트 목록](dist/gear/job-sheets.js)의 검색 키는 `job / sex / kit / move`다. 성별마다 원본 경로, 해시, 격자, 발 기준과 크기를 따로 기록한다. [공통 합성기](dist/gear/job-layers.js)는 F8과 필드에서 함께 사용한다.

### 프레임과 발 기준

- 셀 안의 왼쪽 위가 (0, 0)이고 오른쪽과 아래쪽이 양수다. 단위는 원본 픽셀, 회전은 캔버스의 라디안이다. 프레임 순번 `k`는 0부터 `count - 1`까지다. 실제 시트 칸은 `tile = first + k`이며 왼쪽부터 행 순서대로 읽는다. 격투가 피격은 9~11, 하이점프는 8~11번 칸을 사용한다.
- `frame(sheet, k)`로 자르기 시작점 `sx, sy`, 셀 크기 `w, h`, 발 기준 `root`, 기준 높이 `ref`를 읽는다. 검수 화면 배율 `unit`은 공통 표시 높이를 각 `ref`로 나눈 값이다. `world(f, xy, x, y, unit, dir)`은 원본의 `xy`에서 발 기준을 빼고 배율을 적용한 뒤 화면 발 위치 `(x, y)`로 이동한다. 수평 방향 `dir`은 1 또는 -1이다. 좌우 반전은 전체 합성에서 한 번만 한다.
- 대검 대기 남성은 410 × 724, 발 (205, 712), 기준 높이 648이다. 여성은 408 × 729, 발 (204, 717), 기준 높이 647이다. 대검 걷기는 1,024 × 640에 발 (512, 620)이고 쌍월참은 436 × 268에 발 (218, 251)이다. 직업이나 무기만으로 셀을 고정하지 않는다.

### 관절 기록과 가림

F8의 해당 탭에서 아래처럼 한 프레임의 실측용 기록을 만든다.

```js
const sheet = LeafJobSheets.sheets.find(s =>
  s.job === 'warrior' && s.kit === 'greatsword' &&
  s.sex === 'female' && s.move === 'idle')
const frame = LeafJobLayers.frame(sheet, 0)
const rig = LeafJobLayers.template(sheet, 0)
const missing = LeafJobLayers.validate(sheet, 0, rig)
```

원본 경로와 SHA-256, 프레임 순번과 실제 칸, 발 위치를 함께 묶는다. 아직 재지 않은 값은 `null`로 남는다. `validate` 결과가 비어야 관절 기록을 합성에 쓸 수 있다. 시트가 바뀌면 해시를 대조하고 좌표를 다시 검수한다.

| 부위 | 기록 항목과 조건 |
| --- | --- |
| 머리·투구 | 미간 `brow`, 기울기 `hatRad` |
| 망토·상의·팔 | 목 뒤 `cape`, 어깨 `shoulder`, 어깨 각도 `shoulderRad`, 팔꿈치 `elbow`, 상체 중심 `shirtCenter` |
| 하의·신발 | 골반 `hip`, 하의 중심 `pantsCenter`, 양 무릎 `knees`, 양쪽 신발 윗단 `bootTops`을 먼 쪽과 가까운 쪽 순서로 기록 |
| 장갑·보조 장비 | 주 손 `gripZone`과 반대 손 `freeHandZone`을 기록한다. `farHandHidden=true`이면 먼 손 장갑과 보조 장비 레이어를 숨긴다. |
| 무기 | `weaponVisible=true`이면 `guard`, `bladeRad`, 양수 `bladeLength`가 필요하다. 거짓이면 세 값은 모두 `null`이고 주 무기와 보조 장비 레이어를 숨긴다. |

### 레이어와 필드 연결

`LeafJobLayers.slots`는 몸, 머리카락, 투구, 상의, 하의, 신발, 장갑, 망토, 주 무기, 보조 장비의 외형을 구분한다. 한 부위가 몸 앞뒤에 걸치면 별도 레이어로 나눈다. `LeafJobLayers.order`의 뒤에서 앞으로 그리는 순서는 다음과 같다.

1. `quiver → backCape → backHair → backWeapon → backOffhand → farArm → farGlove`
2. `body → pants → boots → shirt → capeClasp → hair → hat`
3. `offhand → bowstring → weapon → arrow → nearArm → glove → frontWeapon → frontOffhand → fingers → handGear → effect`

`draw(g, {sheet, k, x, y, unit, dir, layers, rig})`에 필수 `layers.body.image`와 필요한 레이어를 전달한다. 같은 격자면 `{image}`, 잘라낸 부분은 `{image, rect}`, 관절에 붙일 때는 `{image, mount, pivot, angle}`을 쓴다. `mount`는 실측 좌표 키, `pivot`은 장비 그림 안의 부착점이다. 몸과 같은 격자 또는 고정 사각형만 쓸 때는 `rig`를 생략할 수 있다.

격투가 손 장비는 `fighterHandFrames[sex][move][tile]`의 `[sx, sy, w, h, dx, dy]`를 사용한다. `patch(g, image, rect, x, y, unit)`의 원점은 기존 몸 셀의 왼쪽 위다. 필드는 이미 방향을 반영한 캔버스를 전달한다. 이 경로에서 발 기준 이동이나 반전을 반복하지 않는다.

### 1·2단계 검증

저장소 루트에서 다음 명령을 실행한다. 마지막 명령은 설치된 원본 폴더가 있을 때 사용한다.

```sh
node story-dev/gear-tools/job-sheets.cjs --check
node --test story-dev/gear-jobs.test.cjs story-dev/gear.test.cjs
node story-dev/gear-tools/job-sheets.cjs --check "<설치 경로>/resources/dist"
```

[목록 생성기](gear-tools/job-sheets.cjs)는 `--check`를 빼면 목록을 다시 쓴다. 검증 시 성별 짝, 프레임 수, 해상도, 기준점, 파일 해시를 대조한다. [회귀 테스트](gear-jobs.test.cjs)에서 기존 격투가 손 장비 그리기 456건과 원본·목적지 사각형을 비교한다.

## 3단계 · 남녀 1차 전사

| 원본 | 남성 | 여성 | 합계 |
| --- | ---: | ---: | ---: |
| 대검 | 84 | 84 | 168 |
| 쌍검 | 92 | 92 | 184 |
| 검과 방패 | 74 | 74 | 148 |
| 무기 해제 | 21 | 21 | 42 |
| 합계 | 271 | 271 | 542 |

### 실제 필드와 검수 화면

- 필드에서는 `p.job === 'warrior'`이고 2차 전직 전이며 `p.equipment.armor === false`일 때만 원본 상의의 금속색을 이끼색 천으로 바꾼다. 상의의 윤곽과 명암 단계는 유지한다. 무기 해제는 기존 빈손 동작을 사용한다. 흉갑을 다시 착용하면 즉시 원본을 사용한다.
- 현재 성별과 무기 조합의 [압축 마스크](dist/gear/warrior) 한 묶음을 읽는다. 8개 파일의 합계는 1,597,222바이트다. 표시용 시트는 게임이 요청할 때 여유 시간에 한 칸씩 합성한다. 완성된 시트 캐시는 RGBA 기준 40 MiB까지 재사용한다. 첫 준비 중이거나 파일을 읽지 못하면 원본을 표시한다. 무기나 캐릭터가 바뀌면 이전 작업을 취소한다.
- F8의 **전사 외형**에서 **분리 후 재합성**, **부위별 색상**, **관절과 무기 기준점**을 비교한다. **부위만 보기**로 얼굴·피부, 머리카락, 상의, 하의, 신발, 장갑·손목, 주 무기, 보조 무기·방패를 따로 확인한다. 원본에 별도 투구나 망토가 없는 경우 새 그림을 추가하지 않는다.
- **검과 방패 숨김**과 **기본 옷 · 빈손**은 무장한 자세에서 무기만 지웠을 때의 검수용 미리보기다. 무기로 가려진 몸은 같은 프레임의 인접한 색과 윤곽에서 추정한다. 검이 교차하는 곳, 방패가 완전히 가린 손과 팔은 경계가 흐리거나 세부가 남을 수 있다. 실제 게임에서 무기를 해제한 모습은 무기 선택의 **무기 해제**에서 확인한다.

### 원본에서 다시 만들기

[제작용 좌표](../art-source/story/gear/warrior/guides.json)는 원본 경로·SHA-256과 표시 순서대로 정렬한 프레임 기록이다. 셀에서 알파가 72를 넘는 부분의 경계에 최대 3픽셀 여백을 둔 뒤 비율을 유지해 100 × 100 정사각형 가운데에 맞춘다. 두 자리씩 X와 Y를 기록한다. `/` 앞은 주 손, 뒤는 반대쪽이다. 4자리는 손 위치, 8자리는 검의 가드와 끝점 또는 방패 중심과 가로·세로 반경이다. `-`는 가려진 위치다.

[생성기](gear-tools/warrior-parts.cjs)는 각 프레임의 가이드와 실제 피부·금속색, 신체 윤곽을 이용해 마스크와 관절 위치를 계산한다. 가려진 관절은 추정값이다. 칼을 바닥에 꽂는 자세에서는 칼과 손을 따로 추적한다. 마스크는 알파가 0을 넘는 경계까지 보존한다. 원본 그림을 교체하면 해시와 가이드를 갱신하고 남녀, 좌우, 교차한 검, 가려진 손을 다시 검수한다.

저장소 루트에서 아래 명령으로 검사한다. 생성기에는 Node.js와 `sharp`가 필요하다. 개발판 실행에는 `sharp`가 필요 없다. 마스크 파일을 다시 만들 때만 첫 명령에서 `--check`를 뺀다.

```sh
node story-dev/gear-tools/warrior-parts.cjs --check
node --test story-dev/gear-warrior.test.cjs
```

검사 시 각 픽셀이 한 부위에만 속하고 재합성한 RGBA 값이 원본과 일치하는지 확인한다. 이 검사는 가려진 부위의 추정 모양이나 부위 경계가 자연스러운지까지 판정하지 않는다.

### 합성 코드 사용

[전사 합성기](dist/gear/warrior.js)의 `load`는 시트 경로를 키로 삼은 Map을 반환한다. 압축 해제한 v1 파일의 첫 줄은 시트와 프레임 정보를 담은 JSON이다. 이후에는 프레임마다 `W × H`바이트의 부위 번호가 이어진다. `l, t`는 셀 안의 잘라낸 위치이고 `rig`는 셀 기준 관절과 무기 정보다. 아래 예시는 로드한 원본 이미지와 그 경로를 사용한다.

```js
const pack = await LeafWarriorParts.load('female', 'dualBlades', signal)
const sheet = pack.get(imagePath)
const layers = LeafWarriorParts.split(image, sheet, k)
LeafJobLayers.draw(ctx, { sheet, k, x, y, unit, dir, layers })
```

원본에서 보이는 픽셀만 각 부위에 배정하므로 재합성할 때는 숨김 규칙을 다시 적용하지 않는다. 손 장비의 분류 키는 `gloves`, 공통 출력 순서의 키는 `glove`다. `split`이 둘을 연결한다. 별도 부착 그림을 그릴 때는 `sheet.frames[k].rig`를 전달한다. 검수용 복원 바탕은 `LeafWarriorParts.render(image, sheet, k, 'hidden')`으로 가져온다.

## 4단계 · 남녀 1차 마법사

| 원본 | 키 | 남성 | 여성 | 합계 |
| --- | --- | ---: | ---: | ---: |
| 수련용 지팡이 | staff | 37 | 37 | 74 |
| 디스턴스 스태프 | distanceStaff | 46 | 46 | 92 |
| 마법서 | spellbook | 43 | 43 | 86 |
| 마력 보주 | orb | 50 | 50 | 100 |
| 무기 해제 | unarmed | 26 | 26 | 52 |
| 합계 | | 202 | 202 | 404 |

### 적용 범위

- 인벤토리 → 장비 → **수련용 로브**를 더블클릭한다. [마법사 외형](dist/gear/mage.js)은 1차 마법사의 `p.equipment.armor === false`일 때 천의 명암과 원래 윤곽을 유지하면서 상의와 어깨 망토를 청록색으로, 하단을 갈색으로 바꾼다. 별도의 신규 아이템은 만들지 않는다.
- 게임의 `mageAppearanceImage`가 요청한 원본을 기준으로 한다. 원본 파일명의 `unequipped`는 마스크에서 `unarmed`로 찾는다. 보주 매직 볼트의 `forwardCast`, 지팡이 메테오의 `frostNova` 공용 모션, 발사점과 타격 시점은 게임이 결정한다.
- [압축 파일 10개](dist/gear/mage)의 합계는 1,111,825바이트다. 필드에서는 사용 중인 성별과 무기 한 조합만 읽는다. 전사와 같은 시트 캐시를 공유하고 캐릭터·직업·무기 변경 시 진행 중인 작업을 취소한다. 준비 중이거나 읽기에 실패하면 원본이 보인다.
- F8의 **마법사 외형**은 남녀 원본을 나란히 보여 준다. **부위만 보기**에서 얼굴·피부, 머리카락, 상의, 하의, 신발, 소매·손목, 주 무기, 어깨 망토, 손가락, 허리띠·주머니, 시트에 포함된 시전 효과를 확인한다. 장비창의 아이템 슬롯을 추가하지 않는다.
- **무기 숨김**과 **기본 옷 · 빈손**은 F8 검수용이다. 원본에 없는 부분은 주변 픽셀로 추정해 채워서 지팡이가 몸을 가로지르거나 책을 두 손으로 잡을 때 일부 경계가 흐리거나 남을 수 있다. 실제 무기 해제는 원본의 빈손 자세로 돌아간다.

### 마법사 좌표와 재생성

[프레임 가이드](../art-source/story/gear/mage/guides.json)는 전사와 같은 100 × 100 좌표계를 쓴다. `/` 앞에는 지팡이의 아래 끝과 보석, 마법서의 좌상단과 우하단, 보주의 중심을 두 자리씩 XY 순서로 적는다. 식별할 물체가 없으면 `-`를 쓴다. 뒤에는 주 손과 보이는 반대 손의 위치를 적는다. [생성기](gear-tools/mage-parts.cjs)는 이 값과 색상·윤곽을 이용해 손, 관절, 가려진 경계를 추정한다.

`LeafMageParts.load(sex, kit, signal)`과 `LeafMageParts.split(image, sheet, k)`는 전사와 같은 방법으로 사용한다. `rig.gripZone`은 손, `rig.focus`는 보석·책 모서리·보주 중심, `rig.bounds`는 무기 영역이다. 손을 떠난 무기를 손과 분리해 기록한다. 무기를 구별할 수 없는 프레임에서는 `focus`와 `bounds`가 모두 `null`이다. `rig.wrists`에는 주 손부터 보이는 손목만 담는다. 이 기준점은 장비 그림용이다. 스킬의 실제 발사 좌표 계산에는 사용하지 않는다.

[공통 생성 코드](gear-tools/part-packs.cjs)는 원본 해시, 셀 경계, 가이드 수, 마스크를 검사한다. 404프레임 중 344프레임에서 별도 무기 영역을 검출한다. 나머지는 무기 해제 52프레임, 디스턴스 스태프 회전 중 잔상만 보이는 6프레임, 마법서가 나타나기 전 2프레임이다. 신규 시트를 교체하면 가이드를 갱신한 뒤 첫 명령의 `--check`를 빼고 마스크를 다시 만든다.

```sh
node story-dev/gear-tools/mage-parts.cjs --check
node story-dev/gear-tools/warrior-parts.cjs --check
node --test story-dev/gear-mage.test.cjs story-dev/gear-warrior.test.cjs story-dev/gear-jobs.test.cjs
```

[공통 장비 연동](GEAR-LINK.md)의 `e144e21`을 유지한다. 이 모듈은 `p.gear`, `p.equipment`, `p.coins`, 지급·저장·드롭·전투 수치를 변경하지 않는다. 신규 동작을 추가할 때는 남녀 원본과 프레임 순서, 발 기준, 가려진 손 및 무기 표시 조건을 함께 확인한다.

## 5단계 · 남녀 1차 궁수

| 무기 | 남녀 합계 | 확인할 동작 |
| --- | ---: | --- |
| 단궁 `shortbow` | 128 | 사과를 꺼내는 대기, 피어싱 샷, 백스텝과 애로우 레인 |
| 장궁 `longbow` | 152 | 긴 활 끝, 시위 당기기, 대기 `idle-v3`, 점프 |
| 쇠뇌 `crossbow` | 134 | 대기 중 화살 꺼내기, 더블 샷, 정권지르기 중 한 손으로 들기 |
| 무기 해제 `unarmed` | 36 | 기본 공격, 점프, 걷기 |

### 필드와 장비창

- 인벤토리 → 장비에서 **수련용 가죽옷**을 더블클릭해 벗는다. [궁수 외형](dist/gear/archer.js)은 기존 상의의 가죽색 부분을 청록색 천으로 바꾼다. 실루엣은 같고 재착용 즉시 설치판 원본으로 돌아간다. 무기를 해제하면 원래 빈손 모션을 사용한다.
- [필드 연결](dist/gear/archer-field.js)은 1차 궁수의 `p.equipment.armor === false`일 때만 동작한다. 기본 렌더러가 그리는 셀과 정면 이미지를 확인해 원래 위치와 배율로 표시한다. 무기 이름이 생략된 `male/female-backstep`과 `male/female-arrow-rain`은 단궁으로 찾는다. 발사된 투사체, 충전 효과, 스킬 타이밍과 전투 수치에는 관여하지 않는다.
- [실행 마스크 8개](dist/gear/archer)의 합계는 1,426,284바이트다. 활성 성별·무기 한 조합만 읽고, 요청된 시트의 잘라낸 프레임을 캐시한다. 단궁의 경우 원본 전체를 복제하지 않고 잘라낸 RGBA 합계가 성별당 38 MiB 이내다. 마스크와 정면 캔버스는 별도다. 화면에 필요한 칸을 먼저 처리하고 나머지는 유휴 시간에 한 칸씩 준비한다. 직업·캐릭터·무기·성별·착용 상태가 바뀌면 이전 작업을 취소한다. 로딩 중이거나 실패하면 원본을 쓴다.

### F8 검수와 재사용

- **1차 직업 모션 → 궁수 → 궁수 외형**에서 원본, 분리 후 재합성, 부위별 색상, 관절과 무기 기준점, 가죽옷 해제를 비교한다. **부위만 보기**에서 활 본체와 시위, 화살, 화살통, 손가락을 따로 확인한다. 원본에 그려진 화살만 분리하며 게임 내 화살 생성과는 독립적이다.
- **활 · 시위 · 화살 숨김**과 **기본 옷 · 빈손**은 검수용이다. 화살통과 손, 발사 효과는 남긴다. 활과 겹친 픽셀은 주변 색으로 추정하므로 손과 몸을 가로지르는 쇠뇌나 가느다란 시위에 잔상과 흐림이 생길 수 있다. 실제 무기 해제에는 이 복원을 쓰지 않는다.
- `await LeafArcherParts.load(sex, kit, signal)`의 결과에서 경로로 시트를 찾는다. `LeafArcherParts.split(image, sheet, k)`의 결과를 공통 합성기의 `layers`로 전달한다. `rig.bow.tips`는 활 양 끝, `rig.bow.nock`은 시위가 꺾이는 위치, `rig.arrow`는 화살 양 끝, `rig.quiver`는 화살통 윗부분과 아래쪽 기준이다. 해당 부위가 없으면 `null`이다. 손목과 관절은 원본에 맞춰 추정한 그림용 좌표다.
- [제작용 가이드](../art-source/story/gear/archer/guides.json)는 화면에 보이는 원본 범위를 100 × 100 정사각형에 맞춘 뒤 XY를 각각 두 자리로 쓴다. 슬래시로 구분한 첫 항목은 활의 양 끝과 손잡이, 쇠뇌의 뒷손잡이와 앞쪽 끝, 또는 빈손 표시 `-`다. 둘째는 손잡이 외의 손 좌표다. 무기 해제나 쇠뇌를 내려둔 자세에서는 보이는 손을 순서대로 적는다. 셋째는 화살통의 깃 또는 `-`, 선택 항목인 넷째는 화살의 뒤와 앞이다. [생성기](gear-tools/archer-parts.cjs)는 이 좌표와 원본의 색·윤곽을 함께 사용한다.

```sh
node story-dev/gear-tools/archer-parts.cjs --check
node --test story-dev/gear-archer.test.cjs story-dev/gear-jobs.test.cjs
```

원본이나 좌표를 바꾸면 첫 명령에서 `--check`를 빼고 마스크를 재생성한 다음 두 검사를 다시 실행한다. 74개 원본의 SHA-256, 450프레임의 칸과 발 위치, 레이어의 중복과 누락, 원본 RGBA 재합성을 검사한다. 완전 재합성 검사는 개별 부위 경계의 미술 검수를 대신할 수 없으므로 새 활을 만들 때는 양손과 시위를 따로 확인한다.

## 6단계 · 남녀 1차 격투가

### 개발판에서 확인하기

- 인벤토리 → 장비 → **격투 수련복**을 더블클릭한다. 1차 격투가가 벗으면 주황색 상하의를 아이보리 상의와 남색 바지로 바꾸고, 다시 입으면 원본으로 돌아간다. 실루엣과 검은 띠, 발목 붕대, 머리끈은 유지한다. [필드 연결](dist/gear/fighter-field.js)은 `p.equipment.armor === false`일 때만 외형을 바꾼다.
- **F8 → 장비실 · 가방 · 도감 → 1차 직업 모션 → 격투가**에서 맨손붕대, 가죽장갑, 철장갑 또는 무기 해제를 선택한다. 부위별 색상에서 손 장비는 빨강, 맨손은 분홍으로 표시한다. 개별 부위로 손 장비, 소매 끝과 손목, 머리끈, 허리띠, 발목 붕대와 돌 등을 확인한다.
- **손 장비 숨김**은 기존 맨손 원본을 보여 준다. **기본 옷 · 빈손**은 같은 원본에 수련복 해제 색을 적용한다. 검수 상태는 캐릭터에 저장되지 않는다. 상의·하의는 외형 제작용으로 분리했다. 현재 게임에서는 기존 수련복 한 벌로 착용한다.

### 원본과 레이어

| 구분 | 남녀 합계 | 합성 방법 |
| --- | ---: | --- |
| 측면, 허리띠 대기, 걷기, 점프, 기본 공격, 정권지르기, 돌 던지기, 피격, 하이점프, 연환권, 질풍각, 순보, 천붕권 | 152프레임 | 맨손 몸 위에 선택한 손 장비를 마지막에 한 번 올린다. |
| 정면 맨손과 장비 3종 | 8프레임 | 해당 정면 원본에 손 장비가 포함되어 있다. 별도 장갑을 더 그리지 않는다. |
| 손 장비 덧그림 | WebP 6장 | 설치판의 성별·장비별 파일과 `fighterHandFrames`를 사용한다. |

[원본 소스](../art-source/story/gear/first-jobs/assets/fighter)는 본체 34장과 손 장비 6장이다. 성별마다 공용 동작 76프레임에 정면 4장이 있어 고유 프레임은 남녀 160개다. 공용 동작에 손 장비 3종을 덧씌운 456개까지 합하면 F8에서 616개 조합을 확인할 수 있다. 전사 542, 마법사 404, 궁수 450, 격투가 160으로 1차 직업 전체 고유 프레임은 1,556개다.

[제작 가이드](../art-source/story/gear/fighter/guides.json)는 공통 100 × 100 좌표계의 두 자리 XY 쌍을 사용한다. 슬래시로 구분한 첫 묶음은 얼굴과 띠 중심, 둘째·셋째는 각 다리의 무릎·바짓단·발끝, 마지막은 원본에서 보이는 손이다. 겹친 손은 하나로 기록할 수 있다. [생성기](gear-tools/fighter-parts.cjs)는 맨손붕대의 알파, 정면 맨손과 장갑의 픽셀 차이, 색과 관절 위치를 조합한다. 좌표와 경계는 그림용 추정치다. 새 장비를 그릴 때는 발을 높이 드는 동작과 손이 몸통을 가로지르는 순간을 확인한다.

### 연결 및 검증

- [격투가 모듈](dist/gear/fighter.js)의 `LeafFighterParts.load(sex, kit, signal)`은 공용 몸과 선택한 정면 마스크를 경로별로 반환한다. 단일 파일만 읽을 때는 `loadPack`을 사용한다. 무기 해제 키는 `unarmed`다.
- `split(image, sheet, k)`로 본체를 분리하고 `handLayer(atlas, rect, mode)`를 `layers.handGear`에 전달한다. 공용 몸의 `rig.weaponVisible`은 원본 안에 손 장비가 포함됐는지를 나타낸다. 별도 덧그림은 선택한 장비에 따라 표시한다. 피격은 실제 타일 9~11, 하이점프는 8~11이다. `k` 대신 `LeafJobLayers.frame(sheet,k).tile`로 손 좌표를 조회한다.
- [실행 마스크 8개](dist/gear/fighter)의 압축 크기는 총 539,551바이트다. 공용 몸은 성별마다 한 파일, 세 장갑의 정면은 각각 별도 파일이다. 손 장비만 바꾸면 같은 성별의 동작 캐시를 재사용한다. 필드는 현재 칸부터 처리하고 같은 동작의 남은 칸은 유휴 시간에 나눠 준비한다. 성별 하나의 공용 마스크 영역을 모두 RGBA로 변환해도 잘라낸 캔버스 픽셀 합계는 28 MiB 미만이다. 마스크, 원본과 정면 캔버스 메모리는 별도다. 읽기 실패와 준비 중에는 원본으로 표시한다.
- [공통 합성기](dist/gear/job-layers.js)와 기존 [필드 손 장비](dist/gear/job-field.js)는 원래 방향, 발 위치와 손 장비 좌표를 유지한다. 기공사·와일드카드·브레이커, 공격 및 이펙트 판정, 장비 지급·저장·수치와 공통 규격 `e144e21`은 변경하지 않는다.

```sh
node story-dev/gear-tools/fighter-parts.cjs --check
node --test story-dev/gear-fighter.test.cjs story-dev/gear-jobs.test.cjs
```

제작 환경에서 `sharp`를 사용한다. 원본이나 가이드를 바꾸면 첫 명령에서 `--check`를 빼고 다시 생성한다. 검증 시 원본 해시, 활성 타일과 손 장비 사각형, 마스크 재현성, 160프레임의 불투명·반투명 픽셀 7,802,297개를 비교한다.
