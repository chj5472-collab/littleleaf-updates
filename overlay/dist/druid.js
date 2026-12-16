'use strict';

// Embedded frame metadata keeps the desktop file:// build independent of fetch.
const DRUID_DATA = {"version":1,"jobId":"druid","displayHeight":105.4,"genders":{"male":"남자","female":"여자"},"motions":{"walk":"걷기","jump":"점프","punch":"정권지르기","rock":"돌 던지기","basic":"기본공격","magicBolt":"매직 볼트","fireball":"파이어볼","frostNova":"얼음 방패","meteor":"메테오","idle":"꽃바람 대기 모션","seed-laser":"씨앗 연속 광선"},"clips":{"male-walk":{"id":"male-walk","gender":"male","motion":"walk","label":"걷기","imageId":"walk","fps":12.0000048,"referenceHeight":331,"frames":[{"sourceRect":{"x":82,"y":7,"w":213,"h":334},"footAnchor":{"x":108.5,"y":332},"referenceHeight":331,"durationMs":83.3333,"offsetX":0,"offsetY":0},{"sourceRect":{"x":439,"y":8,"w":203,"h":333},"footAnchor":{"x":97,"y":331},"referenceHeight":331,"durationMs":83.3333,"offsetX":0,"offsetY":0},{"sourceRect":{"x":793,"y":7,"w":196,"h":334},"footAnchor":{"x":92,"y":332},"referenceHeight":331,"durationMs":83.3333,"offsetX":0,"offsetY":0},{"sourceRect":{"x":89,"y":370,"w":206,"h":336},"footAnchor":{"x":101.5,"y":334},"referenceHeight":331,"durationMs":83.3333,"offsetX":0,"offsetY":0},{"sourceRect":{"x":444,"y":370,"w":199,"h":337},"footAnchor":{"x":92.5,"y":335},"referenceHeight":331,"durationMs":83.3333,"offsetX":0,"offsetY":0},{"sourceRect":{"x":788,"y":369,"w":201,"h":338},"footAnchor":{"x":97,"y":336},"referenceHeight":331,"durationMs":83.3333,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":0,"durationMs":499.9998,"bounds":{"minX":-34.549546827794565,"maxX":33.91268882175227,"minY":-106.99214501510575,"maxY":0.6368580060422961}},"female-walk":{"id":"female-walk","gender":"female","motion":"walk","label":"걷기","imageId":"walk","fps":12.0000048,"referenceHeight":319.5,"frames":[{"sourceRect":{"x":77,"y":739,"w":215,"h":325},"footAnchor":{"x":113,"y":323},"referenceHeight":319.5,"durationMs":83.3333,"offsetX":0,"offsetY":0},{"sourceRect":{"x":430,"y":740,"w":213,"h":323},"footAnchor":{"x":110.5,"y":321},"referenceHeight":319.5,"durationMs":83.3333,"offsetX":0,"offsetY":0},{"sourceRect":{"x":779,"y":739,"w":211,"h":324},"footAnchor":{"x":111.5,"y":322},"referenceHeight":319.5,"durationMs":83.3333,"offsetX":0,"offsetY":0},{"sourceRect":{"x":79,"y":1102,"w":216,"h":321},"footAnchor":{"x":115,"y":319},"referenceHeight":319.5,"durationMs":83.3333,"offsetX":0,"offsetY":0},{"sourceRect":{"x":433,"y":1101,"w":210,"h":324},"footAnchor":{"x":107.5,"y":322},"referenceHeight":319.5,"durationMs":83.3333,"offsetX":0,"offsetY":0},{"sourceRect":{"x":779,"y":1102,"w":211,"h":321},"footAnchor":{"x":112,"y":319},"referenceHeight":319.5,"durationMs":83.3333,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":0,"durationMs":499.9998,"bounds":{"minX":-37.937402190923315,"maxX":33.81377151799687,"minY":-106.5546165884194,"maxY":0.6597809076682316}},"male-jump":{"id":"male-jump","gender":"male","motion":"jump","label":"점프","imageId":"jump","fps":6.3917531,"referenceHeight":331,"frames":[{"sourceRect":{"x":90,"y":64,"w":218,"h":275},"footAnchor":{"x":112,"y":273},"referenceHeight":331,"durationMs":70.9677,"offsetX":0,"offsetY":0},{"sourceRect":{"x":430,"y":31,"w":216,"h":305},"footAnchor":{"x":85,"y":303},"referenceHeight":331,"durationMs":180.6452,"offsetX":0,"offsetY":0},{"sourceRect":{"x":771,"y":5,"w":215,"h":283},"footAnchor":{"x":94,"y":281},"referenceHeight":331,"durationMs":167.7419,"offsetX":0,"offsetY":0},{"sourceRect":{"x":77,"y":370,"w":223,"h":284},"footAnchor":{"x":117.5,"y":282},"referenceHeight":331,"durationMs":167.7419,"offsetX":0,"offsetY":0},{"sourceRect":{"x":419,"y":386,"w":228,"h":305},"footAnchor":{"x":120.5,"y":303},"referenceHeight":331,"durationMs":251.6129,"offsetX":0,"offsetY":0},{"sourceRect":{"x":762,"y":406,"w":226,"h":287},"footAnchor":{"x":121,"y":285},"referenceHeight":331,"durationMs":100,"offsetX":0,"offsetY":0}],"jumpMotion":{"initialVelocity":-650,"gravity":1550,"airborneMs":838.7097},"loopGapMs":250,"durationMs":938.7095999999999,"bounds":{"minX":-38.529909365558915,"maxX":41.7141993957704,"minY":-232.77431049605303,"maxY":0.6368580060422961}},"female-jump":{"id":"female-jump","gender":"female","motion":"jump","label":"점프","imageId":"jump","fps":6.3917531,"referenceHeight":319.5,"frames":[{"sourceRect":{"x":88,"y":799,"w":216,"h":262},"footAnchor":{"x":104.5,"y":260},"referenceHeight":319.5,"durationMs":70.9677,"offsetX":0,"offsetY":0},{"sourceRect":{"x":432,"y":757,"w":211,"h":298},"footAnchor":{"x":73,"y":296},"referenceHeight":319.5,"durationMs":180.6452,"offsetX":0,"offsetY":0},{"sourceRect":{"x":759,"y":735,"w":224,"h":270},"footAnchor":{"x":104,"y":268},"referenceHeight":319.5,"durationMs":167.7419,"offsetX":0,"offsetY":0},{"sourceRect":{"x":71,"y":1092,"w":228,"h":281},"footAnchor":{"x":116,"y":279},"referenceHeight":319.5,"durationMs":167.7419,"offsetX":0,"offsetY":0},{"sourceRect":{"x":420,"y":1115,"w":225,"h":301},"footAnchor":{"x":121,"y":299},"referenceHeight":319.5,"durationMs":251.6129,"offsetX":0,"offsetY":0},{"sourceRect":{"x":750,"y":1152,"w":237,"h":267},"footAnchor":{"x":118.5,"y":265},"referenceHeight":319.5,"durationMs":100,"offsetX":0,"offsetY":0}],"jumpMotion":{"initialVelocity":-650,"gravity":1550,"airborneMs":838.7097},"loopGapMs":250,"durationMs":938.7095999999999,"bounds":{"minX":-39.916744913928014,"maxX":45.52488262910798,"minY":-234.9275682770458,"maxY":0.6597809076682316}},"male-punch":{"id":"male-punch","gender":"male","motion":"punch","label":"정권지르기","imageId":"punch","fps":13.0434726,"referenceHeight":330.77140884,"frames":[{"sourceRect":{"x":78,"y":9,"w":185,"h":316},"footAnchor":{"x":109.5,"y":314},"referenceHeight":330.77140884,"durationMs":76.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":421,"y":15,"w":189,"h":309},"footAnchor":{"x":122,"y":307},"referenceHeight":330.77140884,"durationMs":76.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":775,"y":15,"w":214,"h":310},"footAnchor":{"x":126.5,"y":308},"referenceHeight":330.77140884,"durationMs":76.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":49,"y":381,"w":246,"h":307},"footAnchor":{"x":128,"y":305},"referenceHeight":330.77140884,"durationMs":76.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":416,"y":377,"w":198,"h":311},"footAnchor":{"x":125,"y":309},"referenceHeight":330.77140884,"durationMs":76.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":801,"y":371,"w":176,"h":317},"footAnchor":{"x":112.5,"y":315},"referenceHeight":330.77140884,"durationMs":76.6667,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"durationMs":460.0002,"bounds":{"minX":-40.78708025978731,"maxX":37.600589614491426,"minY":-100.37445532682032,"maxY":0.6372981290591767}},"female-punch":{"id":"female-punch","gender":"female","motion":"punch","label":"정권지르기","imageId":"punch","fps":13.0434726,"referenceHeight":319.27935083,"frames":[{"sourceRect":{"x":76,"y":744,"w":188,"h":308},"footAnchor":{"x":106,"y":306},"referenceHeight":319.27935083,"durationMs":76.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":420,"y":747,"w":195,"h":305},"footAnchor":{"x":125.5,"y":303},"referenceHeight":319.27935083,"durationMs":76.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":770,"y":751,"w":220,"h":301},"footAnchor":{"x":134.5,"y":299},"referenceHeight":319.27935083,"durationMs":76.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":34,"y":1114,"w":261,"h":301},"footAnchor":{"x":144,"y":299},"referenceHeight":319.27935083,"durationMs":76.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":417,"y":1114,"w":197,"h":300},"footAnchor":{"x":121.5,"y":298},"referenceHeight":319.27935083,"durationMs":76.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":799,"y":1110,"w":179,"h":304},"footAnchor":{"x":99.5,"y":302},"referenceHeight":319.27935083,"durationMs":76.6667,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"durationMs":460.0002,"bounds":{"minX":-47.537054809665094,"maxX":38.62385703285289,"minY":-101.01624147053833,"maxY":0.6602368723564597}},"male-rock":{"id":"male-rock","gender":"male","motion":"rock","label":"돌 던지기","imageId":"rock","fps":14.9999925,"referenceHeight":331,"frames":[{"sourceRect":{"x":103,"y":16,"w":188,"h":311},"footAnchor":{"x":98,"y":309},"referenceHeight":331,"durationMs":66.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":438,"y":16,"w":190,"h":311},"footAnchor":{"x":101.5,"y":309},"referenceHeight":331,"durationMs":66.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":765,"y":17,"w":207,"h":308},"footAnchor":{"x":107.5,"y":306},"referenceHeight":331,"durationMs":66.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":86,"y":378,"w":229,"h":313},"footAnchor":{"x":106,"y":311},"referenceHeight":331,"durationMs":66.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":423,"y":381,"w":214,"h":310},"footAnchor":{"x":108.5,"y":308},"referenceHeight":331,"durationMs":66.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":778,"y":382,"w":188,"h":309},"footAnchor":{"x":96,"y":307},"referenceHeight":331,"durationMs":66.6667,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"durationMs":400.0002,"bounds":{"minX":-34.549546827794565,"maxX":39.16676737160121,"minY":-99.03141993957705,"maxY":0.6368580060422961}},"female-rock":{"id":"female-rock","gender":"female","motion":"rock","label":"돌 던지기","imageId":"rock","fps":14.9999925,"referenceHeight":319.5,"frames":[{"sourceRect":{"x":99,"y":751,"w":192,"h":300},"footAnchor":{"x":104,"y":298},"referenceHeight":319.5,"durationMs":66.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":438,"y":751,"w":194,"h":300},"footAnchor":{"x":103.5,"y":298},"referenceHeight":319.5,"durationMs":66.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":767,"y":752,"w":212,"h":299},"footAnchor":{"x":109,"y":297},"referenceHeight":319.5,"durationMs":66.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":84,"y":1112,"w":225,"h":303},"footAnchor":{"x":103,"y":301},"referenceHeight":319.5,"durationMs":66.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":418,"y":1114,"w":218,"h":302},"footAnchor":{"x":110.5,"y":300},"referenceHeight":319.5,"durationMs":66.6667,"offsetX":0,"offsetY":0},{"sourceRect":{"x":771,"y":1114,"w":201,"h":302},"footAnchor":{"x":101.5,"y":300},"referenceHeight":319.5,"durationMs":66.6667,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"durationMs":400.0002,"bounds":{"minX":-36.452895148669796,"maxX":40.24663536776213,"minY":-99.29702660406886,"maxY":0.6597809076682316}},"male-basic":{"id":"male-basic","gender":"male","motion":"basic","label":"기본공격","imageId":"staff-basic","fps":11.757789535567314,"referenceHeight":411.5,"frames":[{"sourceRect":{"x":102,"y":14,"w":211,"h":415},"footAnchor":{"x":133.5,"y":413},"referenceHeight":411.5,"durationMs":85.05,"offsetX":0,"offsetY":0},{"sourceRect":{"x":547,"y":13,"w":210,"h":416},"footAnchor":{"x":130.991422,"y":414},"referenceHeight":411.5,"durationMs":85.05,"offsetX":0,"offsetY":0},{"sourceRect":{"x":989,"y":14,"w":248,"h":415},"footAnchor":{"x":133.491422,"y":413},"referenceHeight":411.5,"durationMs":85.05,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1433,"y":13,"w":211,"h":416},"footAnchor":{"x":130.982843,"y":414},"referenceHeight":411.5,"durationMs":85.05,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":79.8,"events":[{"name":"projectileRelease","timeMs":170.1,"frameIndex":2}],"durationMs":340.2,"bounds":{"minX":-34.19416767922236,"maxX":29.329779152369383,"minY":-106.04034021871205,"maxY":0.5122721749696234}},"female-basic":{"id":"female-basic","gender":"female","motion":"basic","label":"기본공격","imageId":"staff-basic","fps":11.757789535567314,"referenceHeight":405,"frames":[{"sourceRect":{"x":82,"y":463,"w":231,"h":409},"footAnchor":{"x":154,"y":407},"referenceHeight":405,"durationMs":85.05,"offsetX":0,"offsetY":0},{"sourceRect":{"x":525,"y":463,"w":232,"h":409},"footAnchor":{"x":154,"y":407},"referenceHeight":405,"durationMs":85.05,"offsetX":0,"offsetY":0},{"sourceRect":{"x":971,"y":463,"w":269,"h":409},"footAnchor":{"x":153,"y":407},"referenceHeight":405,"durationMs":85.05,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1413,"y":463,"w":231,"h":409},"footAnchor":{"x":154,"y":407},"referenceHeight":405,"durationMs":85.05,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":79.8,"events":[{"name":"projectileRelease","timeMs":170.1,"frameIndex":2}],"durationMs":340.2,"bounds":{"minX":-40.078024691358024,"maxX":30.188641975308645,"minY":-105.9204938271605,"maxY":0.5204938271604939}},"male-magicBolt":{"id":"male-magicBolt","gender":"male","motion":"magicBolt","label":"매직 볼트","imageId":"staff-forward-cast","fps":9.523809523809524,"referenceHeight":389,"frames":[{"sourceRect":{"x":123,"y":16,"w":177,"h":393},"footAnchor":{"x":89.512255,"y":391},"referenceHeight":389,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":533,"y":21,"w":238,"h":390},"footAnchor":{"x":105.151961,"y":388},"referenceHeight":389,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":933,"y":48,"w":405,"h":363},"footAnchor":{"x":149.534314,"y":361},"referenceHeight":389,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1436,"y":21,"w":220,"h":390},"footAnchor":{"x":100.465686,"y":388},"referenceHeight":389,"durationMs":105,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"events":[{"name":"projectileRelease","timeMs":210,"frameIndex":2}],"durationMs":420,"bounds":{"minX":-40.51649536143959,"maxX":69.21872314755784,"minY":-105.94190231362468,"maxY":0.5419023136246787}},"female-magicBolt":{"id":"female-magicBolt","gender":"female","motion":"magicBolt","label":"매직 볼트","imageId":"staff-forward-cast","fps":9.523809523809524,"referenceHeight":378,"frames":[{"sourceRect":{"x":103,"y":472,"w":199,"h":382},"footAnchor":{"x":109.15625,"y":380},"referenceHeight":378,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":515,"y":477,"w":255,"h":378},"footAnchor":{"x":121.734375,"y":376},"referenceHeight":378,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":932,"y":498,"w":411,"h":357},"footAnchor":{"x":151.375,"y":355},"referenceHeight":378,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1421,"y":476,"w":236,"h":379},"footAnchor":{"x":116.65625,"y":377},"referenceHeight":378,"durationMs":105,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"events":[{"name":"projectileRelease","timeMs":210,"frameIndex":2}],"durationMs":420,"bounds":{"minX":-42.20879629629629,"maxX":72.392791005291,"minY":-105.95767195767195,"maxY":0.5576719576719577}},"male-fireball":{"id":"male-fireball","gender":"male","motion":"fireball","label":"파이어볼","imageId":"staff-forward-cast","fps":9.523809523809524,"referenceHeight":389,"frames":[{"sourceRect":{"x":123,"y":16,"w":177,"h":393},"footAnchor":{"x":89.512255,"y":391},"referenceHeight":389,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":533,"y":21,"w":238,"h":390},"footAnchor":{"x":105.151961,"y":388},"referenceHeight":389,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":933,"y":48,"w":405,"h":363},"footAnchor":{"x":149.534314,"y":361},"referenceHeight":389,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1436,"y":21,"w":220,"h":390},"footAnchor":{"x":100.465686,"y":388},"referenceHeight":389,"durationMs":105,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"events":[{"name":"projectileRelease","timeMs":210,"frameIndex":2}],"durationMs":420,"bounds":{"minX":-40.51649536143959,"maxX":69.21872314755784,"minY":-105.94190231362468,"maxY":0.5419023136246787}},"female-fireball":{"id":"female-fireball","gender":"female","motion":"fireball","label":"파이어볼","imageId":"staff-forward-cast","fps":9.523809523809524,"referenceHeight":378,"frames":[{"sourceRect":{"x":103,"y":472,"w":199,"h":382},"footAnchor":{"x":109.15625,"y":380},"referenceHeight":378,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":515,"y":477,"w":255,"h":378},"footAnchor":{"x":121.734375,"y":376},"referenceHeight":378,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":932,"y":498,"w":411,"h":357},"footAnchor":{"x":151.375,"y":355},"referenceHeight":378,"durationMs":105,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1421,"y":476,"w":236,"h":379},"footAnchor":{"x":116.65625,"y":377},"referenceHeight":378,"durationMs":105,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"events":[{"name":"projectileRelease","timeMs":210,"frameIndex":2}],"durationMs":420,"bounds":{"minX":-42.20879629629629,"maxX":72.392791005291,"minY":-105.95767195767195,"maxY":0.5576719576719577}},"male-frostNova":{"id":"male-frostNova","gender":"male","motion":"frostNova","label":"얼음 방패","imageId":"staff-overhead-cast","fps":11.904761904761905,"referenceHeight":344.5,"frames":[{"sourceRect":{"x":145,"y":19,"w":166,"h":350},"footAnchor":{"x":92,"y":348},"referenceHeight":344.5,"durationMs":39.6,"offsetX":0,"offsetY":0},{"sourceRect":{"x":531,"y":38,"w":174,"h":334},"footAnchor":{"x":87.633929,"y":332},"referenceHeight":344.5,"durationMs":44.4,"offsetX":0,"offsetY":0},{"sourceRect":{"x":908,"y":28,"w":182,"h":344},"footAnchor":{"x":95.607143,"y":342},"referenceHeight":344.5,"durationMs":36,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1280,"y":11,"w":207,"h":360},"footAnchor":{"x":103.133929,"y":358},"referenceHeight":344.5,"durationMs":207.6,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1669,"y":23,"w":169,"h":347},"footAnchor":{"x":94.5,"y":345},"referenceHeight":344.5,"durationMs":92.4,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"events":[{"name":"shieldActivate","timeMs":120,"frameIndex":3}],"durationMs":420,"bounds":{"minX":-31.553892936429605,"maxX":31.777892259506533,"minY":-109.53033381712626,"maxY":0.6119013062409289}},"female-frostNova":{"id":"female-frostNova","gender":"female","motion":"frostNova","label":"얼음 방패","imageId":"staff-overhead-cast","fps":11.904761904761905,"referenceHeight":339,"frames":[{"sourceRect":{"x":123,"y":428,"w":189,"h":343},"footAnchor":{"x":115.397436,"y":340.034188},"referenceHeight":339,"durationMs":39.6,"offsetX":0,"offsetY":0},{"sourceRect":{"x":517,"y":442,"w":193,"h":328},"footAnchor":{"x":103.982906,"y":325.034188},"referenceHeight":339,"durationMs":44.4,"offsetX":0,"offsetY":0},{"sourceRect":{"x":892,"y":428,"w":203,"h":343},"footAnchor":{"x":114.534188,"y":340.034188},"referenceHeight":339,"durationMs":36,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1261,"y":404,"w":227,"h":366},"footAnchor":{"x":126.517094,"y":363.034188},"referenceHeight":339,"durationMs":207.6,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1648,"y":428,"w":189,"h":343},"footAnchor":{"x":116.465812,"y":340.034188},"referenceHeight":339,"durationMs":92.4,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"events":[{"name":"shieldActivate","timeMs":120,"frameIndex":3}],"durationMs":420,"bounds":{"minX":-39.33599323775811,"maxX":31.24158788318584,"minY":-112.87257644601769,"maxY":0.9221138194690353}},"male-meteor":{"id":"male-meteor","gender":"male","motion":"meteor","label":"메테오","imageId":"staff-overhead-cast","fps":7.6923076923076925,"referenceHeight":344.5,"frames":[{"sourceRect":{"x":145,"y":19,"w":166,"h":350},"footAnchor":{"x":92,"y":348},"referenceHeight":344.5,"durationMs":39.6,"offsetX":0,"offsetY":0},{"sourceRect":{"x":531,"y":38,"w":174,"h":334},"footAnchor":{"x":87.633929,"y":332},"referenceHeight":344.5,"durationMs":44.4,"offsetX":0,"offsetY":0},{"sourceRect":{"x":908,"y":28,"w":182,"h":344},"footAnchor":{"x":95.607143,"y":342},"referenceHeight":344.5,"durationMs":36,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1280,"y":11,"w":207,"h":360},"footAnchor":{"x":103.133929,"y":358},"referenceHeight":344.5,"durationMs":387,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1669,"y":23,"w":169,"h":347},"footAnchor":{"x":94.5,"y":345},"referenceHeight":344.5,"durationMs":143,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"events":[{"name":"meteorSpawn","timeMs":120,"frameIndex":3},{"name":"meteorGroundImpact","timeMs":620,"frameIndex":4,"externalEffect":true}],"durationMs":650,"bounds":{"minX":-31.553892936429605,"maxX":31.777892259506533,"minY":-109.53033381712626,"maxY":0.6119013062409289}},"female-meteor":{"id":"female-meteor","gender":"female","motion":"meteor","label":"메테오","imageId":"staff-overhead-cast","fps":7.6923076923076925,"referenceHeight":339,"frames":[{"sourceRect":{"x":123,"y":428,"w":189,"h":343},"footAnchor":{"x":115.397436,"y":340.034188},"referenceHeight":339,"durationMs":39.6,"offsetX":0,"offsetY":0},{"sourceRect":{"x":517,"y":442,"w":193,"h":328},"footAnchor":{"x":103.982906,"y":325.034188},"referenceHeight":339,"durationMs":44.4,"offsetX":0,"offsetY":0},{"sourceRect":{"x":892,"y":428,"w":203,"h":343},"footAnchor":{"x":114.534188,"y":340.034188},"referenceHeight":339,"durationMs":36,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1261,"y":404,"w":227,"h":366},"footAnchor":{"x":126.517094,"y":363.034188},"referenceHeight":339,"durationMs":387,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1648,"y":428,"w":189,"h":343},"footAnchor":{"x":116.465812,"y":340.034188},"referenceHeight":339,"durationMs":143,"offsetX":0,"offsetY":0}],"jumpMotion":null,"loopGapMs":250,"events":[{"name":"meteorSpawn","timeMs":120,"frameIndex":3},{"name":"meteorGroundImpact","timeMs":620,"frameIndex":4,"externalEffect":true}],"durationMs":650,"bounds":{"minX":-39.33599323775811,"maxX":31.24158788318584,"minY":-112.87257644601769,"maxY":0.9221138194690353}},"male-idle":{"imageId":"male-idle","referenceHeight":417.5,"fps":3.3333333333333335,"frames":[{"sourceRect":{"x":97,"y":11,"w":228,"h":422},"footAnchor":{"x":138.5,"y":417},"referenceHeight":417.5,"durationMs":180,"offsetX":0,"offsetY":0},{"sourceRect":{"x":539,"y":11,"w":229,"h":420},"footAnchor":{"x":140.5,"y":417},"referenceHeight":417.5,"durationMs":180,"offsetX":0,"offsetY":0},{"sourceRect":{"x":979,"y":11,"w":233,"h":422},"footAnchor":{"x":143.5,"y":417},"referenceHeight":417.5,"durationMs":220,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1413,"y":11,"w":243,"h":420},"footAnchor":{"x":153.5,"y":417},"referenceHeight":417.5,"durationMs":300,"offsetX":0,"offsetY":0},{"sourceRect":{"x":76,"y":455,"w":249,"h":419},"footAnchor":{"x":159.5,"y":416},"referenceHeight":417.5,"durationMs":500,"offsetX":0,"offsetY":0},{"sourceRect":{"x":524,"y":455,"w":245,"h":419},"footAnchor":{"x":155.5,"y":416},"referenceHeight":417.5,"durationMs":380,"offsetX":0,"offsetY":0},{"sourceRect":{"x":979,"y":455,"w":233,"h":419},"footAnchor":{"x":143.5,"y":416},"referenceHeight":417.5,"durationMs":340,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1427,"y":453,"w":229,"h":421},"footAnchor":{"x":139,"y":418},"referenceHeight":417.5,"durationMs":300,"offsetX":0,"offsetY":0}],"durationMs":2400,"id":"male-idle","gender":"male","motion":"idle","label":"꽃바람 대기 모션","overlayIds":["flower-wind"],"loopGapMs":800,"events":[],"kind":"character","opacity":1,"characterBounds":{"minX":-40.26658682634731,"maxX":22.720958083832336,"minY":-105.52622754491018,"maxY":1.2622754491017965},"bounds":{"minX":-63.425370913190534,"maxX":63.27327170236753,"minY":-105.52622754491018,"maxY":1.2622754491017965}},"female-idle":{"imageId":"female-idle","referenceHeight":403,"fps":3.3333333333333335,"frames":[{"sourceRect":{"x":82,"y":19,"w":250,"h":408},"footAnchor":{"x":160.5,"y":404},"referenceHeight":403,"durationMs":180,"offsetX":0,"offsetY":0},{"sourceRect":{"x":525,"y":21,"w":251,"h":406},"footAnchor":{"x":161,"y":402},"referenceHeight":403,"durationMs":180,"offsetX":0,"offsetY":0},{"sourceRect":{"x":965,"y":21,"w":256,"h":406},"footAnchor":{"x":164.5,"y":402},"referenceHeight":403,"durationMs":220,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1399,"y":19,"w":264,"h":408},"footAnchor":{"x":174,"y":404},"referenceHeight":403,"durationMs":300,"offsetX":0,"offsetY":0},{"sourceRect":{"x":58,"y":464,"w":276,"h":407},"footAnchor":{"x":185,"y":404},"referenceHeight":403,"durationMs":500,"offsetX":0,"offsetY":0},{"sourceRect":{"x":502,"y":465,"w":274,"h":406},"footAnchor":{"x":184,"y":403},"referenceHeight":403,"durationMs":380,"offsetX":0,"offsetY":0},{"sourceRect":{"x":952,"y":465,"w":269,"h":406},"footAnchor":{"x":177.5,"y":403},"referenceHeight":403,"durationMs":340,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1414,"y":465,"w":249,"h":406},"footAnchor":{"x":159,"y":403},"referenceHeight":403,"durationMs":300,"offsetX":0,"offsetY":0}],"durationMs":2400,"id":"female-idle","gender":"female","motion":"idle","label":"꽃바람 대기 모션","overlayIds":["flower-wind"],"loopGapMs":800,"events":[],"kind":"character","opacity":1,"characterBounds":{"minX":-48.38461538461539,"maxX":23.930769230769233,"minY":-105.66153846153847,"maxY":1.0461538461538462},"bounds":{"minX":-63.425370913190534,"maxX":63.27327170236753,"minY":-105.66153846153847,"maxY":1.0461538461538462}},"male-seed-laser":{"id":"male-seed-laser","kind":"character","imageId":"male-seed-laser","referenceHeight":395,"displayHeight":105.4,"frames":[{"sourceRect":{"x":115,"y":16,"w":184,"h":399},"durationMs":80,"offsetX":0,"offsetY":0,"anchor":{"x":107,"y":395},"referenceHeight":395},{"sourceRect":{"x":538,"y":17,"w":216,"h":397},"durationMs":80,"offsetX":0,"offsetY":0,"anchor":{"x":106,"y":394},"referenceHeight":395},{"sourceRect":{"x":953,"y":23,"w":302,"h":391},"durationMs":120,"offsetX":0,"offsetY":0,"anchor":{"x":127,"y":388},"referenceHeight":395},{"sourceRect":{"x":1414,"y":18,"w":296,"h":396},"durationMs":200,"offsetX":0,"offsetY":0,"anchor":{"x":115,"y":393},"referenceHeight":395},{"sourceRect":{"x":87,"y":464,"w":294,"h":393},"durationMs":200,"offsetX":0,"offsetY":0,"anchor":{"x":112,"y":390},"referenceHeight":395},{"sourceRect":{"x":524,"y":464,"w":299,"h":393},"durationMs":200,"offsetX":0,"offsetY":0,"anchor":{"x":121,"y":390},"referenceHeight":395},{"sourceRect":{"x":966,"y":464,"w":301,"h":393},"durationMs":160,"offsetX":0,"offsetY":0,"anchor":{"x":122,"y":390},"referenceHeight":395},{"sourceRect":{"x":1443,"y":458,"w":187,"h":399},"durationMs":160,"offsetX":0,"offsetY":0,"anchor":{"x":111,"y":396},"referenceHeight":395}],"durationMs":1200,"gender":"male","motion":"basic","label":"씨앗 연속 광선","loopGapMs":400,"wandTip":{"x":39.21147,"y":-62.85309},"seedSpawnOrigins":[{"x":23.83641,"y":-67.95498},{"x":23.83641,"y":-67.95498},{"x":39.21147,"y":-62.85309},{"x":39.21147,"y":-62.85309}],"bounds":{"minX":-38.88810126582278,"maxX":293.79999999999995,"minY":-121.18691588785046,"maxY":20.999932307692305}},"female-seed-laser":{"id":"female-seed-laser","kind":"character","imageId":"female-seed-laser","referenceHeight":394,"displayHeight":105.4,"frames":[{"sourceRect":{"x":59,"y":13,"w":218,"h":397},"durationMs":80,"offsetX":0,"offsetY":0,"anchor":{"x":138.5,"y":394},"referenceHeight":394},{"sourceRect":{"x":498,"y":13,"w":237,"h":397},"durationMs":80,"offsetX":0,"offsetY":0,"anchor":{"x":143.5,"y":394},"referenceHeight":394},{"sourceRect":{"x":924,"y":17,"w":337,"h":393},"durationMs":120,"offsetX":0,"offsetY":0,"anchor":{"x":160.5,"y":390},"referenceHeight":394},{"sourceRect":{"x":1365,"y":17,"w":346,"h":393},"durationMs":200,"offsetX":0,"offsetY":0,"anchor":{"x":163,"y":390},"referenceHeight":394},{"sourceRect":{"x":32,"y":461,"w":352,"h":393},"durationMs":200,"offsetX":0,"offsetY":0,"anchor":{"x":165.5,"y":390},"referenceHeight":394},{"sourceRect":{"x":473,"y":461,"w":353,"h":393},"durationMs":200,"offsetX":0,"offsetY":0,"anchor":{"x":168,"y":390},"referenceHeight":394},{"sourceRect":{"x":916,"y":461,"w":353,"h":393},"durationMs":160,"offsetX":0,"offsetY":0,"anchor":{"x":168.5,"y":390},"referenceHeight":394},{"sourceRect":{"x":1384,"y":455,"w":224,"h":399},"durationMs":160,"offsetX":0,"offsetY":0,"anchor":{"x":143.5,"y":396},"referenceHeight":394}],"durationMs":1200,"gender":"female","motion":"basic","label":"씨앗 연속 광선","loopGapMs":400,"wandTip":{"x":40.23926,"y":-68.86312},"seedSpawnOrigins":[{"x":19.30639,"y":-72.49594},{"x":19.30639,"y":-72.49594},{"x":40.23926,"y":-68.86312},{"x":40.23926,"y":-68.86312}],"bounds":{"minX":-50.075888324873105,"maxX":293.79999999999995,"minY":-121.18691588785046,"maxY":20.999932307692305}}},"overlays":{"flower-wind":{"imageId":"flower-wind","referenceHeight":346.484375,"fps":3.3333333333333335,"frames":[{"sourceRect":{"x":352,"y":144,"w":78,"h":82},"footAnchor":{"x":-130,"y":263},"referenceHeight":346.484375,"durationMs":180,"offsetX":0,"offsetY":0},{"sourceRect":{"x":699,"y":111,"w":157,"h":154},"footAnchor":{"x":-33.5,"y":296},"referenceHeight":346.484375,"durationMs":180,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1043,"y":103,"w":233,"h":202},"footAnchor":{"x":66,"y":304},"referenceHeight":346.484375,"durationMs":220,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1382,"y":87,"w":356,"h":230},"footAnchor":{"x":170.5,"y":320},"referenceHeight":346.484375,"durationMs":300,"offsetX":0,"offsetY":0},{"sourceRect":{"x":81,"y":538,"w":282,"h":207},"footAnchor":{"x":141,"y":312.083333},"referenceHeight":346.484375,"durationMs":500,"offsetX":0,"offsetY":0},{"sourceRect":{"x":518,"y":566,"w":241,"h":177},"footAnchor":{"x":147.5,"y":284.083333},"referenceHeight":346.484375,"durationMs":380,"offsetX":0,"offsetY":0},{"sourceRect":{"x":921,"y":593,"w":221,"h":127},"footAnchor":{"x":188,"y":257.083333},"referenceHeight":346.484375,"durationMs":340,"offsetX":0,"offsetY":0},{"sourceRect":{"x":1344,"y":609,"w":60,"h":94},"footAnchor":{"x":208.5,"y":241.083333},"referenceHeight":346.484375,"durationMs":300,"offsetX":0,"offsetY":0}],"durationMs":2400,"id":"flower-wind","label":"꽃잎 바람","layer":"front","opacity":0.85,"loopGapMs":0,"kind":"overlay","bounds":{"minX":-63.425370913190534,"maxX":63.27327170236753,"minY":-97.34349492671927,"maxY":0}}},"assets":{"seedBloom":{"id":"assets.seedBloom","kind":"seed","imageId":"seed-bloom","referenceHeight":214,"displayHeight":21,"frames":[{"sourceRect":{"x":149,"y":157,"w":157,"h":139},"durationMs":35,"offsetX":0,"offsetY":0,"anchor":{"x":79,"y":70},"referenceHeight":214},{"sourceRect":{"x":586,"y":149,"w":183,"h":147},"durationMs":35,"offsetX":0,"offsetY":0,"anchor":{"x":92,"y":73},"referenceHeight":214},{"sourceRect":{"x":1018,"y":115,"w":202,"h":206},"durationMs":35,"offsetX":0,"offsetY":0,"anchor":{"x":150,"y":111},"referenceHeight":214},{"sourceRect":{"x":1434,"y":110,"w":242,"h":218},"durationMs":35,"offsetX":0,"offsetY":0,"anchor":{"x":162,"y":112},"referenceHeight":214},{"sourceRect":{"x":104,"y":552,"w":243,"h":220},"durationMs":20,"offsetX":0,"offsetY":0,"anchor":{"x":162,"y":114},"referenceHeight":214},{"sourceRect":{"x":547,"y":552,"w":263,"h":220},"durationMs":20,"offsetX":0,"offsetY":0,"anchor":{"x":163,"y":114},"referenceHeight":214},{"sourceRect":{"x":993,"y":556,"w":280,"h":216},"durationMs":20,"offsetX":0,"offsetY":0,"anchor":{"x":160,"y":110},"referenceHeight":214},{"sourceRect":{"x":1463,"y":569,"w":199,"h":171},"durationMs":20,"offsetX":0,"offsetY":0,"anchor":{"x":125,"y":97},"referenceHeight":214}],"durationMs":220},"beam":{"id":"assets.beam","kind":"beam","imageId":"seed-beam-impact","referenceThickness":16,"displayThickness":3.2,"frames":[{"sourceRect":{"x":48,"y":228,"w":422,"h":70},"durationMs":16,"offsetX":0,"offsetY":0,"startAnchor":{"x":3,"y":40},"endAnchor":{"x":419,"y":40}},{"sourceRect":{"x":557,"y":218,"w":422,"h":96},"durationMs":40,"offsetX":0,"offsetY":0,"startAnchor":{"x":2,"y":50},"endAnchor":{"x":419,"y":50}},{"sourceRect":{"x":1068,"y":230,"w":422,"h":67},"durationMs":24,"offsetX":0,"offsetY":0,"startAnchor":{"x":2,"y":38},"endAnchor":{"x":418,"y":38}}],"durationMs":80},"impact":{"id":"assets.impact","kind":"impact","imageId":"seed-beam-impact","referenceHeight":219,"displayHeight":26,"frames":[{"sourceRect":{"x":193,"y":693,"w":129,"h":131},"durationMs":30,"offsetX":0,"offsetY":0,"anchor":{"x":64,"y":67},"referenceHeight":219},{"sourceRect":{"x":646,"y":631,"w":234,"h":223},"durationMs":50,"offsetX":0,"offsetY":0,"anchor":{"x":120,"y":125},"referenceHeight":219},{"sourceRect":{"x":1173,"y":674,"w":200,"h":173},"durationMs":60,"offsetX":0,"offsetY":0,"anchor":{"x":107,"y":86},"referenceHeight":219}],"durationMs":140}},"textures":{"walk":{"src":"assets/druid/walk.webp","width":1086,"height":1448,"sha256":"c9d2a1fd5e810f238a867dcec1ffc9e2a205442b232ae591a983df3f1455bc11"},"jump":{"src":"assets/druid/jump.webp","width":1086,"height":1448,"sha256":"5f0685436fcd97fbf4e9cb2f288c20cfa26b4355f91490aece1a95bdab26c841"},"punch":{"src":"assets/druid/punch.webp","width":1087,"height":1447,"sha256":"80a8704ef627d09cb0f0268e80e4a7e58e0e0a51f2660a223b2dcfb2c467feab"},"rock":{"src":"assets/druid/rock.webp","width":1086,"height":1448,"sha256":"58f663a03ab4f54998367c043049c323fa4e7794282793c5919c5cf43ca9d398"},"staff-basic":{"src":"assets/druid/staff-basic.webp","width":1774,"height":887,"sha256":"65b0b76c9f3738813fb0efcf3b2b737b1498e7e429bf89c03d678064aa50b0ef"},"staff-forward-cast":{"src":"assets/druid/staff-forward-cast.webp","width":1774,"height":887,"sha256":"db400dc85f3d3f1688bfc2eacfad74d9e83815f18fabf55fb9569f7745e5272e"},"staff-overhead-cast":{"src":"assets/druid/staff-overhead-cast.webp","width":1983,"height":793,"sha256":"b3821fea025101ac157669f1dba86f450dd2a8d306be07da7c38ec0940f5064a"},"flower-wind":{"src":"assets/druid/flower-wind.webp","width":1774,"height":887,"sha256":"fbae41932f27ae47eb1270149c464a9c92db11227722b5e6e1062cfa61978751"},"male-idle":{"src":"assets/druid/male-idle.webp","width":1774,"height":887,"sha256":"e796beb95edd1e534a8e82bc912166c51ae6e67d55cddf9ee8a33c661c8af7f4"},"female-idle":{"src":"assets/druid/female-idle.webp","width":1774,"height":887,"sha256":"c23f4e6dab11fd5c02211b42df01ff580a0f088c24bd31ccec845e41d328e072"},"male-seed-laser":{"src":"assets/druid/male-seed-laser.webp","width":1774,"height":887,"sha256":"774567be296c9ee60a9c5ece1ae107b4a5e4c124f624a71b7fdd98c968122e94"},"female-seed-laser":{"src":"assets/druid/female-seed-laser.webp","width":1774,"height":887,"sha256":"a0e14742a982ba42a6aecd11ff09381759f4e51058fb16d3d807e1ee4794d0b1"},"seed-bloom":{"src":"assets/druid/seed-bloom.webp","width":1774,"height":887,"sha256":"109b168737f0e808f343a1da6702b3858a24608975153fdc9600f57730a5cdfc"},"seed-beam-impact":{"src":"assets/druid/seed-beam-impact.webp","width":1536,"height":1024,"sha256":"053a3cce830affcdba20d3d22209e698fd3b95b47b2a9272cb19e5fb61e4f4cd"}},"sourcePreviews":[{"name":"littleleaf-druid-motion-preview.html","sha256":"517ad5af7f4ff0e09d5b28110dc7a7a6bcbd61ebe705d6e545ccc9cc58bacb2f"},{"name":"littleleaf-druid-staff-casts-preview.html","sha256":"e3e6a3f109b764ac476fa9244bef20616a6a0b310bb1e1e644d117c8c4dd20db"},{"name":"littleleaf-druid-flower-idle-preview.html","sha256":"3aeaf67059bd659f7b7930ce22de46007d90f54d9f011723e855691ddb184460"},{"name":"littleleaf-druid-seed-laser-preview.html","sha256":"77d12964d5ed66111a21ccf50b47a730638424c817760733b21ce3d6ba7f294b"}],"runtimeIdleDelayMs":5000,"attack":{"seedSpawnMs":[80,120,160,200],"shotTimesMs":[360,560,760,960],"beamDurationMs":80,"seedFlightMs":80,"wandTip":{"x":40,"y":-65},"flowerOrigins":[{"x":66,"y":-105},{"x":84,"y":-83},{"x":84,"y":-61},{"x":66,"y":-39}],"targetPosition":{"x":230,"y":0},"targetAimOffset":{"x":0,"y":-38},"seedAnimation":{"growthFrames":[0,1,2,3],"growthDurationsMs":[35,35,35,35],"readyFrame":4,"firingFrame":5,"spentFrame":6,"spentDurationMs":50,"fadeFrame":7,"fadeDurationMs":70}},"defaultClipByGender":{"male":"male-idle","female":"female-idle"},"portraits":{"male":{"src":"assets/druid/male-portrait.webp","width":228,"height":422,"sourceClip":"male-idle","sourceFrame":0},"female":{"src":"assets/druid/female-portrait.webp","width":250,"height":408,"sourceClip":"female-idle","sourceFrame":0}}};
const druidImages = new Map();
let druidIdleTime = 0;

