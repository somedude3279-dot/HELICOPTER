import React, { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import { GameState, GestureType, GameLevel, CELL_SIZE } from '../types';
import { Helicopter } from './Helicopter';
import { World } from './World';
import { COLORS } from '../constants';
import * as THREE from 'three';

interface GameSceneProps {
  gameState: GameState;
  gesture: GestureType;
  level: GameLevel;
  centerViewTrigger: number;
  onAppleCollect: () => void;
  onTankUpdate: (collected: number, total: number) => void;
  onCrash: () => void;
  onLevelComplete: () => void;
}

const CameraController: React.FC<{ target: THREE.Vector3, yaw: number, level: GameLevel }> = ({ target, yaw, level }) => {
  const { camera } = useThree();
  useFrame(() => {
    // Camera Offset: Up and Behind.
    const offsetDistance = 8;
    const heightOffset = 4;
    
    // Ideal offset based on yaw
    const offset = new THREE.Vector3(0, heightOffset, offsetDistance);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    
    const desiredPos = target.clone().add(offset);
    
    // Raycast / Line Check for Walls to prevent clipping
    const start = target.clone();
    const direction = new THREE.Vector3().subVectors(desiredPos, start);
    const maxDist = direction.length();
    direction.normalize();

    let finalPos = desiredPos.clone();
    let hit = false;
    
    // Step through the ray to find wall intersections
    // We check from player OUTWARD to the camera
    const stepSize = 0.5; 
    for (let d = 0; d <= maxDist; d += stepSize) {
        const checkPos = start.clone().add(direction.clone().multiplyScalar(d));
        
        // Convert World Position to Grid Coordinates
        const gx = Math.round(checkPos.x / CELL_SIZE + level.gridSize / 2);
        const gy = Math.round(checkPos.y / CELL_SIZE + level.gridSize / 2);
        const gz = Math.round(checkPos.z / CELL_SIZE + level.gridSize / 2);

        // Check bounds
        if (gx >= 0 && gx < level.gridSize && gy >= 0 && gy < level.gridSize && gz >= 0 && gz < level.gridSize) {
             // Check if inside a Wall (1)
             if (level.map[gx][gy][gz] === 1) {
                 hit = true;
                 // Stop camera slightly before the wall (buffer of 0.5 units)
                 const safeDist = Math.max(0.5, d - 0.5);
                 finalPos = start.clone().add(direction.multiplyScalar(safeDist));
                 break;
             }
        }
    }

    // Use faster lerp if hitting a wall to react quickly, smoother otherwise
    const lerpFactor = hit ? 0.2 : 0.1;
    camera.position.lerp(finalPos, lerpFactor);
    camera.lookAt(target);
  });
  return null;
};

export const GameScene: React.FC<GameSceneProps> = ({ 
  gameState, 
  gesture, 
  level, 
  centerViewTrigger,
  onAppleCollect, 
  onTankUpdate,
  onCrash, 
  onLevelComplete 
}) => {
  const [playerTransform, setPlayerTransform] = useState({ pos: new THREE.Vector3(0,0,0), yaw: 0 });
  
  // State to track apples locally to remove them visually immediately
  const [activeApples, setActiveApples] = useState<string[]>([]);
  const [totalApplesCount, setTotalApplesCount] = useState(0);
  const [lastCheckTime, setLastCheckTime] = useState(0);

  useEffect(() => {
    // Reset yaw when trigger changes
    if (centerViewTrigger > 0) {
      setPlayerTransform(prev => ({ ...prev, yaw: 0 }));
    }
  }, [centerViewTrigger]);

  useEffect(() => {
    // Initialize Apples
    const apples: string[] = [];
    level.map.forEach((xArr, x) => {
      xArr.forEach((yArr, y) => {
        yArr.forEach((val, z) => {
          if (val === 3) apples.push(`${x},${y},${z}`);
        });
      });
    });
    setActiveApples(apples);
    setTotalApplesCount(apples.length);
    onTankUpdate(0, apples.length);
    
    // Set start pos to Center of Grid
    const centerIdx = Math.floor(level.gridSize / 2);
    const startX = (centerIdx - level.gridSize/2) * CELL_SIZE;
    const startY = (centerIdx - level.gridSize/2) * CELL_SIZE;
    const startZ = (centerIdx - level.gridSize/2) * CELL_SIZE;
    
    const startPos = new THREE.Vector3(startX, startY, startZ);
    setPlayerTransform({ pos: startPos, yaw: 0 });
  }, [level]);

  const handleTransformChange = (pos: THREE.Vector3, yaw: number) => {
    setPlayerTransform({ pos, yaw });
    
    // Throttle collision checks slightly
    const now = Date.now();
    if (now - lastCheckTime < 50) return; 
    setLastCheckTime(now);

    // Grid Coordinates
    const gx = Math.round(pos.x / CELL_SIZE + level.gridSize / 2);
    const gy = Math.round(pos.y / CELL_SIZE + level.gridSize / 2);
    const gz = Math.round(pos.z / CELL_SIZE + level.gridSize / 2);

    // Bounds Check
    if (gx < 0 || gx >= level.gridSize || gy < 0 || gy >= level.gridSize || gz < 0 || gz >= level.gridSize) {
      onCrash();
      return;
    }

    const cell = level.map[gx][gy][gz];

    if (cell === 1) { // Wall
       onCrash();
    } else if (cell === 2) { // Spike
       onCrash();
    } else if (cell === 3) { // Apple (Original map data)
       const key = `${gx},${gy},${gz}`;
       if (activeApples.includes(key)) {
         const newApples = activeApples.filter(k => k !== key);
         setActiveApples(newApples);
         onAppleCollect();
         onTankUpdate(totalApplesCount - newApples.length, totalApplesCount);
       }
    }

    if (gesture === GestureType.FIST && gameState === GameState.PLAYING) {
        if (activeApples.length === 0) {
           onLevelComplete();
        }
    }
  };

  return (
    <Canvas shadows dpr={[1, 2]}>
      <ambientLight intensity={0.8} />
      <directionalLight 
        position={[10, 20, 10]} 
        castShadow 
        intensity={1.5} 
        shadow-mapSize={[1024, 1024]} 
      />
      <Environment preset="city" />
      
      <CameraController target={playerTransform.pos} yaw={playerTransform.yaw} level={level} />

      <Helicopter 
        position={[playerTransform.pos.x, playerTransform.pos.y, playerTransform.pos.z]} 
        gesture={gesture} 
        gameState={gameState} 
        onTransformChange={handleTransformChange}
        onCollision={() => {}}
        isFist={gesture === GestureType.FIST}
        tankFillRatio={totalApplesCount > 0 ? (totalApplesCount - activeApples.length) / totalApplesCount : 0}
      />
      
      <World level={level} apples={activeApples} />

      {/* Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -10, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color={COLORS.bg} />
      </mesh>
      
      {/* Fog for soft look */}
      <fog attach="fog" args={[COLORS.bg, 10, 40]} />
    </Canvas>
  );
};