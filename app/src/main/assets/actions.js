'use strict';
// One instruction may contain a condition, an action and a result. Match the
// operative clause, keep character offsets, and never turn a prohibition into a demo.
const actionGroups=[
 ['temperature',/测量油温|测量水温|测到|测温|测量|测出|监测|保持油温|控制油温|测油温|测水温/],
 ['season',/调味(?!料|汁|品|粉|酱|包|液|水|用)/],
 ['crack',/打入|磕入|磕到|打进|磕开|打破|敲开/],
 ['chop',/改刀|对半切开|对半切|剁碎|剁开|剁成|剁为|切掉|切去|切开|切碎|切成|切丁|切段|切块|切片|切末|切丝|切半|切条|切花|切小块|切小丁|切沫|切为|切件|切断|切下|斜切|划刀|横切|剪开|剪成|剪去|划开|劈成|剖开|剁|切(?!勿|忌|记|好|的|过|换|除)/],
 ['clean',/刷干净|洗净|洗干净|清洗|清理|淘洗|淘米|冲洗|冲净|刷洗|刮洗|搓洗|洗去|洗掉|洗手|洗(?!衣)/],
 ['dry',/沥出|沥水|抖干|沥干|控干|滤干|沥净|滤出|过滤|挤干|沥去|沥油|控油|滤掉|滤去|滤过|漏掉/],
 ['skim',/撇去|撇掉|撇净|打去|撇出|撇除|撇清|撇/],
 ['prep',/擦干|吸干|擦去|擦掉|拭干|去皮|去核|削皮|刮皮|去蒂|手撕|去梗|去叶|去头|去根|去壳|去尾|捏开|去骨|拆骨|去籽|去瓤|拔掉|刮干净|拔去|掏出|抠掉|划上|扎孔|扎|摘掉|摘去|去筋|去掉|去除|去腥|去鳞|清除|挑掉|挑出|剥壳|剥皮|剥开|剥掉|剥去|削去|剔除|剔去|刮去|刮掉|刨皮|捡出|掰开|撕碎|撕成|撕开|剥|摘|削/],
 ['crush',/刮成|拍碎|拍扁|拍散|压碎|磨成|刨成|碾碎|捣碎|敲碎|砸碎|敲破|捣成|锤|捣|拍(?!照|蒜)/],
 ['squeeze',/挤出|挤压|榨取|挤汁|榨汁|压出|挤到/],
 ['add',/回锅|入锅|入油|加入|倒入|倒进|倒回|倒上|倒在|浇在|浇入|浇上|放入|放进|放回|下入|下锅|撒入|撒上|撒点|撒匀|撒在|滴入|滴上|倒进|放水|添入|淋入|淋上|淋在|注入|拌入|挤入|冲入|浸入|埋入|铺入|装入|夹入|舀入|续入|随后加入|补入|补水|加足|放(?=水|盐|油|调料|糖|冰|料酒)|投入|注水|加(?!热|工|压|快|减|到|大|强|速|以|高|起来|多|上面)|撒|倒(?!掉|出|去|扣|置|转|退)|淋|滴(?!落|干)|浇|下(?=[葱姜蒜料肉青红锅菜豆油鸡虾切米牛辣花大排入香蛋胡])|放(?!凉|冷|置|在|至|到|上|下|气|好|开|出|平|着|松|一旁|一边|一会|进|心|冰|回)/],
 ['whisk',/打散|打发|溶解|化开|搅打|搅匀|搅拌|拌匀|拌好|翻拌|搅至|混合|调匀|混匀|搅动|拌均匀|抓拌|抓匀|调配|调成|拌成|调制|搅和|调汁|抓(?!一)|混入|搅到|打匀|调和|搅|拌(?!饭|面|菜|机)/],
 ['marinate',/腌制|腌渍|腌入|腌(?!料|汁|水)/],
 ['soak',/浸泡|泡发|泡软|泡水|浸没|浸湿|泡入|浸透|泡(?!沫|打粉|面|椒|菜|茶包|泡|好|状)|浸(?!油)/],
 ['fry',/翻炒|翻匀|煸炒|炒香|炒至|翻动|炒匀|爆香|推着翻|轻推|轻压|划散|滑散|炒干|晃锅|炒出|炒熟|炒到|煸出|煸香|煸到|煸至|炒制|快炒|爆炒|翻到(?!另一面)|煸|炒(?!锅|勺|铲|菜|制的|好的|完|过的|熟的|肉片|饭)/],
 ['flip',/翻面|翻个面|翻一面|翻身|翻过来|翻另一面|翻至另一面|翻到另一面|翻转/],
 ['sear',/煎至|煎到|煎熟|煎制|煎香|煎(?!锅|饼|蛋器)/],
 ['deep',/复炸|油炸|炸至|炸到|炸制|炸熟|炸成|炸(?!锅|粉|油|物|串|好的|鸡块)/],
 ['boil',/煮沸|烧开|煮开|烧滚|烧至|收汁|收干|汆烫|烫熟|煮至|炖煮|焖煮|煮熟|熬煮|煮好|煮到|焯水|焯烫|煮(?!锅|蛋器|饭键)|炖(?!锅|盅)|焖(?!锅)|熬|焯|烧到|闷|卤(?=约|至)|烧(?=[ \d]|鸭肉|猪肉)|烫(?!手|伤|锅|口|的)|卤制|焖制|勾芡/],
 ['steam',/蒸制|蒸熟|蒸至|蒸煮|蒸(?!锅|笼|汽|气|鱼豉油|屉|盘|架|箱|发|格)/],
 ['warm',/点燃|开火|热锅|烧热|加热|烧油|温锅|复热|预热|点火|开大火|开小火|开中火|起锅烧油|烧干|热油(?![泼浇])/],
 ['heat',/转成|控制火候|转中小火|转中大火|转小火|转中火|转大火|转微火|调至|调到|调小|调大|改用|改小火|改大火|改中火|调整|调节|设置|改为/],
 ['stop',/关火|关闭|熄火|关掉|离火|停火/],
 ['lid',/盖上|盖紧|盖好|合上|盖住|盖盖|盖严|封盖|盖起|盖(?=保鲜膜|锅盖|盖子)/],
 ['open',/开盖|揭开|掀开|打开|揭盖|掀起|掀盖|开锅/],
 ['lift',/取出|捞出|捞起|盛出|盛到|盛进|盛入|夹出|捞走|捞干|夹起|取下|取走|盛起|拿出|舀出|捞(?!汁)|倒掉|倒去|倒出|倒净|舀到/],
 ['serve',/出锅|装盘|盛盘|摆盘|码盘|盛饭|盛放|装碗|装饰|点缀|上桌|成盘|起锅(?!烧)|装杯|摆上|摆好|摆放|装好|盛装/],
 ['place',/摆入|摊在|换到|铺上|铺入|铺好|铺平|放在|放到|铺在|置于|排在|摆在|摊开|平铺|码放|码在|铺满|放上|放置|夹到|转移|平放|倒扣|倒置|插入|插上|撒满|贴在|摆成|铺|摆|放平/],
 ['bake',/烘烤|烘焙|烤制|烤至|烤到|烤熟|烤(?!箱|盘|碗|架|纸|肠|炉|网|肉酱|鸡翅)|微波加热|微波(?!炉|纹)/],
 ['cold',/冷藏|冷冻|冰镇|解冻|冻住|制冷/],
 ['cool',/回温|静置|放凉|冷却|晾干|晾凉|晾至|晾到|冷水冲凉|冲凉|过凉|稍晾|降温|放冷|放至|静待|等待|放一旁|静放|放一边|晾/],
 ['roll',/擀开|擀成|擀平|擀薄|擀(?!面杖)/],
 ['dough',/按压面团|揉匀|揉成|揉至|揉面|揉搓|揉到|揉|搓成|搓圆|整形|压平|压扁|按扁|压实|团成|摔打|搓|叠压|发酵|松弛|醒发|醒面|和面|捏成|成团/],
 ['fold',/塞进|塞入|折叠|对折|包裹|包住|包入|包好|包起|包上|包紧|卷起|裹住|裹粉|裹满|折起|卷成|卷好|收口|密封|封口|包一下|裹上|裹匀|包(?!装|菜|子|含|粉|浆|间|馅|干)/],
 ['spread',/涂抹|涂满|抹匀|刷上|涂上|抹上|涂匀|涂在|刷一层|涂|刷(?!子|洗)|抹/],
 ['blend',/搅碎|打成泥|打碎|打成浆|榨成|绞碎|打成|搅成|磨碎|研磨|打浆|启动|运行/],
 ['shake',/摇晃|摇匀|摇动|摇一摇|晃动|摇杯|晃匀|雪克|摇摆/],
 ['weigh',/量出|称量|称取|称重|量取|称(?!为)|分成|分为|分出|分割|分好/],
 ['inspect',/查看|确认|检查|观察|判断|注意|留意|确保|查看|检验|测试|保证|核对|确定|试吃|尝尝|尝一下|尝味|品尝|尝(?!试)|辨别/],
 ['ready',/准备好|准备|处理好|处理|选用|选取|选择|备好|另取|取用|取(?!出|下|走|消|决)|拿(?!出)|分开|分离|备用|搭配|配好|提前备|备齐|解袋|拆开|分装/],
 ['finish',/享用|食用|开吃|饮用(?!水)|开动|完成|吃完|大功告成|开饭(?!团)|趁热吃|即可吃|即可喝|再喝/]
];
const verbs=new RegExp(actionGroups.map(([,pattern])=>'('+pattern.source+')').join('|'),'g');
const staples='乳化液 全蛋 肉饼 草蔻 小豆蔻 原汁 调味料 三花酒 白菜帮子 白菜嫩叶 碗汁 萝卜 白芝麻 熟白芝麻 香干 芹菜 南瓜泥 桂皮 香叶 小米椒 熟松仁 面汤 蛋奶液 鸡蛋液 面条 面饼 盐巴 水果 油麦菜 烧烤料 姜末 鸡腿 葱末 蒜花 大豆油 卤油 浓汤 热汤 鸡汤 鱼汤 高汤 酱汤 汤汁 清汤 炸油 大豆油 菜油 猪油 熟猪油 开水 温水 冰水 饮用水 白开水 温开水 温热水 鸡块 鸡腿肉 酱料 配菜 牛肉 肉块 蛋壳 冰块 碎冰 柠檬汁 可乐 伏特加 蚝油 液体 黄酒 调味汁 面包片 面饼 姜油 猪肉 料包 酱包 猪肉片 碎肉 葱姜 葱姜蒜 酵母 小苏打 盐巴 胡椒 花椒粉 小米辣 生姜 姜块 土豆块 青蒜段 蒜头 干辣椒 豆瓣酱 红辣椒粉 鸡油 豉油 凉开水 冷开水 水淀粉 干淀粉 生粉 糖醋汁 料酒汁 糖水 糖浆 盐水 油豆腐 油麦菜 水饺 水果 面糊 花生米 水煮蛋 酸奶 葱姜水 黑木耳 鸡蛋液 蛋液 蛋黄 蛋白 蛋清 鸡蛋 蛋块 西红柿 番茄 硬蒂 水淀粉 葱花 葱白 葱段 小葱 洋葱 姜末 姜片 姜丝 姜 葱 蒜末 蒜泥 大蒜 蒜瓣 蒜 鸡翅 鸡腿 鸡胸肉 鸡肉 肉末 肉片 肉丝 肉馅 五花肉 土豆丝 土豆 胡萝卜 青椒 辣椒 青菜 鱼片 鱼肉 虾仁 虾 排骨 豆腐 米饭 大米 面粉 面条 面团 料汁 清水 沸水 热水 冷水 凉水 高汤 食用盐 细盐 食盐 盐 冰糖 白砂糖 白糖 红糖 糖 陈醋 米醋 香醋 白醋 醋 生抽 老抽 酱油 蚝油 料酒 食用油 植物油 花生油 香油 芝麻油 菜籽油 辣椒油 黄油 花椒油 奶油 牛奶 水 油 胡椒粉 白胡椒粉 黑胡椒粉 鸡精 味精 淀粉 花椒 八角 辣椒粉 香菜 酱汁 调料 锅盖 浮沫'.split(' ');
const ingredientTerms=new WeakMap();
function termsFor(d){
 if(!ingredientTerms.has(d)){
   const named=(d.ingredients||[]).map(x=>x.split('·').pop().trim()
    .replace(/^(?:适量|少量|新鲜|预制|熟制|一把|一根|一克|[\d.]+\s*(?:克|毫升|个|斤|勺))\s*/,'')
    .split(/[\s\d.、，。：:（(／/约或]/)[0]).filter(t=>/^[一-龥]{2,10}$/.test(t));
   const terms=[...new Set(staples.concat(named))].sort((a,b)=>b.length-a.length);
   ingredientTerms.set(d,new RegExp(terms.join('|'),'g'));
 }
 return ingredientTerms.get(d);
}

// Match the actual verb before looking up ingredients. Ignore past participles,
// tool names, product names and completed actions in conditional clauses.
function operation(text){
 verbs.lastIndex=0;
 let m;
 const blocked=/(?:不要|别再|切勿|不能|无需|不用|不必|不宜|请勿|避免|切忌|防止|不需要|不建议|禁止|不可|没有|不再|勿|未|不)(?:再|直接|立即|继续|提前|把.+|将.+)?$/;
 while((m=verbs.exec(text))){
   const word=m[0],at=m.index,end=at+word.length;
   const before=text.slice(0,at).split(/[，。；,：:！]/).pop(),left=before.trim();
   const right=text.slice(end).split(/[，。；,：:！]/)[0].trim();
   const group=actionGroups[m.findIndex((x,i)=>i>0&&x!==undefined)-1][0];
   if(blocked.test(left)||/不要|不可|不用|不必|不宜|切勿|不能|无需|不需要|切忌|禁用|不应|请勿/.test(left)||/防止|避免|上一步|此前|已经|是否|如果没有/.test(left))continue;
   if(/^(?:好的|完成后|过的|后的?|完毕|过了|熟的|的|至熟的|完的|过后|之前|之后|期间|过程中|前[，。]|时$)/.test(right))continue;
   if(/^(?:过|完)$/.test(right)||/^(?:好|均匀|熟|干净|开|热|散|透|软|冷却|入味|成型|[丝丁块片段])后/.test(right))continue;
   if(word==='切'&&/^(口|面|割|记|忌)/.test(right))continue;
   if(word==='滴'&&/水$/.test(left))continue;
   if(group==='marinate'&&/^完|^过(?!夜)|^后|^用/.test(right))continue;
   if(word==='下'&&/(?:之|剩|留|最|向|面|余|在|少|多|上|手|一|分|放)$/.test(left))continue;
   if(word==='加'&&/伏特$/.test(left))continue;
   if(word==='加'&&/^(?:工|热|多|强|压|厚|入的|入后)/.test(right))continue;
   if(word==='食用'&&/^(?:油|盐|碱|前|冰|色素|水|级)/.test(right))continue;
   if(word==='煮'&&/水$/.test(left)&&/^蛋|^肉/.test(right))continue;
   if(/^(?:雪克|搅拌|打发|烤|油炸|拌|泡|剥|调味|炒|搅|取|刷|腌制|拍|切|刮|绞|洗|热油|包|煮|混合)$/.test(word)
       &&/^(?:杯|壶|机|盆|棒|器|物|料|锅|布|架|包|放|纸|状态|装|袋|网|铲|食物|面包|气阀|时|用|中|要|前|了)/.test(right))continue;
   if(group==='ready'&&/^(?:的|来|完|过|阶段|时|前|部分|量|后)/.test(right))continue;
   if(word==='备用'&&at>0)continue;
   if(word==='蒸'&&/^鱼盘|^鱼豉油|^蛋器/.test(right))continue;
   if(/^(?:切成|切|剁成|炒|切丝|切丁|腌制|混合|腌|煮|加热|冷冻|预热|切块|蒸|洗净|解冻|煮好|打散|冷藏|凉拌|处理|搅拌|清洗|准备|泡发|拌匀)$/.test(word)&&
       /^(?:.{0,5}(?:好的|后的|过的)|[小细]?块的|[小细]?[段丝丁片]的|好[放取再切]|时|前)/.test(right))continue;
   if(/^准备好|^取出|^煮好|^切好/.test(word)&&/^的/.test(right))continue;
   return {verb:{at,word},group,before,right:text.slice(end).split(/[，。；,：:！]/)[0]};
 }
 return null;
}
const liquids=/鲜奶油|奶油$|(?:鸡|骨|热|原|肉|面|高|清|老鸭)汤$|液体|葱姜花椒水|蚝油|酱油|豉油|麻油|辣油|红油|葱油|鸡油|香油|豆油|原油|调和油|食用油|植物油|菜油|炸油|芝麻油|橄榄油|椒油|花生油|菜籽油|姜油|卤油|糖浆|糖水|盐水|高汤|骨汤|清汤|肉汤|肉汁|汤汁|料汁|酱汁|果汁|汁$|茶水|水淀粉|咖啡液|蛋液|果蜜|酒$|酒精|伏特加|米醋|白醋|陈醋|陈酿|香醋|生抽|老抽|可乐|雪碧|炼乳|牛奶|椰奶|鲜奶|椰汁|^奶$|^汤$|^油$|^醋$|^水$|(?:开|清|温|冷|沸|热|纯净|矿泉|凉|饮用|姜|面|冰|苏打)水$/;
function sceneFor(d,op,item,context,text){
 let {group,before,right}=op;
 const word=op.verb.word, local=context.replace(/\s/g,'');
 const appliance=/烤箱|空气炸锅|烤肠机|面包机|电烤|烤盘|微波炉|烤炉/.test(local);
 if(group==='add'&&/撒/.test(word)&&!/盐|粉|白糖|胡椒|鸡精|味精/.test(local))return 'sprinkle';
 if(group==='shake'&&!/杯|饮料|瓶/.test(text)&&d.method!=='冲调')return 'fry';
 if(group==='whisk'&&/拌入|拌匀|拌好|拌均匀|抓|翻拌/.test(word))return 'mix';
 if(group==='ready'&&/包装|预制|成品|调理|复热/.test(local))return 'package';
 if(group==='lid'&&/盒盖|瓶盖/.test(local))return 'package';
 if(group==='open'&&/外壳|蚝壳/.test(local))return 'prep';
 if(group==='lift'&&/取|拿/.test(word)&&/纸|冰箱|烤箱|冰块|浅盒|茶包|容器|模具|保鲜膜/.test(local))return 'ready';
 if(group==='lift'&&/倒掉|倒去|倒净|沥去|滤掉|滤出/.test(word))return 'dry';
 if(group==='lift'&&/浮沫|血沫/.test(local))return 'skim';
 if(group==='add'||group==='crack'){
   if(/^(?:打|磕|敲)/.test(word)&&/鸡蛋|蛋壳|鸭蛋|鹌鹑蛋|打入.*蛋|磕/.test(local)&&!/蛋液|蛋黄|蛋白|蛋清/.test(local))return 'crack';
   if(appliance&&!/油|水/.test(item))return 'bake';
   if(/放[进入].*(?:冰箱|冷藏室|冷冻室)/.test(local))return 'cold';
   if(/加入.*搅拌机|放入.*料理机|放入.*破壁机/.test(local))return 'blend';
   if(/(?:冷|清|温|沸|凉)?水下锅|入沸水|开水焯/.test(local))return 'boil';
   if(/^(?:滴|挤)/.test(word)&&!/汁|果/.test(item))return 'drop';
   if(/^(?:食用盐|细盐|细粒盐|食盐|盐|白糖|白砂糖|白沙糖|绵白糖|糖|味精|鸡精|胡椒粉|黑胡椒粉|白胡椒粉|辣椒粉|红辣椒粉|椒盐|五香粉|孜然粉|香菜粉|糖粉|花椒粉|咖喱粉|十三香|砂糖|粗盐|海盐|小苏打)$/.test(item)&&!/糖浆|盐水|糖水|糖醋|融化|糖色|冰糖/.test(local))return 'season';
   if(/^撒|点缀|葱花|葱末|蒜花|香菜末|芝麻(?!油|酱)/.test(local)&&!liquids.test(item))return 'sprinkle';
   if(/^浇|^淋|补水|放水|加足|注水|冲入|注入/.test(word)||liquids.test(item)||/^[^、和与]{0,12}毫升/.test(right)&&!/粉|捞|沥/.test(item)||
      /^(?:倒|浇|淋|冲入)/.test(word)&&!item||/^[^，]*?(?:开水|高汤|蛋液|面糊|油|调味汁|汤汁|糖浆|生抽|凉水|清水|醋|牛奶|料酒|红酒|啤酒)[。！]?$/.test(local)&&!item)return 'pour';
   if(/冰块|加冰|碎冰/.test(local))return 'ice';
   if(/^铺|摆|平放|铺|码放/.test(word))return 'place';
   return 'add';
 }
 if(group==='fry'&&/杯|柠檬|捣棒/.test(local))return 'crush';
 if(group==='chop'&&/切换/.test(local))return 'heat';
 if(group==='clean'&&/擦干|清理|血污/.test(local))return 'prep';
 if(group==='clean'&&/菜|葱|西红柿|番茄|椒|黄瓜|茄|萝卜|土豆|水果|苹果|柠檬|姜|蒜|瓜|芹|豆角|香菇/.test(local)&&!/锅|肉|鸡|蛋|虾|鱼|刀|砧板/.test(local))return 'rinse';
 if(group==='whisk'&&/锅铲|锅底|炒锅|翻炒|中火|大火|炒匀/.test(local))return 'fry';
 if(group==='whisk'&&/机|破壁|调理机/.test(local))return 'blend';
 if(group==='boil'&&/电饭|微波|烤箱/.test(local))return 'bake';
 if(group==='heat'&&/电饭|电压|压力锅|烤箱|微波炉|空气炸锅/.test(text))return 'bake';
 if(group==='warm'&&appliance)return 'bake';
 if(group==='warm'&&/汤|水|沸|翻滚|煮/.test(local))return 'boil';
 if(group==='warm'&&/蒸汽|蒸架|蒸笼/.test(local))return 'steam';
 if(group==='lid'&&/膜|布|锡纸|湿巾|纸/.test(local))return 'fold';
 if(group==='lid'&&/瓶|杯|罐|保鲜盒|袋|盒子/.test(local))return 'package';
 if(group==='open'&&/包装|袋|瓶|盖子|盒/.test(local)&&!/锅/.test(local))return 'package';
 if(group==='place'&&appliance)return 'bake';
 if(group==='place'&&/冰箱|冷藏|冷冻/.test(local))return 'cold';
 if(group==='place'&&/锅中|锅内|碗中|杯中|盆中|杯底/.test(local))return 'add';
 if(group==='ready'&&/洗净|切丁|切块|切片|切丝|切成/.test(right)&&!/(?:好|过|的)/.test(right))return /洗净/.test(right)?'clean':'chop';
 if(group==='ready'&&/用量|称|等份|称量/.test(local))return 'weigh';
 if(group==='lift'&&/盛|装盘|碗中|舀出/.test(word+right))return 'serve';
 if(group==='serve'&&/点缀|装饰|葱花|撒/.test(local))return 'sprinkle';
 if(group==='cold'&&/腌制/.test(local))return 'marinate';
 if(group==='inspect'&&/温度计|油温计/.test(local))return 'temperature';
 if(group==='finish'&&(/饮用|茶|牛奶|饮料/.test(text)||d.method==='冲调'))return 'drink';
 return group;
}
// A compound step can start with adding water and finish with soaking for
// an hour. When a duration is explicit, illustrate the action being timed.
function timedOperation(text){
 const time=/(?:\d+(?:\.\d+)?|[零一二三四五六七八九十两半]+)(?:\s*[~～\-–至到]\s*[\d.]+)?\s*(?:分钟|秒|小时|分鍾|分鐘)/.exec(text);
 if(!time)return null;
 const before=text.slice(0,time.index);
 const match=/(腌制|腌渍|腌|浸泡|泡发|泡|翻炒|快炒|爆炒|煸炒|炒|煎炸|炸制|复炸|炸|煎制|煎|翻面|焖煮|炖煮|熬煮|煮制|清蒸|蒸制|蒸|煮|焖|闷|炖|熬|焯水|焯烫|汆烫|焯|收汁|烤制|烘烤|烤|冷藏|冷冻|静置|醒发|揉面|搓揉|发酵|搅打|搅拌|打发|冲凉|微沸|加热)(?:均匀|片刻)?[（(，,\s]*(?:至少|约为|大约|约|再|共|时间为|时间|持续|差不多)?\s*$/.exec(before);
 if(!match)return null;
 const left=before.slice(0,match.index).split(/[，。；,：:！]/).pop();
 if(/不要|无需|禁止|不必|不能|切勿|已经|之后|不宜|避免|请勿/.test(left))return null;
 const word=match[1],at=match.index;
 const group=/腌/.test(word)?'marinate':/泡/.test(word)?'soak':/蒸/.test(word)?'steam':/炒/.test(word)?'fry':
   /炸/.test(word)?'deep':/煎/.test(word)?'sear':/翻面/.test(word)?'flip':/烤/.test(word)?'bake':
   /冷藏|冷冻/.test(word)?'cold':/冲凉|静置/.test(word)?'cool':/醒发|发酵|揉/.test(word)?'dough':
   /打|搅/.test(word)?'whisk':/加热/.test(word)?'warm':'boil';
 return {verb:{word,at},group,before:left,right:text.slice(at+word.length).split(/[，。；,：:！]/)[0]};
}
function analyzeStep(d,text,step={}){
 const caution=step.cue==='inspect'&&/不要|不可|切勿|不需要|不用|不必|不能|避免|请勿/.exec(text);
 if(caution)return {scene:'inspect',context:text,item:'',verb:{at:caution.index,word:caution[0]}};
 const op=(step.seconds&&!step.cue&&timedOperation(text))||operation(text);
 if(!op){
   const re=termsFor(d);re.lastIndex=0;
   const hit=re.exec(text);
   const verb=step.focus?{at:text.indexOf(step.focus),word:step.focus}:undefined;
   const target=hit&&(!verb||hit.index>=verb.at+verb.word.length||hit.index+hit[0].length<=verb.at)&&!/油温|油面|水温|水分/.test(text.slice(hit.index,hit.index+2))?{at:hit.index,word:hit[0]}:undefined;
   return {scene:step.cue||'',context:text,item:target?target.word:'',target,verb,cup:d.method==='冲调'};
 }
 const {verb,before,right,group}=op;
 const start=verb.at,end=start+verb.word.length;
 const re=termsFor(d);
 function noun(s,offset,last){
   re.lastIndex=0;
   let found,hit;
   while((hit=re.exec(s))){
     if(hit[0].length===1&&/水分|水温|水面|水槽|水龙头|油温|油面|油锅|油烟|油炸|油脂|盐度|糖色|水量|水蒸气|水珠|水汽|水滴|水开|水浴|油量/.test(s.slice(hit.index,hit.index+3)))continue;
     found={at:offset+hit.index,word:hit[0]};
     if(!last)break;
   }
   return found;
 }
 const left=noun(before,start-before.length,true),next=noun(right,end,false);
 const move=/^(?:将|把|给|再将|再把)/.test(before.trim())&&!/锅|杯|碗|盘|盆/.test(before);
 const target=((group==="clean"&&left&&!/水$/.test(left.word))||move||/^(?:chop|prep|skim|dry|crush|flip|roll)$/.test(group))?left||next:next||left;
 const item=target?target.word:'';
 const context=before+verb.word+right;
 const scene=step.cue||sceneFor(d,op,item,context,text);
 const cup=/杯|饮料|玻璃壶/.test(context)||d.method==='冲调'&&!/锅|碗|盆|壶/.test(context);
 const pan=!cup&&!/碗|盆|瓶|罐|盒|盘/.test(context)&&(/锅|倒入.*蛋液/.test(context)||(/炒|煎|炸/.test(d.method)&&!/蛋液里|打入|蛋液中|滴入|腌/.test(context)&&(/油$/.test(item)||scene==='add')));
 return {verb,target,item,scene,context,cup,pan};
}
function highlight(text,action){
 let pos=0,html='';
 const spans=[action.verb,action.target].filter(Boolean).sort((a,b)=>a.at-b.at);
 for(const part of spans){
   if(part.at<pos)continue;
   html+=safe(text.slice(pos,part.at))+'<strong class="'+(part===action.verb?'verb':part.word.length>6?'object wrap':'object')+'">'+safe(part.word)+'</strong>';
   pos=part.at+part.word.length;
 }
 return html+safe(text.slice(pos));
}
// Original vector scenes. The copy is authoritative; no animated timing or doses.
let artSerial=0;
function illustrate(action,timed=false){
 const {scene,item,context}=action;
 if(!scene)return '';
 const id='ffart'+(++artSerial);
 const paint=n=>'url(#'+id+n+')';
 const gradient=(name,colors,vertical=false)=>`<linearGradient id="${id+name}" x2="${vertical?0:1}" y2="${vertical?1:0}">${colors.split(' ').map((c,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
 const steel=paint('metal'),wood=paint('wood'),cream=paint('cream'),wall=paint('wall'),pan=paint('pan');
 const defs=gradient('metal','7c8583 e9eeec fffffa bdc7c4 899593')+
  gradient('wood','ffdc99 d8944d 9e552e',true)+gradient('cream','ba9c7f f6e7c9 fffefa fcf1d9 d6b596')+
  gradient('wall','922e19 ed5728 ff9150 f87636 ac351c')+gradient('pan','63656a 313437 171c21',true)+
  gradient('leaf','accd49 50872a 28591e',true)+gradient('board','ffe3a4 eba457',true)+gradient('juice','ffe880 ffba28 e4930d',true);
 const drops=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const steam=`<g fill="none" stroke="#bf9c82" stroke-linecap="round" stroke-width="4">${drops(3,i=>`<path class="vapor" style="animation-delay:-${i*.64}s" d="M${122+i*28} 65 q10 -11 1 -21 t1 -20"/>`)}</g>`;
 const bowl=`<ellipse cx="150" cy="146" rx="38" ry="7" fill="#ba9774"/><path d="M69 97 Q77 145 138 148 H162 Q223 145 231 97Z" fill="${cream}" stroke="#bd9872" stroke-width="1.2"/><ellipse cx="150" cy="97" rx="81" ry="19" fill="#f4d9b8" stroke="#fffaf0" stroke-width="5"/><path d="M74 107Q150 137 226 107" stroke="#cc6232" fill="none" stroke-width="3"/>`;
 const liquid=/蛋/.test(item)?'#ffbb22':/醋|抽|酱油|料汁|酱汁/.test(item)?'#844325':/番茄|酱料|红石榴/.test(item)?'#d74531':/汤|油|果蜜|糖浆|啤酒|柠檬|橙汁/.test(item)?'#edaa22':/奶|淀粉/.test(item)?'#fffaf2':'#84c9da';
   const skillet=`<g transform="rotate(-14 213 107)"><rect x="203" y="101" width="88" height="12" rx="6" fill="${steel}"/><rect x="232" y="98" width="65" height="18" rx="9" fill="${wood}"/></g><path d="M48 97Q54 148 150 148T252 97" fill="${pan}"/><ellipse cx="150" cy="97" rx="101" ry="23" fill="#323237" stroke="#919791" stroke-width="4"/><path d="M74 121Q89 133 128 136" stroke="#676968" stroke-width="3" fill="none" stroke-linecap="round"/>`;
 const cup=`<path d="M98 52L107 141Q150 153 193 141L202 52Z" fill="#d4edf0" stroke="#75afbd" stroke-width="3"/><path d="M104 83L112 138Q150 146 188 138L196 83Z" fill="${liquid}" opacity=".85"/><ellipse cx="150" cy="83" rx="46" ry="8" fill="${liquid}"/><ellipse cx="150" cy="52" rx="52" ry="10" fill="#eefbfb" stroke="#9abdc4" stroke-width="3"/><path d="M113 58L119 128" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`;
 let art='';
 if(scene==='whisk'||scene==='pour'||scene==='season'){
   const pool=scene==='pour'?liquid:/蛋/.test(context)?'#ffc242':scene==='season'?'#dfa050':'#e2b075';

   art=(action.pan?skillet:bowl)+`<ellipse cx="150" cy="101" rx="71" ry="12.5" fill="${pool}"/><path d="M94 102q22 9 52 7m12 0 10 -1" stroke="#fff4c3" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
   if(action.cup&&scene==='pour')art=cup;
   if(scene==='whisk'){
     art+=`<g class="mix"><g transform="rotate(29 155 90)"><rect x="148" y="3" rx="7" width="14" height="61" fill="${wood}" stroke="#96502c"/><rect x="148" y="54" width="14" height="10" rx="3" fill="${steel}"/><g fill="none" stroke="#756353" stroke-width="2.7"><path d="M155 64C127 102 136 108 155 108S183 102 155 64Z"/><path d="M155 64C144 96 141 108 155 108S166 96 155 64Z"/></g></g></g><path d="M96 102Q150 122 204 102Q150 109 96 102" fill="${pool}"/><path class="ripple" d="M102 98 q47 -12 89 1q23 7 -28 9" stroke="#fff6df" fill="none" stroke-width="2.5" stroke-linecap="round"/>`;
   }else if(scene==='pour'){
     art+=`<g class="stream"><path d="M135 46Q157 51 157 101" fill="none" stroke="${liquid}" stroke-width="9" stroke-linecap="round"/><path d="M141 51 Q155 57 155 96" stroke="#fffdf0" stroke-width="2" opacity=".6" fill="none"/></g><g class="tilt"><g transform="rotate(28 139 49)"><path d="M49 42Q61 79 95 79T141 42Z" fill="${wall}" stroke="#b74e29"/><ellipse cx="95" cy="42" rx="46" ry="12" fill="${liquid}" stroke="#fff1df" stroke-width="4"/><path d="M59 57Q89 71 131 56" fill="none" stroke="#ffc084" stroke-width="2"/></g></g><ellipse class="ripple" cx="157" cy="101" rx="23" ry="5" fill="none" stroke="#fff9cc" stroke-width="2"/>`;
     if(action.cup)art=art.replace('157 101','157 83').replace('155 96','155 82').replace('cy="101"','cy="83"');
   }else{
     const spice=/辣椒/.test(item)?'#c94e27':/胡椒/.test(item)?'#856444':'#fffef7';
     art+=`<g class="shake"><g transform="rotate(-29 151 55)"><rect x="133" y="5" width="37" height="56" rx="10" fill="${cream}" stroke="#ae896c" stroke-width="1.5"/><rect x="136" y="20" width="31" height="19" rx="4" fill="${wall}"/><path d="M147 31l4 -6 5 6 -5 4Z" fill="#fff5dc"/><rect x="132" y="51" width="39" height="13" rx="5" fill="${steel}" stroke="#7d8586"/><ellipse cx="151" cy="63" rx="17" ry="4" fill="#929b99"/><path d="M143 63h1m7 0h1m7 0h1" stroke="#464441" stroke-width="3" stroke-linecap="round"/></g></g>${drops(13,i=>`<circle class="grain" cx="${130+i*3.6}" cy="78" r="${1.8+i%3*.32}" fill="${spice}" stroke="#c69960" stroke-width=".85" style="animation-delay:-${i*.13}s"/>`)}`;
   }
 }else if(scene==='chop'){
   const tomato=/西红柿|番茄/.test(context);
   const green=/葱|黄瓜|芹菜|椒|菜/.test(context);
   const color=tomato?'#d84227':green?paint('leaf'):/土豆|姜|蒜/.test(context)?'#e9b951':/鱼|肉|鸡|虾|牛/.test(context)?'#bf725b':'#e86327';
   const center=tomato?'#ff9172':green?'#cae889':/鱼|肉|鸡|虾|牛/.test(context)?'#fcd6bc':'#ffbf62';
   art=`<rect x="42" y="115" width="211" height="33" rx="14" fill="${wood}"/><rect x="42" y="109" width="211" height="28" rx="14" fill="${paint('board')}" stroke="#d29752"/><path d="M64 129h51m14 0h87" stroke="#e09d56" stroke-width="2" stroke-linecap="round"/><rect x="68" y="88" width="81" height="34" rx="17" fill="${color}"/><ellipse cx="145" cy="105" rx="10" ry="17" fill="${center}" stroke="${color}" stroke-width="3"/>${drops(4,i=>`<g class="${i===0?'slice':''}"><ellipse cx="${161+i*17}" cy="${107+3*(i%2)}" rx="9" ry="15" fill="${center}" stroke="${color}" stroke-width="4" transform="rotate(${i*16} ${161+i*17} 108)"/></g>`)}<g class="blade"><path d="M86 30H191Q198 30 198 36V78Q138 88 86 78Z" fill="${steel}" stroke="#768280" stroke-width="1.4"/><path d="M88 75Q135 84 196 75" fill="none" stroke="white" stroke-width="4"/><circle cx="185" cy="41" r="4" fill="#f7efe0"/><rect x="17" y="29" width="75" height="16" rx="7" fill="${wood}" stroke="#935436"/><rect x="78" y="28" width="14" height="18" rx="3" fill="${steel}"/><circle cx="34" cy="37" r="3" fill="${steel}"/></g>`;
 }else if(scene==='fry'){
   const egg=/蛋/.test(context);
   art=steam+`<g class="wok"><g transform="rotate(-14 202 106)"><rect x="199" y="95" width="87" height="13" rx="6" fill="${steel}"/><rect x="221" y="92" width="73" height="19" rx="9" fill="${wood}" stroke="#8f512d"/></g><path d="M40 91Q54 150 131 150T222 91" fill="${pan}"/><ellipse cx="131" cy="91" rx="91" ry="21" fill="#323237" stroke="#8b908f" stroke-width="4"/><path d="M62 115Q87 138 121 136" stroke="#747778" stroke-width="3" fill="none" stroke-linecap="round"/>${drops(17,i=>`<rect x="${64+(i*23)%125}" y="${81+(i*7)%17}" rx="6" width="15" height="11" fill="${(egg?['#f18b12','#ffd054','#ffdc65']:['#79aa34','#ee6632','#ffc044','#b5c84d'])[i%(egg?3:4)]}" class="toss" style="animation-delay:-${i%5*.11}s"/>`)}<path d="M50 102Q131 128 212 102Q131 136 50 102" fill="#8c9090"/></g>`;
 }else if(scene==='rinse'){
   art=`<path d="M69 115V42Q69 21 90 21H137Q153 21 153 38" fill="none" stroke="#9da4a3" stroke-width="19"/><path d="M69 115V42Q69 21 90 21H137Q153 21 153 38" fill="none" stroke="#e7eeeb" stroke-width="12"/><rect x="139" y="33" width="28" height="14" rx="4" fill="${steel}"/>${drops(5,i=>`<path d="M${143+i*5} 50v56" class="running" stroke="#75b7cf" fill="none" stroke-linecap="round" stroke-width="3" style="animation-delay:-${i*.2}s"/>`)}${bowl}<g class="bob">${drops(5,i=>`<ellipse cx="${106+i*23}" cy="94" rx="22" ry="${10+i%3*4}" fill="${paint('leaf')}" transform="rotate(${30-i*15} ${106+23*i} 94)"/>`)}</g>`;
 }else if(scene==='boil'||scene==='lid'||scene==='open'){
   art=steam+`<path d="M70 95H42Q30 95 30 84T46 73H72M230 95h28q12 0 12 -11t-16 -11h-24" stroke="#47413e" stroke-width="10" fill="none"/><path d="M64 70H236L230 126Q228 148 150 148T70 126Z" fill="${wall}" stroke="#b34521" stroke-width="2"/><path d="M76 119Q78 136 113 137" stroke="#ffae76" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="150" cy="70" rx="86" ry="20" fill="#975539" stroke="${steel}" stroke-width="5"/><ellipse cx="150" cy="75" rx="75" ry="13" fill="#eab054"/>${drops(9,i=>`<circle class="bubble" cx="${93+i*14}" cy="${78-i%3*3}" r="${3+i%4}" fill="#ffefb4" stroke="white" style="animation-delay:-${i*.22}s"/>`)}`;
   if(scene!=='boil')art+=`<g class="${scene}"><path d="M62 65C87 24 213 24 238 65Q150 99 62 65" fill="${wall}" stroke="#a44426"/><rect x="137" y="22" width="26" height="17" rx="8" fill="${pan}"/><path d="M62 65Q150 99 238 65" stroke="${steel}" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;
 }else{
   art=drawKitchen(action,{paint,steel,wood,cream,wall,pan,bowl,skillet,steam,drops,cup,liquid});
 }
 return `<div class="motion motion-${scene}${timed?' compact':''}" aria-hidden="true"><svg viewBox="0 0 300 174" width="300" height="174" focusable="false"><defs>${defs}</defs><ellipse cx="150" cy="151" rx="100" ry="9" fill="#a45621" opacity=".09"/><ellipse cx="150" cy="149" rx="70" ry="5" fill="#8d4826" opacity=".12"/>${art}</svg></div>`;
}
