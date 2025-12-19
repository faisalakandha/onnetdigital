import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useRef, useEffect, useState } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';

const STEPS = 5;
const ROTATE_TIME = 3; // each 72° rotation takes exactly this long
const HOLD_TIME = 1.1;   // each pause (including initial) lasts this long
const CYCLE_TIME = HOLD_TIME + ROTATE_TIME; // time per step: hold + rotate
const TOTAL_DURATION = STEPS * CYCLE_TIME;  // full loop: 5 * (0.2 + 0.6) = 4.0s

function AstroModel({ onSphereUpdate }) {
  const group = useRef();
  const sphereGroupRef = useRef();
  const { scene, animations } = useGLTF('/astro.glb');
  const { actions } = useAnimations(animations, group);
  const timeRef = useRef(0);
  const spheresRef = useRef([]);
  const sphere2IndexRef = useRef(-1);
  const lastLoggedStepRef = useRef(-1);

  useEffect(() => {
    console.log('🚀 === INITIALIZATION START ===');
    
    // Play all original GLB animations (for everything except group35)
    Object.values(actions).forEach((action) => {
      if (action) {
        action.play();
        console.log(`▶️  Playing animation: ${action.getClip().name}`);
      }
    });

    // Find and initialize group35
    scene.traverse((obj) => {
      if (obj.name === 'group35') {
        console.log('✅ Found group35');
        sphereGroupRef.current = obj;
        obj.quaternion.set(0, 0, 0, 1); // identity
        
        // Store all sphere children in order
        spheresRef.current = obj.children.filter(child => 
          child.name && child.name.toLowerCase().includes('sphere')
        );
        
        console.log(`📊 Total spheres found: ${spheresRef.current.length}`);
        spheresRef.current.forEach((sphere, idx) => {
          console.log(`   [${idx}] ${sphere.name}`);
        });
        
        // Find pSphere2's initial index (case-insensitive search)
        sphere2IndexRef.current = spheresRef.current.findIndex(
          sphere => sphere.name.toLowerCase() === 'psphere2'
        );
        
        console.log(`🎯 pSphere2 is at index: ${sphere2IndexRef.current}`);
        console.log('🚀 === INITIALIZATION COMPLETE ===\n');
      }
    });
  }, [actions, scene]);

  useFrame((_, delta) => {
    if (!sphereGroupRef.current || sphere2IndexRef.current === -1) return;

    timeRef.current += delta;
    const totalTime = timeRef.current % TOTAL_DURATION;

    // 🔒 Ensure step is always 0–4
    const currentStep = Math.floor(totalTime / CYCLE_TIME) % STEPS;
    const timeInCycle = totalTime % CYCLE_TIME;

    let angle;
    let phaseDescription = '';
    
    if (timeInCycle < HOLD_TIME) {
      // 🛑 HOLD at current step
      angle = -currentStep * (Math.PI * 2 / STEPS);
      phaseDescription = 'HOLDING';
    } else {
      // 🔄 ROTATE to next step (smoothly)
      const t = (timeInCycle - HOLD_TIME) / ROTATE_TIME; // 0 → 1
      angle = -(currentStep + t) * (Math.PI * 2 / STEPS);
      phaseDescription = `ROTATING (${(t * 100).toFixed(1)}%)`;
    }

    // Apply X-axis rotation (clockwise = negative angle)
    const half = angle / 2;
    sphereGroupRef.current.quaternion.set(
      Math.sin(half), // x
      0,              // y
      0,              // z
      Math.cos(half)  // w
    );

    // Calculate which sphere is now at sphere2's original position
    // Since we rotate clockwise (negative), spheres move "forward" in the array
    const rotationSteps = currentStep; // how many steps we've rotated
    const sphereAtSphere2Position = (sphere2IndexRef.current + rotationSteps) % spheresRef.current.length;
    const currentSphere = spheresRef.current[sphereAtSphere2Position];
    
    // Log detailed info when we transition to a new step
    if (currentStep !== lastLoggedStepRef.current && timeInCycle < HOLD_TIME) {
      lastLoggedStepRef.current = currentStep;
      
      console.log('\n╔═══════════════════════════════════════════════╗');
      console.log(`║  STEP ${currentStep + 1}/${STEPS} - New Position`);
      console.log('╠═══════════════════════════════════════════════╣');
      console.log(`║ Total Time Elapsed: ${totalTime.toFixed(2)}s`);
      console.log(`║ Rotation Steps: ${rotationSteps}`);
      console.log(`║ Angle (degrees): ${((angle * 180) / Math.PI).toFixed(1)}°`);
      console.log(`║ Phase: ${phaseDescription}`);
      console.log('╠═══════════════════════════════════════════════╣');
      console.log(`║ 🎯 SPHERE AT pSphere2'S POSITION:`);
      console.log(`║    Name: ${currentSphere?.name || 'Unknown'}`);
      console.log(`║    Original Index: ${sphereAtSphere2Position}`);
      console.log('╠═══════════════════════════════════════════════╣');
      console.log('║ ALL CURRENT POSITIONS:');
      
      spheresRef.current.forEach((sphere, originalIdx) => {
        const currentPositionIdx = (originalIdx - rotationSteps + spheresRef.current.length) % spheresRef.current.length;
        const marker = originalIdx === sphere2IndexRef.current ? '📍' : '  ';
        console.log(`║ ${marker} ${sphere.name} (orig idx ${originalIdx}) → position ${currentPositionIdx}`);
      });
      
      console.log('╚═══════════════════════════════════════════════╝\n');
    }
    
    // Update parent component with current sphere info
    if (onSphereUpdate && currentSphere) {
      onSphereUpdate({
        currentSphereName: currentSphere.name,
        currentStep: currentStep + 1,
        totalSteps: STEPS,
        phase: phaseDescription,
        angle: ((angle * 180) / Math.PI).toFixed(1),
        sphereIndex: sphereAtSphere2Position,
        allSpheres: spheresRef.current.map((s, idx) => ({
          name: s.name,
          originalIndex: idx,
          currentPosition: (idx - rotationSteps + spheresRef.current.length) % spheresRef.current.length
        }))
      });
    }
  });

  return <primitive ref={group} object={scene} />;
}

