import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3, Group, Mesh } from 'three';
import { COLORS } from '../constants';
import { GestureType, GameState } from '../types';
import * as THREE from 'three';

interface HelicopterProps {
  position: [number, number, number];
  gesture: GestureType;
  gameState: GameState;
  onTransformChange: (pos: THREE.Vector3, yaw: number) => void;
  onCollision: (type: 'wall' | 'spike' | 'apple') => void;
  isFist: boolean;
  tankFillRatio: number;
}

export const Helicopter: React.FC<HelicopterProps> = ({ 
  position, 
  gesture, 
  gameState, 
  onTransformChange, 
  onCollision,
  isFist,
  tankFillRatio
}) => {
  const groupRef = useRef<Group>(null);
  const rotorRef = useRef<Mesh>(null);
  const tailRotorRef = useRef<Mesh>(null);
  
  // Physics State
  const velocity = useRef(new THREE.Vector3(0, 0, 0));
  const yaw = useRef(0);
  
  // Physics Parameters
  const SMOOTHING = 0.05; 
  const MOVE_SPEED = 0.12;
  const TURN_SPEED = 0.04;
  const ASCEND_SPEED = 0.08;
  const TILT_FACTOR = 0.3; // Forward pitch
  const BANK_FACTOR = 0.5; // Turn roll

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    
    // Rotate rotors
    if (gameState === GameState.PLAYING || gameState === GameState.LEVEL_COMPLETE) {
      if (rotorRef.current) rotorRef.current.rotation.y += 0.3;
      if (tailRotorRef.current) tailRotorRef.current.rotation.x += 0.3;
    }

    if (gameState !== GameState.PLAYING) return;

    // 1. Handle Yaw (Turning)
    let turnInput = 0;
    // REVERSED CONTROLS: Left gesture turns Right (-1), Right gesture turns Left (1)
    if (gesture === GestureType.LEFT) turnInput = -1;
    if (gesture === GestureType.RIGHT) turnInput = 1;
    
    yaw.current += turnInput * TURN_SPEED;

    // 2. Handle Velocity
    const targetVel = new THREE.Vector3(0, 0, 0);

    // Apply Forward Movement ONLY on Forward gesture.
    // Left/Right gestures now rotate the helicopter in place (Hover Turn).
    const isMovingForward = gesture === GestureType.FORWARD;

    if (isMovingForward) {
      // Move in the direction of Yaw (Z- is forward in local space)
      targetVel.x = -Math.sin(yaw.current) * MOVE_SPEED;
      targetVel.z = -Math.cos(yaw.current) * MOVE_SPEED;
    }

    if (gesture === GestureType.UP) {
      targetVel.y = ASCEND_SPEED;
    } else if (gesture === GestureType.DOWN) {
      targetVel.y = -ASCEND_SPEED;
    }

    // Apply inertia/smoothing to velocity
    velocity.current.lerp(targetVel, SMOOTHING);
    
    // Apply velocity to position
    groupRef.current.position.add(velocity.current);

    // 3. Handle Rotation/Tilt
    // Order: Y (Yaw) -> X (Pitch/Forward Tilt) -> Z (Roll/Bank)
    // We construct the quaternion or set euler order to ensure yaw is the base
    groupRef.current.rotation.order = 'YXZ'; 
    groupRef.current.rotation.y = yaw.current;
    
    // Pitch forward based on forward horizontal speed magnitude
    const horizontalSpeed = Math.sqrt(velocity.current.x**2 + velocity.current.z**2);
    // If moving forward, pitch down (negative X). 
    // We check dot product with forward vector to ensure we only pitch if actually moving forward
    const forwardDir = new THREE.Vector3(-Math.sin(yaw.current), 0, -Math.cos(yaw.current));
    const movingForward = velocity.current.dot(forwardDir) > 0.01;
    
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x, 
        movingForward ? horizontalSpeed * 5 * TILT_FACTOR : 0, 
        0.1
    );

    // Bank into turn (Roll)
    // If turning left (turnInput > 0), bank left (Z axis positive)
    groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        turnInput * BANK_FACTOR,
        0.1
    );

    // Notify parent
    onTransformChange(groupRef.current.position.clone(), yaw.current);
  });

  // Calculate Tank Liquid Position and Scale
  const liquidHeight = 0.5;
  const liquidScale = Math.max(0.01, tankFillRatio);
  const liquidPos = -0.25 + (liquidHeight * tankFillRatio) / 2;

  const isTankFull = tankFillRatio >= 0.99;
  const showMilk = (isFist && isTankFull) || gameState === GameState.LEVEL_COMPLETE;

  return (
    <group ref={groupRef} position={position}>
      {/* Body */}
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[0.4, 32, 32]} />
        <meshStandardMaterial color={COLORS.player} roughness={0.4} />
      </mesh>
      
      {/* Cockpit Window */}
      <mesh position={[0, 0.1, -0.25]} castShadow>
        <sphereGeometry args={[0.22, 32, 32]} />
        <meshStandardMaterial color="#333" roughness={0.2} />
      </mesh>

      {/* Tail */}
      <mesh position={[0, 0, 0.5]} castShadow>
        <cylinderGeometry args={[0.1, 0.05, 0.8]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color={COLORS.player} roughness={0.4} />
      </mesh>

      {/* Top Rotor */}
      <group position={[0, 0.45, 0]}>
         <mesh ref={rotorRef}>
            <boxGeometry args={[1.4, 0.02, 0.1]} />
            <meshStandardMaterial color="#333" />
         </mesh>
         <mesh position={[0, -0.05, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.1]} />
            <meshStandardMaterial color="#ccc" />
         </mesh>
      </group>

      {/* Tail Rotor */}
      <group position={[0, 0, 0.9]}>
        <mesh ref={tailRotorRef} rotation={[0, 0, Math.PI / 2]}>
           <boxGeometry args={[0.4, 0.02, 0.05]} />
           <meshStandardMaterial color="#333" />
        </mesh>
      </group>

      {/* Legs/Skids */}
      <mesh position={[0.25, -0.4, 0]}>
          <boxGeometry args={[0.05, 0.05, 0.8]} />
          <meshStandardMaterial color="#555" />
      </mesh>
      <mesh position={[-0.25, -0.4, 0]}>
          <boxGeometry args={[0.05, 0.05, 0.8]} />
          <meshStandardMaterial color="#555" />
      </mesh>

      {/* Tank on the side */}
      <group position={[0.35, -0.1, 0]}>
        {/* Glass Container */}
        <mesh>
            <cylinderGeometry args={[0.12, 0.12, 0.6, 16]} />
            <meshStandardMaterial color="#88ccff" transparent opacity={0.3} roughness={0.1} />
        </mesh>
        {/* Caps */}
        <mesh position={[0, 0.3, 0]}>
             <cylinderGeometry args={[0.13, 0.13, 0.05, 16]} />
             <meshStandardMaterial color="#555" />
        </mesh>
        <mesh position={[0, -0.3, 0]}>
             <cylinderGeometry args={[0.13, 0.13, 0.05, 16]} />
             <meshStandardMaterial color="#555" />
        </mesh>
        {/* Liquid */}
        <mesh position={[0, liquidPos, 0]} scale={[1, liquidScale, 1]}>
             <cylinderGeometry args={[0.1, 0.1, liquidHeight, 16]} />
             <meshStandardMaterial color={COLORS.milk} emissive={COLORS.milk} emissiveIntensity={0.2} />
        </mesh>
      </group>

      {/* Milk Effect */}
      {showMilk && (
        <MilkParticles />
      )}
    </group>
  );
};

