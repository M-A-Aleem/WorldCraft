import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { PointerLockControls, PerspectiveCamera, Environment, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { GeneratedContent, MediaType, ThemeType } from '../types';

interface ThreeWorldProps {
  content: GeneratedContent;
  onExit: () => void;
}

// --- CONFIGURATION ---
const WORLD_RADIUS = 4000; // Massive scale to prevent reaching the edge quickly
const PLAYER_HEIGHT = 5.0; // Slightly higher to feel like eye-level in a large world

// 12. Skybox & Light (The Video World)
const SkyboxAndLight = ({ content }: { content: GeneratedContent }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [videoTexture, setVideoTexture] = useState<THREE.VideoTexture | null>(null);

  const imageTexture = useTexture(content.type === MediaType.IMAGE ? content.url : "");
  if (content.type === MediaType.IMAGE) {
     imageTexture.mapping = THREE.EquirectangularReflectionMapping;
     imageTexture.colorSpace = THREE.SRGBColorSpace;
  }

  useEffect(() => {
    if (content.type === MediaType.VIDEO) {
      const vid = document.createElement('video');
      vid.src = content.url;
      vid.crossOrigin = 'Anonymous';
      vid.loop = true;
      vid.muted = true;
      vid.playsInline = true;
      vid.play().then(() => {
        const texture = new THREE.VideoTexture(vid);
        texture.mapping = THREE.EquirectangularReflectionMapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        setVideoTexture(texture);
      }).catch(e => console.error("Video play failed", e));

      return () => {
        vid.pause();
        vid.src = '';
        vid.remove();
      };
    }
  }, [content.url, content.type]);

  const activeTexture = content.type === MediaType.VIDEO ? videoTexture : imageTexture;

  return (
    <group>
      {/* Environment lighting to match the video */}
      {activeTexture && <Environment map={activeTexture} background={false} />}
      
      {/* The World Sphere */}
      <mesh ref={meshRef} scale={[-1, 1, 1]} rotation={[0, -Math.PI / 2, 0]}>
        <sphereGeometry args={[WORLD_RADIUS, 64, 40]} />
        <meshBasicMaterial 
            side={THREE.BackSide} 
            toneMapped={false} 
            map={activeTexture || undefined} 
        />
      </mesh>
    </group>
  );
};


// --- Physics & Movement Controller ---
const PlayerController = ({ 
  setMode
}: { 
  setMode: (m: 'WALK' | 'FLY') => void
}) => {
  const { camera } = useThree();
  const [move, setMove] = useState({ w: false, s: false, a: false, d: false, shift: false, space: false, control: false });
  const [isFlying, setIsFlying] = useState(false);
  
  const velocity = useRef(new THREE.Vector3(0, 0, 0));
  const isGrounded = useRef(true);
  
  const WALK_SPEED = 80.0;
  const RUN_SPEED = 200.0;
  const JUMP_FORCE = 30.0;
  const GRAVITY = 80.0;
  const FRICTION = 10.0; // High friction for instant stopping (no sliding/drift)
  const AIR_RESISTANCE = 2.0;

  useEffect(() => {
    setMode(isFlying ? 'FLY' : 'WALK');
    velocity.current.set(0, 0, 0); 
  }, [isFlying, setMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd'].includes(key)) setMove(prev => ({ ...prev, [key]: true }));
      if (e.key === 'Shift') setMove(prev => ({ ...prev, shift: true }));
      if (e.key === ' ') setMove(prev => ({ ...prev, space: true }));
      if (e.key === 'Control') setMove(prev => ({ ...prev, control: true }));
      if (key === 'f') setIsFlying(prev => !prev);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd'].includes(key)) setMove(prev => ({ ...prev, [key]: false }));
      if (e.key === 'Shift') setMove(prev => ({ ...prev, shift: false }));
      if (e.key === ' ') setMove(prev => ({ ...prev, space: false }));
      if (e.key === 'Control') setMove(prev => ({ ...prev, control: false }));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useFrame((state, delta) => {
    const isSprinting = move.shift;
    const targetSpeed = isSprinting ? RUN_SPEED : WALK_SPEED;
    
    // Calculate input direction
    const inputVector = new THREE.Vector3(
      Number(move.d) - Number(move.a),
      0,
      Number(move.s) - Number(move.w)
    );
    
    // Normalize input
    if (inputVector.length() > 0) inputVector.normalize();

    // Apply camera rotation to input
    const euler = new THREE.Euler(0, camera.rotation.y, 0);
    if (isFlying) euler.set(camera.rotation.x, camera.rotation.y, camera.rotation.z);
    inputVector.applyEuler(euler);

    // Acceleration logic
    const accel = isFlying ? targetSpeed * 4 : (isGrounded.current ? targetSpeed * 5 : targetSpeed * 0.5);
    
    // Apply velocity changes based on input
    if (isFlying) {
      velocity.current.addScaledVector(inputVector, accel * delta);
      if (move.space) velocity.current.y += accel * delta;
      if (move.control) velocity.current.y -= accel * delta;
      velocity.current.multiplyScalar(1 - delta * 2);
    } else {
      // Only apply force if input exists
      if (inputVector.length() > 0) {
        velocity.current.x += inputVector.x * accel * delta;
        velocity.current.z += inputVector.z * accel * delta;
      }
      
      velocity.current.y -= GRAVITY * delta; 

      if (isGrounded.current && move.space) {
        velocity.current.y = JUMP_FORCE;
        isGrounded.current = false;
      }

      // Strong friction to stop drift
      const damping = Math.exp(-(isGrounded.current ? FRICTION : AIR_RESISTANCE) * delta);
      velocity.current.x *= damping;
      velocity.current.z *= damping;
      
      // Stop completely if very slow and no input (Fixes micro-drift)
      if (isGrounded.current && inputVector.length() === 0 && velocity.current.lengthSq() < 0.1) {
          velocity.current.set(0, velocity.current.y, 0);
      }
    }

    const displacement = velocity.current.clone().multiplyScalar(delta);
    const candidatePos = camera.position.clone().add(displacement);

    // Keep player within the world sphere (Boundary Check)
    const dist = new THREE.Vector2(candidatePos.x, candidatePos.z).length();
    if (dist < WORLD_RADIUS - 100) {
        camera.position.copy(candidatePos);
    } else {
        // Hit wall logic - slide
        camera.position.y = candidatePos.y;
    }

    // Ground collision
    if (!isFlying) {
      if (camera.position.y <= PLAYER_HEIGHT) {
        camera.position.y = PLAYER_HEIGHT;
        velocity.current.y = 0;
        isGrounded.current = true;
      } else {
        isGrounded.current = false;
      }
    }

    // --- NO HEAD BOB / TILT (STABLE CAMERA) ---
    // User requested "stable in the 3d world"
    // We strictly maintain Y height when grounded.
    if (!isFlying && isGrounded.current) {
        camera.position.y = PLAYER_HEIGHT;
    }

    // 3. Dynamic FOV (Subtle effect only)
    const speed = new THREE.Vector2(velocity.current.x, velocity.current.z).length();
    const targetFov = 75 + Math.min(speed / RUN_SPEED * 10, 15);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, delta * 5);
      camera.updateProjectionMatrix();
    }
  });

  return null;
};

// --- Main Component ---
const ThreeWorld: React.FC<ThreeWorldProps> = ({ content, onExit }) => {
  const [isLocked, setIsLocked] = useState(false);
  const [mode, setMode] = useState<'WALK' | 'FLY'>('WALK');

  return (
    <div className="w-full h-screen relative bg-black">
      <Canvas shadows>
        {/* Increased Far Plane to see the massive sphere */}
        <PerspectiveCamera makeDefault position={[0, PLAYER_HEIGHT, 0]} fov={75} near={0.1} far={WORLD_RADIUS * 2} />
        
        <React.Suspense fallback={null}>
            {/* The Video World */}
            <SkyboxAndLight content={content} />
        </React.Suspense>
        
        {/* Logic */}
        <PlayerController setMode={setMode} />
        <PointerLockControls onLock={() => setIsLocked(true)} onUnlock={() => setIsLocked(false)} />
      </Canvas>

      {/* UI Overlay */}
      <div className="absolute top-6 left-6 z-10 flex gap-4">
         <button 
           onClick={onExit}
           className="bg-black/50 hover:bg-black/80 text-white border border-white/20 backdrop-blur-md px-6 py-2 rounded-full transition-all duration-300 flex items-center gap-2 pointer-events-auto"
         >
           <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
           Exit World
         </button>
         
         <div className="bg-black/50 text-white border border-white/20 backdrop-blur-md px-4 py-2 rounded-full flex items-center gap-2 pointer-events-none">
            <span className={`w-2 h-2 rounded-full ${mode === 'WALK' ? 'bg-green-400' : 'bg-blue-400'}`}></span>
            <span className="text-sm font-semibold tracking-wide">{mode} MODE</span>
         </div>
      </div>

      {!isLocked && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-20 pointer-events-none">
          <div className="text-center text-white p-6 bg-black/60 border border-white/20 rounded-2xl shadow-2xl">
            <h2 className="text-2xl font-bold mb-2">Click to Enter Video World</h2>
            <div className="flex flex-col gap-2 mt-4">
               <div className="flex gap-4 justify-center text-sm text-gray-300">
                  <span className="flex items-center gap-1"><kbd className="bg-white/10 px-2 py-1 rounded">W</kbd><kbd className="bg-white/10 px-2 py-1 rounded">A</kbd><kbd className="bg-white/10 px-2 py-1 rounded">S</kbd><kbd className="bg-white/10 px-2 py-1 rounded">D</kbd> Move</span>
                  <span className="flex items-center gap-1"><kbd className="bg-white/10 px-2 py-1 rounded">SHIFT</kbd> Sprint</span>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ThreeWorld;