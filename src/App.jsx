import { Canvas } from '@react-three/fiber'
import { Suspense, useRef, useEffect } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'

function AstroModel() {
  const group = useRef()
  const { scene, animations } = useGLTF('/astro.glb')
  const { actions } = useAnimations(animations, group)

  useEffect(() => {
    // Play all animations when the model loads
    Object.values(actions).forEach(action => {
      action?.play()
    })
  }, [actions])

  return <primitive ref={group} object={scene} />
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
  )
}

export default App