function App() {
  const [sphereInfo, setSphereInfo] = useState(null);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      {/* Info Overlay */}
      {sphereInfo && (
        <div style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          background: 'rgba(0, 0, 0, 0.85)',
          color: '#00ff00',
          padding: '20px',
          borderRadius: '10px',
          fontFamily: 'monospace',
          fontSize: '14px',
          zIndex: 1000,
          minWidth: '350px',
          border: '2px solid #00ff00',
          boxShadow: '0 0 20px rgba(0, 255, 0, 0.3)'
        }}>
          <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '15px', borderBottom: '2px solid #00ff00', paddingBottom: '10px' }}>
            🎯 pSphere2 POSITION TRACKER
          </div>
          
          <div style={{ marginBottom: '10px' }}>
            <strong>Current Sphere at pSphere2's position:</strong>
            <div style={{ fontSize: '20px', color: '#ffff00', marginTop: '5px' }}>
              {sphereInfo.currentSphereName}
            </div>
          </div>
          
          <div style={{ marginBottom: '10px' }}>
            <strong>Step:</strong> {sphereInfo.currentStep} / {sphereInfo.totalSteps}
          </div>
          
          <div style={{ marginBottom: '10px' }}>
            <strong>Phase:</strong> {sphereInfo.phase}
          </div>
          
          <div style={{ marginBottom: '10px' }}>
            <strong>Rotation Angle:</strong> {sphereInfo.angle}°
          </div>
          
          <div style={{ marginBottom: '10px' }}>
            <strong>Sphere Original Index:</strong> {sphereInfo.sphereIndex}
          </div>
          
          <div style={{ marginTop: '15px', borderTop: '1px solid #00ff00', paddingTop: '10px' }}>
            <strong>All Spheres:</strong>
            <div style={{ marginTop: '5px', fontSize: '12px' }}>
              {sphereInfo.allSpheres?.map((s, idx) => (
                <div key={idx} style={{ 
                  padding: '3px 5px',
                  background: s.name === sphereInfo.currentSphereName ? 'rgba(255, 255, 0, 0.2)' : 'transparent',
                  borderLeft: s.name === sphereInfo.currentSphereName ? '3px solid #ffff00' : 'none',
                  paddingLeft: s.name === sphereInfo.currentSphereName ? '8px' : '5px'
                }}>
                  {s.name === sphereInfo.currentSphereName ? '📍 ' : '   '}
                  {s.name} (orig: {s.originalIndex} → pos: {s.currentPosition})
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      
      <Canvas camera={{ position: [3, 2, 6], fov: 60 }}>
        <ambientLight intensity={1} />
        <pointLight position={[10, 10, 10]} />
        <Suspense fallback={null}>
          <AstroModel onSphereUpdate={setSphereInfo} />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default App;