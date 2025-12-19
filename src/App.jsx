import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, useRef, useEffect } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import * as THREE from 'three'

// Extracted animation data from old GLB
const ANIMATION_DATA = {
  duration: 3.9583332538604736,
  quaternion: {
    times: [0, 0.9583333134651184, 1, 1.0416666269302368, 1.0833333730697632, 1.125, 1.1666666269302368, 1.2083333730697632, 1.25, 1.2916666269302368, 1.3333333730697632, 1.375, 1.4166666269302368, 1.4583333730697632, 1.5, 1.5416666269302368, 1.5833333730697632, 1.625, 1.6666666269302368, 1.7083333730697632, 1.75, 1.7916666269302368, 1.8333333730697632, 1.875, 1.9166666269302368, 1.9583333730697632, 2, 2.0416667461395264, 2.083333253860474, 2.125, 2.1666667461395264, 2.208333253860474, 2.25, 2.2916667461395264, 2.333333253860474, 2.375, 2.4166667461395264, 2.458333253860474, 2.5, 2.5416667461395264, 2.583333253860474, 2.625, 2.6666667461395264, 2.708333253860474, 2.75, 2.7916667461395264, 2.833333253860474, 2.875, 2.9166667461395264, 2.958333253860474, 3],
    values: [-0, -0, 0, 1, -0, -0, 0, 1, -0.0008067602175287902, -0, 0, 0.9999997019767761, -0.001613520784303546, -0, 0, 0.9999986886978149, -0.002420281106606126, -0, 0, 0.9999970197677612, -0.0032270413357764482, -0, 0, 0.9999948143959045, -0.004033801518380642, -0, 0, 0.9999918341636658, -0.004840561468154192, -0, 0, 0.9999882578849792, -0.005647321604192257, -0, 0, 0.9999841451644897, -0.00645408220589161, -0, 0, 0.9999793767929077, -0.007260842528194189, -0, 0, 0.9999740719795227, -0.008067602850496769, -0, 0, 0.9999682307243347, -0.008874363079667091, -0, 0, 0.9999617338180542, -0.009681122936308384, -0, 0, 0.9999547004699707, -0.010487883724272251, -0, 0, 0.9999470114707947, -0.011294643580913544, -0, 0, 0.9999388456344604, -0.012101404368877411, -0, 0, 0.9999300241470337, -0.012908164225518703, -0, 0, 0.999920666217804, -0.013714924082159996, -0, 0, 0.9999107122421265, -0.014521684870123863, -0, 0, 0.9999002218246460, -0.015328444726765156, -0, 0, 0.9998891353607178, -0.016135204583406448, -0, 0, 0.9998775720596313, -0.01694196462631226, -0, 0, 0.9998654127120972, -0.017748724296689034, -0, 0, 0.9998527765274048, -0.01855548471212387, -0, 0, 0.9998396038055420, -0.019362244382500648, -0, 0, 0.9998258948326111, -0.02016900479793549, -0, 0, 0.9998117089271545, -0.020975764468312263, -0, 0, 0.999797046184540, -0.021782524138689041, -0, 0, 0.9997817873954773, -0.022589284181594849, -0, 0, 0.9997661113739014, -0.023396043852567673, -0, 0, 0.9997498989105225, -0.024202803894877434, -0, 0, 0.9997332096099854, -0.025009563937783241, -0, 0, 0.9997159838676453, -0.025816323980689049, -0, 0, 0.9996982812881470, -0.026623083651065826, -0, 0, 0.9996801018714905, -0.027429843693971634, -0, 0, 0.9996614456176758, -0.028236603364348412, -0, 0, 0.9996423125267029, -0.02904336340725422, -0, 0, 0.9996227622032166, -0.02985012345016003, -0, 0, 0.9996027350425720, -0.030656883493065834, -0, 0, 0.9995822906494141, -0.031463641673326492, -0, 0, 0.9995613694190979, -0.032270401716232300, -0, 0, 0.9995400309562683, -0.03307716175913811, -0, 0, 0.9995182752609253, -0.03388392180204391, -0, 0, 0.9994961023330688]
  },
  position: [0.8268003463745117, 0.4955102801322937, -2.047640085220337],
  sphereSetup: [
    { name: 'pSphere1', rotation: 0 },
    { name: 'pSphere2', rotation: 1.2566370407905672 },
    { name: 'pSphere3', rotation: 2.513274155368991 },
    { name: 'pSphere4', rotation: -2.513274155368991 },
    { name: 'pSphere5', rotation: -1.2566370407905672 }
  ],
  scale: 222.789734
}

