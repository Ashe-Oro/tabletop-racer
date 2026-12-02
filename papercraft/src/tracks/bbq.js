// The cookout is cut from a little screen-printed recipe book, with one ink for each food layer.
import * as THREE from 'three';
import { makeCard } from '../papercraft/lib/paperkit-3d.js';
import { drawnPiece, draw2 } from '../papercraft/lib/paperkit-2d.js';

const cream = '#fff0ce', red = '#d84631', brick = '#a2372a', yellow = '#ffc44f';
const mint = '#76bfb0', teal = '#347776', charcoal = '#344146', steel = '#b2c1b0';
const bun = '#e7a656', toast = '#af6735', green = '#799a46';

function illustration(name, w, h, draw) {
  return () => drawnPiece((g, ink) => {
    const poly = (c, pts, print) => { g.fillStyle = ink(c, print); draw2.poly(g, pts); };
    const oval = (c, x, y, a, b, angle = 0, print) => {
      g.fillStyle = ink(c, print); draw2.ell(g, x, y, a, b, angle);
    };
    const rect = (c, x, y, width, height, radius = 0, print) => {
      g.fillStyle = ink(c, print); draw2.rect(g, x, y, width, height, radius);
    };
    const stripe = (c, width, pts, print = 'print') => {
      g.strokeStyle = ink(c, print); g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    };
    draw({ poly, oval, rect, stripe });
  }, { name, w, h, res: 16, layer: { depth: 0.65, lip: 0.75, shadow: 0.8 } });
}

const hood = illustration('Cherry enamel kettle hood', 13.2, 12.4, ({ oval, rect, stripe }) => {
  rect(charcoal,-1.67,10.56,3.34,1.55,0.56);
  rect(cream,-0.98,11.04,1.96,0.52,0.2,'print');
  oval(brick,0,5.58,6.45,5.55); oval(red,-0.06,5.64,6.19,5.19);
  oval('#ef7854',-0.12,5.84,5.42,4.47); oval('#ba4332',0.05,5.57,4.73,3.84);
  stripe('#f79a73',0.26,[[-4.79,8.01],[-4.02,8.91],[-3.03,9.47],[-1.91,9.79]]);
  oval(steel,2.6,7.53,1.04,0.97);
  for(const [x,y] of [[2.22,7.75],[2.94,7.83],[2.62,7.20]]) oval(charcoal,x,y,0.23,0.21);
  rect(charcoal,-1.61,0.1,3.22,0.84,0.22);
});

const trestle = illustration('Riveted wheeled trestle',10.7,6.9,({poly,oval,stripe})=>{
  poly(steel,[[-5.14,0.75],[-4.47,0.44],[-1.37,6.6],[-2.31,6.68]]);
  poly(charcoal,[[4.08,0.57],[4.91,0.68],[2.12,6.74],[1.18,6.49]]);
  poly(teal,[[-4.12,2.34],[3.87,2.38],[3.67,1.97],[-4.3,1.89]]);
  stripe(cream,0.18,[[-3.69,2.02],[-2.04,5.96]]);
  for(const x of [-4.3,4.29]) {
    oval(charcoal,x,0.98,0.99,0.93); oval(steel,x,1.00,0.65,0.60);
    oval(teal,x,1.00,0.26,0.24);
  }
});

