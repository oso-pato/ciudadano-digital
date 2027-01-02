import { z } from 'zod';
import type { LevelId } from '../types/game';
import { isDifficultyId, type DifficultyId } from './difficulty';

const id = z.string().trim().min(1);
const atRoom = z.object({ playerId: id, roomId: id });
const observation = z.discriminatedUnion('kind', [
  atRoom.extend({
    kind: z.literal('visit'),
    step: z.number().int().nonnegative(),
    from: id.optional()
  }),
  atRoom.extend({ kind: z.literal('hint'), text: z.string().trim().min(1) }),
  atRoom.extend({ kind: z.literal('exit') })
]);

const scopeSchema = z.object({ levelId: id, difficulty: z.custom<DifficultyId>(isDifficultyId) });
const packet = scopeSchema.extend({ version: z.literal(1), observations: z.array(observation) });

export interface MazeScope { levelId: LevelId; difficulty: DifficultyId }
export type MazeObservation = z.infer<typeof observation>;
export type MazePacket = z.infer<typeof packet>;

export interface PresenceProvider {
  read(scope: MazeScope): Promise<MazePacket>;
  merge(scope: MazeScope, incoming: MazePacket): Promise<MazePacket>;
}

function empty(scope: MazeScope): MazePacket {
  return { ...scopeSchema.parse(scope), version: 1, observations: [] };
}

// Schema parsing normalizes field order. Sorting by code units also works across browser locales.
function union(current: MazePacket, incoming: MazePacket): MazePacket {
  const next = packet.parse(incoming);
  if (next.levelId !== current.levelId || next.difficulty !== current.difficulty) {
    throw new Error('El paquete pertenece a otro laberinto o dificultad');
  }
  const unique = new Map<string, MazeObservation>();
  for (const fact of [...current.observations, ...next.observations]) unique.set(JSON.stringify(fact), fact);
  return { ...current, observations: [...unique.keys()].sort().map(key => unique.get(key)!) };
}

function scopeKey(scope: MazeScope): string {
  const { levelId, difficulty } = scopeSchema.parse(scope);
  return 'ciudadano_digital_maze_v1:' + JSON.stringify([levelId, difficulty]);
}

export class LocalMazePresence implements PresenceProvider {
  constructor(private readonly storage: Storage = window.localStorage) {}

  public async read(scope: MazeScope): Promise<MazePacket> {
    const raw = this.storage.getItem(scopeKey(scope));
    const base = empty(scope);
    return raw === null ? base : union(base, JSON.parse(raw));
  }

  public async merge(scope: MazeScope, incoming: MazePacket): Promise<MazePacket> {
    const key = scopeKey(scope);
    // All tabs on this origin serialize the read/merge/write for the same maze.
    return navigator.locks.request(key, async () => {
      const merged = union(await this.read(scope), incoming);
      this.storage.setItem(key, JSON.stringify(merged));
      return merged;
    });
  }
}

// In-memory endpoint for exercising the same packet exchange as a future WebSocket transport.
export class WebSocketPresenceStub implements PresenceProvider {
  private readonly replicas = new Map<string, MazePacket>();

  public async read(scope: MazeScope): Promise<MazePacket> {
    return structuredClone(this.replicas.get(scopeKey(scope)) ?? empty(scope));
  }

  public async merge(scope: MazeScope, incoming: MazePacket): Promise<MazePacket> {
    const key = scopeKey(scope);
    const merged = union(this.replicas.get(key) ?? empty(scope), incoming);
    this.replicas.set(key, merged);
    return structuredClone(merged);
  }
}

/** Directed edges record observed traversals. A hint about a route never invents an edge. */
export function describeMaze(snapshot: MazePacket) {
  const canonical = union(empty(snapshot), snapshot);
  const rooms = new Set<string>();
  const edges = new Map<string, { from: string; to: string }>();
  const visited = new Map<string, Set<string>>();
  const positions = new Map<string, { roomId: string; step: number }>();
  const hints: Extract<MazeObservation, { kind: 'hint' }>[] = [];
  const exits: Extract<MazeObservation, { kind: 'exit' }>[] = [];
  for (const fact of canonical.observations) {
    const { playerId, roomId } = fact;
    const seen = visited.get(playerId) ?? new Set<string>();
    visited.set(playerId, seen);
    seen.add(roomId);
    rooms.add(roomId);
    if (fact.kind === 'hint') hints.push(fact);
    if (fact.kind === 'exit') exits.push(fact);
    if (fact.kind !== 'visit') continue;
    if (fact.from !== undefined) {
      rooms.add(fact.from);
      seen.add(fact.from);
      edges.set(JSON.stringify([fact.from, roomId]), { from: fact.from, to: roomId });
    }
    const prior = positions.get(playerId);
    if (!prior || fact.step > prior.step || (fact.step === prior.step && roomId > prior.roomId)) {
      positions.set(playerId, { roomId, step: fact.step });
    }
  }
  const players = [...visited.keys()].sort().map(playerId => ({
    playerId, position: positions.get(playerId), visited: [...visited.get(playerId)!].sort()
  }));
  return { rooms: [...rooms].sort(), edges: [...edges.values()], players, hints, exits };
}
