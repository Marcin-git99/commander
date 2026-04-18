export const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const;

export const unitDefinitions = {
  infantry: {
    moveRange: 1,
    moveCost: 1,
    attackRange: 1,
    hitsToDisorganize: 1,
    hitsToDestroy: 2,
    displayName: 'Piechota',
  },
  armored: {
    moveRange: 2,
    moveCost: 1,
    attackRange: 1,
    hitsToDisorganize: 2,
    hitsToDestroy: 3,
    displayName: 'Pancerna',
  },
  mechanized: {
    moveRange: 2,
    moveCost: 1,
    attackRange: 1,
    hitsToDisorganize: 1,
    hitsToDestroy: 2,
    displayName: 'Zmechanizowana',
  },
  artillery: {
    moveRange: 1,
    moveCost: 1,
    attackRange: 2,
    hitsToDisorganize: 1,
    hitsToDestroy: 2,
    displayName: 'Artyleria',
  },
  communication: {
    moveRange: 1,
    moveCost: 1,
    attackRange: 1,
    hitsToDisorganize: 1,
    hitsToDestroy: 2,
    displayName: 'Łączność',
  },
} as const;

export const unitSVGs = {
  infantry:
    '<svg viewBox="0 0 40 30"><line x1="0" y1="0" x2="40" y2="30" stroke="currentColor" stroke-width="2" /><line x1="40" y1="0" x2="0" y2="30" stroke="currentColor" stroke-width="2" /></svg>',
  armored:
    '<svg viewBox="0 0 40 30"><rect x="10" y="7.5" width="20" height="15" rx="5" ry="5" fill="none" stroke="currentColor" stroke-width="2" /></svg>',
  artillery:
    '<svg viewBox="0 0 40 30"><circle cx="20" cy="15" r="7" fill="none" stroke="currentColor" stroke-width="2" /></svg>',
  communication:
    '<svg viewBox="0 0 40 30"><polyline points="10,25 20,5 30,25" fill="none" stroke="currentColor" stroke-width="2" /><line x1="15" y1="15" x2="25" y2="15" stroke="currentColor" stroke-width="2" /></svg>',
  mechanized:
    '<svg viewBox="0 0 40 30"><rect x="10" y="7.5" width="20" height="15" rx="5" ry="5" fill="none" stroke="currentColor" stroke-width="2" /><line x1="5" y1="5" x2="35" y2="25" stroke="currentColor" stroke-width="2" /><line x1="35" y1="5" x2="5" y2="25" stroke="currentColor" stroke-width="2" /></svg>',
} as const;

export const player1Units = [
  ['B2', 'infantry'],
  ['C2', 'infantry'],
  ['D2', 'infantry'],
  ['E2', 'infantry'],
  ['F2', 'infantry'],
  ['G2', 'infantry'],
  ['H2', 'infantry'],
  ['I2', 'infantry'],
  ['B1', 'armored'],
  ['C1', 'mechanized'],
  ['D1', 'mechanized'],
  ['E1', 'artillery'],
  ['F1', 'communication'],
  ['G1', 'mechanized'],
  ['H1', 'mechanized'],
  ['I1', 'armored'],
] as const;

export const player2Units = [
  ['B7', 'infantry'],
  ['C7', 'infantry'],
  ['D7', 'infantry'],
  ['E7', 'infantry'],
  ['F7', 'infantry'],
  ['G7', 'infantry'],
  ['H7', 'infantry'],
  ['I7', 'infantry'],
  ['B8', 'armored'],
  ['C8', 'mechanized'],
  ['D8', 'mechanized'],
  ['E8', 'artillery'],
  ['F8', 'communication'],
  ['G8', 'mechanized'],
  ['H8', 'mechanized'],
  ['I8', 'armored'],
] as const;
