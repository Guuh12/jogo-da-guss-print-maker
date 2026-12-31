import * as T from 'three'
import { elevations, SEA, SIZE, STEPS } from '../world/terrain.js'

// Texturas geradas uma vez por mundo. A semente local preserva a distribuição
// de objetos, itens e obstáculos das partidas já existentes.
export function brushTexture() {
  const side = 256
  const data = new Uint8Array(side*side*4)
  let state = 8621
  const rand = () => ((state = (Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const grid = Float32Array.from({length:128*128},rand)
  const smooth = a => a*a*(3-2*a)
  function noise(x,y,n) {
    const a=x*n/side, b=y*n/side, i=a|0, j=b|0
    const u=smooth(a-i), v=smooth(b-j)
    const next=(i+1)%n, row=j*128, below=((j+1)%n)*128
    return (grid[row+i]*(1-u)+grid[row+next]*u)*(1-v)
      + (grid[below+i]*(1-u)+grid[below+next]*u)*v
  }
  for (let y=0; y<side; y++) for (let x=0; x<side; x++) {
    const k=4*(x+y*side)
    data[k]=255*(noise(x,y,8)*.58+noise(x,y,16)*.26+noise(x,y,32)*.12+noise(x,y,64)*.04)
    data[k+1]=255*(noise(x,y,32)*.72+noise(x,y,64)*.28)
    data[k+2]=255*noise(x,y,16)
    data[k+3]=255*rand()
  }
  const texture = new T.DataTexture(data,side,side)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  // O ruído não é cor: sem isso o Three pode clarear os valores ao gerar a textura.
  texture.colorSpace = T.NoColorSpace
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

// Um texel por vértice do chão. Reservamos 2 m acima do mar para que a
// interpolação também funcione nas margens inclinadas e nas cachoeiras.
export function depthTexture() {
  const bytes = Uint8Array.from(elevations,y=>Math.round(255*T.MathUtils.clamp((SEA-y+2)/16,0,1)))
  const texture = new T.DataTexture(bytes,STEPS+1,STEPS+1,T.RedFormat)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

export function artDirection() {
  const uniforms = {
    brush: {value:brushTexture()}, clock: {value:0}, day: {value:1},
    dusk: {value:0}, cloudCover: {value:0}, horizon: {value:new T.Color()},
    lightRay: {value:new T.Vector3()}, playerXZ: {value:new T.Vector2()},
    economy: {value:false},
  }
  let active=false
  function update(s,t,sky,fog,dt,low) {
    const { sun, angle, weather } = sky
    const cover = weather==='Chuva' || weather==='Neve' ? 1 : weather ? .4 : 0
    const fade = !active || dt == null || Math.abs(t-uniforms.clock.value)>2 ? 1 : 1-Math.exp(-dt*.84)
    active=true
    uniforms.clock.value=t
    uniforms.day.value=sun
    uniforms.dusk.value=4*sun*(1-sun)
    uniforms.economy.value=!!low
    surfaceDetail.value=low ? 0 : 1
    uniforms.cloudCover.value += (cover-uniforms.cloudCover.value)*fade
    uniforms.horizon.value.copy(fog.color).convertLinearToSRGB()
    uniforms.playerXZ.value.set(s.x,s.z)
    uniforms.lightRay.value.set(155*Math.sin(angle-.55),140*Math.cos(angle),73).normalize()
  }
  return { uniforms,update }
}

const common = `
uniform sampler2D brush;
uniform vec3 horizon,lightRay;
uniform float clock,day,dusk,cloudCover;
uniform bool economy;
`
export function skyMaterial(art) {
  return new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:art.uniforms,
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:common+`
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        float h=max(0.,d.y);
        vec3 rim=mix(horizon,vec3(1.,.48,.32),.54*dusk);
        vec3 mid=mix(vec3(.095,.08,.29),vec3(.40,.48,.935),day);
        mid=mix(mid,vec3(.55,.27,.73),dusk*.83);
        vec3 zenith=mix(vec3(.013,.018,.088),vec3(.16,.085,.55),day);
        vec3 c=mix(rim,mid,smoothstep(.012,.34,h));
        c=mix(c,zenith,smoothstep(.19,.73,h));
        float sunDot=max(0.,dot(d,lightRay));
        float moonDot=max(0.,dot(d,-lightRay));
        vec3 flare=vec3(1.,.68,.32)*day*(.35*pow(sunDot,9.)+.63*pow(sunDot,97.))
                  +vec3(.24,.53,.94)*(1.-day)*(.25*pow(moonDot,13.)+.65*pow(moonDot,155.));
        c+=flare;
        if(h>.014){
          vec2 uv=d.xz/(.34+h)*.17+vec2(.0014,-.0007)*clock;
          vec3 n=texture2D(brush,uv).rgb;
          float form=n.r+.145*n.g-.05*abs(d.x);
          if(!economy) form+=.074*(texture2D(brush,uv*2.35+clock*.0006).b-.5);
          float level=form-.535+.13*cloudCover-.34*h;
          float band=smoothstep(.018,.155,h)*(1.-smoothstep(.26,.64,h));
          float cloud=smoothstep(-.015,.017,level)*band;
          vec3 shade=mix(vec3(.22,.16,.48),vec3(.94,.735,.94),day);
          vec3 tip=mix(vec3(.42,.44,.77),vec3(1.,.985,.875),day);
          shade=mix(shade,vec3(.975,.45,.36),dusk*.76);
          float edge=(1.-smoothstep(.0,.056,level))*.8+.19*n.b;
          c=mix(c,mix(shade,tip,edge)+flare*.48,cloud*(.45+.43*day));
          float arc=h-.31-.067*sin(d.x*6.+d.z*3.+clock*.12)-.042*n.r;
          float veil=exp(-abs(arc)*12.)*(.18+.82*n.b*n.b);
          c+=mix(vec3(.40,.13,.92),vec3(.05,.88,.87),n.r)*veil*.58*(1.-day);
        }
        c=mix(c,vec3(.46,.5,.73)*(.48+.52*day),cloudCover*.44);
        gl_FragColor=vec4(c,1.);
      }`
  })
}

export function oceanMaterial(art) {
  return new T.ShaderMaterial({
    uniforms:{...art.uniforms,depthField:{value:depthTexture()}},
    vertexShader:`varying vec3 w;
      void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:common+`
      varying vec3 w;
      uniform sampler2D depthField;
      void main(){
        vec2 p=w.xz;
        vec3 view=normalize(cameraPosition-w);
        float dist=distance(w,cameraPosition);
        vec2 uv=(p/${SIZE.toFixed(8)}+.5)*${(STEPS/(STEPS+1)).toFixed(9)}+${(.5/(STEPS+1)).toFixed(9)};
        float bed=max(0.,texture2D(depthField,uv).r*16.-2.);
        vec2 flow=vec2(.016,-.009)*clock;
        vec3 a=texture2D(brush,p*vec2(.048,.083)+flow).rgb;
        vec3 b=texture2D(brush,p.yx*vec2(.073,.038)-flow*.78).rgb;
        float swell=a.r+b.b-1.;
        float crest=sin(b.r*8.+p.y*2.8+clock*1.55);
        float reach=1.-smoothstep(13.,47.,dist);
        float foamWidth=.13+.14*a.g+.06*crest;
        float foam=1.-smoothstep(foamWidth,foamWidth+.105,bed);
        float ribbon=abs(bed-.59-.23*swell-.085*crest);
        foam+=.83*(1.-smoothstep(.015,.089,ribbon))*smoothstep(.28,.64,b.g);
        vec3 base=mix(vec3(.27,.95,.83),vec3(.024,.705,.84),smoothstep(.0,2.1,bed));
        base=mix(base,vec3(.052,.245,.61),smoothstep(1.4,10.,bed));
        base+=swell*vec3(.082,.125,.117);
        float fresnel=pow(1.-clamp(view.y,0.,1.),3.);
        base*=mix(vec3(.18,.33,.60),vec3(1.),day);
        base=mix(base,horizon,.45*fresnel);
        vec3 normal=normalize(vec3(.19*swell,1.,.29*(a.b-b.r)+.055*crest));
        vec3 r=reflect(-view,normal);
        float sunDot=max(0.,dot(r,lightRay));
        float moonDot=max(0.,dot(r,-lightRay));
        float shine=pow(sunDot,42.)*day+pow(moonDot,54.)*(1.-day);
        vec3 tint=mix(vec3(.56,.8,1.),vec3(1.,.89,.57),day);
        base+=tint*(shine*.36+smoothstep(.56,.69,shine)*.56);
        float glint=smoothstep(.717,.79,.53*a.g+.47*b.g)*reach;
        if(!economy){
          vec2 caustic=texture2D(brush,p*.143+flow*.57+.037*swell).gb;
          float line=abs(caustic.x+caustic.y-1.);
          base+=vec3(.27,.67,.64)*(.04+.13*day)*(1.-smoothstep(.0,.082,line))*reach*(1.-smoothstep(.8,3.5,bed));
        }
        base+=vec3(.84,.96,1.)*glint*(.24+.47*day);
        base=mix(base,vec3(.85,1.,1.)*(.45+.55*day),min(1.,foam)*(.39+.61*reach));
        base=mix(base,horizon,smoothstep(24.,102.,dist)*.9);
        gl_FragColor=vec4(base*(1.-cloudCover*.18),1.);
      }`
  })
}

// A malha e a diagonal física do terreno não são deslocadas. Os quatro
// canais normalizados guardam neve, deserto, lava e mata fluorescente.
export function groundMaterial(art) {
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,art.uniforms)
    const vary='varying vec4 region; varying vec3 land;\n'
    shader.vertexShader=vary+'attribute vec4 climate;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n region=climate;land=position;')
    shader.fragmentShader=common+vary+shader.fragmentShader.replace(
      '#include <color_fragment>', `
      #include <color_fragment>
      vec2 p=land.xz+land.y*vec2(.21,.09);
      float nearField=1.-smoothstep(14.,38.,distance(land,cameraPosition));
      vec4 ink=texture2D(brush,p*.043);
      float patchTone=smoothstep(.39,.43,ink.r+.095*ink.g)+smoothstep(.68,.72,ink.r);
      diffuseColor.rgb*=.80+.123*patchTone+.10*ink.b;
      float edge=abs(ink.g-.5);
      if(!economy && nearField>0.){
        vec4 detail=texture2D(brush,p*.193+ink.r*.033);
        float grain=detail.g-.5;
        float fleck=smoothstep(.70,.84,detail.b)*smoothstep(.45,.58,ink.b);
        diffuseColor.rgb*=1.+nearField*(grain*.18+.22*fleck+.093*(detail.a-.5));
        edge=abs(ink.g-.5+.13*grain);
        if(region.g>.015){
          float ridge=sin(p.y*9.+p.x*2.+ink.b*5.+detail.r);
          diffuseColor.rgb*=1.+region.g*nearField*(.14*smoothstep(.54,.78,ridge)-.075);
        }
        float speck=smoothstep(.87,.97,detail.a)*(.5+.5*sin(clock*3.+ink.b*32.));
        totalEmissiveRadiance+=nearField*speck*(region.r*vec3(.86,.95,1.)+region.a*vec3(.12,1.,.77));
        totalEmissiveRadiance+=nearField*region.a*fleck*vec3(.014,.27,.19)*(1.-.57*day);
      }
      if(region.b>.001){
        float seam=1.-smoothstep(.015,.057,edge);
        float magma=seam*smoothstep(.48,.58,ink.r)*nearField;
        float pool=1.-smoothstep(3.1,4.1,length(land.xz-vec2(-54.,49.))+.6*(ink.b-.5));
        float heat=max(magma,pool)*region.b;
        diffuseColor.rgb*=1.-.66*heat;
        totalEmissiveRadiance+=heat*vec3(1.,.19+.36*ink.g,.015)*(.88+.12*sin(2.*clock+ink.b*8.));
      }
      `)
  }
  return m
}

// A variação de tom da copa e a sombra na raiz ficam gravadas nos vértices
// já combinados. A cor original dos materiais compartilhados não muda.
export function foliage(root,biome) {
  for(const mesh of root.children){
    if(!mesh.material.isMeshLambertMaterial) continue
    const {position,color,normal}=mesh.geometry.attributes
    if(!color) continue
    for(let i=0;i<position.count;i++){
      const y=position.getY(i), up=Math.max(0,normal.getY(i))
      const shade=.68+.30*Math.min(1,Math.max(0,y/2.5))+.14*up
      const cap=Math.max(0,Math.min(1,(y-1.3)*.54))*up
      const tint=biome===4 ? .035 : biome===0 ? .16 : .055
      color.setXYZ(i,color.getX(i)*shade+cap*tint,
        color.getY(i)*shade+cap*(biome===4 ? .19 : .06),
        color.getZ(i)*(.17+shade*.85)+cap*.072)
    }
  }
  return root
}

// Textura dos objetos e itens. Usa a posição local, sem UV nem imagem extra,
// e some à distância. Nos gráficos econômicos ela fica desligada.
export const SURFACE = { plain:0, wood:1, bark:2, stone:3, metal:4, gem:5, leaf:6, cloth:7, planks:8 }
const surfaceDetail = {value:1}
let surfaceBrush
export function surfaced(material, kind = null) {
  // Sem kind, o tipo vem do atributo gravado em cada vértice por bakeStatic.
  const baked = kind === null
  if (!baked) material.userData.surface = kind
  material.onBeforeCompile = shader => {
    shader.uniforms.surfaceBrush = {value: surfaceBrush ??= brushTexture()}
    shader.uniforms.surfaceDetail = surfaceDetail
    if (!baked) shader.uniforms.surfaceKind = {value:kind}
    const vary = 'varying vec3 grainAt,grainUp;\n'+(baked ? 'varying float surfaceKind;\n' : '')
    shader.vertexShader = vary+(baked ? 'attribute float surface;\n' : '')+shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      grainAt=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
      grainUp=normal;${baked ? 'surfaceKind=surface;' : ''}`)
    shader.fragmentShader = vary+(baked ? '' : 'uniform float surfaceKind;\n')+
      'uniform sampler2D surfaceBrush; uniform float surfaceDetail;\n'+
      shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float far=length(vViewPosition);
      float near=surfaceDetail*(1.-smoothstep(15.,34.,far));
      float kind=floor(surfaceKind+.5);
      if(kind==5.) totalEmissiveRadiance+=diffuseColor.rgb*.34;
      if(kind==6.) totalEmissiveRadiance+=diffuseColor.rgb*.12;
      if(near>0.){
        vec3 side=abs(grainUp);
        bool top=side.y>max(side.x,side.z);
        vec2 at=top ? grainAt.xz : side.x>side.z ? grainAt.zy : grainAt.xy;
        vec2 scale=vec2(.55);
        if(kind==1.||kind==8.) scale=top ? vec2(1.9,.16) : side.x>side.z ? vec2(.16,1.9) : vec2(1.1);
        if(kind==2.) scale=top ? vec2(.9) : vec2(1.7,.2);
        if(kind==4.) scale=vec2(.12,1.5);
        if(kind==7.) scale=vec2(1.3);
        vec4 ink=texture2D(surfaceBrush,at*scale);
        float tone=.13*(ink.r-.5)+.10*(ink.g-.5);
        if(kind==1.||kind==2.||kind==8.){
          float vein=smoothstep(.42,.62,ink.g);
          tone=.46*(vein-.5)+.30*(ink.r-.5);
          if(kind==8.){
            float gap=abs(fract((top ? at.x : at.y)/.488+.5)-.5)*.488;
            tone-=.42*(1.-smoothstep(.012,.03,gap));
          }
        }else if(kind==3.){
          float crack=1.-smoothstep(.0,.05,abs(ink.r-.5+.12*(ink.g-.5)));
          tone=.55*(ink.r-.5)+.36*(ink.g-.5)-.24*crack+.20*smoothstep(.93,.99,ink.a)*(1.-smoothstep(6.,16.,far));
        }else if(kind==4.){
          tone=.34*(ink.g-.5)+.22*(ink.b-.5);
        }else if(kind==5.){
          tone=.5*smoothstep(.5,.66,ink.r)-.12+.22*(ink.g-.5);
        }else if(kind==6.){
          tone=.42*(ink.r-.5)+.40*(ink.g-.5);
        }else if(kind==7.){
          tone=.05*(sin(at.x*62.)+sin(at.y*62.))*(1.-smoothstep(4.,9.,far))+.2*(ink.g-.5);
        }
        diffuseColor.rgb*=1.+near*tone;
      }`).replace('#include <opaque_fragment>', `
      if(near>0. && (kind==4.||kind==5.)){
        vec3 eye=normalize(vViewPosition);
        float rim=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
        float shine=pow(max(0.,dot(normal,normalize(eye+vec3(-.35,.75,.3)))),26.);
        outgoingLight+=near*(kind==5. ? .55*rim+.6*shine : .16*rim+.34*shine)*mix(vec3(1.),diffuseColor.rgb,.45);
      }
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => 'surface-'+(baked ? 'vertex' : 'uniform')
  return material
}

// O realce só pertence à plumagem. Preserva a paleta dos equipamentos
// e dispensa uma malha extra para desenhar o contorno.
export function plumage(material){
  const feather=material.clone()
  feather.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float lightSide=.5+.5*normal.y;
      outgoingLight.r=max(outgoingLight.r,outgoingLight.g*1.36);
      outgoingLight+=vec3(.121,.045,.001)*(.7+.3*lightSide);
      outgoingLight+=vec3(.96,.68,.18)*edge*edge*(.25+.72*lightSide);
      #include <opaque_fragment>
    `)
  }
  return feather
}

export function cascadeMaterial(art){
  return new T.ShaderMaterial({
    uniforms:art.uniforms,side:T.DoubleSide,
    vertexShader:`varying vec2 coord; varying vec3 localPoint;
      void main(){
        coord=uv;
        localPoint=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:common+`
      varying vec2 coord; varying vec3 localPoint;
      void main(){
        vec2 u=coord;
        vec3 streams=texture2D(brush,vec2(u.x*.75,u.y*.069+clock*.046)).rgb;
        float rush=sin(18.*u.y+clock*15.+streams.b*12.);
        float streak=smoothstep(.66,.76,streams.g+.073*rush);
        vec3 base=mix(vec3(.02,.41,.72),vec3(.17,.89,.94),streams.r*.62+.38*u.y);
        float white=1.-smoothstep(.035,.22,u.y-.075*streams.b);
        white+=smoothstep(.933,.99,u.y+.045*streams.g);
        float rim=1.-smoothstep(.0,.035,min(u.x,1.-u.x)-.019*streams.g);
        base=mix(base,vec3(.84,1.,1.),min(1.,white+.63*streak+.68*rim));
        float farFade=smoothstep(18.,102.,distance(cameraPosition,localPoint));
        gl_FragColor=vec4(mix(base*mix(vec3(.3,.47,.78),vec3(1.),day),horizon,farFade),1.);
      }`,
  })
}
