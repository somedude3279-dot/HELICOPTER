export enum GameState {
  MENU = 'MENU',
  LOADING = 'LOADING',
  PLAYING = 'PLAYING',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE',
  GAME_OVER = 'GAME_OVER'
}

export enum GestureType {
  NONE = 'NONE',
  HOVER = 'HOVER', // Thumb back
  FORWARD = 'FORWARD', // Index forward
  UP = 'UP', // Index up
  DOWN = 'DOWN', // Index down
  LEFT = 'LEFT', // Index left
  RIGHT = 'RIGHT', // Index right
  FIST = 'FIST' // Finish level
}

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface GameLevel {
  id: number;
  gridSize: number;
  map: number[][][]; // 0: Empty, 1: Wall, 2: Spike, 3: Apple, 9: Goal
}

export const CELL_SIZE = 2;
