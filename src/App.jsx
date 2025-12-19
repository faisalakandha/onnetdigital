import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useRef, useEffect, useState } from 'react';
import { useGLTF, useAnimations, OrbitControls, Environment, Float } from '@react-three/drei';
import * as THREE from 'three';

const STEPS = 5;
const BASE_ROTATE_TIME = 3;
const BASE_HOLD_TIME = 1.1;
const ANIMATION_DURATION = 1.0;

// Service data with improved color schemes
const SERVICES = {
  'pSphere1': {
    title: 'Digital Marketing',
    icon: '📱',
    description: 'Elevate your brand with data-driven strategies that convert. From SEO to social media, we craft campaigns that resonate.',
    features: ['SEO Optimization', 'Social Media', 'Content Strategy', 'Analytics'],
    color: '#FF6B95',
    lightColor: '#FF8E53',
    gradient: 'linear-gradient(135deg, #FF6B95 0%, #FF8E53 100%)',
    darkGradient: 'linear-gradient(135deg, rgba(255, 107, 149, 0.1) 0%, rgba(255, 142, 83, 0.05) 100%)',
    link: '/services/digital-marketing'
  },
  'pSphere2': {
    title: 'Web Development',
    icon: '💻',
    description: 'Beautiful, responsive websites that drive results. We build digital experiences that users love.',
    features: ['Custom Web Apps', 'E-commerce', 'CMS Integration', 'Performance'],
    color: '#4ECDC4',
    lightColor: '#44A08D',
    gradient: 'linear-gradient(135deg, #4ECDC4 0%, #44A08D 100%)',
    darkGradient: 'linear-gradient(135deg, rgba(78, 205, 196, 0.1) 0%, rgba(68, 160, 141, 0.05) 100%)',
    link: '/services/web-development'
  },
  'pSphere3': {
    title: 'App Development',
    icon: '📲',
    description: 'Native and cross-platform apps that engage users. From concept to launch, we bring your vision to life.',
    features: ['iOS & Android', 'Cross-Platform', 'UI/UX Design', 'App Store'],
    color: '#FFD166',
    lightColor: '#FFB347',
    gradient: 'linear-gradient(135deg, #FFD166 0%, #FFB347 100%)',
    darkGradient: 'linear-gradient(135deg, rgba(255, 209, 102, 0.1) 0%, rgba(255, 179, 71, 0.05) 100%)',
    link: '/services/app-development'
  },
  'pSphere4': {
    title: 'Brand Strategy',
    icon: '🎨',
    description: 'Define your identity and stand out. We create compelling brand narratives that connect with your audience.',
    features: ['Brand Identity', 'Visual Design', 'Brand Guidelines', 'Positioning'],
    color: '#9D50BB',
    lightColor: '#6E48AA',
    gradient: 'linear-gradient(135deg, #9D50BB 0%, #6E48AA 100%)',
    darkGradient: 'linear-gradient(135deg, rgba(157, 80, 187, 0.1) 0%, rgba(110, 72, 170, 0.05) 100%)',
    link: '/services/brand-strategy'
  },
  'pSphere5': {
    title: 'Cloud Solutions',
    icon: '☁️',
    description: 'Scalable, secure infrastructure for modern businesses. We architect cloud solutions that grow with you.',
    features: ['Cloud Migration', 'DevOps', 'Infrastructure', 'Security'],
    color: '#36D1DC',
    lightColor: '#5B86E5',
    gradient: 'linear-gradient(135deg, #36D1DC 0%, #5B86E5 100%)',
    darkGradient: 'linear-gradient(135deg, rgba(54, 209, 220, 0.1) 0%, rgba(91, 134, 229, 0.05) 100%)',
    link: '/services/cloud-solutions'
  }
};

