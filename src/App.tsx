import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Trophy, RotateCcw } from 'lucide-react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 150;

const TRACKS = [
  { 
    id: 1, 
    title: "Cyber Drift", 
    artist: "AI Generator X", 
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", 
    cover: "https://images.unsplash.com/photo-1614729939124-032f0b56c9ce?auto=format&fit=crop&q=80&w=300&h=300" 
  },
  { 
    id: 2, 
    title: "Neon Nights", 
    artist: "AI Synth", 
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", 
    cover: "https://images.unsplash.com/photo-1557672172-298e090bd0f1?auto=format&fit=crop&q=80&w=300&h=300" 
  },
  { 
    id: 3, 
    title: "Grid Runner", 
    artist: "DeepMind Audio", 
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", 
    cover: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&q=80&w=300&h=300" 
  }
];

export default function App() {
  // --- Game State ---
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 15, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameRunning, setIsGameRunning] = useState(false);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  
  const directionRef = useRef(direction);

  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- Game Logic ---
  const generateFood = useCallback((currentSnake: { x: number, y: number }[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // Make sure food doesn't spawn on snake
      // eslint-disable-next-line no-loop-func
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setFood(generateFood(INITIAL_SNAKE));
    setIsGameRunning(true);
    setSpeed(INITIAL_SPEED);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        return;
      }

      // Prevent scrolling for arrow keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' && (gameOver || !isGameRunning)) {
        resetGame();
        return;
      }

      if (!isGameRunning || gameOver) return;

      const currentDir = directionRef.current;
      
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (currentDir.y === 0) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
          if (currentDir.y === 0) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
          if (currentDir.x === 0) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
          if (currentDir.x === 0) directionRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameRunning, gameOver]);

  useEffect(() => {
    if (!isGameRunning || gameOver) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        const newHead = {
          x: head.x + directionRef.current.x,
          y: head.y + directionRef.current.y
        };

        // Collision with walls
        if (
          newHead.x < 0 || 
          newHead.x >= GRID_SIZE || 
          newHead.y < 0 || 
          newHead.y >= GRID_SIZE
        ) {
          handleGameOver();
          return prevSnake;
        }

        // Collision with self
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          handleGameOver();
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Eat food
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => {
            const newScore = s + 10;
            // Increase speed slightly every 50 points
            if (newScore % 50 === 0) {
              setSpeed(prev => Math.max(50, prev - 10));
            }
            return newScore;
          });
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        setDirection(directionRef.current);
        return newSnake;
      });
    };

    const gameInterval = setInterval(moveSnake, speed);
    return () => clearInterval(gameInterval);
  }, [isGameRunning, gameOver, food, generateFood, speed]);

  const handleGameOver = () => {
    setGameOver(true);
    setIsGameRunning(false);
    if (score > highScore) {
      setHighScore(score);
    }
  };

  // --- Music Logic ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play().catch(e => {
        // Handle autoplay policy errors
        console.error("Audio playback failed:", e);
        setIsPlaying(false);
      });
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleTrackEnded = () => {
    nextTrack();
  };

  const currentTrack = TRACKS[currentTrackIndex];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center font-sans tracking-wide p-4">
      
      {/* Hidden Audio Element */}
      <audio 
        ref={audioRef}
        src={currentTrack.url}
        onEnded={handleTrackEnded}
      />

      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left Column: Player & Game Info */}
        <div className="flex flex-col gap-6 lg:col-span-1">
          {/* Title */}
          <div className="text-center lg:text-left space-y-2">
            <h1 className="text-4xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-fuchsia-400 to-cyan-400 drop-shadow-[0_0_10px_rgba(232,121,249,0.5)]">
              NEON SNAKE
            </h1>
            <p className="text-slate-400 text-sm font-mono tracking-widest uppercase">Grid Runner Edition</p>
          </div>

          {/* Score Board */}
          <div className="bg-slate-900/50 backdrop-blur-md border border-slate-800 rounded-2xl p-6 flex flex-col gap-4 shadow-[0_0_30px_rgba(0,0,0,0.5)]">
            <div className="flex justify-between items-center bg-slate-950/80 p-4 rounded-xl border border-slate-800/80">
              <span className="text-slate-500 font-mono text-sm uppercase">Current Score</span>
              <span className="text-cyan-400 font-mono text-3xl font-bold drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]">{score}</span>
            </div>
            <div className="flex justify-between items-center bg-slate-950/80 p-4 rounded-xl border border-slate-800/80">
              <span className="flex items-center gap-2 text-slate-500 font-mono text-sm uppercase">
                <Trophy className="w-4 h-4 text-fuchsia-500" />
                High Score
              </span>
              <span className="text-fuchsia-400 font-mono text-3xl font-bold drop-shadow-[0_0_8px_rgba(232,121,249,0.5)]">{highScore}</span>
            </div>
            
            {!isGameRunning && !gameOver && (
              <button 
                onClick={resetGame}
                className="mt-4 w-full py-3 rounded-xl bg-cyan-500/10 border border-cyan-500/50 text-cyan-400 font-bold uppercase tracking-widest hover:bg-cyan-500 hover:text-slate-950 transition-all duration-300 shadow-[0_0_15px_rgba(34,211,238,0.2)] hover:shadow-[0_0_25px_rgba(34,211,238,0.6)]"
              >
                Start Game (Space)
              </button>
            )}
            
            {gameOver && (
              <button 
                onClick={resetGame}
                className="mt-4 w-full py-3 rounded-xl flex items-center justify-center gap-2 bg-fuchsia-500/10 border border-fuchsia-500/50 text-fuchsia-400 font-bold uppercase tracking-widest hover:bg-fuchsia-500 hover:text-slate-950 transition-all duration-300 shadow-[0_0_15px_rgba(232,121,249,0.2)] hover:shadow-[0_0_25px_rgba(232,121,249,0.6)]"
              >
                <RotateCcw className="w-5 h-5" />
                Play Again
              </button>
            )}
          </div>

          {/* Music Player */}
          <div className="bg-slate-900/50 backdrop-blur-md border border-slate-800 rounded-2xl p-6 flex flex-col gap-6 relative overflow-hidden group shadow-[0_0_30px_rgba(0,0,0,0.5)]">
            {/* Animated Player Background */}
            <div 
              className="absolute inset-0 opacity-20 bg-cover bg-center transition-all duration-1000 group-hover:scale-105 group-hover:opacity-30 blur-sm"
              style={{ backgroundImage: `url(${currentTrack.cover})` }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent" />
            
            <div className="relative z-10 flex gap-4 items-center">
              <img 
                src={currentTrack.cover} 
                alt="Album Art" 
                className={`w-20 h-20 rounded-lg shadow-lg border-2 border-slate-800 object-cover ${isPlaying ? 'animate-[spin_10s_linear_infinite]' : ''}`}
                style={{ borderRadius: isPlaying ? '50%' : '0.5rem', transition: 'border-radius 0.3s' }}
              />
              <div className="overflow-hidden flex-1">
                <p className="text-xs font-mono text-cyan-400 tracking-wider mb-1 uppercase drop-shadow-[0_0_5px_rgba(34,211,238,0.8)]">Now Playing</p>
                <h3 className="font-bold text-lg leading-tight truncate">{currentTrack.title}</h3>
                <p className="text-slate-400 text-sm truncate">{currentTrack.artist}</p>
              </div>
            </div>

            <div className="relative z-10 flex flex-col gap-4">
              {/* Controls */}
              <div className="flex justify-center items-center gap-6">
                <button onClick={prevTrack} className="text-slate-400 hover:text-cyan-400 transition-colors">
                  <SkipBack className="w-6 h-6" />
                </button>
                <button 
                  onClick={togglePlay} 
                  className="w-14 h-14 rounded-full flex items-center justify-center bg-gradient-to-tr from-fuchsia-600 to-cyan-500 text-white shadow-[0_0_20px_rgba(232,121,249,0.4)] hover:shadow-[0_0_30px_rgba(34,211,238,0.6)] hover:scale-105 transition-all"
                >
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
                </button>
                <button onClick={nextTrack} className="text-slate-400 hover:text-cyan-400 transition-colors">
                  <SkipForward className="w-6 h-6" />
                </button>
              </div>
              
              {/* Volume */}
              <div className="flex items-center gap-3 bg-slate-950/80 px-4 py-2 rounded-full border border-slate-800/80">
                <Volume2 className="w-4 h-4 text-slate-500" />
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.01" 
                  value={volume} 
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Game Board */}
        <div className="lg:col-span-2 flex justify-center items-center">
          <div className="relative p-2 rounded-2xl bg-slate-900 border border-slate-800 shadow-[0_0_40px_rgba(0,0,0,0.8)]">
            
            {/* Grid Container */}
            <div 
              className="grid gap-[2px] bg-slate-950/50 p-2 rounded-xl relative"
              style={{ 
                gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
                width: 'min(100vw - 3rem, 600px)',
                height: 'min(100vw - 3rem, 600px)'
              }}
            >
              {/* Game Over Overlay */}
              {gameOver && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm rounded-xl">
                  <h2 className="text-5xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-red-500 to-fuchsia-500 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]">SYSTEM FAILURE</h2>
                  <p className="text-slate-400 mt-2 font-mono">Final Score: {score}</p>
                </div>
              )}

              {/* Rendering Grid Cells */}
              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, index) => {
                const x = index % GRID_SIZE;
                const y = Math.floor(index / GRID_SIZE);
                
                const isSnakeHead = snake[0].x === x && snake[0].y === y;
                const isSnakeBody = snake.slice(1).some(segment => segment.x === x && segment.y === y);
                const isFood = food.x === x && food.y === y;

                return (
                  <div 
                    key={index}
                    className={`
                      w-full h-full rounded-[2px] transition-all duration-75
                      ${isSnakeHead ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)] z-10 scale-110 rounded-sm' : ''}
                      ${isSnakeBody ? 'bg-cyan-500/80 shadow-[0_0_5px_rgba(34,211,238,0.4)]' : ''}
                      ${isFood ? 'bg-fuchsia-500 shadow-[0_0_15px_rgba(232,121,249,1)] scale-75 rounded-full animate-pulse z-10' : ''}
                      ${!isSnakeHead && !isSnakeBody && !isFood ? 'bg-slate-900/30 border border-slate-800/20' : ''}
                    `}
                  />
                );
              })}
            </div>
            
            {/* Desktop Controls Hint Container */}
            <div className="absolute -bottom-12 left-0 right-0 flex justify-center opacity-50">
              <p className="text-xs font-mono text-slate-400 uppercase tracking-widest hidden md:block">
                Use WASD or Arrow Keys to move
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

