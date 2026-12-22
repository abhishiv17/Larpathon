/** Click to walk: finds a way round walls and furniture, then steers along it. */
import { isSolid, MAP_W } from "./map.ts";
import { canStand } from "./world.ts";

export type Point = { x: number; y: number };

const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const tileAt = (p: Point) => Math.floor(p.y) * MAP_W + Math.floor(p.x);
const centre = (tile: number): Point => ({ x: (tile % MAP_W) + 0.5, y: Math.floor(tile / MAP_W) + 0.5 });
const gapBetween = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Can you walk from a to b in a straight line? */
function clear(a: Point, b: Point): boolean {
  const steps = Math.ceil(gapBetween(a, b) / 0.1);
  for (let i = 1; i <= steps; i++)
    if (!canStand(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps)) return false;
  return true;
}

/** Points to walk through. Click a wall or a table and you go to the open floor nearest to it. */
export function planWalk(from: Point, to: Point): Point[] {
  const start = tileAt(from);
  const cameFrom = new Map([[start, start]]);
  // A Map also visits what is added while you loop over it, which makes it the queue too.
  for (const tile of cameFrom.keys()) {
    const { x, y } = centre(tile);
    for (const [dx, dy] of AROUND) {
      const next = tile + dy * MAP_W + dx;
      // Diagonals need both sides open, or you would cut through a corner.
      if (cameFrom.has(next) || isSolid(x + dx, y + dy) || isSolid(x + dx, y) || isSolid(x, y + dy)) continue;
      cameFrom.set(next, tile);
    }
  }

  let goal = tileAt(to);
  if (isSolid(to.x, to.y) || !cameFrom.has(goal))
    goal = [...cameFrom.keys()].reduce((best, tile) => (gapBetween(centre(tile), to) < gapBetween(centre(best), to) ? tile : best));

  const points = [canStand(to.x, to.y) && goal === tileAt(to) ? to : centre(goal)];
  for (let tile = goal; ; tile = cameFrom.get(tile)!) {
    points.unshift(centre(tile));
    if (tile === start) break;
  }

  // Tile by tile looks robotic, so skip ahead to the furthest point in plain sight.
  const path: Point[] = [];
  for (let at = from, i = 0; i < points.length; i++) {
    for (let j = points.length - 1; j > i; j--)
      if (clear(at, points[j])) {
        i = j;
        break;
      }
    at = points[i];
    path.push(at);
  }
  return path;
}

/** Which way to walk now. Drops each point as you reach it, so an empty path means you have arrived. */
export function steer(path: Point[], player: Point): Point {
  while (path.length && gapBetween(path[0], player) < 0.12) path.shift();
  if (!path.length) return { x: 0, y: 0 };
  const gap = gapBetween(path[0], player);
  const pace = Math.min(1, gap * 4) / gap; // Ease in, or a slow frame oversteps the point and turns back.
  return { x: (path[0].x - player.x) * pace, y: (path[0].y - player.y) * pace };
}
