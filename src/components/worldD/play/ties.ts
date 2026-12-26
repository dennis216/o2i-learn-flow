// Who is what to whom. These are the ties already told by the game's own
// lines and the characters' notes; the people page reads them from here.
type T2 = [string, string];
/** a, b, what they are to each other */
export const TIES: [string, string, T2][] = [
  ['chen', 'mira', ['Head and teacher of the academy', '院长和老师']], ['chen', 'quill', ['Old friends', '老朋友']], ['chen', 'n21', ['Old classmates', '老同学']], ['chen', 'n08', ['Old friends', '旧友']],
  ['mira', 'n01', ['Teacher and assistant', '老师和助教']], ['mira', 'toby', ['Teacher and student', '师生']], ['mira', 'ivy', ['Teacher and student', '师生']], ['mira', 'cora', ['A regular at the café', '咖啡馆的常客']], ['n01', 'toby', ['Schoolmates', '学姐和学弟']], ['n01', 'ivy', ['Schoolmates', '学姐和学妹']],
  ['lin', 'wen', ['Friends, whatever their ages', '忘年交']], ['lin', 'hale', ['A matter of tea stains', '怀疑星图上的茶渍是他弄的']], ['lin', 'n20', ['One lends, one sells', '一个借书，一个卖书']],
  ['toby', 'bao', ['Grandfather and grandson', '爷孙']], ['toby', 'ivy', ['Good friends', '好朋友']], ['toby', 'kit', ['Good friends', '好朋友']], ['ivy', 'iris', ['Aunt and niece', '姑侄']],
  ['mei', 'sol', ['Mayor and clerk', '镇长和文书']], ['sol', 'lark', ['Good friends', '好朋友']], ['quill', 'fern', ['Out on digs together', '常一起去野外']], ['quill', 'n03', ['Teacher and former student', '师生']], ['quill', 'hale', ['Laughed at for thirty years', '一个坚持了三十年，一个笑了三十年']],
  ['xu', 'kit', ['Mother and son', '母子']], ['xu', 'n09', ['Work together on herbs', '药草合作']], ['wen', 'n13', ['Friends since they were girls', '老姐妹']], ['wen', 'iris', ['Often drops in', '常来看望']], ['bao', 'n04', ['Brother and sister, rival shops', '兄妹，两家店打价格战']],
  ['pip', 'rosa', ['Old friends', '老朋友']], ['pip', 'cora', ['Bread for the café', '给咖啡馆送面包']], ['pip', 'milo', ['Flour from the mill', '用磨坊的面粉']], ['cora', 'n06', ['Buys his coffee beans', '用他的豆子']],
  ['gard', 'bram', ['Old workmates', '老搭档']], ['gard', 'dov', ['Old workmates', '老搭档']], ['gard', 'sol', ['There’s a small secret about the clock', '关于大钟有个小秘密']], ['bram', 'n11', ['Old rivals', '老对手']], ['bram', 'n02', ['Lends timber', '常借木料']],
  ['tang', 'toby', ['Helps out after school', '放学来帮忙']], ['tang', 'ivy', ['Helps out after school', '放学来帮忙']], ['n20', 'n02', ['Shipmates once', '旧同事']], ['n21', 'rosa', ['Steal each other’s recipes', '互相偷师']], ['lark', 'n19', ['The only one who ever got a letter through', '只有她送到过信']],
  ['hale', 'ada', ['Old friends', '老朋友']], ['hale', 'fen', ['Go back a long way', '老相识']], ['hale', 'lys', ['Go back a long way', '老相识']], ['hale', 'n02', ['Boats and their mender', '船都归他修']], ['hale', 'n07', ['Captain and first mate', '船长和“大副”']], ['hale', 'n17', ['Punctuality is a sore point', '嫌他不守时']],
  ['ada', 'n12', ['Knee against instruments', '比谁报天气准']], ['ada', 'n06', ['Her mother’s old friend', '母亲的老友']], ['rosa', 'mok', ['Fish for the kitchen', '给餐厅供鱼']], ['nan', 'fen', ['Taught her to fish', '徒弟和师父']], ['nan', 'mok', ['Long-time customer', '老主顾']],
  ['fen', 'suli', ['Neighbors', '邻居']], ['fen', 'n03', ['Knows where the whales went', '知道鲸鱼去哪儿了']], ['suli', 'n07', ['Mother and daughter', '母女']], ['n07', 'kit', ['Pen friends', '笔友']], ['lys', 'n08', ['Both up all night', '都是夜猫子']], ['lys', 'n05', ['Comes to paint the night', '常来画夜景']],
  ['n04', 'n05', ['Landlady and lodger', '房东和房客']], ['n04', 'n17', ['Buys his coconuts', '从他那儿进货']], ['n03', 'n16', ['Keep the turtle count together', '一起记录海龟']],
  ['otto', 'june', ['Old neighbors', '老邻居']], ['june', 'milo', ['Wind and water, one trade', '搭伙磨面']], ['milo', 'n13', ['Honey for the mill', '供蜂蜜']],
  ['fern', 'n10', ['Forest partners', '搭档']], ['fern', 'n15', ['Cousins', '表兄妹']], ['n08', 'n11', ['Old friends', '老朋友']], ['n08', 'n12', ['Comes by at dusk', '傍晚常来串门']], ['n09', 'iris', ['Trades flower seeds', '交换花种']], ['n10', 'kit', ['Fellow beetle fans', '都迷甲虫']], ['n12', 'n15', ['Climbing friends', '山友']], ['dov', 'n14', ['Partners who never agree', '搭档，天天抬杠']],
  ['n18', 'chen', ['Teacher and student', '师生']], ['n18', 'wen', ['Old friends', '老朋友']], ['n18', 'lys', ['Two lamps that answered each other', '两盏互相回应的灯']], ['n18', 'n17', ['Brought her flour and chalk', '替她捎面粉和粉笔']], ['n18', 'ada', ['The guest in room four', '四号房的客人']],
];
export const tiesOf = (id: string) => TIES.filter((x) => x[0] === id || x[1] === id).map(([a, b, l]) => ({ id: a === id ? b : a, label: l }));