function buildGrill(H,{x,z,scale},seed) {
  const node=new THREE.Group(), chamber=new THREE.Group();
  node.add(chamber);
  const opts=H.cardOpts(x,z,scale,null,0.78);
  const makePrint=art=>{
    const [pts,paint]=art();
    return makeCard(pts,{...opts,seed,paint,back:'mirror'});
  };
  const front=makePrint(trestle), rear=front.clone();
  front.position.z=2.6; rear.position.z=-2.6;
  node.add(front,rear);

  // The bellows of the kettle has faceted stocks between its concentric score lines.
  // At rest the bands nest into one flat circular sheet under the grate.
  function band(lower,upper,y0,y1,col) {
    const geo=new THREE.CylinderGeometry(upper,lower,y1-y0,12,1,true);
    const mat=new THREE.MeshStandardMaterial({color:col,roughness:0.98,side:THREE.DoubleSide,flatShading:true});
    const ring=new THREE.Mesh(geo,mat);
    ring.castShadow=ring.receiveShadow=true;
    ring.position.y=(y1+y0)/2;
    chamber.add(ring);
  }
  band(2.35,4.22,0,0.93,brick);
  band(4.22,5.68,0.93,2.65,red);
  band(5.68,6.36,2.65,4.34,'#e46043');
  band(6.36,6.47,4.34,4.65,cream);

  const grateOutline=Array.from({length:24},(_,i)=>{
    const a=i*Math.PI/12;return [6.42*Math.cos(a),6.42*Math.sin(a)];
  });
  const grate=makeCard(grateOutline,{...opts,seed,paint:P=>{
    P.fill(steel);P.felt(0.43);
    P.layer(g=>draw2.ell(g,0,0,5.97,5.97),charcoal);
    P.draw(g=>{
      for(let i=0;i<16;i++) {
        const a=i*2.4,d=1.2+((i*7)%11)*0.39;
        g.fillStyle=i%3?'#8e5846':'#e18c4c';draw2.ell(g,Math.cos(a)*d,Math.sin(a)*d,0.47,0.32,a);
      }
      g.strokeStyle=steel;g.lineWidth=0.18;
      for(let i=-5;i<=5;i++) {
        const x=i*0.98,h=Math.sqrt(5.85**2-x**2);
        g.beginPath();g.moveTo(x,-h);g.lineTo(x,h);g.stroke();
      }
    });
    for(const [x,y,a] of [[-2.4,1.5,0.24],[1.86,1.27,-0.27],[0.22,-2.48,0.42]]) {
      P.layer(g=>draw2.ell(g,x,y,1.45,1.11,a),toast);
      P.draw(g=>{
        g.save();g.translate(x,y);g.rotate(a-0.34);g.strokeStyle='#694334';g.lineWidth=0.18;
        for(const dy of [-0.48,0,0.48]) {g.beginPath();g.moveTo(-0.91,dy);g.lineTo(0.92,dy+0.07);g.stroke();}
        g.restore();
      });
    }
  }});
  grate.rotation.x=-Math.PI/2;node.add(grate);
  const lid=makePrint(hood);lid.position.z=-5.42;
  node.add(lid);
  node.userData.follow=value=>{
    const p=Math.max(0,Math.min(1.05,value)), angle=Math.min(Math.PI/2,p*Math.PI/2);
    front.rotation.x=angle-Math.PI/2;rear.rotation.x=Math.PI/2-angle;
    const base=5.86*Math.sin(angle);
    chamber.position.y=0.055+base;chamber.scale.y=Math.max(0.001,p);
    grate.position.y=chamber.position.y+4.65*p+0.06;
    lid.position.y=grate.position.y+0.09;
    // The hood closes over the grate. A single stack on the page keeps the
    // hinged grill compact enough for the cars to pass close beside it.
    lid.rotation.x=Math.PI/2-(Math.PI/2+0.23)*p;
  };
  node.userData.follow(0);
  H.popup(null,null,{node,x,z,scale,self:true,height:22.2,yaw:-0.60});
}

const cup = illustration('Fluted party tumbler',8.6,9.3,({poly,oval,stripe})=>{
  poly(brick,[[-4.05,8.32],[4.06,8.32],[2.78,0.6],[1.8,0.16],[-1.7,0.16],[-2.66,0.57]]);
  poly(red,[[-3.84,8.37],[2.92,8.37],[1.87,0.56],[-1.77,0.48],[-2.44,0.74]]);
  for(const y of [1.12,1.47,5.69,6.07]) {
    const w=2.65+y*0.13;
    stripe('#fa8667',0.15,[[-w,y],[-1.2,y-0.24],[1.25,y-0.24],[w,y+0.03]]);
  }
  poly('#f27459',[[-2.95,7.43],[-2.52,7.36],[-1.91,2],[-2.23,2.13]],'print');
  oval(cream,0,8.35,4.19,0.84); oval(brick,0,8.43,3.7,0.49);
});

