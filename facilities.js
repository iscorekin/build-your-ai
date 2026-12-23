// Industrial halls. Dimensions mirror assets/silicon/facilities.py.
// Each floor doubles as a registration guide for rack placement and picking.
(() => {
'use strict';
const {B,facilityData:data}=Workshop;
function plan(room){
 const [x,z,h,rows,cols,chunk,aisle,pitch,offset,deck]=[
  [5.91,5.32,3.59,4,5,5,0,2.11,-.99,0],
  [9.84,7.77,4.31,6,10,5,1.12,2.18,-1,.506],
  [11.58,12.51,4.51,10,12,4,.98,2.18,-1,0]
 ][room-2];
 const span=cols*1.24+(cols/chunk-1)*aisle,slots=[];
 for(let row=0;row<rows;row++){
   const depth=(row-(rows-1)*.5)*pitch+(Math.floor(row/2)-(rows/2-1)*.5)*.39;
   for(let col=0;col<cols;col++){
     const left=offset-span/2+(col+.5)*1.24+Math.floor(col/chunk)*aisle;
     slots.push({x:left,y:.076,z:depth,row,col});
   }
 }
 const station=[x-2.19-1.85,deck,z-.62-3.462];
 const points={
  computer:[x-2.19,1.336+deck,z-.49,[1.967,1.504]],
  grid:[-x+.421,1.451,z-3.752,[1.94,1.38]],
  cooling:[-x+.91,1.104,-z+1.422,[1.652,1.9]],
  delivery:[-x+.897,.644,-z+3.083,[1.039,1.044]],
  city:[-x+2.04,-.359,-z-2.91,[2.181,1.88]]
 };
 return {room,w:x+(room===4?2.15:1.19),d:z+.38,h,rows,cols,slots,station,points,
   yaw:.844,tilt:.511,margin:.993,centerY:h*.461};
}
function enamel(scene,p){
 const [size,map]=data.maps[p.room];
 const at=scene.getEngine().webGLVersion>1?'centroid ':'';
 const mat=new B.ShaderMaterial('Porcelain',scene,{
  vertexSource:`
   precision highp float;
   uniform mat4 worldViewProjection;
   attribute vec3 position,normal;
   attribute vec4 color;
   varying vec3 p;
   ${at}varying vec3 n;
   varying vec4 c;
   void main(){
     n=normalize(normal);
     p=position;
     if(max(abs(p.x),abs(p.z))>50.)p.xz*=2.4;
     c=vec4(color.rgb*(1.-.85*fract(color.w)),floor(color.w));
     gl_Position=worldViewProjection*vec4(p,1.);
   }`,
  fragmentSource:`
   precision highp float;
   uniform sampler2D solar;
   uniform float alarm;
   varying vec3 p;
   ${at}varying vec3 n;
   varying vec4 c;
   void main(){
     float finish=floor(c.w+.5);
     vec3 N=normalize(n);
     float top=max(0.,dot(N,normalize(vec3(.43,.834,-.52))));
     float spec=pow(max(0.,dot(normalize(vec3(.69,.95,-.57)),N)),21.);
     float rim=max(0.,dot(N,normalize(vec3(-.16,.39,.86))));
     vec3 lit=c.rgb*(vec3(.688,.671,.749)+vec3(.446,.406,.342)*top+vec3(.222,.168,.113)*rim)
               +vec3(.047,.04,.038)+(finish==5.?.104:.056)*spec;
     if(finish==4.){
       vec2 uv=p.xz/${size.toFixed(1)}+.5;
       vec3 day=texture2D(solar,clamp(uv,.001,.999)).rgb;
       vec3 farColor=${p.room===4?'vec3(.823,.572,.389)':'vec3(.295,.269,.341)'};
       float edge=max(abs(uv.x-.5),abs(uv.y-.5));
       lit=mix(day,farColor,smoothstep(.437,.498,edge));
     }else if(finish==7.)lit=mix(c.rgb,vec3(.837,.963,.991),.34);
     else if(finish==2.||finish==8.||finish==10.)lit=1.04*c.rgb+.071;
     else if(finish==9.)lit=mix(c.rgb,vec3(1.,.104,.042),alarm);
     else{
       if(finish==6.)lit*=vec3(1.066,1.128,.891);
       float d=length((p-vec3(${(p.station[0]+1.36).toFixed(3)},${(p.station[1]+1.998).toFixed(3)},${(p.station[2]+3.611).toFixed(3)}))*vec3(.82,1.,1.));
       lit+=vec3(.212,.107,.034)*(1.-smoothstep(.14,1.45,d));
       lit*=.779+.221*smoothstep(-.147,.692,p.y);
       lit=lit/(1.+max(lit-.923,0.)*.839);
     }
     gl_FragColor=vec4(lit,1.);
   }`
 },{attributes:['position','normal','color'],uniforms:['worldViewProjection','alarm'],samplers:['solar']});
 const texture=new B.Texture('data:image/webp;base64,'+map,scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);
 texture.wrapU=texture.wrapV=B.Texture.CLAMP_ADDRESSMODE;
 mat.setTexture('solar',texture);mat.backFaceCulling=false;
 return mat;
}
function mount(scene,parent,p){
 const mat=enamel(scene,p);
 const assembly=data.assemblies[p.room];
 const build=SiliconFoundry.batch({...data,assemblies:{shell:assembly}},scene,parent,mat);
 const shell=build([['shell']]);
 const seat=new B.TransformNode('Operator',scene);seat.parent=parent;
 seat.position.set(...p.station);
 const operator=SiliconFoundry.station(scene,seat);
 function show(s){mat.setFloat('alarm',s.tripped.some(Boolean)?1:0)}
 function dispose(){
   operator.dispose();seat.dispose();
   shell.forEach(mesh=>mesh.dispose());mat.dispose(true,true);
 }
 return {show,update:operator.update,dispose};
}
window.SiliconFacilities={plan,mount};
})();
