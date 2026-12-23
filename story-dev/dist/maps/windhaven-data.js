'use strict';
// World-space feet. No map numbers, travel conditions or progress state.
const WindhavenData={
 "leonPlaces": [
  {
   "npcId": "leon",
   "mapId": "wind",
   "x": 480,
   "y": 574
  },
  {
   "npcId": "leon",
   "mapId": "windhaven",
   "x": 3050,
   "y": 574
  },
  {
   "npcId": "leon",
   "mapId": "training",
   "x": 480,
   "y": 574
  },
  {
   "npcId": "leon",
   "mapId": "trial",
   "x": 480,
   "y": 574
  },
  {
   "npcId": "leon",
   "mapId": "ridge",
   "x": 350,
   "y": 574
  }
 ],
 "windhaven": {
  "id": "windhaven",
  "storyId": "windhaven",
  "name": "바람결 마을",
  "level": [
   5,
   10
  ],
  "width": 5400,
  "height": 720,
  "groundY": 574,
  "platforms": [],
  "entry": {
   "x": 220,
   "y": 574,
   "dir": 1
  },
  "plaza": {
   "x": 2700,
   "y": 574
  },
  "returnPoint": {
   "x": 2700,
   "y": 574
  },
  "revivePoint": {
   "x": 2700,
   "y": 574
  },
  "springId": "spring_windhaven",
  "atlas": {
   "icon": "assets/story/world-atlas/windhaven.webp",
   "view": "assets/story/world-atlas/views/windhaven.webp"
  },
  "camera": {
   "width": 1280,
   "height": 720,
   "minX": 0,
   "maxX": 4120,
   "minY": 0,
   "maxY": 0
  },
  "panels": [
   {
    "asset": "west",
    "x": 0,
    "width": 1800
   },
   {
    "asset": "plaza",
    "x": 1800,
    "width": 1800
   },
   {
    "asset": "east",
    "x": 3600,
    "width": 1800
   }
  ],
  "npcs": [
   {
    "npcId": "windhaven_weapon",
    "npcName": "로한",
    "role": "무기 상점",
    "x": 1070,
    "y": 574,
    "rangeX": 80,
    "rangeY": 20,
    "portrait": {
     "src": "dialogue/merchants.webp",
     "index": 0,
     "columns": 3,
     "rows": 2,
     "tile": 512,
     "sx": 0,
     "sy": 0
    },
    "col": 0,
    "lines": [
     "검은 자네 손에 맞아야 해.\n먼저 한 번 쥐어 봐.",
     {"line":"@생각보다 가벼워요. 이걸로 연습해도 될까요?","expression":"happy"},
     "그럼. 칼을 내려놓을 땐 날이 닿지 않게 조심하고."
    ]
   },
   {
    "npcId": "windhaven_armor",
    "npcName": "아스트리드",
    "role": "방어구 상점",
    "x": 1550,
    "y": 574,
    "rangeX": 80,
    "rangeY": 20,
    "portrait": {
     "src": "dialogue/merchants.webp",
     "index": 1,
     "columns": 3,
     "rows": 2,
     "tile": 512,
     "sx": 512,
     "sy": 0
    },
    "col": 1,
    "lines": [
     "어깨를 한번 돌려 봐.\n걸리는 데가 있으면 내가 손봐 줄게.",
     {"line":"@여기, 왼쪽 끈이 조금 당겨요.","expression":"awkward"},
     "어디 보자. 이 구멍으로 옮기면 한결 편할 거야."
    ]
   },
   {
    "npcId": "windhaven_general",
    "npcName": "네리",
    "role": "잡화 상점",
    "x": 3390,
    "y": 574,
    "rangeX": 80,
    "rangeY": 20,
    "portrait": {
     "src": "dialogue/merchants.webp",
     "index": 2,
     "columns": 3,
     "rows": 2,
     "tile": 512,
     "sx": 1024,
     "sy": 0
    },
    "col": 2,
    "lines": [
     "유리병은 가방 안쪽에 넣어 둬.\n버섯숲 길은 뿌리가 튀어나온 곳이 많거든.",
     {"line":"@네, 조심할게요. 물약도 살 수 있나요?","expression":"neutral"},
     "그럼. 갓 만든 걸로 챙겨 줄게."
    ]
   },
   {
    "npcId": "windhaven_smith",
    "npcName": "보든",
    "role": "대장간",
    "x": 2000,
    "y": 574,
    "rangeX": 80,
    "rangeY": 20,
    "portrait": {
     "src": "dialogue/merchants.webp",
     "index": 3,
     "columns": 3,
     "rows": 2,
     "tile": 512,
     "sx": 0,
     "sy": 512
    },
    "col": 3,
    "lines": [
     "망치 소리를 들어 보게.\n쇠가 단단해질 때마다 소리가 맑아지지.",
     {"line":"@정말이네요. 방금은 종소리 같았어요.","expression":"startled"},
     "하하, 귀가 밝구먼! 이제 물에 식힐 차례라네."
    ]
   },
   {
    "npcId": "leon",
    "npcName": "레온",
    "role": "메인 퀘스트",
    "x": 3050,
    "y": 574,
    "rangeX": 110,
    "rangeY": 20,
    "portrait": {
     "src": "dialogue/villagers.webp",
     "index": 5,
     "columns": 3,
     "rows": 2,
     "tile": 512,
     "sx": 1024,
     "sy": 512
    },
    "lines": [
     "왔느냐. 이곳이 바람결 마을이란다.",
     "샘물 소리가 들리는 이 광장에서 기다리마.\n천천히 마을을 둘러보렴."
    ]
   }
  ],
  "shops": [
   {
    "scene": "windhaven",
    "target": "windhaven_weapon",
    "name": "무기 상점",
    "x": 1070,
    "y": 574,
    "rangeX": 80,
    "rangeY": 20,
    "doorX": 905,
    "doorY": 574
   },
   {
    "scene": "windhaven",
    "target": "windhaven_armor",
    "name": "방어구 상점",
    "x": 1550,
    "y": 574,
    "rangeX": 80,
    "rangeY": 20,
    "doorX": 1370,
    "doorY": 574
   },
   {
    "scene": "windhaven",
    "target": "windhaven_general",
    "name": "잡화 상점",
    "x": 3390,
    "y": 574,
    "rangeX": 80,
    "rangeY": 20,
    "doorX": 3203,
    "doorY": 574
   },
   {
    "scene": "windhaven",
    "target": "windhaven_smith",
    "name": "대장간",
    "x": 2000,
    "y": 574,
    "rangeX": 80,
    "rangeY": 20,
    "doorX": 2305,
    "doorY": 574
   }
  ],
  "min": 5,
  "range": "Lv.5~10",
  "skin": 0,
  "hp": 28,
  "touch": 3,
  "xp": 0,
  "goal": 0,
  "mob": "풀방울",
  "cameraTop": 0
 },
 "springs": {
  "spring_windhaven": {
   "id": "spring_windhaven",
   "regionId": "windhaven",
   "x": 2700,
   "y": 574,
   "rangeX": 100,
   "rangeY": 20,
   "baseY": 552,
   "art": "roots",
   "soundRangeX": 740
  },
  "spring_sunleaf": {
   "id": "spring_sunleaf",
   "regionId": "village",
   "x": 2156,
   "y": 574,
   "rangeX": 105,
   "rangeY": 40,
   "baseY": 538,
   "art": "sprout",
   "soundRangeX": 580,
   "dryMaps": [
    "fire",
    "ruins"
   ]
  }
 },
 "springStates": [
  "idle",
  "near",
  "activate",
  "heal",
  "return",
  "revive",
  "dry"
 ],
 "campMerchant": {
  "npcId": "camp",
  "target": "camp",
  "npcName": "타라",
  "role": "야영지 상인",
  "x": 856,
  "y": 574,
  "counterX": 922,
  "rangeX": 80,
  "rangeY": 20,
  "portrait": {
   "src": "dialogue/merchants.webp",
   "index": 4,
   "columns": 3,
   "rows": 2,
   "tile": 512,
   "sx": 512,
   "sy": 512
  },
  "field": "assets/story/campfire/provisions.webp",
  "lines": [
   "야영지까지 오느라 고생했어.\n불 가까이 앉아서 몸부터 녹여.",
   {"line":"@고마워요. 모닥불 냄새가 참 좋네요.","expression":"relieved"},
   "솔방울을 조금 넣었거든.\n조금 쉬었다 가도 괜찮아."
  ]
 },
 "links": [
  {
   "id": "ruins_to_wind",
   "from": "ruins",
   "x": 1900,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "wind",
   "arrival": {
    "x": 285,
    "y": 574,
    "dir": 1
   },
   "kind": "path",
   "label": "바람이 머무는 숲"
  },
  {
   "id": "wind_to_ruins",
   "from": "wind",
   "x": 150,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "ruins",
   "arrival": {
    "x": 1760,
    "y": 574,
    "dir": -1
   },
   "kind": "path",
   "label": "폐허가 된 햇살잎 마을"
  },
  {
   "id": "windhaven_to_wind",
   "from": "windhaven",
   "x": 150,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "wind",
   "arrival": {
    "x": 4210,
    "y": 574,
    "dir": -1
   },
   "kind": "forest",
   "label": "바람이 머무는 숲"
  },
  {
   "id": "wind_to_windhaven",
   "from": "wind",
   "x": 4350,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "windhaven",
   "arrival": {
    "x": 300,
    "y": 574,
    "dir": 1
   },
   "kind": "forest",
   "label": "바람결 마을"
  },
  {
   "id": "windhaven_to_training",
   "from": "windhaven",
   "x": 495,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "training",
   "arrival": {
    "x": 300,
    "y": 574,
    "dir": 1
   },
   "kind": "gate",
   "label": "레온의 수련장"
  },
  {
   "id": "training_to_windhaven",
   "from": "training",
   "x": 150,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "windhaven",
   "arrival": {
    "x": 650,
    "y": 574,
    "dir": 1
   },
   "kind": "gate",
   "label": "바람결 마을"
  },
  {
   "id": "windhaven_to_camp",
   "from": "windhaven",
   "x": 3890,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "camp",
   "arrival": {
    "x": 295,
    "y": 574,
    "dir": 1
   },
   "kind": "tent",
   "label": "모닥불 야영지"
  },
  {
   "id": "camp_to_windhaven",
   "from": "camp",
   "x": 150,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "windhaven",
   "arrival": {
    "x": 3740,
    "y": 574,
    "dir": -1
   },
   "kind": "tent",
   "label": "바람결 마을"
  },
  {
   "id": "windhaven_to_trial",
   "from": "windhaven",
   "x": 4310,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "trial",
   "arrival": {
    "x": 300,
    "y": 574,
    "dir": 1
   },
   "kind": "rune",
   "label": "환영의 수련장"
  },
  {
   "id": "trial_to_windhaven",
   "from": "trial",
   "x": 150,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "windhaven",
   "arrival": {
    "x": 4150,
    "y": 574,
    "dir": -1
   },
   "kind": "rune",
   "label": "바람결 마을"
  },
  {
   "id": "windhaven_to_hall",
   "from": "windhaven",
   "x": 4790,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "hall",
   "arrival": {
    "x": 160,
    "y": 574,
    "dir": 1
   },
   "kind": "stairs",
   "label": "네 영웅의 전당"
  },
  {
   "id": "hall_to_windhaven",
   "from": "hall",
   "x": 90,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "windhaven",
   "arrival": {
    "x": 4635,
    "y": 574,
    "dir": -1
   },
   "kind": "stairs",
   "label": "바람결 마을"
  },
  {
   "id": "windhaven_to_mushroom",
   "from": "windhaven",
   "x": 5235,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "mushroom",
   "arrival": {
    "x": 300,
    "y": 574,
    "dir": 1
   },
   "kind": "mushrooms",
   "label": "햇살 버섯숲"
  },
  {
   "id": "mushroom_to_windhaven",
   "from": "mushroom",
   "x": 150,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "windhaven",
   "arrival": {
    "x": 5080,
    "y": 574,
    "dir": -1
   },
   "kind": "mushrooms",
   "label": "바람결 마을"
  },
  {
   "id": "mushroom_to_crystal",
   "from": "mushroom",
   "x": 5850,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "crystal",
   "arrival": {
    "x": 305,
    "y": 574,
    "dir": 1
   },
   "kind": "quartz",
   "label": "별빛 수정숲"
  },
  {
   "id": "crystal_to_mushroom",
   "from": "crystal",
   "x": 150,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "mushroom",
   "arrival": {
    "x": 5695,
    "y": 574,
    "dir": -1
   },
   "kind": "quartz",
   "label": "햇살 버섯숲"
  },
  {
   "id": "crystal_to_cave",
   "from": "crystal",
   "x": 4350,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "cave",
   "arrival": {
    "x": 300,
    "y": 574,
    "dir": 1
   },
   "kind": "cavern",
   "label": "오염된 수정 동굴"
  },
  {
   "id": "cave_to_crystal",
   "from": "cave",
   "x": 150,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "crystal",
   "arrival": {
    "x": 4200,
    "y": 574,
    "dir": -1
   },
   "kind": "cavern",
   "label": "별빛 수정숲"
  },
  {
   "id": "hall_to_ridge",
   "from": "hall",
   "x": 1360,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "ridge",
   "arrival": {
    "x": 220,
    "y": 574,
    "dir": 1
   },
   "kind": "terrace",
   "label": "약속의 전망대"
  },
  {
   "id": "ridge_to_hall",
   "from": "ridge",
   "x": 90,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "hall",
   "arrival": {
    "x": 1290,
    "y": 574,
    "dir": -1
   },
   "kind": "terrace",
   "label": "네 영웅의 전당"
  },
  {
   "id": "ridge_to_mentor_warrior",
   "from": "ridge",
   "x": 350,
   "y": 574,
   "rangeX": 155,
   "rangeY": 20,
   "to": "mentor_warrior",
   "arrival": {
    "x": 220,
    "y": 574,
    "dir": 1
   },
   "kind": "selectedJob",
   "label": "전사 교관",
   "job": "warrior",
   "viaNpcId": "leon",
   "requiresJobSelection": true
  },
  {
   "id": "mentor_warrior_to_ridge",
   "from": "mentor_warrior",
   "x": 90,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "ridge",
   "arrival": {
    "x": 540,
    "y": 574,
    "dir": -1
   },
   "kind": "return",
   "label": "약속의 전망대",
   "job": "warrior"
  },
  {
   "id": "ridge_to_mentor_mage",
   "from": "ridge",
   "x": 350,
   "y": 574,
   "rangeX": 155,
   "rangeY": 20,
   "to": "mentor_mage",
   "arrival": {
    "x": 220,
    "y": 574,
    "dir": 1
   },
   "kind": "selectedJob",
   "label": "마법사 교관",
   "job": "mage",
   "viaNpcId": "leon",
   "requiresJobSelection": true
  },
  {
   "id": "mentor_mage_to_ridge",
   "from": "mentor_mage",
   "x": 90,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "ridge",
   "arrival": {
    "x": 540,
    "y": 574,
    "dir": -1
   },
   "kind": "return",
   "label": "약속의 전망대",
   "job": "mage"
  },
  {
   "id": "ridge_to_mentor_archer",
   "from": "ridge",
   "x": 350,
   "y": 574,
   "rangeX": 155,
   "rangeY": 20,
   "to": "mentor_archer",
   "arrival": {
    "x": 220,
    "y": 574,
    "dir": 1
   },
   "kind": "selectedJob",
   "label": "궁수 교관",
   "job": "archer",
   "viaNpcId": "leon",
   "requiresJobSelection": true
  },
  {
   "id": "mentor_archer_to_ridge",
   "from": "mentor_archer",
   "x": 90,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "ridge",
   "arrival": {
    "x": 540,
    "y": 574,
    "dir": -1
   },
   "kind": "return",
   "label": "약속의 전망대",
   "job": "archer"
  },
  {
   "id": "ridge_to_mentor_fighter",
   "from": "ridge",
   "x": 350,
   "y": 574,
   "rangeX": 155,
   "rangeY": 20,
   "to": "mentor_fighter",
   "arrival": {
    "x": 220,
    "y": 574,
    "dir": 1
   },
   "kind": "selectedJob",
   "label": "격투가 교관",
   "job": "fighter",
   "viaNpcId": "leon",
   "requiresJobSelection": true
  },
  {
   "id": "mentor_fighter_to_ridge",
   "from": "mentor_fighter",
   "x": 90,
   "y": 574,
   "rangeX": 62,
   "rangeY": 20,
   "to": "ridge",
   "arrival": {
    "x": 540,
    "y": 574,
    "dir": -1
   },
   "kind": "return",
   "label": "약속의 전망대",
   "job": "fighter"
  }
 ],
 "crystals": [
  {
   "mapId": "crystal",
   "objectId": "corruption_01",
   "x": 1070,
   "y": 574,
   "rangeX": 76,
   "rangeY": 24,
   "kind": "inspect",
   "key": "corruption"
  },
  {
   "mapId": "crystal",
   "objectId": "corruption_02",
   "x": 2260,
   "y": 366,
   "rangeX": 76,
   "rangeY": 24,
   "kind": "inspect",
   "key": "corruption"
  },
  {
   "mapId": "crystal",
   "objectId": "corruption_03",
   "x": 3790,
   "y": 262,
   "rangeX": 76,
   "rangeY": 24,
   "kind": "inspect",
   "key": "corruption"
  }
 ],
 "discovery": {
  "mapId": "crystal",
  "objectId": "crystal_cave_entrance",
  "x": 4350,
  "y": 574,
  "rangeX": 110,
  "rangeY": 24,
  "kind": "discover",
  "key": "cave"
 }
};
