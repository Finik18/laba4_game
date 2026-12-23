import { Obstacle } from '../types/game';

export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 900;
export const FEET_OFFSET = 84;

const IMAGE_WIDTH = 1344;
const IMAGE_HEIGHT = 768;
const SCALE_X = MAP_WIDTH / IMAGE_WIDTH;
const SCALE_Y = MAP_HEIGHT / IMAGE_HEIGHT;

export interface MapRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MapOccluder extends MapRect {
  id: string;
  src: string;
  sortY: number;
}

type ImageRect = [number, number, number, number];

const fromImage = ([left, top, right, bottom]: ImageRect): MapRect => ({
  x: left * SCALE_X,
  y: top * SCALE_Y,
  width: (right - left) * SCALE_X,
  height: (bottom - top) * SCALE_Y
});

const GROUND_BLOCKS_IMAGE: ImageRect[] = [
  // дома
  [0, 0, 1344, 188],
  // скамейка слева
  [0, 280, 53, 329],
  // фонтан
  [52, 340, 208, 462],
  // живая изгородь слева
  [0, 452, 173, 550],
  // скамейка справа вверху
  [1143, 204, 1227, 258],
  // скамейка снизу слева
  [263, 558, 331, 598],
  // велопарковка слева
  [345, 558, 412, 600],
  // велопарковка справа
  [954, 528, 1108, 572],
  // скамейка снизу справа
  [1285, 528, 1344, 580],
  // клумба первого дерева
  [244, 291, 334, 361],
  // клумба второго дерева
  [1024, 304, 1116, 379],
  // клумба третьего дерева
  [1278, 296, 1344, 358],
  // клумба четвёртого дерева
  [1214, 534, 1286, 592],
  // основание первого фонаря
  [383, 270, 407, 290],
  // основание второго фонаря
  [928, 270, 952, 290],
  // основание третьего фонаря
  [200, 590, 226, 614],
  // основание четвёртого фонаря
  [1140, 590, 1166, 614]
];

const OCCLUDERS_IMAGE: { id: string; rect: ImageRect; sortY: number }[] = [
  { id: 'tree1', rect: [232, 186, 348, 300], sortY: 326 },
  { id: 'tree2', rect: [1008, 184, 1142, 310], sortY: 342 },
  { id: 'tree3', rect: [1232, 78, 1344, 302], sortY: 327 },
  { id: 'tree4', rect: [1195, 420, 1316, 540], sortY: 563 },
  { id: 'lamp1', rect: [380, 168, 412, 292], sortY: 286 },
  { id: 'lamp2', rect: [924, 168, 956, 292], sortY: 286 },
  { id: 'lamp3', rect: [194, 458, 234, 618], sortY: 610 },
  { id: 'lamp4', rect: [1136, 458, 1176, 618], sortY: 610 }
];

export const GROUND_BLOCKS: MapRect[] = GROUND_BLOCKS_IMAGE.map(fromImage);

export const OCCLUDERS: MapOccluder[] = OCCLUDERS_IMAGE.map((item) => ({
  id: item.id,
  src: `./assets/sprites/obj_${item.id}.png`,
  sortY: item.sortY * SCALE_Y,
  ...fromImage(item.rect)
}));

export const ITEM_BLOCKERS: Obstacle[] = OCCLUDERS.map((item) => ({
  id: item.id,
  type: 'solid',
  x: item.x,
  y: item.y,
  width: item.width,
  height: item.height
}));