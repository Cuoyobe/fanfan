'use strict';
const paths = {
 search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
 back:'M14 5l-7 7 7 7', right:'M9 5l7 7-7 7', arrow:'M4 12h16m-7-7 7 7-7 7',
 down:'M5 9l7 7 7-7', close:'M6 6l12 12M18 6 6 18',
 plus:'M5 12h14M12 5v14', check:'M4 12l5 5 11-11',
 heart:'M12 21S2 15 2 8.5C2 2 9 1.5 12 6c3-4.5 10-4 10 2.5C22 15 12 21 12 21Z',
 timer:'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4M12 9v4l3 1M18 7l2-2',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
 play:'M7 4v16l13-8Z', pause:'M8 5v14M16 5v14',
 restart:'M4 4v6h6M4 10a8.5 8.5 0 1 1 .5 6',
 flame:'M12 2C14 7 6 8 9 13c1-1 3-2 4-5 11 11-3 18-8 10C1 11 11 7 12 2Z',
 book:'M12 6c-2-2-6-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-8 0-10 2v15',
 recipes:'M3 13h18C19 22 5 22 3 13ZM2 13h20M5 12a7 7 0 0 1 14 0M10 3h4M12 3v2M9 21h6',
 cart:'M5 8h14l2 12H3L5 8ZM9 10V6a3 3 0 0 1 6 0v4M9 15l2 2 4-4',
 person:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21c0-10 16-10 16 0Z',
 shuffle:'M3 6h2c6 0 7 12 12 12h4m-3-3 3 3-3 3M3 18h2c2 0 3-1 4-3M14 8c1-1 2-2 3-2h4m-3-3 3 3-3 3',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2',
 bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4M12 17v-5l-2-2m2 2 2-2',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 link:'M14 3h7v7M21 3 11 13M9 5H4v15h15v-5',
 star:'M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7'
};
function icon(name, size=22, filled=false) {
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(filled?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
const logo = '<svg viewBox="0 0 58 54" width="44" height="41" aria-hidden="true"><g stroke="#412819" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"><path fill="#fff" d="M7 23Q6 14 14 13Q14 6 22 7Q29 0 36 7Q44 6 44 13Q52 14 51 23Z"/><path fill="#fc6530" d="M3 23H55Q53 41 38 45V49H20V45Q5 41 3 23Z"/><path fill="none" d="M19 30v2m20-2v2m-14 1q4 6 8 0"/><path stroke="#eda951" d="M23 13l-2 3m12-1 3 2"/></g></svg>';
const labels = {炒:'炒菜',煮:'煮菜',炖:'炖菜',蒸:'蒸菜',煎:'煎制',炸:'油炸',拌:'凉拌',烤:'烘烤',焖:'焖烧',卤:'卤味',冲调:'冲调',其他:'其他',全部:'全部'};
const orange='#ff8d4f', blue='#8fc6c3', yellow='#ffd16c', green='#9ec578';
function illustration(key) {
 const p=(d,c='none')=>'<path d="'+d+'" fill="'+c+'"/>';
 const steam=p('M22 22q-4-4 0-9M31 19q-4-5 1-10M40 21q-3-3 0-7');
 const pot=c=>p('M11 30h42l-3 19q-1 4-6 4H20q-5 0-6-4Z',c)+p('M12 33H6q-3 2 1 5l6 1m39-6h6q3 2-1 5l-6 1M20 38v6');
 const lid=c=>p('M10 30q2-10 22-10t22 10Z',c)+p('M27 20v-3q0-4 5-4t5 4v3','#805345');
 const pan=p('M5 31h40q-2 19-20 19T5 31Z','#585652')+p('M44 32 57 19q5 0 3 5L45 36Z','#bc7547');
 let art;
 switch(key){
 case '炒': art=pan+p('M12 30q6-12 14-6 5-8 13 5',yellow)+p('M27 15q4-10 12-5-3 8-12 5Z',green)+p('M10 15l6 4m-2-9 4 3m24 3 3-3');break;
 case '煮': art=pot(blue)+p('M13 30q0-9 9-6 7-8 13 0 9-7 15 6','#fff9e5')+steam;break;
 case '炖': art=pot(orange)+lid('#ffb878')+p('M11 21Q6 16 12 11M46 16q-3-3 1-7');break;
 case '蒸': art=p('M10 27h44v22q-21 9-44 0ZM10 27q22 8 44 0M10 38q22 7 44 0',yellow)+p('M9 26q18-17 46 0-21 9-46 0Z','#ffe0a0')+p('M27 19q4-7 10 0M19 32v6m22 7v5M17 17q-4-3 0-8m25 5q-4-3 0-8');break;
 case '煎': art=p('M36 30 55 11q7-2 5 5L42 35Z',orange)+p('M3 38a21 15 0 1 0 42 0 21 15 0 1 0-42 0Z','#575957')+p('M10 38q-1-9 9-8 8-7 13 1 11 2 5 10-2 5-12 4-11 5-15-7Z','white')+p('M20 37a5 5 0 1 1 10 0 5 5 0 1 1-10 0Z','#ffc031');break;
 case '炸': art=p('M30 34 50 15q-1-8 6-6 4 2 2 6 6 3 1 7-4 2-6-1L36 39Z','#fff4d7')+p('M17 53Q1 51 8 34q5-11 19-11l9-4q10 2 10 12-4 6-7 12-9 14-22 10Z','#f7a749')+p('M16 35l3-2m5 11 3-2m5-11 1-1M12 20l3-4m5 1 2-5');break;
 case '拌': art=p('M11 34Q4 21 18 21q-1-13 11-5 8-10 11 4 14-5 11 12Z',green)+p('M21 31a8 8 0 0 1 16 0',orange)+p('M35 29 52 8m-9 21L60 14')+p('M7 32h48Q52 52 31 52T7 32Z','#ffe2a2')+p('M15 38l4 5');break;
 case '烤': art=p('M7 15h50v36H7Z',orange)+p('M14 25h36v20H14Z','#fff4db')+p('M21 40q6-18 22 0Z',yellow)+p('M43 20h1m6 0h1');break;
 case '冲调': art=p('M13 27h32v21q-16 9-32 0ZM45 31q23-4 1 12',blue)+steam;break;
 case '全部': art=['M11 10h17v17H11Z','M36 10h17v17H36Z','M11 35h17v17H11Z','M36 35h17v17H36Z'].map((d,i)=>p(d,[orange,yellow,blue,'#fbede1'][i])).join('');break;
 default: art=pot(key==='卤'?'#c98450':yellow)+lid('#fba865');
 }
 return '<svg aria-hidden="true" viewBox="0 0 64 64" class="dish-icon"><g stroke="#462d20" stroke-width="2.65" stroke-linecap="round" stroke-linejoin="round">'+art+'</g></svg>';
}
