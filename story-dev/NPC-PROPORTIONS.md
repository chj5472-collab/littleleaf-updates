# 리틀리프 성인 NPC 제작 기준

왕궁 비교 시안 [palace.png](art-source/adult-npcs/palace.png)를 기준으로 삼는다. 카메라 확대, 실내 공통 배율과 화면 해상도를 적용하기 전의 월드 좌표로 측정한다.

| 대상 | 정수리에서 발바닥 | 정수리에서 턱 | 턱에서 발바닥 | 등신 |
| --- | ---: | ---: | ---: | ---: |
| 모험가 | 약 105px | 33px | 약 72px | 약 3.2 |
| 성인 NPC | 120px | 31px | 89px | 약 3.9 |

## 대화창 초상화

모든 직업의 NPC와 주인공, 일반 대화와 컷신의 표정별 그림에 적용한다. 기준 그림은 교역마차 야영지 로웬의 [평상시](dist/assets/story/remorse/rowen-face.webp)와 [호통](dist/assets/story/remorse/rowen-angry-face.webp)이다.

1. 모자와 머리카락 위, 양쪽 어깨와 소매 옆에 각각 그림 너비 또는 높이의 2% 이상을 투명하게 남긴다. 손에 든 소품까지 포함해 구도를 잡고, 상반신의 아래쪽은 허리선에서 자연스럽게 마감한다. 표정을 바꿀 때 얼굴 크기와 시선 높이를 유지한다.
2. 원본에서 어깨나 모자가 끊겨 있으면 그 부분을 이어 그린다. 윤곽이 온전하면 비율을 유지해 줄이고 여백을 조정한다. 한 장에 여러 그림을 넣을 때는 정사각형 칸마다 같은 기준을 적용한다.
3. [대화창 코드](dist/dialogue/dialogue.js)에서 단일 이미지는 `setPortrait(경로)`, 시트는 `setPortrait(경로, 열수, 행수, 칸번호)`로 표시한다. 칸번호는 왼쪽 위 0부터 시작한다. 단독 그림은 아래 중앙에 맞추고, 대화창이 좁으면 이름표 위쪽에 배치한다.
4. 새로 만들거나 교체하는 파일은 아래 명령으로 검사한다. 제작용 검사에는 Node.js와 sharp가 필요하다. 시트라면 경로 뒤에 열과 행 수를 붙인다. 검사 결과의 칸 번호는 1부터 시작한다.

```sh
node story-dev/check-portrait.cjs story-dev/dist/assets/story/remorse/rowen-angry-face.webp
node --test story-dev/portrait.test.cjs
```

검사는 투명 여백을 측정한다. 잘린 원본에 여백만 덧붙인 경우도 있으므로 최종 그림에서 양쪽 어깨와 소매의 윤곽을 직접 확인한다. 1280×720, 1920×1080과 좁은 화면에서 왼쪽 NPC, 오른쪽 주인공, 등장 직후와 이전 대사로 돌아갈 때까지 확인한다. 이름표 장식, 본문, 버튼이 얼굴이나 어깨를 가리면 공통 대화창 안에서 조정한다.

## 대사별 표정

대화창은 `{speaker:'카일', npcId:'kyle', line:'식기 전에 가라.', expression:'bashful'}`처럼 한 줄에 화자와 표정을 함께 기록한다. 주인공은 `{line:'@제가 가겠습니다!', expression:'determined'}` 또는 `speaker:'모험가'`를 쓴다. 이동 중 대화와 일반 장면에는 동일한 형식을 쓰고, 자막형 연출은 `{type:'say', who:'player', line:'…꿈이었나?', expression:'startled'}`처럼 설정한다.

공통 표정은 시트 순서대로 기본 `neutral`, 기쁨 `happy`, 화남 `angry`, 난처 `awkward`, 진지 `serious`, 슬픔 `sad`, 당황 `startled`, 걱정 `worried`, 안도 `relieved`, 결의 `determined`다. 마지막 두 칸은 다음과 같다.

| 화자 | 11번 | 12번 |
| --- | --- | --- |
| 남녀 주인공 | 죄책감 `guilty` | 울음 참기 `holding-back-tears` |
| 카일 | 비아냥 `sarcastic` | 쑥스러움 `bashful` |
| 기사단장 | 실망 `disappointed` | 대견함 `proud` |
| 수호단장 | 상대를 살피는 눈빛 `assessing` | 서늘한 미소 `cold-smile` |

수호단장의 두 고유 표정은 직접 지정할 때만 쓴다. 왕궁 초반에는 혼자 남은 마지막 독백에서만 `assessing`을 쓴다. 서늘한 미소는 속내를 드러내기로 한 장면까지 남겨 둔다. 야영지 귀환 전용 그림은 주인공의 `apologetic`과 카일의 `camp-serious`다.

