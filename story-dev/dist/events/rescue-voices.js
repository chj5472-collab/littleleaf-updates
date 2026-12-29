'use strict';
window.LeafRescueVoices=(()=>{
 // One glimpse from the first and third patrols, before the witness gives thanks.
 const voices=[
  [
   '토끼를 막아 주신 사이에 안개 속에서도 보이게 말뚝에 제 흰 앞치마를 묶었어요.',
   '길이 열린 틈에 수문 밑으로 손을 뻗었더니 누가 제 새끼손가락을 꼭 쥐더라고요.'
  ],[
   '네가 먹물이 튀는 걸 막아 줘서 저 집 문고리에 붙은 종이를 떼어 냈어.',
   '불똥이 잦아드니 책장 틈으로 흙 묻은 구두코가 비죽 나오지 뭔가.'
  ],[
   '정찰병이 주춤하길래 얼른 아버지처럼 손가락을 입에 넣고 휘파람을 불었어요.',
   '날갯짓이 멎으니까 제 어깨에 코를 묻고 있던 말이 슬며시 귀를 세우더라고요.'
  ],[
   '앞을 막아 주신 덕에 환자분 눈에 재가 안 들어가게 모자를 씌워 드렸어요.',
   '창병들이 물러선 틈에 왕좌의 방석을 빼다가 다친 이의 머리 밑에 받쳐 줬다.'
  ],[
   '네가 뿌리를 막아 준 덕에 꽁꽁 언 손마다 따끈한 군밤을 쥐여 줬지.',
   '초소 쪽이 조용해지니 잿더미 속에서 솔방울이 톡톡 튀는 소리가 들리더군.'
  ],[
   '벌레가 물러간 새에 다들 제 밥그릇에 이름 대신 꽃이며 달을 그려 넣었네.',
   '자네가 길을 터 준 뒤에도 자네 그림자만은 난간을 꼭 붙들고 있더군.'
  ]
 ];
 function line(chapter,stage){
  if(!Number.isInteger(chapter)||(stage!==1&&stage!==3))return '';
  return voices[chapter]?.[stage===1?0:1]??'';
 }
 return Object.freeze({line});
})();
