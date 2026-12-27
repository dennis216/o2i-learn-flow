import type { Translate } from './islandQuestions';
export function calendar(d: Date, preview = 0) {
  const m = d.getMonth() + 1,
    day = d.getDate();
  const holiday =
    preview === 5
      ? 'snow'
      : preview === 6
        ? 'flag'
        : preview
          ? ''
          : m === 12 && day >= 18 && day <= 26
            ? 'snow'
            : m === 7 && day === 4
              ? 'flag'
              : m === 1 && day === 1
                ? 'newYear'
                : m === 10 && day === 31
                  ? 'pumpkin'
                  : m === 4 && day === 22
                    ? 'earth'
                    : '';
  const season =
    holiday === 'snow' || holiday === 'newYear'
      ? 3
      : holiday === 'flag'
        ? 1
        : preview
          ? preview - 1
          : Math.floor(((m + 9) % 12) / 3);
  return { season, holiday };
}
export function dates(t: Translate) {
  return [
    t('System date', '系统日期'),
    t('Spring', '春天'),
    t('Summer', '夏天'),
    t('Autumn', '秋天'),
    t('Winter', '冬天'),
    t('Christmas', '圣诞节'),
    t('Independence Day', '美国独立日'),
  ];
}
export const chapters = (t: Translate) => [
  ['bottle', t('The castaway letter', '漂来的求救信')],
  ['house', t('Shelter before nightfall', '日落前的避风处')],
  ['study0', t('First light · Pine Hollow', '第一盏 · 古松谷')],
  ['study1', t('Second light · Falls', '第二盏 · 雾瀑')],
  ['study2', t('Third light · Sundial', '第三盏 · 日晷')],
  ['study3', t('Fourth light · Quarry', '第四盏 · 星石崖')],
  ['study4', t('Fifth light · Meadow', '第五盏 · 风草甸')],
  ['study5', t('Sixth light · River', '第六盏 · 芦洲')],
  ['study6', t('Seventh light · Cove', '第七盏 · 琥珀湾')],
  ['boat', t('Fit the sail', '扬帆前夜')],
  ['rescue', t('Find Ren at the reef', '去东礁找澄')],
  ['light', t('Relight the lighthouse', '重燃灯塔')],
  ['festival', t('A fleet comes home', '船队归港')],
];
export function narration(t: Translate) {
  return {
    intro: t(
      'The sea went silent when the last light went out.',
      '最后一盏灯熄灭时，海上突然安静了。',
    ),
    beach: t(
      'There is a folded problem inside the bottle.',
      '浪花把瓶子推到脚边。卷起的信纸上写着一道题。',
    ),
    bottle: t(
      'Seven red dots. One broken lighthouse. Someone is still out there.',
      '七个红点，一座熄灭的灯塔。海的那头，还有人在等。',
    ),
    house: t(
      'A village ledger lies under the floor. Repair the cable to reach the western ridge.',
      '地板下压着一本商队账簿。修好滑索，就能去西岭找第一盏灯。',
    ),
    boat: t(
      'Beyond the breakers, a single sail answers yours.',
      '碎浪尽头，一角白帆回应了你。',
    ),
    rescue: t(
      'Ren takes the second lantern. From now on, you travel together.',
      '澄接过另一盏灯。从现在起，你们一起走。',
    ),
    light: t(
      'A beam reaches the horizon. Then another light answers.',
      '光束穿过海雾。远处，也有一盏灯亮了。',
    ),
    festival: t(
      'Seven lights guide the last boat home.',
      '第七盏灯，照亮了最后一艘船回家的路。',
    ),
    beacon: t(
      'The lens clicks into place. A new point of light appears on the chart.',
      '透镜轻响一声。海图上多了一处亮光。',
    ),
  };
}