function druidGender(gender = custom.gender) { return gender === 'female' ? 'female' : 'male'; }
function druidClip(motion, gender = custom.gender) {
 return DRUID_DATA.clips[druidGender(gender) + '-' + motion] || null;
}
function druidImage(id) {
 const definition = DRUID_DATA.textures[id] || DRUID_DATA.portraits[id];
 if (!definition || typeof Image === 'undefined') return null;
 if (!druidImages.has(id)) {
  const image = new Image();
  image.src = definition.src;
  druidImages.set(id, image);
 }
 return druidImages.get(id);
}
function druidAppearanceImage(view, gender = custom.gender) {
 const name = druidGender(gender);
 if (view === 'front') return portraitLayer(name+'-front','druid');
 if (view === 'side') return druidImage(name);
 return druidImage(druidClip(view, name)?.imageId);
}
function druidEntryImages() {
 return [...Object.keys(DRUID_DATA.textures), 'male', 'female'].map(druidImage).filter(Boolean);
}

function druidFrameAt(sequence, elapsedMs, loop = false) {
 if (!sequence?.frames?.length) return 0;
 const duration = sequence.durationMs || sequence.frames.reduce((sum, frame) => sum + frame.durationMs, 0);
 let elapsed = Math.max(0, Number(elapsedMs) || 0);
 if (loop && duration > 0) elapsed %= duration;
 let end = 0;
 for (let i = 0; i < sequence.frames.length; i++) {
  end += sequence.frames[i].durationMs;
  if (elapsed < end - 1e-7) return i;
 }
 return sequence.frames.length - 1;
}

