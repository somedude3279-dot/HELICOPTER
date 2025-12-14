import { GameLevel } from './types';

export const COLORS = {
  bg: '#f0f0f0',
  wall: '#e0e0e0',
  spike: '#333333',
  apple: '#ff6b6b',
  player: '#ff9f43',
  milk: '#ffffff',
  text: '#2d3436'
};

// Simple map generator for demo purposes
// 12x12x12 grid
const generateMap = (levelId: number): number[][][] => {
  const size = 12;
  const map: number[][][] = [];

  for (let x = 0; x < size; x++) {
    map[x] = [];
    for (let y = 0; y < size; y++) {
      map[x][y] = [];
      for (let z = 0; z < size; z++) {
        // Boundaries
        if (x === 0 || x === size - 1 || y === 0 || y === size - 1 || z === 0 || z === size - 1) {
          map[x][y][z] = 1; // Wall
        } else {
          // Random obstacles
          const rand = Math.random();
          if (rand < 0.05) map[x][y][z] = 1; // Internal Wall
          else if (rand < 0.07) map[x][y][z] = 2; // Spike
          else if (rand < 0.1) map[x][y][z] = 3; // Apple
          else map[x][y][z] = 0; // Air
        }
      }
    }
  }

  // Clear Start/Spawn Zone (Center)
  const c = Math.floor(size / 2);
  for (let x = c - 2; x <= c + 2; x++) {
    for (let y = c - 2; y <= c + 2; y++) {
        for (let z = c - 2; z <= c + 2; z++) {
            if (x >= 0 && x < size && y >= 0 && y < size && z >= 0 && z < size) {
                map[x][y][z] = 0;
            }
        }
    }
  }
  
  return map;
};

export const LEVEL_1: GameLevel = {
  id: 1,
  gridSize: 12,
  map: generateMap(1)
};