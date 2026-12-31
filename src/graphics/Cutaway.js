// Abre uma janela somente na parte do cenário entre a câmera e Guss.
export function cameraCutaway(focus, terrain = null) {
  return function cutaway(root) {
    // Cada conjunto descartável é dono de suas variantes. O modelo de Guss
    // e os itens da mochila nunca participam desta travessia.
    const variants = new Map()
    root.traverse((o) => {
      if (
        !o.isMesh ||
        !o.material.fog ||
        o.material.isMeshStandardMaterial ||
        o.geometry === terrain ||
        o.userData.water ||
        o.userData.noCut ||
        o.userData.detail ||
        o.material.isShaderMaterial
      )
        return
      if (!variants.has(o.material)) {
        const source = o.material, mat = source.clone()
        // O recorte se soma à textura do objeto em vez de substituí-la.
        mat.customProgramCacheKey = () => 'cutaway-' + source.customProgramCacheKey()
        mat.onBeforeCompile = (shader, renderer) => {
          source.onBeforeCompile(shader, renderer)
          shader.uniforms.gussCenter = focus
          shader.vertexShader =
            'varying vec3 cameraPoint;\n' +
            shader.vertexShader.replace(
              '#include <project_vertex>',
              '#include <project_vertex>\ncameraPoint=mvPosition.xyz;',
            )
          shader.fragmentShader =
            'varying vec3 cameraPoint; uniform vec3 gussCenter;\n' +
            shader.fragmentShader.replace(
              '#include <clipping_planes_fragment>',
              `
            #include <clipping_planes_fragment>
            float f=dot(cameraPoint,gussCenter)/dot(gussCenter,gussCenter);
            if(f<.99){
              float d=length(cameraPoint-gussCenter*f);
              float w=1.0-smoothstep(1.14,1.51,d/max(f,.45));
              float screen=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
              if(screen<w)discard;
            }
          `,
            )
        }
        variants.set(o.material, mat)
      }
      o.material = variants.get(o.material)
    })
  }
}