function resetDruidState() { druidIdleTime = 0; }
function updateDruidIdle(dt) {
 if (!isDruid() || action || p.vx || p.vy || adventurerLandingTime > 0 || time < playerHitFlashUntil) {
  resetDruidState();
  return;
 }
 const delay = DRUID_DATA.runtimeIdleDelayMs / 1000;
 const length = druidClip('idle').durationMs / 1000;
 const before = druidIdleTime;
 druidIdleTime = (druidIdleTime + Math.max(0, dt)) % (delay + length);
 if (before < delay && druidIdleTime >= delay) leafSound.play('druidFlowerWind');
}

// Frames use their original foot anchors; the outer player transform applies 85% once.
function paintDruidSequence(g, sequence, frameIndex, displayHeight, opacity = 1) {
 const frame = sequence?.frames[frameIndex];
 const image = sequence && druidImage(sequence.imageId);
 if (!frame || !image?.complete || !image.naturalWidth) return false;
 const rect = frame.sourceRect;
 const anchor = frame.footAnchor || frame.anchor || {x: rect.w / 2, y: rect.h};
 const unit = displayHeight / (frame.referenceHeight || sequence.referenceHeight);
 const offsetScale = displayHeight / (sequence.displayHeight || DRUID_DATA.displayHeight);
 g.save();
 g.imageSmoothingEnabled = false;
 g.globalAlpha *= opacity * (sequence.opacity ?? 1);
 g.drawImage(image, rect.x, rect.y, rect.w, rect.h,
  (frame.offsetX || 0) * offsetScale - anchor.x * unit,
  (frame.offsetY || 0) * offsetScale - anchor.y * unit,
  rect.w * unit, rect.h * unit);
 g.restore();
 return true;
}