const burger = illustration('Sesame double on a fluted plate',14.4,8.8,({oval,poly,rect})=>{
  oval(teal,0,0.87,6.97,0.86); oval(cream,0,1.23,7.07,0.95);
  oval('#ddd4a8',0,1.37,5.99,0.58);
  rect(bun,-5.02,1.04,10.04,1.55,0.72);
  rect('#6c4937',-5.36,2.25,10.71,1.43,0.6);
  for(let i=0;i<9;i++) oval('#966348',-4.62+i*1.08,2.74+(i%3)*0.17,0.26,0.15,0,'print');
  poly(yellow,[[-5.21,3.72],[-2.8,2.62],[-1.84,3.3],[1.24,3.21],[2.59,2.52],[5.21,3.62],[4.4,4.05],[-4.84,4.02]]);
  rect(red,-4.95,3.61,9.94,0.91,0.39);
  const lettuce=[[-5.1,4.97],[5,4.97]];
  for(let i=0;i<=12;i++) lettuce.push([5.34-i*0.89,4.31+0.29*Math.cos(i*2.86)]);
  poly(green,lettuce);
  poly(bun,[[-5.22,4.91],[-4.96,6.06],[-4.2,7.04],[-2.84,7.88],[-0.94,8.34],[1.11,8.27],[3.07,7.75],[4.44,6.79],[5.08,5.67],[5.19,4.95],[3.44,4.66],[-2.95,4.66]]);
  for(const [x,y,a] of [[-3.9,5.84,0.5],[-2.73,6.88,-0.2],[-1.33,7.41,0.4],[0.34,7.54,-0.3],[2.05,7.05,0.52],[3.5,6.26,-0.22],[-1.82,5.81,0.15],[0.45,6.18,0.42],[2.11,5.42,-0.36]]) oval(cream,x,y,0.36,0.12,a,'print');
});

const dog = illustration('Mustard dog in a paper boat',15.5,6.6,({oval,poly,stripe})=>{
  oval(bun,0,3.91,6.58,1.8,0.085); oval(brick,0,3.98,6.22,1.20,0.085);
  oval('#cd6037',0,4.14,5.91,0.88,0.085);
  const mustard=[]; for(let i=0;i<=38;i++) {const x=-5+i*0.26; mustard.push([x,4.18+x*0.085+0.38*Math.sin(i*0.49)]);}
  stripe(yellow,0.33,mustard);
  poly(cream,[[-7.55,2.95],[-5.81,0.48],[4.55,0.13],[7.54,3.38],[5,2.35],[-4.77,2.14]]);
  poly('#f4cb9f',[[-7.55,2.95],[-4.77,2.14],[-5.81,0.48]]);
  for(let i=0;i<7;i++) poly(red,[[-4.58+i*1.29,0.65],[-4.03+i*1.29,0.64],[-3.42+i*1.29,1.96],[-3.97+i*1.29,1.94]],'print');
});

const cooler = illustration('Sea-glass ice chest',14,8.6,({poly,rect,stripe})=>{
  poly(teal,[[-6.17,6.32],[6.41,6.61],[6.02,0.88],[4.74,0.21],[-5.57,0.58]]);
  poly(mint,[[-6.17,6.32],[4.78,5.84],[4.74,0.21],[-5.57,0.58]]);
  poly(cream,[[-6.68,6.55],[-4.71,7.99],[6.52,7.77],[6.8,6.73],[4.82,5.77],[-6.53,6.08]]);
  stripe('#d7caa6',0.18,[[-6.09,6.62],[4.63,6.33],[6.43,7.25]]);
  rect(charcoal,-1.61,5.13,1.9,1.2,0.15);rect(cream,-1.25,5.65,1.15,0.27,0.1);
  for(let i=0;i<3;i++) stripe(cream,0.23,[[-1.19+Math.cos(i*Math.PI/3)*1.21,2.98+Math.sin(i*Math.PI/3)*1.21],[-1.19-Math.cos(i*Math.PI/3)*1.21,2.98-Math.sin(i*Math.PI/3)*1.21]]);
  stripe(steel,0.31,[[5.1,5.15],[5.28,3.51],[5.88,3.87],[6.03,5.64]]);
});

