import { CanonEntry } from '../types';

export const CANON_POOL: CanonEntry[] = [
  // 哲学
  { id: 'c01', title: '存在与时间', originalTitle: 'Sein und Zeit', author: '马丁·海德格尔', publishYear: '1927', discipline: '哲学', tagline: '以“此在”的生存论分析重提被遗忘的存在之问' },
  { id: 'c02', title: '纯粹理性批判', originalTitle: 'Kritik der reinen Vernunft', author: '伊曼努尔·康德', publishYear: '1781', discipline: '哲学', tagline: '以哥白尼式革命划定人类知性与理性的合法边界' },
  { id: 'c03', title: '精神现象学', originalTitle: 'Phänomenologie des Geistes', author: 'G. W. F. 黑格尔', publishYear: '1807', discipline: '哲学', tagline: '追踪意识从感性确定性迈向绝对知识的辩证历程' },
  { id: 'c04', title: '哲学研究', originalTitle: 'Philosophische Untersuchungen', author: '路德维希·维特根斯坦', publishYear: '1953', discipline: '哲学', tagline: '以语言游戏与家族相似解构传统本质主义意义观' },
  { id: 'c05', title: '道德的谱系', originalTitle: 'Zur Genealogie der Moral', author: '弗里德里希·尼采', publishYear: '1887', discipline: '哲学', tagline: '借历史谱系学揭露善恶价值背后的权力意志与怨恨机制' },
  { id: 'c06', title: '知觉现象学', originalTitle: 'Phénoménologie de la perception', author: '莫里斯·梅洛-庞蒂', publishYear: '1945', discipline: '哲学', tagline: '以“身体主体”超越身心二元论，重返前反思的生活世界' },
  { id: 'c07', title: '真理与方法', originalTitle: 'Wahrheit und Methode', author: '汉斯-格奥尔格·伽达默尔', publishYear: '1960', discipline: '哲学', tagline: '确立视域融合与效果历史意识的现代哲学诠释学基石' },
  { id: 'c08', title: '论文字学', originalTitle: 'De la grammatologie', author: '雅克·德里达', publishYear: '1967', discipline: '哲学', tagline: '以“延异”与“踪迹”解构西方哲学根深蒂固的语音中心主义' },
  { id: 'c09', title: '庄子集释', originalTitle: 'Zhuangzi', author: '庄周（郭庆藩辑）', publishYear: '先秦', discipline: '哲学', tagline: '以齐物逍遥消解是非执念，开启中国古典自然哲学高峰' },
  { id: 'c10', title: '传习录', originalTitle: 'Instructions for Practical Living', author: '王守仁', publishYear: '1518', discipline: '哲学', tagline: '以“心即理”“知行合一”“致良知”重塑宋明理学主体性' },

  // 社会学
  { id: 'c11', title: '区隔：判断力的社会批判', originalTitle: 'La Distinction', author: '皮埃尔·布尔迪厄', publishYear: '1979', discipline: '社会学', tagline: '揭示审美趣味与文化消费如何隐秘地再生产阶级支配' },
  { id: 'c12', title: '新教伦理与资本主义精神', originalTitle: 'Die protestantische Ethik und der Geist des Kapitalismus', author: '马克斯·韦伯', publishYear: '1905', discipline: '社会学', tagline: '剖析入世禁欲伦理与理性化资本主义之间的选择性亲和' },
  { id: 'c13', title: '自杀论', originalTitle: 'Le Suicide', author: '埃米尔·涂尔干', publishYear: '1897', discipline: '社会学', tagline: '以社会整合与失范概念确立社会事实的独立解释力' },
  { id: 'c14', title: '规训与惩罚', originalTitle: 'Surveiller et punir', author: '米歇尔·福柯', publishYear: '1975', discipline: '社会学', tagline: '透过全景敞视主义揭示现代规训权力如何生产驯顺身体' },
  { id: 'c15', title: '乡土中国', originalTitle: 'From the Soil', author: '费孝通', publishYear: '1948', discipline: '社会学', tagline: '以“差序格局”与“礼治秩序”凝练中国传统基层社会结构' },
  { id: 'c16', title: '日常生活中的自我呈现', originalTitle: 'The Presentation of Self in Everyday Life', author: '欧文·戈夫曼', publishYear: '1959', discipline: '社会学', tagline: '以拟剧论剖析前台后台互动与社会秩序的微观维系' },
  { id: 'c17', title: '风险社会', originalTitle: 'Risikogesellschaft', author: '乌尔里希·贝克', publishYear: '1986', discipline: '社会学', tagline: '诊断晚期现代性从财富分配逻辑转向风险制造与分配逻辑' },
  { id: 'c18', title: '流动的现代性', originalTitle: 'Liquid Modernity', author: '齐格蒙特·鲍曼', publishYear: '2000', discipline: '社会学', tagline: '刻画固态制度瓦解后个体在不确定与消费化时代的存在焦虑' },
  { id: 'c19', title: '交往行为理论', originalTitle: 'Theorie des kommunikativen Handelns', author: '尤尔根·哈贝马斯', publishYear: '1981', discipline: '社会学', tagline: '以交往理性对抗系统对生活世界的殖民化危机' },
  { id: 'c20', title: '货币哲学', originalTitle: 'Philosophie des Geldes', author: '格奥尔格·齐美尔', publishYear: '1900', discipline: '社会学', tagline: '以货币为棱镜透视现代大都市的客观文化与主体疏离' },

  // 人类学
  { id: 'c21', title: '礼物：古式社会中交换的形式与理由', originalTitle: 'Essai sur le don', author: '马塞尔·莫斯', publishYear: '1925', discipline: '人类学', tagline: '以“给予—接受—回赠”总体呈献揭示超越功利计算的社会纽带' },
  { id: 'c22', title: '忧郁的热带', originalTitle: 'Tristes Tropiques', author: '克洛德·列维-斯特劳斯', publishYear: '1955', discipline: '人类学', tagline: '在田野沉思中反思西方文明扩张与人类文化多样性命运' },
  { id: 'c23', title: '文化的解释', originalTitle: 'The Interpretation of Cultures', author: '克利福德·格尔茨', publishYear: '1973', discipline: '人类学', tagline: '提出“深描”方法，将文化视作人类自织的意义之网' },
  { id: 'c24', title: '西太平洋的航海者', originalTitle: 'Argonauts of the Western Pacific', author: '布罗尼斯拉夫·马林诺夫斯基', publishYear: '1922', discipline: '人类学', tagline: '以库拉圈交换确立现代民族志参与观察田野范式' },
  { id: 'c25', title: '洁净与危险', originalTitle: 'Purity and Danger', author: '玛丽·道格拉斯', publishYear: '1966', discipline: '人类学', tagline: '指出“肮脏即错位之物”，剖析分类边界与禁忌的象征秩序' },
  { id: 'c26', title: '想象的共同体', originalTitle: 'Imagined Communities', author: '本尼迪克特·安德森', publishYear: '1983', discipline: '人类学', tagline: '从印刷资本主义出发阐释现代民族国家意识的文化起源' },

  // 历史学
  { id: 'c27', title: '菲利普二世时代的地中海和地中海世界', originalTitle: 'La Méditerranée et le Monde méditerranéen', author: '费尔南·布罗代尔', publishYear: '1949', discipline: '历史学', tagline: '创立长时段、局势与事件三重历史时间观的年鉴学派巅峰' },
  { id: 'c28', title: '奶酪与蛆虫', originalTitle: 'Il formaggio e i vermi', author: '卡洛·金茨堡', publishYear: '1976', discipline: '历史学', tagline: '借十六世纪磨坊主的异端审判开启微观史学与底层心智史' },
  { id: 'c29', title: '史记', originalTitle: 'Records of the Grand Historian', author: '司马迁', publishYear: '约前91年', discipline: '历史学', tagline: '究天人之际、通古今之变，奠定中国纪传体通史典范' },
  { id: 'c30', title: '英国工人阶级的形成', originalTitle: 'The Making of the English Working Class', author: 'E. P. 汤普森', publishYear: '1963', discipline: '历史学', tagline: '把阶级还原为在历史经验与文化抗争中生成的活态关系' },
  { id: 'c31', title: '大转型：我们时代的政治与经济起源', originalTitle: 'The Great Transformation', author: '卡尔·波兰尼', publishYear: '1944', discipline: '历史学', tagline: '批判自律性市场乌托邦，提出市场脱嵌与社会双向保护运动' },
  { id: 'c32', title: '叫魂：1768年中国妖术大恐慌', originalTitle: 'Soulstealers', author: '孔飞力', publishYear: '1990', discipline: '历史学', tagline: '透过一场民间恐慌解剖乾隆盛世官僚体制与君权运作张力' },

  // 美学与艺术学
  { id: 'c33', title: '机械复制时代的艺术作品', originalTitle: 'Das Kunstwerk im Zeitalter seiner technischen Reproduzierbarkeit', author: '瓦尔特·本雅明', publishYear: '1936', discipline: '美学', tagline: '诊断“灵晕”凋谢如何重构现代艺术的感知结构与政治潜能' },
  { id: 'c34', title: '判断力批判', originalTitle: 'Kritik der Urteilskraft', author: '伊曼努尔·康德', publishYear: '1790', discipline: '美学', tagline: '以“无利害的愉悦”与共通感搭建自然与自由之间的桥梁' },
  { id: 'c35', title: '美学理论', originalTitle: 'Ästhetische Theorie', author: '西奥多·W. 阿多诺', publishYear: '1970', discipline: '美学', tagline: '捍卫现代主义艺术的否定性自律，对抗文化工业的同质化吞噬' },
  { id: 'c36', title: '艺术的故事', originalTitle: 'The Story of Art', author: 'E. H. 贡布里希', publishYear: '1950', discipline: '艺术学', tagline: '以“没有艺术，只有艺术家”的视角贯通西方视觉再现史' },
  { id: 'c37', title: '观看之道', originalTitle: 'Ways of Seeing', author: '约翰·伯格', publishYear: '1972', discipline: '艺术学', tagline: '揭开油画传统、女性凝视与现代广告图像背后的占有意识形态' },
  { id: 'c38', title: '图像学研究', originalTitle: 'Studies in Iconology', author: '埃尔温·帕诺夫斯基', publishYear: '1939', discipline: '艺术学', tagline: '建立前图像志、图像志与图像学三层艺术阐释经典方法论' },
  { id: 'c39', title: '美的历程', originalTitle: 'The Path of Beauty', author: '李泽厚', publishYear: '1981', discipline: '美学', tagline: '以“积淀说”鸟瞰从先秦青铜到明清市民文艺的中国美学精神史' },

  // 心理学
  { id: 'c40', title: '梦的解析', originalTitle: 'Die Traumdeutung', author: '西格蒙德·弗洛伊德', publishYear: '1899', discipline: '心理学', tagline: '揭示凝缩、移置等梦的运作机制，开启现代无意识心理学纪元' },
  { id: 'c41', title: '逃避自由', originalTitle: 'Escape from Freedom', author: '埃里希·弗洛姆', publishYear: '1941', discipline: '心理学', tagline: '从社会心理学剖析现代人因孤独感而投向权威主义的深层动因' },
  { id: 'c42', title: '原型与集体无意识', originalTitle: 'The Archetypes and the Collective Unconscious', author: '卡尔·古斯塔夫·荣格', publishYear: '1959', discipline: '心理学', tagline: '超越个体压抑，探索跨文化神话与象征中沉淀的人类深层心理结构' },
  { id: 'c43', title: '思维与语言', originalTitle: 'Thinking and Speech', author: '列夫·维果茨基', publishYear: '1934', discipline: '心理学', tagline: '提出社会文化历史理论与最近发展区，重塑发展心理学范式' },
  { id: 'c44', title: '思考，快与慢', originalTitle: 'Thinking, Fast and Slow', author: '丹尼尔·卡尼曼', publishYear: '2011', discipline: '心理学', tagline: '以双系统理论与前景理论系统改写现代判断与决策心理学' },

  // 文学理论
  { id: 'c45', title: '模仿论：西方文学中现实的再现', originalTitle: 'Mimesis', author: '埃里希·奥尔巴赫', publishYear: '1946', discipline: '文学理论', tagline: '以文本细读横跨荷马至伍尔夫三千年西方文学现实表现史' },
  { id: 'c46', title: '东方学', originalTitle: 'Orientalism', author: '爱德华·W. 萨义德', publishYear: '1978', discipline: '文学理论', tagline: '揭示西方学术与文学话语如何建构“东方”以维系殖民权力霸权' },
  { id: 'c47', title: '陀思妥耶夫斯基诗学问题', originalTitle: 'Problems of Dostoevsky\'s Poetics', author: '米哈伊尔·巴赫金', publishYear: '1929', discipline: '文学理论', tagline: '以“复调小说”“狂欢化”与对话理论革新现代叙事诗学' },
  { id: 'c48', title: '文心雕龙', originalTitle: 'The Literary Mind and the Carving of Dragons', author: '刘勰', publishYear: '约501年', discipline: '文学理论', tagline: '体大虑周、原道宗经，构筑中国古典文学理论最宏伟的体系' },
  { id: 'c49', title: '文本的愉悦', originalTitle: 'Le Plaisir du texte', author: '罗兰·巴特', publishYear: '1973', discipline: '文学理论', tagline: '区分可读与可写文本，把阅读解放为充满身体感与裂隙的生产实践' },

  // 政治哲学与科学史
  { id: 'c50', title: '极权主义的起源', originalTitle: 'The Origins of Totalitarianism', author: '汉娜·阿伦特', publishYear: '1951', discipline: '政治哲学', tagline: '追溯反犹主义、帝国主义与原子化大众如何孕育二十世纪极权体制' },
  { id: 'c51', title: '正义论', originalTitle: 'A Theory of Justice', author: '约翰·罗尔斯', publishYear: '1971', discipline: '政治哲学', tagline: '借“无知之幕”与差别原则复兴现代规范政治哲学与社会契约论' },
  { id: 'c52', title: '利维坦', originalTitle: 'Leviathan', author: '托马斯·霍布斯', publishYear: '1651', discipline: '政治哲学', tagline: '以自然状态与主权契约论证现代世俗国家权力的合法性基础' },
  { id: 'c53', title: '科学革命的结构', originalTitle: 'The Structure of Scientific Revolutions', author: '托马斯·库恩', publishYear: '1962', discipline: '科学史', tagline: '以“范式转换”与不可通约性颠覆线性累积的传统科学进步观' },
  { id: 'c54', title: '词与物：人文科学考古学', originalTitle: 'Les Mots et les Choses', author: '米歇尔·福柯', publishYear: '1966', discipline: '科学史', tagline: '借“知识型”考古学追踪“人”作为现代知识主体的诞生与消隐' },
];