function druidPose(walk, pose) {
 if (pose) {
  const motion = pose.druidSeed ? 'seed-laser' : pose.kind;
  const clip = druidClip(motion) || druidClip('basic');
  const elapsed = Math.max(0, pose.elapsed || 0) * 1000;
  const clipTime = pose.druidSeed ? elapsed : elapsed * clip.durationMs / Math.max(1, (pose.duration || .42) * 1000);
  return {clip, frame: druidFrameAt(clip, clipTime), idle: false, elapsed: clipTime};
 }
 if (p.vy || adventurerLandingTime > 0) {
  const clip = druidClip('jump');
  const frame = adventurerLandingTime > 0 ? 5 : p.vy < -540 ? 0 : p.vy < -260 ? 1 : p.vy < 0 ? 2 : p.vy < 260 ? 3 : 4;
  return {clip, frame, idle: false, elapsed: 0};
 }
 if (walk) {
  const clip = druidClip('walk');
  return {clip, frame: druidFrameAt(clip, Math.abs(walk) / 12 * 1000, true), idle: false, elapsed: 0};
 }
 const clip = druidClip('idle');
 const elapsed = druidIdleTime * 1000 - DRUID_DATA.runtimeIdleDelayMs;
 return {clip, frame: elapsed < 0 ? 0 : druidFrameAt(clip, elapsed), idle: elapsed >= 0, elapsed};
}

