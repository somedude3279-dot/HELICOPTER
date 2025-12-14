import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { COLORS } from '../constants';
import { GameLevel, CELL_SIZE } from '../types';
import * as THREE from 'three';

interface WorldProps {
  level: GameLevel;
  apples: string[]; // List of coordinate keys 'x,y,z'
}

export const World: React.FC<WorldProps> = ({ level, apples }) => {
  const walls = useMemo(() => {
    const list: React.ReactElement[] = [];
    level.map.forEach((xArr, x) => {
      xArr.forEach((yArr, y) => {
        yArr.forEach((val, z) => {
          const posX = (x - level.gridSize / 2) * CELL_SIZE;
          const posY = (y - level.gridSize / 2) * CELL_SIZE;
          const posZ = (z - level.gridSize / 2) * CELL_SIZE;
          const key = `${x},${y},${z}`;

          if (val === 1) { // Wall
            list.push(
              <RoundedBox key={key} position={[posX, posY, posZ]} args={[CELL_SIZE, CELL_SIZE, CELL_SIZE]} radius={0.1} smoothness={4}>
                <meshStandardMaterial color={COLORS.wall} roughness={0.8} />
              </RoundedBox>
            );
          } else if (val === 2) { // Spike
            list.push(
              <group key={key} position={[posX, posY - CELL_SIZE/2 + 0.5, posZ]}>
                 <mesh>
                    <coneGeometry args={[0.5, 1, 16]} />
                    <meshStandardMaterial color={COLORS.spike} />
                 </mesh>
              </group>
            );
          }
        });
      });
    });
    return list;
  }, [level]);

  return (
    <group>
      {walls}
      {apples.map(key => {
        const [x, y, z] = key.split(',').map(Number);
        const posX = (x - level.gridSize / 2) * CELL_SIZE;
        const posY = (y - level.gridSize / 2) * CELL_SIZE;
        const posZ = (z - level.gridSize / 2) * CELL_SIZE;
        return <Apple key={key} position={[posX, posY, posZ]} />;
      })}
    </group>
  );
};

const Apple: React.FC<{ position: [number, number, number] }> = ({ position }) => {
    const ref = useRef<THREE.Group>(null);
    useFrame((state) => {
        if (ref.current) {
            ref.current.rotation.y += 0.02;
            ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2) * 0.2;
        }
    });

    return (
        <group ref={ref} position={position}>
            <mesh castShadow>
                <sphereGeometry args={[0.4, 32, 32]} />
                <meshStandardMaterial color={COLORS.apple} roughness={0.3} metalness={0.1} />
            </mesh>
             <mesh position={[0, 0.4, 0]}>
                <cylinderGeometry args={[0.05, 0.05, 0.3]} />
                <meshStandardMaterial color="#4a2c0f" />
            </mesh>
        </group>
    )
}