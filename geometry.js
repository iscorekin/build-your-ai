(() => {
'use strict';
const B = BABYLON, {sin,cos,PI,hypot} = Math, TAU=2*PI;
function rgb(c) {return [(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]}
function orient(x,y,z,ax=0,ay=0,az=0){
  const u=y*cos(ax)-z*sin(ax), v=y*sin(ax)+z*cos(ax), w=x*cos(ay)+v*sin(ay);
  return [w*cos(az)-u*sin(az),w*sin(az)+u*cos(az),v*cos(ay)-x*sin(ay)];
}
// Small meshes are assembled in one pass, with a single draw call per moving part.
class Model {
  constructor(){this.pos=[];this.idx=[];this.col=[];this.normal=[]}
  face(vertices,color,flip=false){
    const [a,b,c]=vertices, base=this.pos.length/3;
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
    const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u, d=(flip?-1:1)/(hypot(X,Y,Z)||1), clr=rgb(color);
    for(let i=0;i<vertices.length;i++){
      this.pos.push(...vertices[i]);this.col.push(...clr,1);this.normal.push(X*d,Y*d,Z*d);
      if(i>=2)this.idx.push(base,base+i-1,base+i);
    }
  }
  group(x,y,z,ax,ay,az,build){
    const start=this.pos.length;
    build(this);
    for(let i=start;i<this.pos.length;i+=3){
      const r=orient(this.pos[i],this.pos[i+1],this.pos[i+2],ax,ay,az);
      const n=orient(this.normal[i],this.normal[i+1],this.normal[i+2],ax,ay,az);
      this.pos[i]=r[0]+x; this.pos[i+1]=r[1]+y; this.pos[i+2]=r[2]+z;
      this.normal[i]=n[0];this.normal[i+1]=n[1];this.normal[i+2]=n[2];
    }
  }
  box(x,y,z,w,h,d,color,ax,ay,az){
    if(ax||ay||az)return this.group(x,y,z,ax,ay,az,m=>m.box(0,0,0,w,h,d,color));
    const p=Array.from({length:8},(_,i)=>[x+((i&1)-.5)*w,y+(((i>>1)&1)-.5)*h,z+((i>>2)-.5)*d]);
    for(const f of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]])this.face(f.map(i=>p[i]),color);
  }
  cyl(x,y,z,r,s,h,color,n=10,ax,ay,az){
    if(ax||ay||az)return this.group(x,y,z,ax,ay,az,m=>m.cyl(0,0,0,r,s,h,color,n));
    const ring=(i,R,H)=>[x+sin(i*TAU/n)*R,y+H,z+cos(i*TAU/n)*R];
    for(let i=0;i<n;i++){
      const a=ring(i,r,-h/2),b=ring(i+1,r,-h/2),c=ring(i+1,s,h/2),d=ring(i,s,h/2);
      const clr=Array.isArray(color)?color[i%color.length]:color;
      if(r)this.face([a,[x,y-h/2,z],b],clr);
      if(s)this.face([c,[x,y+h/2,z],d],clr);
      if(r&&s)this.face([a,b,c,d],clr);else this.face(r?[a,b,c]:[a,c,d],clr)
    }
  }
  ball(x,y,z,rx,ry,rz,color,n=8,layers=5){
    const ring=(i,t)=>[x+sin(i*TAU/n)*rx*sin(t),y+ry*cos(t),z+cos(i*TAU/n)*rz*sin(t)];
    for(let i=0;i<n;i++)for(let j=0;j<layers;j++){
      const t=j*PI/layers,T=(j+1)*PI/layers, p=ring(i,t),q=ring(i,T),r=ring(i+1,T),s=ring(i+1,t);
      this.face(j===0?[p,q,r]:j===layers-1?[p,q,s]:[p,q,r,s],Array.isArray(color)?color[i%color.length]:color);
    }
  }
  line(a,b,r,c,n=7){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],L=hypot(x,y,z);
    this.cyl(a[0]+x/2,a[1]+y/2,a[2]+z/2,r,r,L,c,n,Math.acos(Math.min(1,Math.max(-1,y/L))),Math.atan2(x,z),0);
  }
  hoop(x,y,z,R,r,c,n=18,ax=0,ay=0,az=0){
    this.group(x,y,z,ax,ay,az,m=>{
      const p=(i,t)=>[sin(TAU*i/n)*(R+r*cos(t)),r*sin(t),cos(TAU*i/n)*(R+r*cos(t))];
      for(let i=0;i<n;i++)for(let j=0;j<6;j++){
        const a=j*TAU/6,b=a+TAU/6;
        m.face([p(i,a),p(i+1,a),p(i+1,b),p(i,b)],Array.isArray(c)?c[Math.floor(i/3)%c.length]:c)
      }
    })
  }
  make(scene,mat,name='object',parent=null){
    const mesh=new B.Mesh(name,scene), data=new B.VertexData();
    data.positions=this.pos;data.normals=this.normal;data.colors=this.col;data.indices=this.idx;
    data.applyToMesh(mesh);mesh.material=mat;mesh.parent=parent;mesh.isPickable=false;return mesh;
  }
}
window.Workshop={B,Model,TAU};
})();