function drawFieldDruid(g, x, y, scale, walk, pose) {
 if (!isDruid()) return false;
 if(pose?.kind==='druidRain'||pose?.kind==='druidSun'||pose?.kind==='druidWorldTree')return drawAwakeningPose(g,x,y,scale,pose);
 if ((pose?.kind === 'druidThorn' || pose?.kind === 'druidRafflesia')) return drawThornCast(g,x,y,scale,pose);
 if (pose?.kind === 'druidLinkBeam' && drawDruidLinkCast(g, x, y, scale, walk, pose)) return true;
 const state = druidPose(walk, pose);
 const height = 124 * scale / .85;
 const direction = pose?.dir ?? p.dir;
 g.save();
 g.translate(x, y);
 g.scale(direction, 1);
 paintDruidSequence(g, state.clip, state.frame, height);
 if (state.idle) {
  const flowers = DRUID_DATA.overlays['flower-wind'];
  paintDruidSequence(g, flowers, druidFrameAt(flowers, state.elapsed), height);
 }
 g.restore();
 // During preload, never flash another mage's sprite in place of this character.
 return true;
}

function druidWorldScale() { return 124 * fieldArtScale.player / DRUID_DATA.displayHeight; }

// Exact crystal centers in the recovered casting sheets, before cropping.
const druidForwardGems = {
 male: [[282,156],[734,157],[1317,187],[1637,157]],
 female: [[286,600],[736,600],[1318,632],[1639,600]]
};
const druidOverheadGems = {
 male: [[294,137],[690,158],[1075,86],[1470,34],[1824,137]],
 female: [[294,536],[692,557],[1077,480],[1470,426],[1824,536]]
};
function druidGemOrigin(clip, frameIndex, gems, direction, displayHeight) {
 const frame = clip.frames[Math.min(clip.frames.length - 1, Math.max(0, frameIndex))];
 const anchor = frame.footAnchor || frame.anchor;
 const [gemX, gemY] = gems[Math.min(gems.length - 1, Math.max(0, frameIndex))];
 const unit = displayHeight / (frame.referenceHeight || clip.referenceHeight);
 return {x: p.x + direction * (gemX - frame.sourceRect.x - anchor.x) * unit,
  y: p.y + (gemY - frame.sourceRect.y - anchor.y) * unit};
}
function druidCastOrigin(direction, frame = 2) {
 const gender = druidGender();
 return druidGemOrigin(druidClip('magicBolt', gender), frame, druidForwardGems[gender], direction, 124 * fieldArtScale.player);
}
function druidMeteorOrigin(pose) {
 const gender = druidGender(), clip = druidClip('meteor', gender);
 const frame = druidFrameAt(clip, pose.elapsed * clip.durationMs / Math.max(.001, pose.duration));
 // drawMeteorSigil is already inside drawPlayerArt's field-size transform.
 return druidGemOrigin(clip, frame, druidOverheadGems[gender], pose.dir, 124);
}

