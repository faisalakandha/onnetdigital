import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useRef, useEffect, useState } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';

const STEPS = 5;
const BASE_ROTATE_TIME = 3; // base rotation time
const BASE_HOLD_TIME = 1.1;
const ANIMATION_DURATION = 1.0; // animation duration for click-to-move

function AstroModel({ onSphereUpdate, speedMultiplier, targetSphere, onAnimationComplete }) {
  const group = useRef();
  const sphereGroupRef = useRef();
  const { scene, animations } = useGLTF('/astro.glb');
  const { actions } = useAnimations(animations, group);
  const timeRef = useRef(0);
  const spheresRef = useRef([]);
  const sphere2IndexRef = useRef(-1);
  const lastLoggedStepRef = useRef(-1);
  
  // Animation state for click-to-move
  const isAnimatingRef = useRef(false);
  const animationStartTimeRef = useRef(0);
  const animationStartAngleRef = useRef(0);
  const animationTargetAngleRef = useRef(0);
  const animationStartStepRef = useRef(0);

  useEffect(() => {
    console.log('🚀 === INITIALIZATION START ===');
    
    // Play all original GLB animations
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
        obj.quaternion.set(0, 0, 0, 1);
        
        spheresRef.current = obj.children.filter(child => 
          child.name && child.name.toLowerCase().includes('sphere')
        );
        
        console.log(`📊 Total spheres found: ${spheresRef.current.length}`);
        spheresRef.current.forEach((sphere, idx) => {
          console.log(`   [${idx}] ${sphere.name}`);
        });
        
        sphere2IndexRef.current = spheresRef.current.findIndex(
          sphere => sphere.name.toLowerCase() === 'psphere2'
        );
        
        console.log(`🎯 pSphere2 is at index: ${sphere2IndexRef.current}`);
        console.log('🚀 === INITIALIZATION COMPLETE ===\n');
      }
    });
  }, [actions, scene]);

  // Handle click-to-move animation
  useEffect(() => {
    if (targetSphere && !isAnimatingRef.current) {
      const targetIndex = spheresRef.current.findIndex(
        s => s.name === targetSphere
      );
      
      if (targetIndex !== -1 && targetIndex !== sphere2IndexRef.current) {
        console.log(`\n🎬 Starting animation to move ${targetSphere} to pSphere2's position`);
        
        // Calculate current angle and step
        const CYCLE_TIME = BASE_HOLD_TIME + BASE_ROTATE_TIME / speedMultiplier;
        const totalTime = timeRef.current % (STEPS * CYCLE_TIME);
        const currentStep = Math.floor(totalTime / CYCLE_TIME) % STEPS;
        const timeInCycle = totalTime % CYCLE_TIME;
        
        let currentAngle;
        if (timeInCycle < BASE_HOLD_TIME) {
          currentAngle = -currentStep * (Math.PI * 2 / STEPS);
        } else {
          const t = (timeInCycle - BASE_HOLD_TIME) / (BASE_ROTATE_TIME / speedMultiplier);
          currentAngle = -(currentStep + t) * (Math.PI * 2 / STEPS);
        }
        
        // Calculate how many steps to rotate
        const stepsToRotate = (targetIndex - sphere2IndexRef.current + STEPS) % STEPS;
        const targetAngle = currentAngle - (stepsToRotate * (Math.PI * 2 / STEPS));
        
        console.log(`   Current angle: ${(currentAngle * 180 / Math.PI).toFixed(1)}°`);
        console.log(`   Target angle: ${(targetAngle * 180 / Math.PI).toFixed(1)}°`);
        console.log(`   Steps to rotate: ${stepsToRotate}`);
        
        isAnimatingRef.current = true;
        animationStartTimeRef.current = timeRef.current;
        animationStartAngleRef.current = currentAngle;
        animationTargetAngleRef.current = targetAngle;
        animationStartStepRef.current = currentStep;
      } else {
        onAnimationComplete();
      }
    }
  }, [targetSphere, speedMultiplier, onAnimationComplete]);

  useFrame((state, delta) => {
    if (!sphereGroupRef.current || sphere2IndexRef.current === -1) return;

    // Don't adjust delta during click-to-move animation
    // Only adjust for normal rotation
    const adjustedDelta = isAnimatingRef.current ? delta : delta * speedMultiplier;
    timeRef.current += adjustedDelta;

    // Sync GLB animation speed with rotation speed
    Object.values(actions).forEach((action) => {
      if (action) {
        action.timeScale = isAnimatingRef.current ? 1.0 : speedMultiplier;
      }
    });
    
    let angle;
    let currentStep;
    let phaseDescription = '';

    if (isAnimatingRef.current) {
      // Click-to-move animation
      const animationElapsed = timeRef.current - animationStartTimeRef.current;
      const t = Math.min(animationElapsed / ANIMATION_DURATION, 1);
      
      // Smooth easing
      const easeT = t < 0.5 
        ? 4 * t * t * t 
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
      
      angle = animationStartAngleRef.current + 
              (animationTargetAngleRef.current - animationStartAngleRef.current) * easeT;
      
      phaseDescription = `ANIMATING (${(t * 100).toFixed(1)}%)`;
      
      // Calculate current step based on angle
      const normalizedAngle = (((-angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      currentStep = Math.round(normalizedAngle / (Math.PI * 2 / STEPS)) % STEPS;
      
      if (t >= 1) {
        isAnimatingRef.current = false;
        console.log('✅ Animation complete!\n');
        onAnimationComplete();
        
        // Reset timeRef to sync with new position
        const CYCLE_TIME = BASE_HOLD_TIME + BASE_ROTATE_TIME / speedMultiplier;
        timeRef.current = currentStep * CYCLE_TIME;
      }
    } else {
      // Normal rotation
      const CYCLE_TIME = BASE_HOLD_TIME + BASE_ROTATE_TIME / speedMultiplier;
      const TOTAL_DURATION = STEPS * CYCLE_TIME;
      const totalTime = timeRef.current % TOTAL_DURATION;
      
      currentStep = Math.floor(totalTime / CYCLE_TIME) % STEPS;
      const timeInCycle = totalTime % CYCLE_TIME;

      if (timeInCycle < BASE_HOLD_TIME) {
        angle = -currentStep * (Math.PI * 2 / STEPS);
        phaseDescription = 'HOLDING';
      } else {
        const t = (timeInCycle - BASE_HOLD_TIME) / (BASE_ROTATE_TIME / speedMultiplier);
        angle = -(currentStep + t) * (Math.PI * 2 / STEPS);
        phaseDescription = `ROTATING (${(t * 100).toFixed(1)}%)`;
      }
    }

    // Apply rotation
    const half = angle / 2;
    sphereGroupRef.current.quaternion.set(
      Math.sin(half),
      0,
      0,
      Math.cos(half)
    );

    // Calculate which sphere is at pSphere2's position
    const rotationSteps = currentStep;
    const sphereAtSphere2Position = (sphere2IndexRef.current + rotationSteps) % spheresRef.current.length;
    const currentSphere = spheresRef.current[sphereAtSphere2Position];
    
    // Log step transitions
    if (currentStep !== lastLoggedStepRef.current && !isAnimatingRef.current && phaseDescription === 'HOLDING') {
      lastLoggedStepRef.current = currentStep;
      
      console.log('\n╔═══════════════════════════════════════════════╗');
      console.log(`║  STEP ${currentStep + 1}/${STEPS} - New Position (Speed: ${speedMultiplier.toFixed(2)}x)`);
      console.log('╠═══════════════════════════════════════════════╣');
      console.log(`║ Rotation Steps: ${rotationSteps}`);
      console.log(`║ Angle (degrees): ${((angle * 180) / Math.PI).toFixed(1)}°`);
      console.log('╠═══════════════════════════════════════════════╣');
      console.log(`║ 🎯 SPHERE AT pSphere2'S POSITION:`);
      console.log(`║    Name: ${currentSphere?.name || 'Unknown'}`);
      console.log(`║    Original Index: ${sphereAtSphere2Position}`);
      console.log('╚═══════════════════════════════════════════════╝\n');
    }
    
    if (onSphereUpdate && currentSphere) {
      onSphereUpdate({
        currentSphereName: currentSphere.name,
        currentStep: currentStep + 1,
        totalSteps: STEPS,
        phase: phaseDescription,
        angle: ((angle * 180) / Math.PI).toFixed(1),
        sphereIndex: sphereAtSphere2Position,
        speedMultiplier: speedMultiplier,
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

function SphereClickHandler({ onSphereClick }) {
  const { camera, raycaster, scene } = useThree();
  const [hoveredSphere, setHoveredSphere] = useState(null);

  useEffect(() => {
    const handlePointerMove = (event) => {
      const rect = event.target.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera({ x, y }, camera);
      
      let group35 = null;
      scene.traverse((obj) => {
        if (obj.name === 'group35') group35 = obj;
      });

      if (group35) {
        const spheres = group35.children.filter(child => 
          child.name && child.name.toLowerCase().includes('sphere')
        );
        const intersects = raycaster.intersectObjects(spheres, true);
        
        if (intersects.length > 0) {
          let obj = intersects[0].object;
          while (obj.parent && !obj.name.toLowerCase().includes('sphere')) {
            obj = obj.parent;
          }
          if (obj.name.toLowerCase().includes('sphere')) {
            setHoveredSphere(obj.name);
            document.body.style.cursor = 'pointer';
            return;
          }
        }
      }
      
      setHoveredSphere(null);
      document.body.style.cursor = 'default';
    };

    const handleClick = (event) => {
      if (hoveredSphere) {
        console.log(`🖱️ Clicked on: ${hoveredSphere}`);
        onSphereClick(hoveredSphere);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('click', handleClick);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('click', handleClick);
      document.body.style.cursor = 'default';
    };
  }, [camera, raycaster, scene, hoveredSphere, onSphereClick]);

  return null;
}

function App() {
  const [sphereInfo, setSphereInfo] = useState(null);
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartY, setDragStartY] = useState(0);
  const [dragStartSpeed, setDragStartSpeed] = useState(1.0);
  const [targetSphere, setTargetSphere] = useState(null);

  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragStartY(e.clientY);
    setDragStartSpeed(speedMultiplier);
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      const deltaY = dragStartY - e.clientY;
      const speedChange = deltaY * 0.005;
      const newSpeed = Math.max(0.1, Math.min(5.0, dragStartSpeed + speedChange));
      setSpeedMultiplier(newSpeed);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleSphereClick = (sphereName) => {
    setTargetSphere(sphereName);
  };

  const handleAnimationComplete = () => {
    setTargetSphere(null);
  };

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragStartY, dragStartSpeed]);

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
          boxShadow: '0 0 20px rgba(0, 255, 0, 0.3)',
          userSelect: 'none'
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
            <strong>Speed Multiplier:</strong> 
            <span style={{ color: speedMultiplier > 1 ? '#ff8800' : speedMultiplier < 1 ? '#88ff00' : '#ffffff' }}>
              {' '}{sphereInfo.speedMultiplier?.toFixed(2)}x
            </span>
          </div>
          
          <div style={{ marginTop: '15px', borderTop: '1px solid #00ff00', paddingTop: '10px' }}>
            <strong>All Spheres (click to move):</strong>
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

      {/* Speed Control Instructions */}
      <div style={{
        position: 'absolute',
        top: '20px',
        right: '20px',
        background: 'rgba(0, 0, 0, 0.85)',
        color: '#00aaff',
        padding: '15px',
        borderRadius: '10px',
        fontFamily: 'monospace',
        fontSize: '12px',
        zIndex: 1000,
        border: '2px solid #00aaff',
        userSelect: 'none'
      }}>
        <div style={{ fontWeight: 'bold', marginBottom: '10px' }}>🎮 CONTROLS</div>
        <div>🖱️ <strong>Drag up/down:</strong> Adjust speed</div>
        <div>👆 <strong>Click sphere:</strong> Move to pSphere2's position</div>
        <div style={{ marginTop: '10px', fontSize: '10px', opacity: 0.7 }}>
          Speed range: 0.1x - 5.0x
        </div>
      </div>

      <div 
        onMouseDown={handleMouseDown}
        style={{ 
          width: '100%', 
          height: '100%',
          cursor: isDragging ? 'ns-resize' : 'default'
        }}
      >
        <Canvas camera={{ position: [3, 2, 6], fov: 60 }}>
          <ambientLight intensity={1} />
          <pointLight position={[10, 10, 10]} />
          <Suspense fallback={null}>
            <AstroModel 
              onSphereUpdate={setSphereInfo} 
              speedMultiplier={speedMultiplier}
              targetSphere={targetSphere}
              onAnimationComplete={handleAnimationComplete}
            />
            <SphereClickHandler onSphereClick={handleSphereClick} />
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
}

export default App;