const MilkParticles = () => {
    const count = 80;
    const mesh = useRef<THREE.InstancedMesh>(null);
    const dummy = useRef(new THREE.Object3D());
    const particles = useRef(new Array(count).fill(0).map(() => ({
        pos: new THREE.Vector3((Math.random() - 0.5) * 0.2 + 0.35, -0.4, (Math.random() - 0.5) * 0.2),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.2, -Math.random() * 0.2 - 0.1, (Math.random() - 0.5) * 0.2),
        scale: Math.random() * 0.2 + 0.1,
        life: Math.random()
    })));

    useFrame((state, delta) => {
        if (!mesh.current) return;
        
        particles.current.forEach((particle, i) => {
            if (particle.pos.y < -3 || particle.life <= 0) {
                 particle.pos.set((Math.random() - 0.5) * 0.2 + 0.35, -0.4, (Math.random() - 0.5) * 0.2);
                 particle.vel.set((Math.random() - 0.5) * 0.2, -Math.random() * 0.2 - 0.1, (Math.random() - 0.5) * 0.2);
                 particle.life = 1.0;
            }

            particle.pos.add(particle.vel);
            particle.life -= delta * 0.5;
            
            dummy.current.position.copy(particle.pos);
            dummy.current.scale.setScalar(particle.scale * particle.life);
            dummy.current.updateMatrix();
            mesh.current!.setMatrixAt(i, dummy.current.matrix);
        });
        mesh.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
            <sphereGeometry args={[0.3, 16, 16]} />
            <meshStandardMaterial color={COLORS.milk} roughness={0.2} transparent opacity={0.9} />
        </instancedMesh>
    )
}