function druidBasicHitPower(power, interval, duration = 1.2) {
 const seconds = Number.isFinite(interval) && interval > 0 ? Math.max(.05, interval) : .42;
 const cycle = Math.max(seconds, duration);
 // Four seeds share the damage this weapon would deal during the longer cast.
 return Math.max(0, Number(power) || 0) * cycle / seconds / 4;
}
function startDruidAttack(a) {
 if (!isDruid() || a.kind !== 'basic') return false;
 const clip = druidClip('seed-laser');
 const duration = clip.durationMs / 1000;
 const range = equippedWeapon()?.range;
 Object.assign(a, {druidSeed: true, hit: true, duration, seedTicks: 0, seedShots: [],
  seedRange: Number.isFinite(range) && range > 0 ? range : 670,
  seedPower: druidBasicHitPower(damage('basic'), attackInterval(), duration),
  seedGender: druidGender()});
 resetDruidState();
 leafSound.play('druidSeedCast');
 return true;
}

function druidTarget(a) {
 const distance = monster => Math.hypot(monster.x - p.x, monster.y - p.y);
 return mobs.filter(monster => monster.alive && (monster.x - p.x) * a.dir > 0 &&
  Math.abs(monster.y - p.y) <= 170 && distance(monster) <= a.seedRange)
  .sort((left, right) => distance(left) - distance(right))[0] || null;
}
function advanceDruidAttack(a) {
 if (!a?.druidSeed) return;
 const times = DRUID_DATA.attack.shotTimesMs;
 while (a.seedTicks < times.length && a.elapsed * 1000 + 1e-7 >= times[a.seedTicks]) {
  const index = a.seedTicks++, target = druidTarget(a), scale = druidWorldScale();
  const flower = DRUID_DATA.attack.flowerOrigins[index];
  const origin = {x: p.x + a.dir * flower.x * scale, y: p.y + flower.y * scale};
  const end = target ? {x: target.x, y: target.y - monsterHitHeight(target) * .5} :
   {x: p.x + a.dir * a.seedRange, y: p.y - 65 * scale};
  a.seedShots.push({index, at: times[index] / 1000, origin, end, hit: !!target});
  leafSound.play('druidSeedShot');
  if (target) {
   damageMob(target, 'basic', a.dir, a.seedPower, 0, false);
   leafSound.play('druidSeedImpact');
  }
 }
}

