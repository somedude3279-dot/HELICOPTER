import React from 'react';
import { GameState, GestureType } from '../types';

interface UIProps {
  score: number;
  gameState: GameState;
  currentGesture: GestureType;
  tankProgress: { current: number, total: number };
  onStart: () => void;
  onRestart: () => void;
  onCenterView: () => void;
}

export const UI: React.FC<UIProps> = ({ score, gameState, currentGesture, tankProgress, onStart, onRestart, onCenterView }) => {
  const isTankFull = tankProgress.total > 0 && tankProgress.current === tankProgress.total;
  const percentage = tankProgress.total > 0 ? (tankProgress.current / tankProgress.total) * 100 : 0;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 z-10">
      
      {/* Top Left: Score */}
      <div className="absolute top-6 left-6">
        <div className="bg-white/80 backdrop-blur-md p-4 rounded-2xl shadow-lg border border-white/50">
          <h1 className="text-2xl font-black text-gray-800 tracking-tight">HELI-GESTURE</h1>
          <p className="text-sm text-gray-500 font-bold">Score: <span className="text-orange-500 text-xl">{score}</span></p>
        </div>
      </div>
      
      {/* Top Right Cluster */}
      {/* Current Input: Left of Camera (Camera is w-32 approx 8rem + gap) */}
      <div className="absolute top-6 right-40">
        <div className="bg-white/80 backdrop-blur-md p-3 rounded-2xl shadow-lg border border-white/50 flex flex-col items-center gap-1">
          <span className="text-xs uppercase font-bold text-gray-400">Current Input</span>
          <div className="h-8 flex items-center justify-center">
             <span className={`text-lg font-bold px-3 py-1 rounded-full ${
               currentGesture === GestureType.NONE ? 'bg-gray-200 text-gray-400' : 'bg-orange-100 text-orange-600'
             }`}>
               {currentGesture === GestureType.NONE ? 'HOVER' : currentGesture}
             </span>
          </div>
        </div>
      </div>

      {/* Tank Status Bar: Below Camera (Camera is top-4 h-24 -> ends at ~7rem/112px) */}
      {gameState === GameState.PLAYING && (
          <div className="absolute top-32 right-4 flex flex-col gap-1 w-48 bg-white/80 backdrop-blur-md p-4 rounded-2xl shadow-lg border border-white/50">
              <div className="flex justify-between items-end mb-1">
                 <span className="text-xs font-bold text-gray-500 uppercase">Internal Tank</span>
                 <span className={`text-sm font-black ${isTankFull ? 'text-green-500' : 'text-gray-800'}`}>
                    {tankProgress.current} / {tankProgress.total}
                 </span>
              </div>
              <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden border border-gray-100">
                  <div 
                    className={`h-full transition-all duration-500 ease-out ${isTankFull ? 'bg-green-500' : 'bg-blue-400'}`}
                    style={{ width: `${percentage}%` }}
                  />
              </div>
              {isTankFull && (
                  <div className="mt-2 text-xs font-bold text-green-600 text-center animate-pulse">
                      TANK FULL!
                  </div>
              )}
          </div>
      )}

      {/* Bottom Left: Guides & Center View */}
      <div className="absolute bottom-6 left-6 flex flex-col gap-4">
          
          {gameState === GameState.PLAYING && (
            <div className="flex flex-col gap-2">
                <GuideCard label="Open Hand (Fly & Steer)" icon="🖐️" />
                <GuideCard label="Point Up/Down (Altitude)" icon="☝️👇" />
                <GuideCard label="Neutral/Remove (Hover)" icon="⏸️" />
                <GuideCard 
                    label={isTankFull ? "Fist (Release)" : "Tank Not Full (Locked)"} 
                    icon="✊" 
                    active={isTankFull}
                    disabled={!isTankFull}
                />
            </div>
          )}

          {gameState === GameState.PLAYING && (
            <button 
                onClick={onCenterView}
                className="pointer-events-auto bg-white/90 backdrop-blur-md px-6 py-3 rounded-xl shadow-lg border border-white/50 font-bold text-gray-700 hover:bg-white hover:scale-105 transition-all active:scale-95 flex items-center gap-2 w-max"
            >
                <span>🎯</span> Center View
            </button>
          )}
      </div>

      {/* Menus */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-auto z-50">
        {gameState === GameState.MENU && (
          <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl text-center max-w-md border-4 border-orange-100">
            <div className="w-20 h-20 bg-orange-500 rounded-full mx-auto mb-6 flex items-center justify-center text-4xl shadow-inner">
              🚁
            </div>
            <h2 className="text-3xl font-black text-gray-800 mb-2">Ready to Fly?</h2>
            <p className="text-gray-500 mb-8 leading-relaxed">
              Enable your camera to control the helicopter with your hand. 
              <br/><br/>
              <b>🖐️ Open Hand</b> to Fly Forward & Steer
              <br/>
              <b>☝️ Point Up/Down</b> to Ascend/Descend
              <br/>
              <b>⏸️ Neutral</b> to Hover
              <br/>
              <b>✊ Fist</b> to Release Payload
            </p>
            <button 
              onClick={onStart}
              className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold text-lg hover:scale-105 hover:shadow-xl transition-all active:scale-95"
            >
              Start Engines
            </button>
          </div>
        )}

        {gameState === GameState.LOADING && (
          <div className="bg-white/90 p-8 rounded-3xl shadow-xl">
             <div className="animate-spin text-4xl mb-2">⚙️</div>
             <p className="font-bold text-gray-600">Initializing Vision...</p>
          </div>
        )}

        {gameState === GameState.GAME_OVER && (
          <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl text-center border-4 border-red-100">
            <h2 className="text-4xl font-black text-red-500 mb-2">CRASH!</h2>
            <p className="text-gray-500 mb-6">You hit an obstacle.</p>
            <button 
              onClick={onRestart}
              className="px-8 py-3 bg-red-500 text-white rounded-xl font-bold shadow-lg hover:bg-red-600 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {gameState === GameState.LEVEL_COMPLETE && (
          <div className="bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl text-center border-4 border-green-100 animate-bounce">
            <h2 className="text-4xl font-black text-green-500 mb-2">DELIVERED!</h2>
            <p className="text-gray-500 mb-6">Milk substance released successfully.</p>
            <button 
              onClick={onRestart}
              className="px-8 py-3 bg-green-500 text-white rounded-xl font-bold shadow-lg hover:bg-green-600 transition-colors"
            >
              Replay Level
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const GuideCard: React.FC<{label: string, icon: string, active?: boolean, disabled?: boolean}> = ({label, icon, active = true, disabled = false}) => (
    <div className={`backdrop-blur-md px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-colors ${
        disabled 
        ? 'bg-gray-800/30 text-gray-400' 
        : active 
            ? 'bg-black/50 text-white' 
            : 'bg-black/50 text-white'
    } ${active && !disabled && label.includes("RELEASE") ? 'animate-pulse bg-green-600/80' : ''}`}>
        <span className="text-lg">{icon}</span> {label}
    </div>
)
