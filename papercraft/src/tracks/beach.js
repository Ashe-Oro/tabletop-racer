// Cut-paper seaside postcards. Coordinates in each illustration start at the base hinge.
import * as THREE from 'three';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { draw2 as D, drawnPiece } from 'papercraft/lib/paperkit-2d.js';

const aqua = '#39b8b2', sea = '#187b88', navy = '#214d60', foam = '#fff3d5';
const coral = '#eb604f', orange = '#f4a13d', honey = '#e1b366', umber = '#93643e';

function piece(name, w, h, paint) {
  return seed => drawnPiece((g, ink) => {
    const fill = color => { g.fillStyle = ink(color); };
    const poly = (c, pts) => { fill(c); D.poly(g, pts); };
    const rect = (c, x, y, width, height) => { fill(c); D.rect(g,x,y,width,height); };
    const oval = (c, x, y, rx, ry, angle = 0) => { fill(c); D.ell(g,x,y,rx,ry,angle); };
    paint({g,poly,rect,oval},seed);
  }, {name,w,h,res:25,layer:{depth:0.7,lip:0.7,shadow:0.8}});
}

const prints = {
  tower: piece('lifeguard hut on stilts',10.6,12,({poly,rect,oval}) => {
    poly(umber,[[-3.9,0],[-3.38,0],[-2.28,4.85],[-2.95,4.85]]);
    poly(umber,[[2.95,0],[3.55,0],[2.89,4.85],[2.21,4.85]]);
    // The open step ladder remains visible between the two piles.
    for(const x of [-1.25,0.25]) poly(navy,[[x,0],[x+0.24,0],[x+1.08,4.72],[x+0.83,4.72]]);
    for(let i=0;i<6;i++) rect(honey,-1.16+i*0.13,0.47+i*0.68,1.45,0.14);
    rect(navy,-4.45,4.38,8.9,0.44);
    rect(aqua,-3.15,4.82,6.38,4.49);
    rect(foam,-3.15,5.13,6.38,0.44);
    rect(navy,-2.56,7.19,5.19,1.6);
    rect(foam,-0.2,7.15,0.26,1.68);
    poly(coral,[[-4.68,9.06],[-2.92,10.45],[2.97,10.45],[4.66,9.06]]);
    rect(foam,-4.55,9.02,9.11,0.22);
    rect(umber,2.58,10.2,0.18,1.53);
    poly(orange,[[2.75,11.64],[4.82,11.22],[2.75,10.77]]);
    oval(foam,-1.33,6.2,0.63,0.63);
    rect(coral,-1.48,5.75,0.3,0.9); rect(coral,-1.78,6.05,0.9,0.3);
  }),
  palm: piece('fan-fold palm',11.8,12.6,({poly,oval}) => {
    poly(umber,[[-1.48,0],[-0.42,0],[0.34,5.25],[0.27,9.12],[-0.4,9.16],[-0.46,5.35]]);
    for(let i=0;i<6;i++) {
      const x=-1.24+i*0.157,y=0.72+i*1.05;
      poly(honey,[[x,y],[x+0.8,y+0.15],[x+0.76,y+0.34],[x+0.04,y+0.24]]);
    }
    for(const [dx,dy,b] of [[-5.61,-1.5,1.8],[-4.93,1.75,1.44],[-2.44,2.91,1.02],[2.38,2.78,1.08],[5.42,1.18,1.48],[4.62,-2.68,1.58]]) {
      const sx=Math.sign(dx);
      poly('#38816b',[[0,8.9],[dx*0.36,8.9+dy*0.4+b],[dx*0.72,8.9+dy*0.76+b*0.8],[dx,8.9+dy],[dx*0.73,8.9+dy*0.76],[dx*0.76-sx*0.17,8.9+dy*0.76+0.37],[dx*0.51,8.9+dy*0.55],[dx*0.54,8.9+dy*0.55+0.4]]);
      poly('#78a855',[[0,8.98],[dx*0.36,8.9+dy*0.4+b],[dx*0.72,8.9+dy*0.76+b*0.8],[dx,8.9+dy],[dx*0.65,8.9+dy*0.68+b*0.53]]);
    }
    oval('#9a663e',-0.25,8.77,0.54,0.58); oval('#c19048',0.45,8.99,0.46,0.5);
  }),
  breaker: piece('curling paper breaker',13.3,6.2,({poly}) => {
    const silhouette=[[-6.4,0],[-6.4,0.83],[-4.8,1.16],[-3.12,2.07],[-1.32,3.99],[0.37,5.32],[2.34,5.96],[4.22,5.74],[5.4,4.72],[5.58,3.77],[4.48,4.18],[3.35,3.87],[2.85,2.91],[3.33,1.91],[4.88,1.28],[6.4,1.45],[6.4,0]];
    poly(sea,silhouette);
    poly(aqua,[[-6.35,0.57],[-3.12,1.65],[-0.85,4.03],[1.18,5.32],[3.84,5.35],[2.12,4.34],[1.34,3.18],[1.18,1.9],[4.67,0.78]]);
    poly(foam,[[-1.32,3.99],[0.37,5.32],[2.34,5.96],[4.22,5.74],[5.4,4.72],[5.58,3.77],[4.48,4.18],[3.35,3.87],[3.02,4.32],[3.84,4.94],[2.55,5.15],[1.94,4.81],[1.47,4.95],[0.44,4.55]]);
    poly('#95e0ce',[[-4.9,0.43],[-1.4,1.64],[0.21,3.16],[-0.7,1.71],[-2.56,0.76]]);
  }),
  board: piece('longboard with lightning stripe',3.1,7.8,({poly,oval},seed) => {
    oval(seed%2 ? coral : aqua,0,3.7,1.36,3.68,-0.075);
    poly(foam,[[-0.59,6.54],[-0.14,6.86],[0.42,4.13],[-0.08,4.24],[0.56,1.16],[-0.47,3.84],[-0.04,3.76]]);
    poly(navy,[[-1.04,1.68],[-0.95,1.45],[0.97,2.28],[1.04,2.58]]);
  }),
  castle: piece('sandcastle with pennant',8.4,7.15,({poly,rect,oval})=>{
    rect('#d29c53',-3.76,0,7.52,2.53);
    for(const [x,y,w] of [[-2.64,3.7,1.94],[0,5.04,2.32],[2.64,3.7,1.94]]) {
      poly(honey,[[x-w*0.57,0],[x+w*0.57,0],[x+w*0.46,y],[x-w*0.46,y]]);
      poly('#c28a45',[[x+w*0.1,0],[x+w*0.57,0],[x+w*0.46,y],[x+w*0.18,y]]);
      rect('#f4cc85',x-w*0.56,y-0.4,w*1.12,0.48);
      for (let i=0;i<3;i++) rect('#f4cc85',x-w*0.56+i*w*0.44,y,0.26*w,0.49);
      oval(umber,x,y-1.1,0.18,0.36);
    }
    rect(umber,-0.10,5.48,0.18,1.32);
    poly(coral,[[0.06,6.81],[1.74,6.53],[0.06,5.98]]);
    oval(umber,0,0.52,0.65,0.87); rect(umber,-0.65,0,1.3,0.55);
  }),
  towel: piece('fringed towel on a low beach chair',4.8,4.75,({poly,rect})=>{
    for(const x of [-1.85,1.53]) rect(umber,x,0,0.27,4.5);
    poly(coral,[[-2,1.21],[1.98,1.21],[1.78,4.35],[-1.7,4.35]]);
    for(const y of [1.59,1.89,3.54,3.83]) rect(foam,-1.73,y,3.49,0.11);
    for(let i=0;i<10;i++) rect(foam,-1.82+i*0.39,0.93,0.13,0.35);
  }),
  star: piece('coral sea star',3.1,2.85,({poly,oval})=>{
    const points=Array.from({length:10},(_,i)=>{
      const a=Math.PI/2+i*Math.PI/5, r=i%2 ? 0.61 : 1.48;
      return [Math.cos(a)*r,1.22+Math.sin(a)*r];
    });
    poly('#dc765d',points);
    for(let i=0;i<10;i+=2) {
      const [x,y]=points[i], next=points[(i+1)%10];
      poly('#ed9e70',[[0,1.22],[x,y],next]);
      oval('#ffdaa0',x*0.47,1.22+(y-1.22)*0.47,0.075,0.075);
    }
  }),
  shell: piece('scallop shell',3.5,2.5,({poly,oval})=>{
    poly('#ec9478',[[-0.49,0],[0.51,0],[1.62,1.37],[1.55,1.87],[1.13,1.94],[0.81,2.23],[0.45,2.17],[0,2.42],[-0.47,2.16],[-0.96,2.21],[-1.27,1.92],[-1.56,1.85],[-1.61,1.35]]);
    for (const x of [-1.22,-0.66,0,0.66,1.22]) poly('#ffd8b1',[[0,0.27],[x-0.07,2.05-Math.abs(x)*0.26],[x+0.09,2.05-Math.abs(x)*0.26]]);
    oval('#d77660',0,0.17,0.53,0.16);
  }),
};

