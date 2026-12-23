// Riverside Loft, phase two. The light map contains only permanent shadows.
// Machines and the founder are shared with the other workshops.
(() => {
'use strict';
const {B,loftData:data}=Workshop;
function plan(room){
  const slots=[];
  for(const [row,x,z] of [[0,.48,-2.02],[1,-.03,1.02]]){
    for(let col=0;col<5;col++)slots.push({x:x+(col-2)*1.51,y:.928,z,row,col});
  }
  const points={
    computer:[4.4,1.34,4.02,[1.44,1.27]],
    grid:[-6.02,2.645,-3.803,[.831,.792]],
    cooling:[-5.064,.748,-3.538,[1.283,1.32]],
    delivery:[-5.576,1.016,3.416,[1.282,1.628]],
    city:[7.426,-.167,-.47,[1.496,1.391]],
    demoDay:[-6.08,2.317,-.431,[2.377,1.761]]
  };
  return {room,w:6.54,d:4.65,h:3.9,cols:5,rows:2,slots,points,yaw:.738,tilt:.426,margin:1.014,centerY:1.95};
}
function paint(scene){
  const centroid=scene.getEngine().webGLVersion>1?'centroid ':'';
  const mat=new B.ShaderMaterial('Loft',scene,{
    vertexSource:`
      precision highp float;
      attribute vec3 position,normal;
      attribute vec4 color;
      uniform mat4 world,worldViewProjection;
      varying vec3 p;
      ${centroid}varying vec4 n;
      ${centroid}varying vec4 c;
      void main(){
        p=(world*vec4(position,1.)).xyz;
        c=vec4(color.rgb,floor(color.w));
        n=vec4(normalize(mat3(world)*normal),fract(color.w));
        gl_Position=worldViewProjection*vec4(position,1.);
      }`,
    fragmentSource:`
      precision highp float;
      uniform sampler2D sunlight;
      uniform float clock,success,best,used;
      varying vec3 p;
      ${centroid}varying vec4 n;
      ${centroid}varying vec4 c;
      float spot(vec2 a,vec2 r){vec2 d=a/r;return 1.-smoothstep(.15,1.,dot(d,d));}
      float randomCell(vec2 v){
        vec3 q=fract(vec3(v.xyx)*vec3(.1031,.1127,.1197));
        q+=dot(q,q.yzx+31.57);
        return fract((q.x+q.y)*q.z);
      }
      // Only small groups of elongated glints catch the sunlight. The dark
      // arcades reflected by the rear wall break up the broad blue gradient.
      vec3 water(vec2 q){
        float t=clock*.67;
        float swell=sin(1.29*q.x+.86*q.y+.37*t);
        float a=sin(2.72*q.x+1.22*q.y+t+.81*swell);
        float b=sin(6.13*q.y+a*.91-t+sin(2.1*q.x+.57*t));
        float h=.51+.091*a+.041*b+.061*swell;
        float farEdge=q.y>0.?11.72:-9.42;
        float bank=min(abs(abs(q.y)-5.12),abs(q.y-farEdge));
        vec3 col=mix(vec3(.061,.265,.372),vec3(.328,.752,.824),h);
        float u=q.x+.094*b+.052*a;
        float v=q.y+.046*b;
        float x=abs(mod(u,3.2)-1.6);
        float arc=max(x-1.34,abs(v-6.51+.128*x*x)-.838);
        float wall=(1.-smoothstep(6.99,8.18,v))*(1.-smoothstep(6.23,6.78,abs(u)))*step(4.,v);
        col+=vec3(.023,.127,.147)*smoothstep(4.,9.42,v);
        col=mix(col,vec3(.08,.241,.32),.40*wall*smoothstep(-.21,.14,arc));
        col=mix(col,vec3(.074,.187,.28),.55*(1.-smoothstep(.01,1.25,bank)));
        vec2 tile=vec2(q.x*1.86+.083*swell,v*6.52);
        tile.x+=.419*floor(tile.y);
        float r=randomCell(floor(tile));
        vec2 delta=abs(fract(tile)-.5);
        float flicker=.54+.46*sin(r*54.34+t*.86);
        float sunny=smoothstep(.422,.967,sin(2.1*q.x+.383*q.y+a*.21));
        float shine=(1.-smoothstep(.06,.229,max(delta.x*.764,delta.y)))*smoothstep(.79-.16*sunny,.94,r);
        col+=mix(vec3(.402,.433,.47),vec3(.738,.501,.238),sunny)*shine*(.44+.56*flicker);
        return col;
      }
      void main(){
        float f=floor(c.w+.5);
        vec3 N=normalize(n.xyz);
        float occlusion=1.-.93*clamp(n.w,0.,.5);
        float key=max(0.,dot(normalize(vec3(.38,.87,-.42)),N));
        float spec=pow(max(0.,dot(normalize(vec3(.66,.91,-.58)),N)),24.);
        float rim=max(0.,dot(N,normalize(vec3(.11,.51,.91))));
        vec3 lit=(c.rgb*(vec3(.687,.675,.754)+vec3(.48,.432,.347)*key)+vec3(.061,.047,.052)+(f==5.?.122:.054)*spec+vec3(.108,.076,.034)*rim)*occlusion;
        if(f==4.&&N.y>.69){
          lit=texture2D(sunlight,p.xz/vec2(20.,11.25)+.5).rgb;
          if(p.y<-.1)lit=mix(lit,vec3(.327,.309,.366),.49*(1.-smoothstep(.05,.41,lit.g)));
        }else if(f==4.){
          float seam=abs(N.x)>.7?fract(p.z/.668):fract((p.x+6.56)/.656);
          float joint=smoothstep(0.,.027,min(seam,1.-seam));
          lit=mix(vec3(.246,.242,.265),vec3(.502,.454,.503),smoothstep(-.54,-.17,p.y))*(.796+.204*joint);
        }else if(f==9.){
          lit=water(p.xz);
        }else if(f==2.){
          lit=c.rgb*1.16+.068;
        }else if(f==8.){
          lit=c.rgb+.028;
        }else if(f==10.){
          // The display has eight visual bars grouped into three demo stages.
          float stage=1.+step(-.8,p.z)+step(.28,p.z);
          lit=stage<=success?c.rgb+.043:(stage<=best?vec3(.25,.544,.61):vec3(.205,.357,.47));
        }else{
          if(f==3.){
            float grain=sin(219.*p.z+sin(p.x*5.1)*.62+sin(p.z*18.4));
            lit=mix(lit,vec3(1.,.766,.486),.32)+.016*grain;
          }
          if(f==6.){
            lit*=.92+.119*smoothstep(.35,3.52,p.y);
            lit+=vec3(.21,.11,.03)*spot(p.zy-vec2(2.093,2.833),vec2(.826,.863));
          }
          if(f==11.){
            bool back=p.z>0.;
            float slot=(p.x-(back?-.03:.48))/1.51+2.;
            float col=floor(slot+.5);
            vec2 delta=abs(vec2((slot-col)*1.51,p.z-(back?1.02:-2.02)));
            lit=mix(lit,vec3(.183,.509,.49),.28);
            if(col+(back?5.:0.)<used)lit*=.54+.46*smoothstep(-.02,.176,max(delta.x-.463,delta.y-.552));
          }
          lit=lit/(1.+max(lit-.885,0.)*.73);
        }
        gl_FragColor=vec4(lit,1.);
      }`
  },{attributes:['position','normal','color'],uniforms:['world','worldViewProjection','clock','success','best','used'],samplers:['sunlight']});
  const tex=new B.Texture('data:image/webp;base64,'+data.bounce,scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);
  tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;
  mat.setTexture('sunlight',tex);
  mat.backFaceCulling=false;
  return mat;
}
function mount(scene,parent,p){
  const mat=paint(scene),build=SiliconFoundry.batch(data,scene,parent,mat);
  const room=build([['room']]),front=build([['front']]),trees=build([['trees']]);
  const [fan]=build([['fan']],[-5.02,.7405,-3.5583]);
  const desk=new B.TransformNode('Loft terminal',scene);
  desk.parent=parent;desk.position.set(2.55,0,.476);
  const station=SiliconFoundry.station(scene,desk,true);
  let spin=false,previous=0;
  return {
    show(s){
      const demo=Rules.demoDay(s);
      mat.setFloat('success',demo.count);mat.setFloat('best',demo.best);
      mat.setFloat('used',Math.min(p.slots.length,s.rigs.length));
      spin=s.rigs.some(r=>r.on&&!s.tripped[r.line])||s.coolers>0;
    },
    update(t){
      mat.setFloat('clock',t);
      if(t&&spin&&previous)fan.rotation.x+=Math.max(0,Math.min(.088,t-previous))*3.33;
      previous=t;
      station.update(t);
    },
    focus(row){
      front.forEach(m=>m.setEnabled(row<=0));
      trees.forEach(m=>m.setEnabled(row<0));
    },
    dispose(){
      station.dispose();desk.dispose();
      for(const m of [...room,...front,...trees,fan])m.dispose();
      mat.dispose(true,true);
    }
  };
}
window.SiliconLoft={plan,mount};
})();