function druidSeedState(clip, index, elapsedMs) {
 const attack = DRUID_DATA.attack, animation = attack.seedAnimation;
 const age = elapsedMs - attack.seedSpawnMs[index];
 const sinceShot = elapsedMs - attack.shotTimesMs[index];
 const end = attack.beamDurationMs + animation.spentDurationMs + animation.fadeDurationMs;
 if (age < 0 || sinceShot >= end - 1e-7) return null;
 let frame = animation.readyFrame, opacity = 1;
 if (sinceShot >= 0) {
  if (sinceShot < attack.beamDurationMs - 1e-7) frame = animation.firingFrame;
  else if (sinceShot < attack.beamDurationMs + animation.spentDurationMs - 1e-7) frame = animation.spentFrame;
  else {
   frame = animation.fadeFrame;
   opacity = 1 - (sinceShot - attack.beamDurationMs - animation.spentDurationMs) / animation.fadeDurationMs;
  }
 } else {
  let until = 0;
  for (let i = 0; i < animation.growthFrames.length; i++) {
   until += animation.growthDurationsMs[i];
   if (age < until - 1e-7) {frame = animation.growthFrames[i]; break;}
  }
 }
 const fraction = Math.max(0, Math.min(1, age / attack.seedFlightMs));
 const progress = 1 - Math.pow(1 - fraction, 3);
 const start = clip.seedSpawnOrigins?.[index] || clip.wandTip || attack.wandTip;
 const finish = attack.flowerOrigins[index];
 return {frame, opacity: Math.max(0, Math.min(1, opacity)),
  x: start.x + (finish.x - start.x) * progress,
  y: start.y + (finish.y - start.y) * progress - 4 * Math.sin(Math.PI * fraction)};
}