// Eight tapered gores share one print per colour. Their scalloped hems meet along the octagonal rim.
const parasolStock = new WeakMap();
const mastHeight = 7.25;
const rimDistance = 4.9, rimDrop = 2.05;
const panelLength = Math.hypot(rimDistance,rimDrop);
const panelHalfWidth = rimDistance*Math.tan(Math.PI/8);

function parasolParts(H) {
  if(parasolStock.has(H)) return parasolStock.get(H);
  const card = (pts,paint,seed) => makeCard(pts,{paper:H.paper,paint,seed,
    thickness:0.045,pxPerUnit:30,folds:[],back:'mirror',effects:0,edgeWidth:0.045});
  const mast = card([[-0.18,0],[0.18,0],[0.15,mastHeight+0.18],[-0.15,mastHeight+0.18]],
    P=>{P.fill(umber);P.draw(g=>{g.fillStyle=honey;g.fillRect(-0.15,0,0.09,mastHeight);});},13);
  const w=panelHalfWidth, l=panelLength;
  const outline=[[0,0],[w,l],[0.89*w,l+0.20],[0.57*w,l+0.30],[0,l+0.36],[-0.57*w,l+0.30],[-0.89*w,l+0.20],[-w,l]];
  const panels=[coral,foam,aqua].map((color,i)=>card(outline,P=>{
    P.fill(color);
    P.draw(g=>{
      g.fillStyle=i===1 ? '#eedcb9' : 'rgba(75,53,39,0.12)';
      D.poly(g,[[0,0],[w,l],[0,l+0.36]]);
      g.fillStyle=i===1 ? honey : foam;
      D.poly(g,[[-w*0.89,l*0.89],[w*0.89,l*0.89],[w*0.92,l*0.92],[-w*0.92,l*0.92]]);
    });
  },30+i));
  const stock={mast,panels};
  parasolStock.set(H,stock);
  return stock;
}

