import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useRef, useEffect } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';

const STEPS = 5;
const ROTATE_TIME = 0.6; // each 72° rotation takes exactly this long
const HOLD_TIME = 0.2;   // each pause (including initial) lasts this long
const CYCLE_TIME = HOLD_TIME + ROTATE_TIME; // time per step: hold + rotate
const TOTAL_DURATION = STEPS * CYCLE_TIME;  // full loop: 5 * (0.2 + 0.6) = 4.0s

function AstroModel() {
  const group = useRef();
  const sphereGroupRef = useRef();
  const { scene, animations } = useGLTF('/astro.glb');
  const { actions } = useAnimations(animations, group);
  const timeRef = useRef(0);

  useEffect(() => {
    // Play all original GLB animations (for everything except group35)
    Object.values(actions).forEach((action) => action?.play());

    // Find and initialize group35
    scene.traverse((obj) => {
      if (obj.name === 'group35') {
        sphereGroupRef.current = obj;
        obj.quaternion.set(0, 0, 0, 1); // identity
      }
    });
  }, [actions, scene]);

  useFrame((_, delta) => {
    if (!sphereGroupRef.current) return;

    timeRef.current += delta;
    const totalTime = timeRef.current % TOTAL_DURATION;

    // 🔒 Ensure step is always 0–4
    const currentStep = Math.floor(totalTime / CYCLE_TIME) % STEPS;
    const timeInCycle = totalTime % CYCLE_TIME;

    let angle;
    if (timeInCycle < HOLD_TIME) {
      // 🛑 HOLD at current step
      angle = -currentStep * (Math.PI * 2 / STEPS);
    } else {
      // 🔄 ROTATE to next step (smoothly)
      const t = (timeInCycle - HOLD_TIME) / ROTATE_TIME; // 0 → 1
      angle = -(currentStep + t) * (Math.PI * 2 / STEPS);
    }

    // Apply X-axis rotation (clockwise = negative angle)
    const half = angle / 2;
    sphereGroupRef.current.quaternion.set(
      Math.sin(half), // x
      0,              // y
      0,              // z
      Math.cos(half)  // w
    );
  });

  return <primitive ref={group} object={scene} />;
}

function App() {
  return (
    <div id="canvas-container" style={{ width: '100vw', height: '100vh' }}>
      <Canvas camera={{ position: [3, 2, 6], fov: 60 }}>
        <ambientLight intensity={1} />
        <pointLight position={[10, 10, 10]} />
        <Suspense fallback={null}>
          <AstroModel />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default App;