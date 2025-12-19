import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useRef, useEffect } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// Timing parameters
const STEPS = 5;
const ROTATE_TIME = 0.6; // seconds to rotate 72°
const HOLD_TIME = 0.2;   // seconds to pause after each step
const STEP_TIME = ROTATE_TIME + HOLD_TIME; // 0.8s per step
const TOTAL_DURATION = STEPS * STEP_TIME;  // 4.0s

function AstroModel() {
  const group = useRef();
  const sphereGroupRef = useRef();
  const { scene } = useGLTF('/astro.glb');
  const timeRef = useRef(0);

  useEffect(() => {
    scene.traverse((obj) => {
      if (obj.name === 'group35') {
        sphereGroupRef.current = obj;
        obj.quaternion.set(0, 0, 0, 1); // identity
      }
    });
  }, [scene]);

  useFrame((_, delta) => {
    if (!sphereGroupRef.current) return;

    timeRef.current += delta;
    let localTime = timeRef.current % TOTAL_DURATION;

    // Determine current step (0 to 4)
    const currentStep = Math.floor(localTime / STEP_TIME);
    const timeInStep = localTime % STEP_TIME;

    let angle;
    if (timeInStep <= ROTATE_TIME) {
      // Interpolate rotation during ROTATE_TIME
      const t = timeInStep / ROTATE_TIME; // 0 → 1
      // Rotate to next step (negative = opposite direction)
      angle = -(currentStep + t) * (Math.PI * 2 / STEPS);
    } else {
      // Hold at the end of the step
      angle = -(currentStep + 1) * (Math.PI * 2 / STEPS);
    }

    // Convert to quaternion (X-axis rotation)
    const half = angle / 2;
    sphereGroupRef.current.quaternion.set(
      Math.sin(half),
      0,
      0,
      Math.cos(half)
    );
  });

  return <primitive ref={group} object={scene} />;
}

function App() {
  return (
    <div id="canvas-container">
      <Canvas style={{ backgroundColor: 'deepskyblue' }} camera={{ position: [3, 2, 6], fov: 60 }}>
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