const chair = illustration('Webbed folding lawn chair',11.1,11.4,({poly,stripe,oval})=>{
  poly(steel,[[-4.3,0],[-3.69,0], [3.49,5.97],[2.77,6.09]]);
  poly(charcoal,[[-4.7,5.13],[-3.88,5.14],[3.56,0],[2.56,0]]);
  poly(steel,[[-3.8,4.61],[-3.13,4.28],[-3.92,0],[-4.53,0]]);
  poly(cream,[[-5,10.85],[1.43,11.08],[3.1,5.9],[1.76,4.82],[-3.39,5.51]]);
  for(let i=0;i<4;i++) poly(mint,[[-4.65+i*1.5,10.65],[-3.94+i*1.5,10.68],[-2.45+i*1.5,5.65],[-3.12+i*1.5,5.66]],'print');
  for(let i=0;i<4;i++) stripe(teal,0.27,[[-4.59+i*0.29,10.12-i*1.05],[1.49+i*0.31,10.34-i*1.09]]);
  poly(teal,[[-3.46,5.58],[2.98,5.98],[5.23,4.38],[-1.68,3.62],[-3.53,4.45]]);
  for(let i=0;i<4;i++) stripe(cream,0.33,[[-2.94+i*1.44,5.46],[-1.55+i*1.48,4.30]]);
  stripe(steel,0.29,[[-4.74,7.25],[-2.02,6.6],[-1.6,4.22]],null);
  oval(cream,-0.83,2.68,0.23,0.23);
});

const mustard = illustration('Yellow squeeze bottle',5.8,10.4,({rect,poly,oval,stripe})=>{
  rect(yellow,-2.65,0.16,5.31,6.56,0.9);
  poly(yellow,[[-2.61,5.48],[2.59,5.48],[2.05,7.03],[1.17,7.71],[-1.15,7.71],[-2,7.02]]);
  rect(brick,-1.32,7.37,2.65,0.98,0.22);
  poly(yellow,[[-0.69,8.25],[0.77,8.25],[0.28,10.19],[-0.22,10.19]]);
  oval(brick,0,3.61,2.02,1.64); oval(cream,0,3.6,1.72,1.32);
  stripe(brick,0.34,[[-1.02,3.05],[-0.73,4.23],[-0.1,3.26],[0.72,4.28],[1.02,3.06]]);
});

const grass = illustration('Folded lawn tufts',5,4.25,({poly})=>{
  poly(green,[[-2.42,3.04],[-0.98,1.99],[-1.27,3.94],[0.14,2.25],[1.18,4.06],[0.96,1.92],[2.41,2.73],[1.17,0.16],[-0.95,0.11]]);
  poly('#52794b',[[-1.13,3.67],[0.13,2.07],[0.27,0.19],[-0.59,0.2]],'print');
});

const pickle = illustration('Crinkle-cut dill chip',4.6,2.55,({oval,stripe})=>{
  oval('#557c46',0,1.23,2.15,0.99,-0.12); oval('#b4bb60',0,1.36,1.98,0.84,-0.12);
  for(let i=0;i<6;i++) {
    const x=-1.38+i*0.52, z=1.37-0.12*x, dy=0.62*Math.sqrt(1-(x/1.7)**2);
    stripe('#95a54d',0.14,[[x-0.13,z-dy],[x+0.02,z],[x-0.06,z+dy]]);
  }
});

const chip = illustration('Toasted tortilla triangle',4.7,3.35,({poly,oval})=>{
  poly(toast,[[-2.2,0.49],[1.35,0.12],[2.21,0.44],[0.78,2.96],[0.33,3.18]]);
  poly(yellow,[[-2.15,0.59],[1.72,0.33],[1.98,0.57],[0.65,2.99],[0.35,3.12]]);
  for(const [x,y] of [[-0.96,0.83],[0.25,1.45],[0.51,2.48],[1.13,0.9]]) oval('#ca8842',x,y,0.12,0.09,0,'print');
});