// Particle System Component
function Particles({ count = 2000 }) {
  const mesh = useRef();
  const particlesData = useRef([]);

  useEffect(() => {
    particlesData.current = Array.from({ length: count }, () => ({
      time: Math.random() * 100,
      speed: 0.1 + Math.random() * 0.2,
      x: (Math.random() - 0.5) * 10,
      y: (Math.random() - 0.5) * 10,
      z: (Math.random() - 0.5) * 10,
    }));
  }, [count]);

  useFrame((state) => {
    if (!mesh.current) return;

    const positions = mesh.current.geometry.attributes.position.array;
    const colors = mesh.current.geometry.attributes.color.array;

    particlesData.current.forEach((particle, i) => {
      particle.time += particle.speed * 0.05;

      const idx = i * 3;
      positions[idx] = particle.x + Math.sin(particle.time) * 0.5;
      positions[idx + 1] = particle.y + Math.cos(particle.time * 0.7) * 0.5;
      positions[idx + 2] = particle.z + Math.sin(particle.time * 0.3) * 0.5;

      const pulse = (Math.sin(particle.time) + 1) * 0.5;
      colors[idx] = 0.2 + pulse * 0.3;
      colors[idx + 1] = 0.1 + pulse * 0.2;
      colors[idx + 2] = 0.3 + pulse * 0.4;
    });

    mesh.current.geometry.attributes.position.needsUpdate = true;
    mesh.current.geometry.attributes.color.needsUpdate = true;
  });

  return (
    <points ref={mesh}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={new Float32Array(count * 3)}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={count}
          array={new Float32Array(count * 3)}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.03}
        vertexColors
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
}

