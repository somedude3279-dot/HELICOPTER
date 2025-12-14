import React, { useState, useEffect, useRef } from 'react';
import { GameScene } from './components/GameScene';
import { UI } from './components/UI';
import { GameState, GestureType } from './types';
import { LEVEL_1 } from './constants';
import { initializeHandLandmarker, detectGesture } from './services/mediapipeService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [currentGesture, setCurrentGesture] = useState<GestureType>(GestureType.NONE);
  const [tankProgress, setTankProgress] = useState({ current: 0, total: 1 });
  const [gameKey, setGameKey] = useState(0); // Used to reset the game scene
  const [centerViewTrigger, setCenterViewTrigger] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const requestRef = useRef<number>(0);
  const landmarkerRef = useRef<any>(null);

  const startGame = async () => {
    setGameState(GameState.LOADING);
    try {
      // 1. Initialize MediaPipe
      const landmarker = await initializeHandLandmarker();
      landmarkerRef.current = landmarker;

      // 2. Setup Camera
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.addEventListener('loadeddata', predictWebcam);
      }
      
      setGameState(GameState.PLAYING);
      setScore(0);
      setTankProgress({ current: 0, total: 1 });
      setGameKey(0);
    } catch (err) {
      console.error("Failed to start game:", err);
      alert("Camera permission denied or not supported.");
      setGameState(GameState.MENU);
    }
  };

  const predictWebcam = () => {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;

    if (video && landmarker && gameState !== GameState.MENU) {
      const startTimeMs = performance.now();
      if (video.videoWidth > 0 && video.videoHeight > 0) {
          const results = landmarker.detectForVideo(video, startTimeMs);
          const gesture = detectGesture(results.landmarks);
          setCurrentGesture(gesture);
      }
      requestRef.current = requestAnimationFrame(predictWebcam);
    }
  };

  // Re-attach loop if state changes back to playing
  useEffect(() => {
    if (gameState === GameState.PLAYING && videoRef.current && landmarkerRef.current) {
        cancelAnimationFrame(requestRef.current);
        predictWebcam();
    }
  }, [gameState]);

  const handleRestart = () => {
    setScore(0);
    setTankProgress({ current: 0, total: 1 });
    setGameKey(prev => prev + 1); // Force re-mount of GameScene
    setGameState(GameState.PLAYING);
  };

  const handleCenterView = () => {
    setCenterViewTrigger(prev => prev + 1);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gray-100">
      {/* Hidden Video Element for MediaPipe */}
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        className="absolute top-0 left-0 opacity-0 pointer-events-none" 
        style={{ width: '320px', height: '240px' }}
      />
      
      {/* Webcam Preview - Top Right */}
      {gameState === GameState.PLAYING && (
        <div className="absolute top-4 right-4 w-32 h-24 rounded-xl overflow-hidden border-2 border-white shadow-lg z-20 bg-black rotate-y-180">
             <video 
                ref={(el) => {
                    if (el && videoRef.current) el.srcObject = videoRef.current.srcObject
                }} 
                autoPlay 
                playsInline
                muted
                className="w-full h-full object-cover transform scale-x-[-1]" 
            />
        </div>
      )}

      <UI 
        score={score} 
        gameState={gameState} 
        currentGesture={currentGesture}
        tankProgress={tankProgress}
        onStart={startGame}
        onRestart={handleRestart}
        onCenterView={handleCenterView}
      />
      
      <GameScene 
        key={gameKey}
        gameState={gameState} 
        gesture={currentGesture} 
        level={LEVEL_1}
        centerViewTrigger={centerViewTrigger}
        onAppleCollect={() => setScore(s => s + 10)}
        onTankUpdate={(c, t) => setTankProgress({ current: c, total: t })}
        onCrash={() => setGameState(GameState.GAME_OVER)}
        onLevelComplete={() => setGameState(GameState.LEVEL_COMPLETE)}
      />
    </div>
  );
};

export default App;