function AstroModel() {
  const group = useRef()
  const sphereGroupRef = useRef()
  const { scene, animations } = useGLTF('/astro.glb')
  const { actions } = useAnimations(animations, group)
  const timeRef = useRef(0)
  const frameCount = useRef(0)
  
  useEffect(() => {
    console.log('=== ASTRO MODEL LOADED ===')
    console.log('Scene:', scene)
    console.log('Animations:', animations.length)
    
    // Play all animations when the model loads
    Object.values(actions).forEach(action => {
      console.log('Playing action:', action)
      action?.play()
    })
    
    // Find group35 in the scene and attach our programmatic animation
    console.log('\n=== SEARCHING FOR group35 ===')
    let found = false
    scene.traverse((object) => {
      console.log('Object name:', object.name, 'Type:', object.type)
      if (object.name === 'group35') {
        sphereGroupRef.current = object
        found = true
        console.log('✅ Found group35!')
        console.log('  Position:', object.position.toArray())
        console.log('  Rotation:', object.rotation.toArray())
        console.log('  Quaternion:', object.quaternion.toArray())
        console.log('  Children:', object.children.length)
        object.children.forEach(child => {
          console.log('    Child:', child.name)
        })
      }
    })
    
    if (!found) {
      console.error('❌ group35 NOT FOUND in scene!')
      console.log('\nAll objects in scene:')
      scene.traverse((object) => {
        if (object.name) {
          console.log('  -', object.name)
        }
      })
    }
  }, [actions, scene])
  
  // Animate group35 rotation using extracted keyframes
  useFrame((state, delta) => {
    frameCount.current++
    
    if (!sphereGroupRef.current) {
      if (frameCount.current === 60) {
        console.error('❌ sphereGroupRef.current is still null after 60 frames')
      }
      return
    }
    
    // Log first frame
    if (frameCount.current === 1) {
      console.log('\n=== STARTING ANIMATION ===')
      console.log('sphereGroupRef is ready')
      console.log('Initial quaternion:', sphereGroupRef.current.quaternion.toArray())
    }
    
    const { duration, quaternion } = ANIMATION_DATA
    
    // Loop the animation
    timeRef.current = (timeRef.current + delta) % duration
    
    // Find the keyframe to interpolate
    const times = quaternion.times
    let keyframeIndex = 0
    for (let i = 0; i < times.length - 1; i++) {
      if (timeRef.current >= times[i] && timeRef.current < times[i + 1]) {
        keyframeIndex = i
        break
      }
    }
    
    // Interpolate between keyframes
    const t0 = times[keyframeIndex]
    const t1 = times[keyframeIndex + 1] || times[0]
    const alpha = t1 > t0 ? (timeRef.current - t0) / (t1 - t0) : 0
    
    const q0Index = keyframeIndex * 4
    const q1Index = ((keyframeIndex + 1) % times.length) * 4
    
    const q0 = new THREE.Quaternion(
      quaternion.values[q0Index],
      quaternion.values[q0Index + 1],
      quaternion.values[q0Index + 2],
      quaternion.values[q0Index + 3]
    )
    
    const q1 = new THREE.Quaternion(
      quaternion.values[q1Index],
      quaternion.values[q1Index + 1],
      quaternion.values[q1Index + 2],
      quaternion.values[q1Index + 3]
    )
    
    // Slerp between quaternions for smooth rotation
    sphereGroupRef.current.quaternion.slerpQuaternions(q0, q1, alpha)
    
    // Log every 60 frames
    if (frameCount.current % 60 === 0) {
      console.log('\n=== FRAME', frameCount.current, '===')
      console.log('Time:', timeRef.current.toFixed(3), '/', duration.toFixed(3))
      console.log('Keyframe index:', keyframeIndex, '/', times.length)
      console.log('Alpha:', alpha.toFixed(3))
      console.log('Current quaternion:', sphereGroupRef.current.quaternion.toArray().map(v => v.toFixed(4)))
      console.log('Target q0:', q0.toArray().map(v => v.toFixed(4)))
      console.log('Target q1:', q1.toArray().map(v => v.toFixed(4)))
    }
  })
  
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