function buildVolume(H,{x,z,scale},seed,random) {
  const {mast,panels}=parasolParts(H), node=new THREE.Group(), crown=new THREE.Group();
  const pole=mast.clone();
  const poleSide=mast.clone();
  poleSide.rotation.y=Math.PI/2;
  pole.add(poleSide);
  node.add(pole,crown);
  const pivots=[];
  for(let i=0;i<8;i++) {
    const hinge=new THREE.Group();
    const gore=panels[i%2 ? 1 : seed%2 ? 0 : 2].clone();
    hinge.add(gore); crown.add(hinge);
    pivots.push(hinge);
  }
  node.userData.follow=progress=>{
    const p=Math.max(0,Math.min(1,progress)), angle=(1-p)*Math.PI/2;
    pole.rotation.x=angle;
    // The second half of the pole's V crease closes against the first half at rest.
    poleSide.rotation.y=p*Math.PI/2;
    poleSide.position.z=0.05*(1-p);
    pole.position.y=0.075;
    crown.position.set(0,0.14+mastHeight*Math.cos(angle),mastHeight*Math.sin(angle));
    // Unstack after the apex leaves the page. Opposite halves fan out in opposite directions.
    const t=Math.max(0,(p-0.14)/0.86), fan=t*t*(3-2*t);
    pivots.forEach((pivot,i)=>{
      pivot.rotation.y=(i-3.5)*Math.PI/4*(0.012+0.988*fan);
      pivot.position.y=i*0.052*(1-fan);
      pivot.children[0].rotation.x=-Math.PI/2-fan*Math.atan2(rimDrop,rimDistance);
    });
  };
  node.userData.follow(0);
  H.popup(null,null,{node,x,z,scale,self:true,height:mastHeight,yaw:random()*Math.PI});
}

const shore = x => -44 + 11*Math.sin(x/34) + 7*Math.cos(x/19) + 43*Math.exp(-((x+22)**2)/710);

