import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { GestureType } from '../types';

let handLandmarker: HandLandmarker | undefined = undefined;
let runningMode: 'IMAGE' | 'VIDEO' = 'VIDEO';

export const initializeHandLandmarker = async () => {
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
  );
  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
      delegate: "GPU"
    },
    runningMode: runningMode,
    numHands: 1
  });
  return handLandmarker;
};

export const detectGesture = (landmarks: any[]): GestureType => {
  if (!landmarks || landmarks.length === 0) return GestureType.NONE;

  const hand = landmarks[0];
  const wrist = hand[0];

  const distSq = (p1: any, p2: any) => {
    return Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2) + Math.pow(p1.z - p2.z, 2);
  };

  // Check if a finger is closed (Tip closer to wrist than MCP is)
  const isClosed = (tipIdx: number, mcpIdx: number) => {
      const tip = hand[tipIdx];
      const mcp = hand[mcpIdx];
      return distSq(tip, wrist) < distSq(mcp, wrist);
  }

  const indexClosed = isClosed(8, 5);
  const middleClosed = isClosed(12, 9);
  const ringClosed = isClosed(16, 13);
  const pinkyClosed = isClosed(20, 17);

  // Thumbs Up Detection (Forward Alternate)
  if (middleClosed && ringClosed && pinkyClosed) {
      const thumbTip = hand[4];
      const pinkyMCP = hand[17];
      
      const isThumbExtended = distSq(thumbTip, pinkyMCP) > 0.08; 
      const isThumbUp = thumbTip.y < wrist.y - 0.05;

      if (isThumbExtended && isThumbUp) {
          return GestureType.FORWARD;
      }
      
      // Fist Detection (Release)
      if (indexClosed && !isThumbExtended) {
          return GestureType.FIST;
      }
  }

  // Pointing Detection (Up/Down)
  // Condition: Index Open, Middle Closed. 
  if (!indexClosed && middleClosed) {
      const indexTip = hand[8];
      const yDiff = indexTip.y - wrist.y;

      // High Sensitivity Settings
      // Up: Tip slightly above wrist (-0.05)
      // Down: Tip virtually parallel or slightly below wrist (0.01)
      if (yDiff < -0.05) return GestureType.UP;
      if (yDiff > 0.01) return GestureType.DOWN;
  }

  // Open Hand Detection (Forward/Steer)
  // Condition: Index Open AND Middle Open.
  if (!indexClosed && !middleClosed) {
      const indexTip = hand[8];
      const xDiff = indexTip.x - wrist.x;
      
      // High Sensitivity for Steering
      // Reduced threshold to 0.06 to detect very subtle tilts
      if (xDiff < -0.06) return GestureType.LEFT;
      if (xDiff > 0.06) return GestureType.RIGHT;
      
      return GestureType.FORWARD;
  }

  return GestureType.NONE;
};