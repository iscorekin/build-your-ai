// Fixed inspection cameras from Plant.blend. The static brick corner is
// baked once per lens. All moving parts share the camera's 3D projection.
(() => {
'use strict';
const B=Workshop.B,data=Workshop.plantData;
const clamp=x=>Math.max(0,Math.min(x,1));
const kilowatts=n=>String(Math.round(n/10)/100).replace('.',',');
const watts=n=>n<1000?n+' Вт':kilowatts(n)+' кВт';
const price=n=>'$'+n.toLocaleString('ru-RU');
const serviceColor=[[.267,.635,.823],[.301,.732,.596],[.911,.651,.216],[.906,.416,.235]];
const grid=[-2.395,2.616,5.358],air=[2.512,2.416,6.12];
const distance=11.7;

function wall(scene,parent){
  const mat=new B.ShaderMaterial('Plant surroundings',scene,{
    vertexSource:`
      precision highp float;
      attribute vec3 position;
      varying vec2 screen;
      void main(){ screen=position.xy;gl_Position=vec4(position.xy,.99998,1.); }
    `,
    fragmentSource:`
      precision highp float;
      varying vec2 screen;
      uniform sampler2D plate;
      uniform float aspect,airView,spacing,bays,scale,ready,maxed;
      uniform vec3 lens;
      float shadow(vec2 q,vec2 r){
        vec2 v=abs(q)-r;
        return 1.-smoothstep(-.075,.125,max(v.x,v.y));
      }
      void main(){
        // Source ratio 8:3. At 4:3 only the centre half of the source is
        // visible. At 21:9 the interactive geometry keeps exactly its scale.
        vec2 uv=vec2(screen.x*aspect*.375,screen.y)*.5+.5;
        vec3 col=texture2D(plate,clamp(uv,.001,.999)).rgb;
        vec2 wall=lens.xy+.5*lens.z*screen*vec2(aspect,1.)*.994;
        vec2 key=lens.xy+.5*lens.z*screen*vec2(aspect,1.)*.976;
        float nearSide=smoothstep(-.29,.62,wall.x);
        if(airView>.5)nearSide=1.-nearSide;
        float slot=clamp(floor((wall.x+2.886)/spacing+.5*bays),0.,bays-1.);
        float x=(slot-.5*(bays-1.))*spacing-2.886;
        vec2 q=vec2((wall.x-x-.037)/scale,(wall.y-2.68+.046)/scale+2.68);
        float occlusion=shadow(q-vec2(0.,2.194),vec2(.521,.812));
        occlusion+=1.-smoothstep(.387,.623,length(q-vec2(0.,3.545)));
        col*=1.-.39*occlusion;
        float power=1.-smoothstep(.142,.279,length(key-vec2(-.541,3.428)));
        float plus=1.-smoothstep(.171,.284,length(key-vec2(-.541,2.269)));
        col*=1.-.23*(power*(1.-ready)+plus*maxed);
        col=mix(col,col*vec3(.682,.706,.745),nearSide);
        col*=1.-.72*smoothstep(.489,.594,abs(uv.x-.5));
        gl_FragColor=vec4(col,1.);
      }
    `
  },{attributes:['position'],uniforms:['aspect','airView','spacing','bays','scale','lens','ready','maxed'],samplers:['plate']});
  mat.backFaceCulling=false;
  const backdrop=new B.Mesh('Plant wall',scene),vd=new B.VertexData();
  vd.positions=[-1,-1,0,1,-1,0,1,1,0,-1,1,0];vd.indices=[0,1,2,0,2,3];
  vd.applyToMesh(backdrop);backdrop.parent=parent;backdrop.isPickable=false;
  backdrop.alwaysSelectAsActiveMesh=true;backdrop.material=mat;
  const textures={};
  return (mode,lens,aspect,step,count,scale,s)=>{
    if(!textures[mode]){
      const tex=new B.Texture('data:image/webp;base64,'+data[mode],scene,true,true,B.Texture.BILINEAR_SAMPLINGMODE);
      tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;textures[mode]=tex;
    }
    mat.setTexture('plate',textures[mode]);
    mat.setVector3('lens',new B.Vector3(...lens));
    mat.setFloat('aspect',aspect);mat.setFloat('airView',mode==='cooling'?1:0);
    mat.setFloat('spacing',step);mat.setFloat('bays',count);mat.setFloat('scale',scale);
    mat.setFloat('ready',Rules.reason(s,'connect')?0:1);
    mat.setFloat('maxed',s.lines.length>=Rules.rooms[s.room].limit?1:0);
  };
}
function brass(scene){
  const smooth=scene.getEngine().webGLVersion>1?'centroid ':'';
  const mat=new B.ShaderMaterial('Plant enamel',scene,{
    vertexSource:`
      precision highp float;
      attribute vec3 position,normal;
      attribute vec4 color;
      uniform mat4 world,worldViewProjection;
      varying vec3 p;
      ${smooth}varying vec4 n;
      ${smooth}varying vec4 c;
      void main(){
        p=(world*vec4(position,1.)).xyz;
        c=vec4(color.rgb,floor(color.w));
        n=vec4(normalize(mat3(world)*normal),fract(color.w));
        gl_Position=worldViewProjection*vec4(position,1.);
      }`,
    fragmentSource:`
      precision highp float;
      uniform float airView,heat;
      varying vec3 p;
      ${smooth}varying vec4 n;
      ${smooth}varying vec4 c;
      void main(){
        vec3 N=normalize(n.xyz);
        float key=max(0.,dot(N,normalize(vec3(-.581,.676,-.548))));
        float gloss=pow(max(0.,dot(N,normalize(vec3(-.41,.575,-.73)))),16.);
        float rim=pow(max(0.,dot(N,normalize(vec3(.837,.105,-.473)))),6.);
        float f=floor(c.w+.5);
        vec3 lit=c.rgb*(vec3(.691,.688,.74)+vec3(.424,.368,.258)*key)+vec3(.061,.042,.039);
        lit+=(f==5.?.245:.099)*(gloss+.742*rim);
        lit*=1.-.68*clamp(n.w,0.,.474);
        lit*=1.017+.068*sin(p.y*3.52+p.x*.82);
        if(f==5.)lit+=vec3(.11,.093,.078)*max(0.,N.y*.7-N.z*.46);
        if(f==1.&&p.x<0.&&p.z<-.27)lit+=vec3(.082,.069,.089)*max(0.,N.y);
        if(f==6.)lit+=vec3(.058,.046,.034)*sin((p.x-p.y)*3.1);
        if(f==6.){
          float r=length(p.xy-vec2(1.739,2.648));
          lit*=1.05-.216*smoothstep(.942,1.246,r);
        }
        if(f==2.)lit=c.rgb*1.112+.04;
        if(heat>.5&&abs(p.x-3.941)<.425&&p.y>3.)lit=vec3(1.,.243,.121);
        if((p.x<0.)==(airView>.5))lit*=vec3(.682,.706,.745);
        gl_FragColor=vec4(lit,1.);
      }`
  },{attributes:['position','normal','color'],uniforms:['world','worldViewProjection','airView','heat']});
  mat.backFaceCulling=false;
  return mat;
}

function assemble({scene,cam}){
  const canvas=scene.getEngine().getRenderingCanvas(),root=new B.TransformNode('Plant',scene);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mat=brass(scene),setWall=wall(scene,root);
  const batch=SiliconFoundry.batch(data,scene,root,mat);
  function part(id,x,y,z,k=1,color){
    const mesh=batch([[id,undefined,color]])[0];
    mesh.position.set(x,y,z);mesh.scaling.setAll(k);return mesh;
  }
  const rotor=part('rotor',1.739,2.648,-.953);
  part('guard',1.739,2.648,-1.061);
  const thermometer=part('thermometer',3.941,3.359,-1.036);
  const shutters=[0,1,2].map(i=>part('shutter',3.941,2.687-i*.379,-.971));
  const pull=part('string',4.265,1.754,-1.281);
  let targets=[],pages=1,mode='',currentPage=0,lines=[],buttons=[],ventAngle,heatAngle,cache='';
  function cool(s,delta){
    const target=s.door?1.011:.105;
    ventAngle=ventAngle==null?target:ventAngle+(target-ventAngle)*delta;
    shutters.forEach(m=>m.rotation.x=ventAngle);
    pull.position.set(4.265,1.929-.33*Math.cos(ventAngle),-1.003-.33*Math.sin(ventAngle));
    const a=1.223-2.446*clamp((s.temp-22)/23);
    heatAngle=heatAngle==null?a:heatAngle+(a-heatAngle)*delta;
    thermometer.rotation.z=heatAngle;mat.setFloat('heat',s.temp>=45?1:0);
  }
  function show(s,area,page=0){
    const entering=!root.isEnabled();
    root.setEnabled(true);
    if(area==='grid')currentPage=Math.max(0,Math.min(page,Math.ceil(s.lines.length/4)-1));
    else currentPage=Math.min(currentPage,Math.ceil(s.lines.length/4)-1);
    mode=area;pages=area==='grid'?Math.ceil(s.lines.length/4):1;
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    const lens=area==='grid'?grid:air,[cx,cy,height]=lens;
    cam.mode=B.FreeCamera.PERSPECTIVE_CAMERA;
    cam.position.set(cx,cy,-distance);cam.fov=2*Math.atan(height/(2*distance));
    cam.setTarget(new B.Vector3(cx,cy,0));
    cam.getViewMatrix(true);cam.getProjectionMatrix(true);scene.updateTransformMatrix(true);
    const start=currentPage*4,count=Math.min(4,s.lines.length-start),step=count<3?1.445:count===3?1.168:.911;
    const scale=count===4?.804:1;
    setWall(area,lens,aspect,step,count,scale,s);
    mat.setFloat('airView',area==='cooling'?1:0);
    const z=Rules.stats(s),active=s.rigs[s.selected].line;
    const key=JSON.stringify([currentPage,s.lines,s.tripped,z.loads,active,s.room,s.rigs.map(r=>[r.on,r.line,r.parts])]);
    const upgrade=Rules.services.filter(o=>o.cooling&&o.room<=s.room);
    if(cache!==key){
      const old=lines;
      lines=[];cache=key;
      for(let j=0;j<count;j++){
        const i=start+j,x=-2.886+(j-(count-1)*.5)*step;
        const limit=s.lines[i],tripped=s.tripped[i],selected=i===active;
        const load=tripped?s.rigs.reduce((n,r)=>n+(r.on&&r.line===i?Rules.spec(r).watts:0),0):z.loads[i];
        const ratio=load/limit,overload=ratio>1||tripped;
        const color=overload?[.973,.153,.107]:selected?[.179,.838,.598]:[.977,.625,.176];
        const offset=2.68*(1-scale);
        const base=part('line',x,offset,0,scale,v=>overload&&v[1]>.45&&v[2]<.33?[.929,.204,.112,v[3]]:v);
        const status=part('status',x,offset,0,scale,v=>v[3]===2?[...color,2]:v);
        const hand=part('hand',x,offset+3.471*scale,-.268*scale,scale,v=>overload?[.929,.192,.122,v[3]]:v);
        const arm=part('lever',x,offset+2.18*scale,-.285*scale,scale,v=>overload&&v[0]<.29?[.758,.154,.12,v[3]]:v);
        const angle=tripped?-.861:selected?.856:.589;
        const needle=1.223-2.446*clamp(ratio);
        const prior=old.find(o=>o.i===i);
        arm.rotation.x=prior?.arm.rotation.x??angle;
        hand.rotation.z=prior?.hand.rotation.z??needle;
        lines.push({i,x,load,limit,angle,needle,arm,hand,overload,selected,tripped,base,status});
      }
      old.forEach(o=>[o.arm,o.hand,o.base,o.status].forEach(m=>m.dispose()));
    }
    if(buttons.length!==upgrade.length){
      buttons.forEach(m=>m.dispose());
      const pitch=upgrade.length===4?1.022:1.279;
      buttons=upgrade.map((o,k)=>part('upgrade',2.528+pitch*(k-(upgrade.length-1)*.5),.937,-.874,1,v=>v[3]===3?[...serviceColor[k],3]:v));
    }
    targets=[];
    function add(id,pos,w,h,action,text,caption,arg,overload){
      targets.push({id,pos,w,h,action,text,caption,arg,overload});
    }
    // The adjacent cabinet has a single navigation target. No upgrade button
    // or switch can be activated until its own camera has been selected.
    const neighbour=(left,x1,x2,y1,y2,depth,id,text)=>{
      const length=(distance+depth)*height/distance;
      const edge=cx+(left?-.5:.5)*aspect*length;
      if(left)x1=Math.max(x1,edge);else x2=Math.min(x2,edge);
      if(x2-x1<.13)return;
      const x=(x1+x2)/2,y=(y1+y2)/2;
      const k=Math.hypot(x-cx,y-cy,distance+depth)/(distance+depth);
      add(id,[x,y,depth],k*(x2-x1),k*(y2-y1),id,text);
    };
    if(area==='grid'){
      neighbour(false,.214,4.842,.609,4.166,-.875,'cooling','Охлаждение');
      for(const line of lines){
        const {i,x,load,limit,tripped,selected,overload}=line;
        const label='Линия '+(i+1);
        const compact=count>=3&&canvas.clientHeight<720;
        const value=limit<10000?load+'/'+limit+' Вт':kilowatts(load)+'/'+kilowatts(limit)+' кВт';
        const one=n=>n<10000?kilowatts(n):n<100000?String(Math.round(n/100)/10).replace('.',','):String(Math.round(n/1000));
        const id='№'+(i+1)+(selected?' ✓':'');
        const compactKW=limit>=1000;
        const short=compactKW?one(load)+'/'+one(limit):load+'/'+limit;
        const unit=compactKW?'кВт':'Вт';
        const status=load>limit?'Перегруз':'Включить';
        const caption=compact
          ?((tripped?status+'\n':'')+id+' '+unit+'\n'+short)
          :(tripped?status+' №'+(i+1):selected?id:label)+'\n'+value;
        add('line'+i,[x,2.269,-.597],Math.min(1.218,step*.94),1.368,tripped?'reset':'line',
          (load>limit?'Перегруз. ':tripped?'Включить автомат. ':selected?'Выбрана. ':'Выбрать. ')+label+' · '+value,caption,i,overload);
      }
      const extra=Rules.services.find(o=>o.id==='line');
      add('connect',[-.541,3.428,-.291],.749,.669,'connect','Подключить все машины','Подключить\nвсе');
      const maxed=s.lines.length>=Rules.rooms[s.room].limit;
      add('electrician',[-.541,2.269,-.291],.758,.717,'service',extra.name+' · '+extra.description+' · '+price(extra.price),
        maxed?'Все линии\nдобавлены':'+1 линия\n'+price(extra.price),'line');
    }else{
      neighbour(true,-4.923,.086,.959,4.489,-.163,'grid','Электрощит');
      const verb=s.door?'Закрыть':'Открыть',change=(s.door?'−':'+')+watts(Rules.rooms[s.room].vent);
      add('door',[3.701,2.233,-1.191],1.723,1.119,'door',verb+' жалюзи · '+change,verb+'\n'+change);
      upgrade.forEach((o,k)=>{
        const p=buttons[k].position;
        const compact=canvas.clientHeight<760&&(upgrade.length>2||canvas.clientHeight<348);
        const cost=o.price>=1000000?'$'+o.price/1000000+' млн':o.price>=100000?'$'+o.price/1000+' тыс':price(o.price);
        const caption=compact?'+'+watts(o.cooling)+'\n'+cost:o.name+'\n'+price(o.price);
        add(o.id,[p.x,p.y,-1.037],.887,.761,'service',o.name+' · +'+watts(o.cooling)+' · '+price(o.price),caption,o.id);
      });
    }
    if(entering||reduced.matches)cool(s,1);
  }
  root.setEnabled(false);
  function update(s,t,dt){
    if(!root.isEnabled())return;
    const alpha=reduced.matches?1:1-Math.exp(-Math.max(0,dt)*17);
    cool(s,alpha);
    if(!reduced.matches)rotor.rotation.z-=Math.min(dt,.075)*Math.min(7.6,2.483+s.coolers*.43);
    for(const o of lines){
      o.arm.rotation.x+=(o.angle-o.arm.rotation.x)*alpha;
      o.hand.rotation.z+=(o.needle-o.hand.rotation.z)*alpha;
    }
  }
  return {show,update,hide(){root.setEnabled(false)},get targets(){return targets},get pages(){return pages}};
}

function create(options,legacy){
  let current,plant;
  return {
    show(s,area,page){
      const next=s.legacy?legacy:(plant??=assemble(options));
      if(current!==next)current?.hide();
      current=next;current.show(s,area,page);
    },
    update(s,t,dt){current?.update(s,t,dt)},
    hide(){current?.hide()},
    get targets(){return current?.targets??[]},
    get pages(){return current?.pages??1}
  };
}
window.SiliconPlant={create};
})();
