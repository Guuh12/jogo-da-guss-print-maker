import * as T from 'three'
import {mesh,ball,group,put,light,bakeStatic} from '../graphics/models.js'
const {cos,sin,PI}=Math
export function orbit(stage) {
  stage.background=new T.Color(0x0c0e35)
  const sky=group(stage)
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 pos;
      void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 pos;
      void main(){
        vec3 p=normalize(pos);
        float band=p.y+.36*p.z+.09*sin(10.*p.z+3.*p.x);
        vec3 c=mix(vec3(.026,.035,.13),vec3(.23,.096,.43),exp(-4.*abs(band)));
        c+=vec3(.03,.11,.2)*exp(-7.*abs(band-.13))*smoothstep(-.4,.7,p.z);
        gl_FragColor=vec4(c,1.);
      }`
  })
  mesh(sky,new T.SphereGeometry(232,36,22),mat).renderOrder=-10
  for(let k=0;k<2;k++){
    const points=[]
    for(let i=0;i<(k?470:3200);i++){
      const v=new T.Vector3().randomDirection().multiplyScalar(190+30*Math.random())
      points.push(...v.toArray())
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
    sky.add(new T.Points(geometry,new T.PointsMaterial({size:k?.83:.39,color:k?0xffefc2:0xc1eaff,fog:false})))
  }
  const planet=mesh(sky,new T.SphereGeometry(1,80,52),new T.ShaderMaterial({
    vertexShader:`varying vec3 p;varying vec3 n;varying vec3 eye;
      void main(){p=position;n=mat3(modelMatrix)*normal;
        vec4 world=modelMatrix*vec4(position,1.);eye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;}`,
    fragmentShader:`varying vec3 p;varying vec3 n;varying vec3 eye;
      float field(vec3 a){return sin(a.x+sin(a.z*2.))+sin(a.z+a.y)+cos(a.y*2.+sin(a.x));}
      void main(){
        vec3 q=normalize(p);
        float v=field(q*5.)+.36*field(q*15.)+.13*field(q*40.);
        vec3 ocean=mix(vec3(.09,.19,.58),vec3(.05,.85,.93),smoothstep(-2.,.55,v));
        vec3 land=mix(vec3(.28,.86,.64),vec3(.66,.41,.83),smoothstep(.4,2.,v));
        vec3 base=mix(ocean,land,smoothstep(.35,.45,v));
        float mist=field(q*vec3(5.,22.,5.))+.7*field(q*20.);
        base=mix(base,vec3(.96,.94,1.),max(smoothstep(1.7,2.1,mist),smoothstep(.84,.97,abs(q.y))));
        float sun=smoothstep(-.42,.93,dot(normalize(n),normalize(vec3(.48,.9,.25))));
        float rim=pow(1.-max(0.,dot(normalize(n),normalize(eye))),2.);
        gl_FragColor=vec4(mix(vec3(.051,.052,.25),base,.13+.87*sun)+rim*vec3(.45,.93,1.),1.);
      }`
  }))
  planet.position.set(-64,-29,-8)
  planet.scale.setScalar(38)
  const key=new T.DirectionalLight(0xfff0d9,2.3)
  key.position.set(6,9,4)
  const rim=new T.DirectionalLight(0x5ccaff,2.7)
  rim.position.set(-4,2,-4)
  stage.add(new T.HemisphereLight(0xfff8ff,0xab8be1,1.74),key,rim)
  return {sky,planet}
}

export function stream(parent,count,color,size,place){
  const data=new Float32Array(count*3),geo=new T.BufferGeometry()
  const attr=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',attr)
  const cloud=put(parent,new T.Points(geo,new T.PointsMaterial({
    size,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  })))
  cloud.frustumCulled=false
  const v=new T.Vector3()
  return t=>{
    for(let i=0;i<count;i++){
      place(v,(i/count+t)%1,i)
      v.toArray(data,i*3)
    }
    attr.needsUpdate=true
  }
}
export function exhaust(hull){
  const root=group(hull,0,0,-5)
  for(const sign of [-1,1]){
    const plume=group(root,1.21*sign,0,0)
    ball(plume,light(0xaaffff),0,0,-1.33,.48,.48,1.8)
    ball(plume,new T.MeshBasicMaterial({color:0x3a95ff,opacity:.46,transparent:true,depthWrite:false}),
      0,0,-2.4,.69,.69,3.48)
  }
  const emit=stream(root,430,0x68ebff,.114,(v,u,i)=>{
    const r=(.12+.78*u)*sin(813*i)
    v.set((i%2?1:-1)*1.21+cos(i*76)*r,sin(i*76)*r,-u*8)
  })
  return (t,power)=>{
    root.visible=power>0
    root.scale.z=Math.max(.001,power*(1+.08*sin(60*t)))
    if(root.visible) emit(t*2.1)
  }
}

export function cloudbank(stage){
  const clouds=group(stage)
  for(let i=0;i<52;i++){
    const a=i*2.4,r=11+24*(.5+.5*sin(i*12.4))
    // Mantém livre a trajetória da câmera de acompanhamento.
    const x=r*cos(a),z=r*sin(a)
    if(x>0&&Math.abs(z)<7+x*.76)continue
    const p=group(clouds,x,i*1.67,z)
    for(let j=-1;j<=1;j++)ball(p,0xffedff,j*3.2,0,0,4,j?2:3.2,3.5,9)
  }
  return bakeStatic(clouds)
}
