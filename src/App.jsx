import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useRef, useEffect } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';

// Timing for custom group35 animation
const STEPS = 5;
const ROTATE_TIME = 3.2;
const HOLD_TIME = 0.8;
const STEP_TIME = ROTATE_TIME + HOLD_TIME;
const TOTAL_CUSTOM_DURATION = STEPS * STEP_TIME; // 4.0s

function AstroModel() {
  const group = useRef();
  const sphereGroupRef = useRef();
  const { scene, animations } = useGLTF('/astro.glb');
  const { actions } = useAnimations(animations, group); // play animations on the whole scene

  const timeRef = useRef(0);

  useEffect(() => {
    // Play all GLB animations
    Object.values(actions).forEach((action) => {
      action?.play();
    });

    // Find and initialize group35 (will be manually controlled)
    scene.traverse((obj) => {
      if (obj.name === 'group35') {
        sphereGroupRef.current = obj;
        obj.quaternion.set(0, 0, 0, 1); // ensure valid start
      }
    });
  }, [actions, scene]);

  useFrame((_, delta) => {
    // Play custom animation ONLY on group35
    if (!sphereGroupRef.current) return;

    timeRef.current += delta;
    const localTime = timeRef.current % TOTAL_CUSTOM_DURATION;

    const currentStep = Math.floor(localTime / STEP_TIME);
    const timeInStep = localTime % STEP_TIME;

    let angle;
    if (timeInStep <= ROTATE_TIME) {
      const t = timeInStep / ROTATE_TIME;
      angle = -(currentStep + t) * (Math.PI * 2 / STEPS); // negative = opposite direction
    } else {
      angle = -(currentStep + 1) * (Math.PI * 2 / STEPS);
    }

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