function paintGround({g,ppu,X,Z,rnd},b) {
  g.save(); g.translate(X(0),Z(0)); g.scale(ppu,ppu);
  g.fillStyle='#f5d69e'; g.fillRect(b.x0,b.z0,b.x1-b.x0,b.z1-b.z0);
  // Each successive sheet has an irregular deckled lip and exposes a different water colour.
  for(const [offset,color,wobble] of [[6,'#e8bd81',1],[3,'#fff3cd',2],[0,'#9cdecd',1],[-4,'#51c5bb',1.8],[-12,'#29a6af',3],[-27,'#218895',4]]) {
    g.fillStyle=color; g.beginPath(); g.moveTo(b.x0-2,b.z0-2); g.lineTo(b.x1+2,b.z0-2);
    for(let x=b.x1+2;x>=b.x0-4;x-=1.5) g.lineTo(x,shore(x)+offset+wobble*Math.sin(x*0.57+offset*0.08));
    g.closePath(); g.fill();
  }
  for(let i=0;i<5400;i++) {
    const x=b.x0+rnd()*(b.x1-b.x0),z=b.z0+rnd()*(b.z1-b.z0);
    if(z<shore(x)-2) {
      if(i%4) continue;
      const length=1+rnd()*5;
      g.strokeStyle=i%3 ? '#85d9ca' : '#b8e5cc'; g.lineWidth=0.14+rnd()*0.15;
      g.beginPath(); g.moveTo(x,z); g.quadraticCurveTo(x+length*0.55,z+0.57,x+length,z-0.1); g.stroke();
    } else {
      g.fillStyle=i%4 ? '#dfbd85' : '#fff2c8';
      g.beginPath(); g.ellipse(x,z,0.1+rnd()*0.43,0.09+rnd()*0.14,-0.23,0,7); g.fill();
    }
  }
  // Small blankets printed on the beach are fully flat even before the chair cards unfold.
  for(const [x,z,angle,col] of [[-81,18,0.23,coral],[-71,21,-0.34,aqua],[-57,2,-0.24,orange],
    [-6,17,0.29,sea],[8,4,-0.16,coral],[19,7,0.43,orange],[46,26,-0.3,sea],[42,33,0.08,coral]]) {
    g.save(); g.translate(x,z); g.rotate(angle);
    g.fillStyle=col; g.fillRect(-1.8,-3.8,3.6,7.6);
    g.fillStyle=foam;
    for(const y of [-3.32,-2.83,2.64,3.13]) g.fillRect(-1.8,y,3.6,0.17);
    for(let i=0;i<9;i++) { g.fillRect(-1.71+i*0.4,-4.05,0.11,0.27); g.fillRect(-1.71+i*0.4,3.78,0.11,0.26); }
    g.restore();
  }
  g.restore();
}

function paintRoad({g,ppu,X,Z,rnd},b,track) {
  g.save(); g.translate(X(0),Z(0)); g.scale(ppu,ppu);
  // The pier follows the northern sweep. Its sleepers are cut perpendicular to the racing line.
  for(let s=64;s<353;s+=2.35) {
    const a=track.at(s), b=track.at(s+2.38);
    const rail=(p,l)=>[p.x+p.nx*l,p.z+p.nz*l];
    const pts=[rail(a,-7),rail(a,7),rail(b,7),rail(b,-7)];
    g.fillStyle=['#c59160','#d3a575','#dbb085','#c99a6a'][Math.floor(rnd()*4)];
    g.beginPath(); pts.forEach(([x,z],i)=>i ? g.lineTo(x,z):g.moveTo(x,z)); g.closePath(); g.fill();
    g.strokeStyle='#996e49'; g.lineWidth=0.13; g.beginPath(); g.moveTo(...pts[0]); g.lineTo(...pts[1]); g.stroke();
    for(const l of [-4.88,4.88]) {
      g.fillStyle='#866445'; g.beginPath(); g.arc(a.x+a.nx*l+a.tx*0.53,a.z+a.nz*l+a.tz*0.53,0.12,0,7); g.fill();
    }
  }
  g.restore();
}

export const beach = {
  id:'beach',name:'Beach',
  ctrl:[[-103,34],[-103,8],[-103,-19],[-99,-44],[-81,-62],[-54,-68],[-27,-58],[0,-49],[27,-57],[49,-78],[78,-82],[105,-66],[116,-40],[110,-18],[88,-6],[68,1],[69,20],[89,39],[87,60],[64,72],[37,61],[13,39],[-10,36],[-34,54],[-63,68],[-90,59]],
  light: { key: '#fff2dc', fill: '#dcf5f5', sky: '#dff8fa', ground: '#e8cca7' },
  palette:{ground:'#f5d69e',road:'#c49f72',roadLine:'#fff4d5',kerb:'#dc6551',cream:foam,shadow:'#926f51',haze:'#c3e7df'},
  footprint:{parasol:10.2,tower:14.1,palm:14.8,breaker:9.8,board:8.7,castle:8.8,towel:5.8,shell:3.3,star:3.5},
  spreads:[
    ['tower','parasol','board','palm','towel','shell'],
    ['parasol','towel','board','breaker','breaker','shell'],
    ['breaker','shell','breaker','tower','board','parasol'],
    ['palm','board','shell','breaker','breaker','shell'],
    ['breaker','breaker','shell','parasol','castle','towel'],
    ['tower','board','parasol','breaker','shell','breaker'],
    ['castle','shell','board','palm','parasol','towel'],
    ['parasol','towel','castle','palm','board','shell'],
    ['castle','shell','castle','parasol','towel','board'],
    ['palm','parasol','towel','tower','parasol','shell'],
    ['parasol','board','towel','castle','shell','palm'],
    ['palm','parasol','shell','board','towel','castle'],
  ],
  crumbs:['shell','star'],crumbCount:20,
  canPlace(kind,x,z) {
    const tideLine=shore(x);
    if(kind==='breaker') return z<tideLine-1;
    if(kind==='star' || kind==='shell') return z>tideLine-5;
    return z>tideLine+1;
  },
  prints,buildVolume,crossed:['palm','castle'],paintGround,paintRoad,
};