표정이 생략되면 `StoryDialogue`가 현재 화자와 문구에 따라 고른다. 맥락이 중요한 반어, 침묵, 숨긴 감정은 직접 지정한다. 표현을 추가할 때는 `dist/dialogue/dialogue.js`의 표정 목록, `dist/dialogue/expressions/`의 4열 3행 그림과 `chapter.test.cjs`의 표정 검사를 함께 확인한다. 이미지는 각 칸 512×512이며 왼쪽 위가 0번이다.

## 새 전신을 그릴 때

1. 기본 자세의 발바닥을 바닥선에 붙이고 발을 기준으로 위로 89px에 턱, 120px에 정수리를 표시한다. 예를 들어 지면이 y=574인 곳에서 턱은 485, 정수리는 454다. 남녀, 체격, 나이, 직업에 따른 개성은 어깨너비, 허리, 표정, 자세와 복장으로 표현한다.
2. 투구, 깃, 묶은 머리, 수염 끝, 무기, 우산은 측정에서 제외한다. 머리 위 여백은 장식에 따라 늘린다. 긴 장식이 있는 경우 이름표와 퀘스트 표시도 위로 올린다.
3. 기본 성인 프레임의 높이가 144px이고 발이 y=144라면 정수리는 24, 턱은 55다. 왕궁은 96×144, 직업 퀘스트는 120×144 칸을 사용한다. 고해상도 원본은 모든 길이에 같은 배수를 적용하고 그릴 때 그 배수로 나눈다.
4. 걷기, 달리기, 인사, 작업, 앉기에서는 머리 31px를 유지한다. 몸의 기울기, 무릎 굽힘, 발이 들리는 정도와 호흡은 그대로 살린다. 컷신 클로즈업은 카메라에서 함께 확대한다.
5. 아동과 비인간 캐릭터의 비율은 따로 유지한다. 대화창의 얼굴은 기존 초상화에서 가져온다. 화면 밖에서 등장할 때도 같은 전신을 사용한다.

## 기존 전신을 바꿀 때

[rig.cjs](art-source/adult-npcs/rig.cjs)의 `ADULT`를 사용한다. 원본 좌표 `crown`, `chin`, `sole`은 위에서부터 정수리, 턱, 발바닥이고 `axis`는 접지 기준 x, `pivot`은 머리 중심 x다. 출력 칸은 `w`, `h`, 출력 접지점은 `x`, `y`, 한 월드 픽셀당 출력 픽셀은 `unit`이다. `dip`은 몸을 굽힌 높이, `lift`는 발이 떠 있는 높이다. 안구와 소품은 `locate(x,y)` 결과를 확인한다.

[build.cjs](art-source/adult-npcs/build.cjs)는 2026년 12월 시점의 원본 420프레임을 변환한다. 이미 변환한 시트에 반복 적용하지 않는다. 원본은 아래 커밋에 보존했다. 재현할 때는 별도 폴더에 출력하고 필요한 변경만 반영한다. 제작 도구는 Node.js 24와 sharp 0.35.6을 사용했다. 게임 실행과 테스트에는 sharp가 필요 없다.

```sh
git worktree add --detach ../littleleaf-npc-original 1c1ce59c610aee4afeaaf8c9b2c64522c2bcc9c1
node story-dev/art-source/adult-npcs/build.cjs ../littleleaf-npc-original/story-dev/dist ../littleleaf-npc-check/dist
node --test story-dev/npc-proportions.test.cjs story-dev/map-quality.test.cjs
```

필요한 묶음만 다시 만들려면 마지막 인자로 `palace`, `roads`, `opening`, `merchants`, `street` 중 하나를 준다. 출력 폴더 옆의 `npc-all.json` 또는 묶음별 JSON은 프레임 ID, 발에서 정수리와 턱까지의 거리, 불투명 영역의 좌·상·우·하 경계, 칸 너비와 높이 순서다. 원본을 변경하면 콘솔에 나오는 눈·반짝임 좌표와 주민 프레임 표를 `dist/maps/harbor.js`와 함께 확인한다.

## 반영 전 확인

새 묶음의 칸 크기와 발 좌표를 [검사 파일](npc-proportions.test.cjs)에 추가한다. 모험가, 수호병, 새 NPC를 같은 지면에 두고 정수리와 턱 양쪽을 비교한다. 반전·이동·정지·작업·대화 상태에서 발, 손과 도구, 모자 끝, 이름표를 확인한다. 월드 좌표와 상호작용 범위는 그림 크기와 독립적으로 유지한다.
