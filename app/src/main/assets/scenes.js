'use strict';
// Reusable vector parts. Shapes only show the gesture; the text always gives
// the exact food, time, temperature and quantity. No external image requests.
function drawKitchen(a,{paint,steel,wood,cream,wall,pan,bowl,skillet,steam,drops,cup,liquid}){
 const {scene:k,item,context}=a;
 const gold=paint('juice'),green=paint('leaf'),board=paint('board');
 const path=(d,fill,c='')=>`<path d="${d}" fill="${fill}" class="${c}"/>`;
 const line=(d,stroke,width,c='')=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" class="${c}"/>`;
 const rect=(x,y,w,h,r,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
 const oval=(x,y,w,h,fill,c='')=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${fill}" class="${c}"/>`;
 const group=(c,art,t='')=>`<g transform="${t}"><g class="${c}">${art}</g></g>`;
 const at=(x,y,art,deg=0)=>`<g transform="translate(${x} ${y}) rotate(${deg})">${art}</g>`;
 const shine=(x,y)=>line(`M${x} ${y}l4 -3`,'#fff9dd',3);
 const leaf=path('M0 0Q-3-20 22-13Q21 3 0 0',green)+line('M1 0L15-9','#c1db80',1.7);
 const gleam=path('M0 -12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12','#f0ae34','twinkle');
 const plate=oval(150,132,101,21,'#d3ad82')+oval(150,126,109,22,cream)+oval(150,123,98,17,'#fffdf6')+oval(150,124,77,13,'#ead6b8');
 const boardBase=rect(44,116,212,33,14,wood)+rect(44,107,212,31,14,board)+line('M65 130h33m110 -9h25','#d9964b',2);
 const liquidDrop=(color)=>path('M0-13 C-27 18 22 19 0-13',color)+line('M-3-1q-3 4 1 6','#ffffff',1.6);
 const color=/豆腐|蒜|葱白|藕|白|粉|面|米|笋|冰糖|木耳丝/.test(item)?'#f2dfb5':
  /青|葱|蒜苗|蔬|菜|绿|黄瓜|香草|芹|豆角|西兰花|叶|薄荷/.test(item)?green:
  /红|番茄|西红柿|辣椒|小米辣|枣|莓|虾/.test(item)?wall:
  /木耳|蘑菇|香菇|花椒|八角|皮蛋|牛肉|卤|香料/.test(item)?'#905331':
  /肉|肠|排骨|鱼|里脊|鸡胸|鸡腿|培根|猪|鸭|牛|羊/.test(item)?'#d98666':gold;
 const morsel=(x,y,i,fill=color)=>at(x,y,rect(-9,-7,18,14,4,fill)+line('M-6-3h9','#fff4ce85',2),i*41-27);
 const bits=(n,y)=>drops(n,i=>morsel(104+i%6*18,y-11*Math.floor(i/6)+4*(i%2),i));
 const sizzle=drops(5,i=>`<circle cx="${99+i*25}" cy="${84+i%3*5}" r="${2+i%3}" fill="#fce6ad" stroke="#d59134" class="bubble" style="animation-delay:-${.32*i}s"/>`);
 const sprouts=at(144,74,leaf)+at(144,74,leaf,-92);
 const food=path('M73 124C72 114 92 95 114 99Q123 76 152 88Q181 79 193 101Q219 104 226 124Q156 143 73 124',gold)
    +drops(11,i=>morsel(98+i%6*20,115-14*Math.floor(i/6),i,[wall,green,cream][i%3]))+at(143,90,leaf)+at(144,91,leaf,-106);
 const wet=oval(150,100,70,13,'#91cfdd');
 const shineWater=line('M107 98q36-10 81 0q11 6-8 7','#fffef4',2.5,'ripple');
 const pit=oval(150,100,70,13,'#eed6a3');
 const container=a.cup?cup:a.pan?skillet:bowl;
 switch(k){
 case 'add': case 'sprinkle': case 'ice': case 'drop': case 'crack': {
   const top=a.cup?81:100;
   let art=container+(a.cup?'':pit);
   if(k==='crack'){
     const half=path('M-43-10Q-39 34-6 19L-13 11L-4 6L-11 0L-1-7L-8-18Q-39-30-43-10',board)+line('M-38-9Q-34-18-20-18','#fff4da',3);
     return art+oval(150,101,48,11,'#ffe9a5')+oval(149,97,15,10,gold,'bob')+
       group('yolk',path('M141 42Q150 34 159 42L155 92Q149 100 146 92Z','#ffdf79')+oval(150,62,12,13,gold))+
       at(148,41,group('split',half))+at(152,41,group('split',half,'scale(-1 1)'));
   }
   if(k==='drop'){
     const bottle=rect(-70,-15,48,30,9,green)+rect(-58,-15,21,30,2,cream)+rect(-26,-6,25,12,3,green)+rect(-11,-9,10,18,2,wood);
     return art+at(150,51,group('tipper',bottle),31)+at(150,78,group('fall',liquidDrop(liquid)))+shineWater;
   }
   if(k==='ice'){
     const cube=rect(-12,-12,24,24,6,'#6db3cc')+rect(-10,-11,21,20,5,'#d8f6ff')+shine(-7,-4);
     return cup+at(130,82,cube,15)+at(168,79,cube,-25)+at(146,62,group('fall',cube));
   }
   if(k==='sprinkle'){
     art=plate+food;
     return art+drops(13,i=>at(100+(i*33)%103,93+i%4*8,group('scatter delay'+i%4,at(0,0,rect(-4,-3,9,6,2,/芝麻|坚果/.test(item)?cream:green),i*43))));
   }
   // The small dish tilts at the rim; pieces land in the receiving vessel.
   const dish=path('M-80-12Q-51 24 0 0Z',wall)+line('M-80-12L0 0','#c96c3c',4)+line('M-76-13L-2-2','#ffedc8',3);
   return art+at(148,56,group('tipper',dish+morsel(-21,-12,0)+morsel(-40,-18,1)+morsel(-59,-20,2)),9)+
    (a.cup?'':bits(6,top))+drops(4,i=>at(144+i*6,top-6,group('scatter delay'+i,morsel(0,0,i))));
 }
 case 'mix': case 'marinate': case 'soak': case 'clean': case 'jostle': {
   const soaked=k==='soak'||k==='clean',mix=k==='mix',meat=k==='marinate';
   const utensil=group('mix',line('M150 93L200 20M157 96L218 24','#aa5b23',5)+line('M153 90L201 19M158 94L219 23','#f4b767',2));
   let art=bowl+(soaked?wet:meat?oval(150,100,70,12,'#a65328'):pit)+group(mix?'tumble':'bob',bits(6,98));
   if(k==='jostle')return group('shimmy',art);
   if(k==='clean')art+=drops(6,i=>oval(110+i*15,70-i%3*15,4+i%3,4+i%3,'#9cdcec','vapor'))+at(191,48,gleam)+at(116,42,gleam);
   if(meat)art+=group('tipper',at(153,57,liquidDrop('#b25926')))+at(148,74,leaf);
   if(soaked||mix)art+=shineWater;
   return art+(mix?utensil:'');
 }
 case 'dry': case 'skim': case 'lift': {
   const skim=k==='skim';
   const strainer=line('M25 0L101-33','#786248',9)+line('M25 -1L101-34',wood,7)+path('M-44 0Q0 52 44 0',steel)+
    oval(0,0,44,10,'#878884')+oval(0,0,39,7,'#dce5df')+drops(7,i=>oval(-24+i*8,10,1.9,1.9,'#696e70'))+
    drops(4,i=>skim?oval(-18+i*12,-3-i%2*4,10,8,cream):morsel(-23+i*15,-6,i));
   return bowl+wet+shineWater+at(143,56,group('scoop',strainer))+
      drops(3,i=>at(127+i*15,90,group('drip delay'+i,oval(0,0,3,5,'#68b6cb'))));
 }
 case 'serve':case 'place':case 'finish':case 'inspect':case 'ready': {
   if(k==='place')return plate+bits(6,122)+at(0,14,group('land',bits(5,89)));
   if(k==='ready')return boardBase+at(67,87,group('land',oval(0,10,25,27,gold)+at(0,-14,leaf)))+
      group('land delay1',oval(119,102,23,23,wall)+at(119,83,leaf))+group('land delay2',rect(159,79,70,45,10,cream)+oval(194,81,34,8,'#d7b181')+oval(194,78,30,7,'#fffdf7'))+at(173,44,gleam);
   if(k==='inspect'){
     const lens=at(153,68,line('M23 19l35 32','#684325',15)+line('M28 24l30 27',wood,13)+oval(0,0,36,36,steel)+oval(0,0,30,30,'#8dd5ed90')+line('M-20-7Q-17-22-3-22','white',5));
     return boardBase+group('searching',lens)+at(84,58,gleam);
   }
   return plate+group(k==='serve'?'land':'bob',food)+(k==='finish'?at(68,72,gleam)+at(218,48,gleam):steam);
 }
 case 'warm': case 'temperature': case 'heat': case 'stop': {
   if(k==='temperature'){
     const probe=rect(-9,-23,18,88,9,'#947d64')+rect(-7,-21,14,83,8,'#fffdfa')+oval(0,65,15,15,'#8e7363')+oval(0,65,12,12,wall)+rect(-4,-10,8,72,4,'#f36236')+
       drops(6,i=>line('M9 '+(i*11-13)+'h'+(i%2?7:13),'#80532e',2));
     return skillet+oval(150,104,73,12,gold)+shineWater+at(138,34,group('probe',probe),-18);
   }
   const base=rect(56,94,188,55,19,wall)+rect(55,92,190,15,7,steel)+line('M85 92v-9h130v9','#463d33',7);
   const flame=path('M0-36C-1-20-25-14-8-2Q2 6 11-3C20-12 11-21 0-36','#fe9521')+path('M0-19Q-15-1 0 0Q13-1 0-19','#fff59a');
   const knob=oval(0,0,19,19,pan)+oval(0,-1,15,15,steel)+line('M0 -13v9','#a5421b',4);
   const cls=k==='stop'?'off':/小火|降低|调小/.test(context)?'low':'on';
   const flames=drops(5,i=>at(99+i*25,82,group('flame delay'+i%4,flame)));
   return base+group('fire-'+cls,flames)+at(150,126,group('dial-'+cls,knob))+
     (k==='warm'?at(30,-36,group('',skillet,'scale(.8 .59)')):'');
 }
 case 'bake': case 'steam':case 'deep':case 'sear':case 'flip':{
   if(k==='bake'){
     const shell=rect(57,28,186,119,17,wall)+rect(65,34,170,104,11,cream)+rect(76,44,116,83,8,pan);
     const control=[57,90,116].map(y=>at(213,y,oval(0,0,12,12,steel)+line('M0 -3v-6','#6c5947',3,'dial-on'))).join('');
     return shell+control+rect(86,64,96,48,4,'#cb672f')+rect(82,47,104,9,4,steel)+line('M86 106h94','#e0c9b3',4)+
       drops(3,i=>oval(104+i*30,96,14,8,board,'bob'))+line('M97 72h74','#ffd178',4,'twinkle')+rect(76,143,24,8,4,pan)+rect(198,143,24,8,4,pan);
   }
   if(k==='steam'){
     const rack=y=>rect(69,y,162,33,8,wood)+rect(71,y+3,158,23,5,board)+line('M79 '+(y+12)+'h141','#c97c36',2)+rect(139,y+2,16,24,3,cream);
     return steam+rack(111)+rack(78)+group('bob',rect(133,48,34,18,7,wood)+path('M64 75Q150 32 236 75L236 82H64Z',board)+line('M70 79H230','#a55825',5));
   }
   if(k==='deep')return skillet+oval(150,99,80,15,gold)+group('bob',bits(6,99))+sizzle;
   const filet=oval(150,98,58,15,'#af5520')+oval(150,94,57,15,board)+drops(5,i=>line('M'+(108+i*19)+' 94l7-5','#be692d',4));
   return skillet+group(k==='flip'?'turnover':'bob',filet)+(k==='sear'?sizzle:line('M196 100l62-54','#846347',7,'tumble'));
 }
 case 'cool': case 'cold': {
   if(k==='cool')return bowl+pit+steam+group('breeze',line('M72 42h67q17 0 10-12q-8-8-14 2M89 57h97q17 0 8 13','#87c6d9',4));
   const flake=drops(6,i=>at(0,0,line('M0 0V-20M-6-15L0-10L6-15','white',3),i*60));
   return rect(98,17,104,134,14,'#6294a0')+rect(99,15,98,51,10,'#9ad7e5')+rect(99,69,98,77,10,'#b8e3ef')+rect(109,39,6,20,3,steel)+rect(109,79,6,28,3,steel)+at(155,106,group('spin',flake))+at(185,27,gleam);
 }
 case 'package':case 'fold':case 'spread':case 'prep':case 'crush':case 'roll':case 'dough': {
   if(k==='package')return group('bob',path('M105 27H195L207 141Q152 151 93 141Z',cream)+rect(100,22,100,10,5,wall)+rect(91,137,118,10,5,wall)+
     oval(150,84,34,31,wall)+line('M132 76h36M132 85h23M132 94h29','#fff4de',4))+at(210,50,gleam);
   if(k==='prep')return boardBase+group('bob',morsel(128,103,0)+morsel(152,107,1)+morsel(174,105,4))+
     group('sweep',line('M101 47L134 87M126 39L145 84',wood,7))+at(195,76,gleam);
   if(k==='fold')return boardBase+path('M87 110L146 58L211 107L155 131Z','#d39b50')+path('M87 104L146 58L211 104L155 127Z',cream)+
      group('flap',path('M88 104L146 57L209 104L148 115Z',board)+line('M92 103L148 115L209 103','#ffefcf',4));
   if(k==='crush')return boardBase+bits(6,113)+group('press',at(148,87,rect(-9,-70,18,70,9,wood)+rect(-24,-21,48,31,9,wood)+line('M-14 1h27','#fff3c8',2),20));
   if(k==='spread')return boardBase+rect(84,89,132,32,11,wood)+rect(85,80,130,36,10,board)+rect(97,88,106,20,9,gold)+
     group('brush',at(145,95,rect(-7,-80,14,57,6,wood)+rect(-16,-21,32,27,4,cream)+rect(-17,-30,34,14,4,steel)+line('M-12 3h24','#d1532c',5),29));
   const dough=oval(150,105,66,23,'#c88c49')+oval(150,100,66,25,cream)+line('M109 89q18-12 47-8','#fffcf1',4);
   const pin=at(150,68,rect(-104,-6,208,12,6,wood)+rect(-69,-20,138,40,15,wood)+line('M-57-11h114','#ffe9b9',4),-9);
   return boardBase+group('knead',dough)+(k==='roll'?group('press',pin):drops(5,i=>oval(86+i*28,67-i%3*10,3,3,'#dcc494','bubble')));
 }
 case 'weigh':{
   const scale=rect(78,90,144,58,15,wall)+rect(68,78,164,18,9,steel)+rect(106,105,88,31,9,cream)+rect(111,109,78,23,8,pan);
   return scale+group('land',bits(6,69)+morsel(130,53,2)+morsel(166,53,3))+drops(6,i=>rect(119+i*11,115,7,11,2,'#b8df88').replace('<rect','<rect class="twinkle delay'+i%4+'"'));
 }
 case 'blend':case 'shake':case 'squeeze':case 'drink': {
   if(k==='drink')return group('bob',cup+line('M156 82L173 22h25','#ce6529',5)+at(116,50,leaf))+at(210,68,gleam);
   if(k==='shake')return group('shimmy',path('M105 54H195L182 144Q153 154 118 144Z',steel)+rect(101,44,98,22,7,wall)+rect(114,27,72,18,8,steel)+rect(129,18,42,14,6,wall));
   if(k==='squeeze')return bowl+oval(150,99,66,11,gold)+at(149,73,group('drip',liquidDrop('#f1b728')))+
     group('knead-fruit',path('M107 53Q148-12 193 53Z',gold)+oval(150,52,43,9,'#ffe594')+line('M113 51Q149 65 187 51','white',3));
   return rect(95,109,110,39,12,wall)+oval(151,128,12,12,steel)+path('M94 35H206L191 111H109Z','#94c1ce')+path('M103 59H197L185 105H114Z',gold)+
    group('shimmy',line('M115 71q30 10 67 0M130 87q18 6 42 0','#fff2c6',4))+rect(88,25,124,14,6,pan)+rect(130,15,40,13,6,steel);
 }
 default:throw new Error('Missing drawing for '+k);
 }
}