// Animated Ring Component
function AnimatedRing({ color, position, size = 1.2, speed = 1 }) {
  const mesh = useRef();

  useFrame((state) => {
    if (mesh.current) {
      mesh.current.rotation.y = state.clock.elapsedTime * speed;
      mesh.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
  });

  return (
    <mesh ref={mesh} position={position}>
      <ringGeometry args={[size, size + 0.1, 64]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.2}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function AstroModel({ onSphereUpdate, speedMultiplier, targetSphere, onAnimationComplete, hoveredSphere }) {
  const group = useRef();
  const sphereGroupRef = useRef();
  const { scene, animations } = useGLTF('/astro.glb');
  const { actions } = useAnimations(animations, group);
  const timeRef = useRef(0);
  const spheresRef = useRef([]);
  const sphere2IndexRef = useRef(-1);
  const sphereMaterialsRef = useRef({});

  const isAnimatingRef = useRef(false);
  const animationStartTimeRef = useRef(0);
  const animationStartAngleRef = useRef(0);
  const animationTargetAngleRef = useRef(0);

  useEffect(() => {
    const applySphereColors = () => {
      spheresRef.current.forEach((sphere) => {
        if (sphere.isMesh) {
          const service = SERVICES[sphere.name];
          if (service && sphere.material) {
            sphere.material = sphere.material.clone();
            sphere.material.color.set(service.color);
            sphere.material.emissive.set(service.color);
            sphere.material.emissiveIntensity = 0.3;
            sphere.material.needsUpdate = true;
            sphereMaterialsRef.current[sphere.name] = sphere.material;
          }
        }
      });
    };

    scene.traverse((obj) => {
      if (obj.name === 'group35') {
        sphereGroupRef.current = obj;
        obj.quaternion.set(0, 0, 0, 1);

        spheresRef.current = obj.children.filter(child =>
          child.name && child.name.toLowerCase().includes('sphere')
        );

        sphere2IndexRef.current = spheresRef.current.findIndex(
          sphere => sphere.name.toLowerCase() === 'psphere2'
        );

        setTimeout(applySphereColors, 100);
      }
    });
  }, [scene]);

  useEffect(() => {
    spheresRef.current.forEach((sphere) => {
      const material = sphereMaterialsRef.current[sphere.name];
      if (material) {
        if (hoveredSphere === sphere.name) {
          material.emissiveIntensity = 1;
          material.color.multiplyScalar(1.5);
        } else {
          material.emissiveIntensity = 0.3;
          material.color.set(SERVICES[sphere.name]?.color || '#ffffff');
        }
        material.needsUpdate = true;
      }
    });
  }, [hoveredSphere]);

  useEffect(() => {
    Object.values(actions).forEach((action) => action?.play());
  }, [actions]);

  useEffect(() => {
    if (targetSphere && !isAnimatingRef.current) {
      const targetIndex = spheresRef.current.findIndex(s => s.name === targetSphere);

      if (targetIndex !== -1 && targetIndex !== sphere2IndexRef.current) {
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

        const stepsToRotate = (targetIndex - sphere2IndexRef.current + STEPS) % STEPS;
        const targetAngle = currentAngle - (stepsToRotate * (Math.PI * 2 / STEPS));

        isAnimatingRef.current = true;
        animationStartTimeRef.current = timeRef.current;
        animationStartAngleRef.current = currentAngle;
        animationTargetAngleRef.current = targetAngle;
      } else {
        onAnimationComplete();
      }
    }
  }, [targetSphere, speedMultiplier, onAnimationComplete]);

  useFrame((state, delta) => {
    if (!sphereGroupRef.current || sphere2IndexRef.current === -1) return;

    const adjustedDelta = isAnimatingRef.current ? delta : delta * speedMultiplier;
    timeRef.current += adjustedDelta;

    Object.values(actions).forEach((action) => {
      if (action) {
        action.timeScale = isAnimatingRef.current ? 1.0 : speedMultiplier;
      }
    });

    let angle;
    let currentStep;

    if (isAnimatingRef.current) {
      const animationElapsed = timeRef.current - animationStartTimeRef.current;
      const t = Math.min(animationElapsed / ANIMATION_DURATION, 1);

      const easeT = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      angle = animationStartAngleRef.current +
        (animationTargetAngleRef.current - animationStartAngleRef.current) * easeT;

      const normalizedAngle = (((-angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      currentStep = Math.round(normalizedAngle / (Math.PI * 2 / STEPS)) % STEPS;

      if (t >= 1) {
        isAnimatingRef.current = false;
        onAnimationComplete();
        const CYCLE_TIME = BASE_HOLD_TIME + BASE_ROTATE_TIME / speedMultiplier;
        timeRef.current = currentStep * CYCLE_TIME;
      }
    } else {
      const CYCLE_TIME = BASE_HOLD_TIME + BASE_ROTATE_TIME / speedMultiplier;
      const TOTAL_DURATION = STEPS * CYCLE_TIME;
      const totalTime = timeRef.current % TOTAL_DURATION;

      currentStep = Math.floor(totalTime / CYCLE_TIME) % STEPS;
      const timeInCycle = totalTime % CYCLE_TIME;

      if (timeInCycle < BASE_HOLD_TIME) {
        angle = -currentStep * (Math.PI * 2 / STEPS);
      } else {
        const t = (timeInCycle - BASE_HOLD_TIME) / (BASE_ROTATE_TIME / speedMultiplier);
        angle = -(currentStep + t) * (Math.PI * 2 / STEPS);
      }
    }

    const half = angle / 2;
    sphereGroupRef.current.quaternion.set(Math.sin(half), 0, 0, Math.cos(half));

    const rotationSteps = currentStep;
    const sphereAtSphere2Position = (sphere2IndexRef.current + rotationSteps) % spheresRef.current.length;
    const currentSphere = spheresRef.current[sphereAtSphere2Position];

    if (onSphereUpdate && currentSphere) {
      onSphereUpdate({
        currentSphereName: currentSphere.name,
        service: SERVICES[currentSphere.name]
      });
    }
  });

  return (
    <>
      <primitive ref={group} object={scene} scale={1.2} />
      {Object.values(SERVICES).map((service, index) => (
        <AnimatedRing
          key={service.title}
          color={service.color}
          position={[0, 0, 0]}
          size={1.8 + index * 0.1}
          speed={0.5 + index * 0.1}
        />
      ))}
    </>
  );
}

function SphereClickHandler({ onSphereClick, onSphereHover }) {
  const { camera, raycaster, scene } = useThree();
  const hoveredSphereRef = useRef(null);

  useFrame(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((rect.width / 2) / rect.width) * 2 - 1;
    const y = -((rect.height / 2) / rect.height) * 2 + 1;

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
        if (obj.name.toLowerCase().includes('sphere') && obj.name !== hoveredSphereRef.current) {
          hoveredSphereRef.current = obj.name;
          onSphereHover(obj.name);
          canvas.style.cursor = 'pointer';
        }
      } else if (hoveredSphereRef.current) {
        hoveredSphereRef.current = null;
        onSphereHover(null);
        canvas.style.cursor = 'grab';
      }
    }
  });

  useEffect(() => {
    const handleClick = (event) => {
      if (hoveredSphereRef.current) {
        onSphereClick(hoveredSphereRef.current);
      }
    };

    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, [onSphereClick]);

  return null;
}

function App() {
  const [currentService, setCurrentService] = useState(SERVICES['pSphere2']);
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);
  const [targetSphere, setTargetSphere] = useState(null);
  const [hoveredSphere, setHoveredSphere] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isSpeedVisible, setIsSpeedVisible] = useState(false);

  const handleSphereUpdate = (info) => {
    if (info.service) {
      setCurrentService(info.service);
    }
  };

  const handleSphereClick = (sphereName) => {
    setTargetSphere(sphereName);
  };

  const handleAnimationComplete = () => {
    setTargetSphere(null);
  };

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setMousePosition({ x, y });
  };

  const handleServiceClick = () => {
    alert(`Navigate to: ${currentService.link}`);
  };

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      background: '#0A0B0D',
      overflow: 'hidden',
      position: 'relative',
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif'
    }}
      onMouseMove={handleMouseMove}>
      {/* Clean Dark Background */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: `
          linear-gradient(180deg, #0A0B0D 0%, #0E0F12 100%)
        `,
      }} />

      {/* Subtle gradient overlay */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: currentService.darkGradient,
        opacity: 0.5,
        transition: 'background 0.5s ease'
      }} />

      {/* Hero Content */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1.2fr 1fr',
        height: '100%',
        padding: '0 60px',
        gap: '80px',
        alignItems: 'center',
        position: 'relative',
        zIndex: 2,
        maxWidth: '1600px',
        margin: '0 auto'
      }}>
        {/* Left Side - 3D Scene (Unchanged) */}
        <div style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          position: 'relative',
          paddingTop: '60px'
        }}>
          {/* Logo and Title */}
          <div style={{
            position: 'absolute',
            top: '60px',
            left: 0,
            zIndex: 10
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '16px'
            }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: currentService.gradient,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '24px',
                fontWeight: 'bold',
                boxShadow: `0 8px 32px ${currentService.color}30`
              }}>
                O
              </div>
              <div>
                <div style={{
                  fontSize: '32px',
                  fontWeight: '800',
                  color: '#FFFFFF',
                }}>
                  ONNET
                </div>
                <div style={{
                  fontSize: '12px',
                  color: currentService.color,
                  fontWeight: '600',
                  letterSpacing: '4px',
                  marginTop: '4px'
                }}>
                  DIGITAL AGENCY
                </div>
              </div>
            </div>
          </div>

          {/* 3D Canvas Container */}
          <div style={{
            height: '500px',
            position: 'relative',
            cursor: 'grab'
          }}>
            <Canvas camera={{
              position: [3, 2, 6],
              fov: 60,
              rotation: [mousePosition.y * 0.1, mousePosition.x * 0.1, 0]
            }}>
              <ambientLight intensity={0.6} />
              <directionalLight position={[10, 10, 5]} intensity={1} />
              <pointLight position={[0, 3, 5]} intensity={1.5} color={currentService.color} />
              <pointLight position={[-3, -2, -5]} intensity={0.5} color={currentService.lightColor} />

              <Environment preset="city" />

              <Suspense fallback={null}>
                <Particles count={3000} />
                <Float speed={2} rotationIntensity={1} floatIntensity={1}>
                  <AstroModel
                    onSphereUpdate={handleSphereUpdate}
                    speedMultiplier={speedMultiplier}
                    targetSphere={targetSphere}
                    onAnimationComplete={handleAnimationComplete}
                    hoveredSphere={hoveredSphere}
                  />
                </Float>
                <SphereClickHandler
                  onSphereClick={handleSphereClick}
                  onSphereHover={setHoveredSphere}
                />
              </Suspense>

              <OrbitControls
                enableZoom={false}
                enablePan={false}
                enableRotate={true}
                rotateSpeed={0.5}
                maxPolarAngle={Math.PI / 2}
                minPolarAngle={Math.PI / 3}
              />
            </Canvas>

            {/* Interactive Instructions */}
            <div style={{
              position: 'absolute',
              bottom: '40px',
              left: 0,
              right: 0,
              textAlign: 'center',
              pointerEvents: 'none'
            }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '16px',
                padding: '12px 24px',
                background: 'rgba(255, 255, 255, 0.05)',
                backdropFilter: 'blur(10px)',
                borderRadius: '50px',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: currentService.color,
                    animation: 'pulse 2s ease-in-out infinite'
                  }} />
                  <div style={{
                    color: '#FFFFFF',
                    fontSize: '14px',
                    fontWeight: '500'
                  }}>
                    Hover & click spheres to explore
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Service Indicator Dots */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '16px',
            marginTop: '40px'
          }}>
            {Object.keys(SERVICES).map((sphereName, index) => {
              const service = SERVICES[sphereName];
              const isActive = currentService.title === service.title;
              const isHovered = hoveredSphere === sphereName;

              return (
                <button
                  key={sphereName}
                  onClick={() => handleSphereClick(sphereName)}
                  style={{
                    width: isActive ? '40px' : '32px',
                    height: '40px',
                    borderRadius: '12px',
                    background: isActive
                      ? `${service.color}20`
                      : 'rgba(255, 255, 255, 0.05)',
                    border: `2px solid ${isActive ? service.color : 'rgba(255, 255, 255, 0.1)'}`,
                    cursor: 'pointer',
                    padding: 0,
                    transition: 'all 0.3s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseEnter={() => setIsSpeedVisible(true)}
                  onMouseLeave={() => setIsSpeedVisible(false)}
                >
                  <div style={{
                    fontSize: '18px',
                    transform: isHovered ? 'scale(1.2)' : 'scale(1)',
                    transition: 'transform 0.3s ease',
                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
                  }}>
                    {service.icon}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side - IMPROVED Service Details */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: '36px',
          padding: '40px',
          background: 'rgba(15, 16, 20, 0.7)',
          backdropFilter: 'blur(20px)',
          borderRadius: '24px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          minHeight: '600px',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Background Pattern */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: `
              radial-gradient(circle at 80% 20%, ${currentService.color}10 0%, transparent 50%),
              radial-gradient(circle at 20% 80%, ${currentService.lightColor}08 0%, transparent 50%)
            `,
            zIndex: 0
          }} />

          <div style={{ position: 'relative', zIndex: 1 }}>
            {/* Service Badge */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 24px',
              background: `${currentService.color}15`,
              borderRadius: '50px',
              border: `1px solid ${currentService.color}30`,
              backdropFilter: 'blur(10px)',
              marginBottom: '20px'
            }}>
              <div style={{
                fontSize: '24px',
                // background: currentService.gradient,
                WebkitBackgroundClip: 'text',
                // WebkitTextFillColor: 'transparent',
                fontWeight: 'bold'
              }}>
                {currentService.icon}
              </div>
              <div style={{
                fontSize: '14px',
                color: currentService.color,
                fontWeight: '600',
                letterSpacing: '2px'
              }}>
                {currentService.title.split(' ')[0].toUpperCase()}
              </div>
            </div>

            {/* Service Title */}
            <h1 style={{
              fontSize: '52px',
              fontWeight: '800',
              color: '#FFFFFF',
              margin: '0 0 20px 0',
              lineHeight: 1.1,
              letterSpacing: '-1px',
              // background: currentService.gradient,
              // WebkitBackgroundClip: 'text',
              // WebkitTextFillColor: 'transparent'
            }}>
              {currentService.title}
            </h1>

            {/* Description */}
            <div style={{
              fontSize: '18px',
              lineHeight: 1.8,
              color: 'rgba(255, 255, 255, 0.9)',
              marginBottom: '36px',
              fontWeight: '400',
              paddingRight: '20px'
            }}>
              {currentService.description}
            </div>

            {/* Features Section */}
            <div style={{
              marginBottom: '36px'
            }}>
              <div style={{
                fontSize: '14px',
                color: 'rgba(255, 255, 255, 0.6)',
                fontWeight: '600',
                letterSpacing: '2px',
                textTransform: 'uppercase',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}>
                <div style={{
                  width: '24px',
                  height: '2px',
                  background: currentService.gradient,
                  borderRadius: '1px'
                }} />
                KEY FEATURES
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px'
              }}>
                {currentService.features.map((feature, idx) => (
                  <div key={idx} style={{
                    padding: '20px',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '16px',
                    color: '#FFFFFF',
                    fontSize: '15px',
                    fontWeight: '500',
                    backdropFilter: 'blur(10px)',
                    transition: 'all 0.3s ease',
                    cursor: 'default',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = `${currentService.color}15`;
                      e.currentTarget.style.borderColor = `${currentService.color}40`;
                      e.currentTarget.style.transform = 'translateY(-4px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '10px',
                      background: currentService.gradient,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '14px',
                      color: 'white',
                      fontWeight: 'bold',
                      flexShrink: 0,
                      boxShadow: `0 4px 12px ${currentService.color}40`
                    }}>
                      {idx + 1}
                    </div>
                    <div style={{
                      color: '#FFFFFF',
                      fontWeight: '500'
                    }}>
                      {feature}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Section */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '24px',
              marginTop: '20px'
            }}>
              {/* Speed Control */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '14px 20px',
                background: 'rgba(255, 255, 255, 0.03)',
                borderRadius: '12px',
                border: '1px solid rgba(255, 255, 255, 0.08)'
              }}>
                <div style={{
                  fontSize: '14px',
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontWeight: '500',
                  whiteSpace: 'nowrap'
                }}>
                  Rotation Speed:
                </div>
                <div style={{
                  display: 'flex',
                  gap: '8px'
                }}>
                  {[0.5, 1, 1.5, 2].map((speed) => (
                    <button
                      key={speed}
                      onClick={() => setSpeedMultiplier(speed)}
                      style={{
                        padding: '8px 16px',
                        background: speedMultiplier === speed
                          ? currentService.color
                          : 'rgba(255, 255, 255, 0.05)',
                        border: 'none',
                        borderRadius: '8px',
                        color: speedMultiplier === speed ? 'white' : 'rgba(255, 255, 255, 0.7)',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        minWidth: '60px'
                      }}
                      onMouseEnter={(e) => {
                        if (speedMultiplier !== speed) {
                          e.currentTarget.style.background = `${currentService.color}30`;
                          e.currentTarget.style.color = 'white';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (speedMultiplier !== speed) {
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                          e.currentTarget.style.color = 'rgba(255, 255, 255, 0.7)';
                        }
                      }}
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
              </div>

            </div>
            {/* CTA Button */}
            <button
              onClick={handleServiceClick}
              style={{
                marginTop:'20px',
                padding: '18px 40px',
                fontSize: '16px',
                fontWeight: '600',
                color: '#FFFFFF',
                background: currentService.gradient,
                border: 'none',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                minWidth: '220px',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: `0 8px 32px ${currentService.color}30`
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = `0 12px 40px ${currentService.color}50`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = `0 8px 32px ${currentService.color}30`;
              }}
            >
              <span style={{ fontWeight: '600' }}>Explore Service</span>
              <span style={{
                fontSize: '20px',
                transition: 'transform 0.3s ease'
              }}>
                →
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div style={{
        position: 'absolute',
        bottom: '40px',
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '12px',
        zIndex: 2,
        animation: 'float 3s ease-in-out infinite'
      }}>
        <div style={{
          width: '20px',
          height: '30px',
          border: '2px solid rgba(255, 255, 255, 0.3)',
          borderRadius: '10px',
          position: 'relative'
        }}>
          <div style={{
            position: 'absolute',
            top: '8px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '4px',
            height: '8px',
            borderRadius: '2px',
            background: currentService.color,
            animation: 'scroll 2s ease-in-out infinite'
          }} />
        </div>
        <div style={{
          fontSize: '12px',
          color: 'rgba(255, 255, 255, 0.5)',
          letterSpacing: '2px',
          fontWeight: '500'
        }}>
          EXPLORE
        </div>
      </div>

      {/* CSS Animations */}
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @keyframes scroll {
          0%, 100% { transform: translateX(-50%) translateY(0); opacity: 1; }
          50% { transform: translateX(-50%) translateY(10px); opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}

export default App;