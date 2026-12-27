// Round 17: the lines in words, one place for the ticket, the map and the way-finder.
import type { Side } from './docks.ts';
type T2 = [string, string];
export type Stop = { /** where one is */ name: T2; /** what is there */ about: T2 };
export const LINES: Record<Side, Stop>[] = [
  { a: { name: ['Academy Town', '学院小镇'], about: ['Shops, the academy, the museum', '商店、数学学院、博物馆'] }, b: { name: ['Turtle Isle', '龟岛'], about: ['A quiet beach where turtles nest', '安静的海滩，海龟会来产卵'] } },
  { a: { name: ['the lighthouse', '灯塔码头'], about: ['The old light on the north-east cape', '东北海角上的老灯塔'] }, b: { name: ['Bay Isle', '湾心岛'], about: ['Woods and a small camp in the middle of the bay', '海湾中央的小树林和营地'] } },
  { a: { name: ['Academy Town', '学院小镇'], about: ['Shops, the academy, the museum', '商店、数学学院、博物馆'] }, b: { name: ['Star Sand', '星沙洲'], about: ['A long sandbar, good for shells', '一道长长的沙洲，很适合捡贝壳'] } },
  { a: { name: ['the fishing village', '渔村'], about: ['Boats, nets, the day’s catch', '渔船、渔网和当天的鱼获'] }, b: { name: ['Coconut Isle', '椰林岛'], about: ['Palms, a beach shop, warm water', '椰子树、海滩小店，海水很暖'] } },
  { a: { name: ['Mist Cape', '雾岬'], about: ['The foggy western shore', '常常起雾的西岸'] }, b: { name: ['Mist Isle', '雾岛'], about: ['Old stones and a cave', '古老的石阵，还有一个山洞'] } },
  { a: { name: ['Academy Town', '学院小镇'], about: ['Shops, the academy, the museum', '商店、数学学院、博物馆'] }, b: { name: ['Harbor Town', '海港小镇'], about: ['The big harbor: cafés, the ocean museum, the ferry office', '大港口：咖啡馆、海洋博物馆、渡船管理处'] } },
  { a: { name: ['the rainforest shore', '雨林海岸'], about: ['Where the jungle meets the sea', '雨林和大海相接的地方'] }, b: { name: ['Coconut Isle, south side', '椰林岛南边'], about: ['Palms, a beach shop, warm water', '椰子树、海滩小店，海水很暖'] } },
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const stopName = (line: number, side: Side): T2 => [cap(LINES[line][side].name[0]), LINES[line][side].name[1]];