function paintGround({g, ppu, X, Z, rnd, W, H}, bounds) {
  g.fillStyle='#a3b879'; g.fillRect(0,0,W,H);
  g.save();
  g.translate(X(0),Z(0)); g.scale(ppu,ppu);
  // Broad mower stripes make the dimensions of the lawn apparent from the driver's seat.
  g.save(); g.rotate(-0.22);
  g.fillStyle='#aaba7c';
  const reach=Math.max(Math.abs(bounds.x0),Math.abs(bounds.x1),Math.abs(bounds.z0),Math.abs(bounds.z1))*2+30;
  for(let x=-reach;x<reach;x+=23) g.fillRect(x,-reach,10.6,2*reach);
  g.restore();
  g.lineWidth=0.12; g.lineCap='round';
  for(let i=0;i<1600;i++) {
    const x=bounds.x0+rnd()*(bounds.x1-bounds.x0), z=bounds.z0+rnd()*(bounds.z1-bounds.z0);
    g.strokeStyle=i%4 ? '#829f67' : '#d2d399';
    g.beginPath();g.moveTo(x-0.49,z-0.55);g.lineTo(x,z);g.lineTo(x+0.21,z-0.68);g.stroke();
  }
  // Running-bond terracotta patio, with a pale sand joint and subtly misregistered ink.
  g.save();g.rotate(-0.11);
  const pavers=['#d3a27b','#dda982','#d8a07a','#d4a07e','#e0af88'];
  g.fillStyle='#eed1a6';g.fillRect(42,-reach,reach,2*reach);
  for(let row=Math.floor(-reach/9);row<=Math.ceil(reach/9);row++) {
    const start=42-(Math.abs(row)%2)*9;
    for(let x=start;x<reach;x+=18) {
      const left=Math.max(42.1,x+0.28),w=x+17.74-left;
      g.fillStyle=pavers[Math.floor(rnd()*pavers.length)];g.fillRect(left,row*9+0.28,w,8.45);
      g.fillStyle='#c28e73';g.fillRect(left,row*9+8.46,w,0.24);
    }
  }
  g.restore();
  // Oversized gingham blanket laid skew across the inside sweep of the course.
  g.save();g.translate(-42,5);g.rotate(-0.22);
  const w=77,h=47;
  g.fillStyle='#889b66';g.fillRect(-w/2+0.8,-h/2+1.1,w,h);
  g.fillStyle='#f5dfb6';g.fillRect(-w/2,-h/2,w,h);
  g.save();g.beginPath();g.rect(-w/2,-h/2,w,h);g.clip();
  g.fillStyle='rgba(190,62,46,0.44)';
  for(let x=-w/2;x<w/2;x+=6) g.fillRect(x,-h/2,3.05,h);
  for(let z=-h/2;z<h/2;z+=6) g.fillRect(-w/2,z,w,3.05);
  g.strokeStyle='#fff1d0';g.lineWidth=0.18;g.setLineDash([0.82,0.58]);
  g.strokeRect(-w/2+0.85,-h/2+0.85,w-1.7,h-1.7);g.restore();
  g.strokeStyle='#eedab4';g.lineWidth=0.26;
  for(let z=-h/2+0.6;z<h/2;z+=0.9) {
    g.beginPath();g.moveTo(-w/2,z);g.lineTo(-w/2-1.35,z-0.3);g.moveTo(w/2,z);g.lineTo(w/2+1.35,z+0.21);g.stroke();
  }
  g.restore();g.restore();
}

export const bbq = {
  id:'bbq', name:'Backyard BBQ',
  ctrl:[[-100,38],[-100,9],[-100,-21],[-95,-48],[-73,-66],[-43,-66],[-25,-48],[-24,-24],[-10,-10],[12,-11],[29,-31],[34,-57],[56,-71],[87,-65],[106,-44],[104,-17],[82,1],[58,14],[52,36],[68,53],[63,70],[35,77],[0,69],[-18,47],[-43,38],[-68,57],[-89,59]],
  light: { key: '#fff0dc', fill: '#f7f2da', sky: '#f2f7dc', ground: '#a9b78c' },
  palette:{ground:'#a3b879',road:'#e0be8e',roadLine:'#fff1ce',kerb:'#ce5442',cream:'#fff2cf',shadow:'#86694d',haze:'#e4d3ad'},
  footprint:{grill:11.9,cup:10.6,burger:11.4,dog:10.3,cooler:11.3,chair:13,mustard:11.4,grass:5.2,pickle:3.55,chip:4.25},
  buildVolume:buildGrill,
  prints:{cup,burger,dog,cooler,chair,mustard,grass,pickle,chip},
  crumbs:['pickle','chip','grass'], crumbCount:36,
  crossed:['grass','cup','mustard'],
  spreads:[
    ['cooler','grass','cup','burger','mustard','grass'],
    ['chair','cup','grass','dog','cup','grass'],
    ['burger','mustard','cup','cooler','grass','dog'],
    ['grill','mustard','grass','cup','burger','grass'],
    ['dog','grass','cup','chair','grass','cup'],
    ['cooler','cup','chair','burger','mustard','grass'],
    ['chair','grass','cup','dog','grass','mustard'],
    ['grill','cup','mustard','burger','grass','dog'],
    ['dog','mustard','grass','chair','cup','grass'],
    ['cooler','cup','grass','burger','dog','mustard'],
    ['burger','chair','grass','cup','dog','grass'],
    ['chair','cup','cooler','mustard','grass','dog'],
  ],
  paintGround,
};