function drawDruidBeam(g, shot, ageMs, scale) {
 const beam = DRUID_DATA.assets.beam;
 const frame = beam.frames[druidFrameAt(beam, ageMs)];
 const image = druidImage(beam.imageId);
 if (!image?.complete || !image.naturalWidth) return;
 const rect = frame.sourceRect, start = frame.startAnchor, end = frame.endAnchor;
 const sx = end.x - start.x, sy = end.y - start.y;
 const sourceLength = Math.hypot(sx, sy);
 const dx = shot.end.x - shot.origin.x, dy = shot.end.y - shot.origin.y;
 const length = Math.hypot(dx, dy);
 if (length < .01 || sourceLength < .01) return;
 const ux = sx / sourceLength, uy = sy / sourceLength, vx = dx / length, vy = dy / length;
 const along = length / sourceLength, across = beam.displayThickness * scale / beam.referenceThickness;
 const a = vx * ux * along + vy * uy * across, b = vy * ux * along - vx * uy * across;
 const c = vx * uy * along - vy * ux * across, d = vy * uy * along + vx * ux * across;
 g.save();
 g.imageSmoothingEnabled = false;
 g.transform(a, b, c, d, shot.origin.x - a * start.x - c * start.y, shot.origin.y - b * start.x - d * start.y);
 g.drawImage(image, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
 g.restore();
}
function drawDruidAttack(a) {
 if (!a?.druidSeed) return;
 const clip = druidClip('seed-laser', a.seedGender), scale = druidWorldScale();
 const phase = a.elapsed * 1000;
 const seed = DRUID_DATA.assets.seedBloom;
 for (let i = 0; i < DRUID_DATA.attack.seedSpawnMs.length; i++) {
  const state = druidSeedState(clip, i, phase);
  if (!state) continue;
  ctx.save();
  ctx.translate(p.x + a.dir * state.x * scale, p.y + state.y * scale);
  ctx.scale(a.dir, 1);
  paintDruidSequence(ctx, seed, state.frame, seed.displayHeight * scale, state.opacity);
  ctx.restore();
 }
 for (const shot of a.seedShots) {
  const age = (a.elapsed - shot.at) * 1000;
  if (age >= -1e-7 && age < DRUID_DATA.attack.beamDurationMs - 1e-7) drawDruidBeam(ctx, shot, age, scale);
  const impact = DRUID_DATA.assets.impact;
  if (shot.hit && age >= -1e-7 && age < impact.durationMs - 1e-7) {
   ctx.save();
   ctx.translate(shot.end.x, shot.end.y);
   ctx.scale(a.dir, 1);
   paintDruidSequence(ctx, impact, druidFrameAt(impact, age), impact.displayHeight * scale);
   ctx.restore();
  }
 }
}
