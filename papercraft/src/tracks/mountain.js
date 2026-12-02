// Cut-paper alpine travel poster. All dimensions are in page units, measured from each hinge.
import { boxFold, makeCard } from 'papercraft/lib/paperkit-3d.js';
import { draw2 as D, drawnPiece, shape } from 'papercraft/lib/paperkit-2d.js';

const snow = '#fff6df', ice = '#a8d2d3', blue = '#548395', navy = '#324f64';
const pine = '#42756a', fir = '#2e5755', red = '#b94d3e', coral = '#e77650';
const honey = '#e6ad55', timber = '#955c43';

function card(name, w, h, illustration) {
  return () => drawnPiece((g, ink) => {
    const poly = (c, pts, flat) => { g.fillStyle = ink(c, flat ? 'print' : undefined); D.poly(g, pts); };
    const rect = (c, x, y, width, height, flat) => { g.fillStyle = ink(c, flat ? 'print' : undefined); D.rect(g, x, y, width, height); };
    const disc = (c, x, y, r, flat) => { g.fillStyle = ink(c, flat ? 'print' : undefined); D.ell(g, x, y, r, r); };
    illustration(poly, rect, disc);
  }, {name, w, h, res: 22, layer: {depth: 0.75, lip: 0.85, shadow: 0.9}});
}

const ridgeArt = {
  summit: card('glacier ridge', 23, 16, p => {
    p(blue,[[-11,0],[-9.6,4],[-7.5,6],[-5.8,8.9],[-3.6,7.4],[0.9,15.5],[4.1,11.2],[6.2,6.6],[7.8,7.5],[11.1,0]]);
    p(navy,[[0.9,15.5],[4.1,11.2],[6.2,6.6],[7.8,7.5],[11.1,0],[3.6,0],[1.9,3.7],[2.7,5.9],[0.5,10.2]]);
    p('#82aeb7',[[-11,0],[-5.8,8.9],[-7.2,3.7],[-6.8,2.8],[-8,0]]);
    p(snow,[[-6.8,7.3],[-5.8,8.9],[-3.6,7.4],[0.9,15.5],[4.1,11.2],[5.2,8.7],[3.4,10],[3.7,8.3],[1.9,9.8],[0.6,8.6],[-0.1,10.2],[-1.7,8.5],[-2.3,6],[-3.5,6.8],[-4.5,5.6],[-5.5,7.7]]);
    p(ice,[[0.9,15.4],[4.1,11.2],[5.2,8.7],[3.4,10],[3.7,8.3],[1.9,9.8],[0.6,8.6],[1.7,11.4]],true);
    p(ice,[[-7.9,0],[-4,4],[-3.4,4.9],[-4,2.4],[-1.3,4],[-4.1,0]],true);
    p(snow,[[-11,0],[-6.4,1.1],[-2.9,0.8],[1.1,2.5],[4.2,0.8],[8.2,1.2],[11.1,0]]);
  }),
  shoulder: card('folded glacier shoulder', 18, 9, p => {
    p('#648391',[[-8.6,0],[-7,2.4],[-5.8,3.3],[-4.1,6.3],[-2.5,5.7],[0.3,8.55],[2.0,7.5],[4.7,4.1],[6.0,4.7],[8.7,0]]);
    p('#435e72',[[0.3,8.55],[2.0,7.5],[4.7,4.1],[6,4.7],[8.7,0],[3.0,0],[2.1,2.2],[2.5,3.15],[0.9,5.1]]);
    p(snow,[[-7.4,1.75],[-4.1,6.3],[-2.5,5.7],[0.3,8.55],[2.0,7.5],[4.1,4.86],[2.13,6.13],[2.2,5.15],[0.32,6.75],[-1.07,5.13],[-1.56,5.3],[-2.65,3.55],[-3.97,4.64],[-5.32,2.91]]);
    p(ice,[[0.3,8.55],[2,7.5],[4.1,4.86],[2.13,6.13],[2.2,5.15],[0.32,6.75]],true);
    p('#abd1ce',[[-8.6,0],[-6.15,1.13],[-2.4,0.67],[0.6,2.25],[2.6,1.04],[4.2,1.19],[7.8,0]]);
  }),
};
const prints = {
  spruce: card('snow mantle spruce', 8.8, 11.7, (p,r) => {
    r(timber,-0.48,0,0.96,3);
    for (const [x,y,w,h] of [[0,1.1,4.2,5.2],[-0.15,3.7,3.4,4.7],[0.08,6.3,2.2,5.1]]) {
      p(pine,[[x-w,y+0.55],[x,y+h],[x+w,y+0.7],[x+w*0.46,y+0.41],[x,y],[x-w*0.51,y+0.42]]);
      p(fir,[[x,y+h],[x+w,y+0.7],[x+w*0.46,y+0.41],[x,y]],true);
      p(snow,[[x-w*0.82,y+1.3],[x,y+h],[x+w*0.77,y+1.45],[x+w*0.35,y+1.91],[x+0.1,y+1.52],[x-w*0.18,y+2.08],[x-w*0.4,y+1.61]]);
      p(ice,[[x,y+h],[x+w*0.77,y+1.45],[x+w*0.35,y+1.91],[x+0.1,y+1.52]],true);
    }
  }),
  sapling: card('young alpine firs', 5.6, 5.9, (p,r) => {
    r(timber,-0.66,0,0.52,1.4);
    p(fir,[[-2.64,0.85],[-1.27,3.14],[-1.72,3.01],[-0.46,5.68],[0.94,3.02],[0.47,3.15],[1.8,0.96],[0,1.21],[-0.57,0.76]]);
    p(snow,[[-1.33,3.64],[-0.46,5.68],[0.53,3.68],[-0.12,4.01],[-0.53,3.63],[-0.84,3.94]],true);
    p(pine,[[0.31,0.3],[1.02,1.66],[0.78,1.59],[1.44,3.3],[2.26,1.67],[1.95,1.73],[2.7,0.41],[1.59,0.51],[1.22,0.24]]);
    p(ice,[[1,2.23],[1.44,3.3],[1.98,2.23],[1.52,2.43]],true);
  }),
  gondola: card('aerial cable car', 13, 12, (p,r,d) => {
    p(blue,[[-5.5,0],[-4.15,0],[-3.46,10.31],[-4.24,10.28]]);
    p(ice,[[-5.5,0],[-5.09,0],[-3.86,10.31],[-4.24,10.28]],true);
    p(navy,[[-6.2,9.85],[6.22,11.26],[6.24,11.6],[-6.22,10.22]]);
    d(navy,-3.85,10.34,0.67); d(ice,-3.85,10.34,0.30,true);
    p(navy,[[1.36,10.92],[1.83,11.04],[1.81,9.11],[2.53,8.31],[2.08,8],[1.29,8.92]]);
    p(red,[[-0.63,8.41],[4.71,8.41],[5.49,7.41],[5.65,4.06],[4.67,3.23],[0.15,3.23],[-1.1,4.28],[-1.11,7.3]]);
    r(coral,-0.77,4.22,6.04,0.75);
    for (const x of [-0.69,1.36,3.42]) {
      r(navy,x,5.43,1.65,2.2); p(ice,[[x+0.15,5.63],[x+1.47,5.83],[x+1.47,7.44],[x+0.15,7.44]],true);
    }
    r(snow,-0.29,7.93,4.97,0.43); r(navy,0.15,3.05,4.25,0.42);
  }),
  pennant: card('ski lodge swallowtail', 6.4, 8.8, (p,r) => {
    r(timber,-2.6,0,0.48,8.46);
    p(red,[[-2.19,8.27],[3.02,7.78],[1.71,6.12],[2.83,4.56],[-2.19,5.12]]);
    p(snow,[[-1.72,5.71],[-0.14,7.62],[1.28,5.44],[0.12,6.33],[-0.24,6.02],[-0.51,6.32]],true);
    r(honey,-2.72,8.24,0.73,0.29);
  }),
  bank: card('folded snowbank', 9, 3.5, p => {
    p(ice,[[-4.35,0],[-3.41,1.33],[-1.75,1.86],[-0.71,3.15],[1.61,2.72],[2.41,1.69],[3.61,1.33],[4.37,0]]);
    p(snow,[[-4.35,0],[-3.41,1.33],[-1.75,1.86],[-0.71,3.15],[1.61,2.72],[0.51,2.41],[-0.86,1.12],[-1.96,1.04],[-2.93,0.39]],true);
  }),
  skis: card('crossed downhill skis', 5.7, 6.6, (p,r) => {
    for (const [m,c] of [[1,honey],[-1,red]]) {
      p(c,[[-2.05*m,0],[-1.39*m,0],[2.44*m,5.73],[2.48*m,6.37],[1.91*m,6.1]]);
      p(snow,[[1.21*m,4.31],[1.8*m,4.51],[1.59*m,4.12],[1.0*m,3.96]],true);
    }
    r(navy,-0.63,2.24,1.16,0.54);
  }),
};

const ctrl = [
  [-91,38],[-91,5],[-91,-24],[-87,-52],[-63,-67],[-20,-67],[24,-62],[61,-53],[78,-39],
  [70,-22],[36,-18],[-7,-26],[-38,-24],[-51,-11],[-41,3],[-8,10],[33,11],[70,19],[84,37],
  [72,54],[35,64],[-9,59],[-48,68],[-76,61],
];

const spreads = [
  ['summit','spruce','bank','lodge','skis','pennant'], ['gondola','spruce','pennant','spruce','bank','skis'],
  ['summit','bank','spruce','pennant','spruce','skis'], ['lodge','skis','pennant','summit','bank','spruce'],
  ['gondola','bank','spruce','spruce','pennant','bank'], ['summit','spruce','skis','lodge','bank','pennant'],
  ['spruce','bank','spruce','gondola','skis','bank'], ['lodge','pennant','spruce','spruce','bank','skis'],
  ['summit','bank','spruce','gondola','pennant','skis'], ['spruce','skis','bank','summit','pennant','spruce'],
  ['lodge','spruce','skis','pennant','bank','spruce'], ['gondola','bank','spruce','summit','spruce','bank'],
];

// The front, two gables and the two separate roof slopes all move with the master hinge.
// The rear wall rides the free edge of the right gable like the back of a folding carton.
function chalet(H, x, z, scale, seed, yaw) {
  const w=10.8, d=6.2, wallH=4.7, roofH=2.9;
  const print=H.cardOpts(x,z,scale,null,0.85);
  const logs=P => {
    P.gradient('#b7784e',timber,0.28);
    P.draw(g => {
      for(let y=0.28;y<P.box.y1;y+=0.54) {
        g.fillStyle='#744c3c'; D.rect(g,P.box.x0,y,P.box.w,0.09);
        g.fillStyle='#c78b5c'; D.rect(g,P.box.x0,y+0.1,P.box.w,0.06);
      }
    });
  };
  function window(g,cx,y) {
    g.fillStyle=red; D.rect(g,cx-1.38,y-0.05,2.76,1.86);
    g.fillStyle=navy; D.rect(g,cx-0.96,y-0.05,1.92,1.86);
    g.fillStyle=honey; D.rect(g,cx-0.78,y+0.12,1.56,1.49);
    g.fillStyle=navy; D.rect(g,cx-0.08,y+0.05,0.16,1.64); D.rect(g,cx-0.88,y+0.84,1.76,0.14);
    g.fillStyle=snow; D.rect(g,cx-1.08,y-0.16,2.16,0.23);
  }
  const front=P => {
    logs(P);
    P.layer(g=>D.rect(g,-1.04,0,2.08,3.17),navy);
    P.draw(g=>{
      g.fillStyle=honey; D.rect(g,-0.8,1.18,1.6,1.68);
      g.fillStyle=navy; D.rect(g,-0.08,1.18,0.16,1.68);
      window(g,-3.54,1.25); window(g,3.54,1.25);
      g.fillStyle=red; D.rect(g,-1.45,3.38,2.9,1.03);
      g.fillStyle=snow; D.rect(g,-0.13,3.48,0.26,0.82); D.rect(g,-0.4,3.76,0.8,0.26);
    });
  };
  const node=boxFold({w,d,wallH,roofH,overhang:0.57,paper:H.paper,seed,print,paints:{
    front,
    gable(P) {
      logs(P);
      P.draw(g=>{
        const cx=P.box.x0+P.box.w/2;
        window(g,cx,1.43);
        g.fillStyle=snow; D.poly(g,[[cx-1.22,5.18],[cx,6.61],[cx+1.22,5.18],[cx+0.57,5.39],[cx+0.12,5.24],[cx-0.32,5.59]]);
      });
    },
    roof(P) {
      P.gradient('#fdf5dd','#d9e6dd',0.42);
      P.draw(g=>{
        const b=P.box;
        for(let x=b.x0+0.6;x<b.x1-0.3;x+=1.67) {
          g.fillStyle='#b8d0d0';
          D.poly(g,[[x,b.y0+0.28],[x+0.28,b.y0+0.41],[x+0.72,b.y0+1.6],[x+0.53,b.y0+1.43]]);
        }
        g.fillStyle=ice; D.rect(g,b.x0,b.y0,b.w,0.18);
      });
    },
  }});
  const back=makeCard(shape.rect(w,wallH),{...print,paint:front,seed:seed+21,back:'kraft'});
  back.rotation.y=Math.PI; node.add(back);
  const follow=node.userData.follow;
  node.userData.follow=p=>{
    follow(p);
    const a=node.userData.parts.right.rotation.y;
    back.position.set(d*Math.cos(a),0,-0.21-d*Math.sin(a));
  };
  node.userData.follow(1);
  H.popup(null,null,{node,height:wallH+roofH,x,z,scale,yaw});
}

const ridgeMaterials=new WeakMap();
function buildVolume(H,{kind,x,z,scale},seed,random) {
  if(kind==='lodge') {
    chalet(H,x,z,scale,seed,(seed%2 ? 1 : -1)*(0.30+random()*0.46));
    return;
  }
  let layers=ridgeMaterials.get(H);
  if(!layers) {
    layers=Object.values(ridgeArt).map(art=>{
      const [pts,paint]=art();
      return {pts,materials:H.printed(pts,paint,{cross:true,res:0.76})};
    });
    ridgeMaterials.set(H,layers);
  }
  const yaw=(random()-0.5)*0.85, side=seed%2 ? 1 : -1;
  for(const [i,dx,dz,turn,size] of [[0,0,-1.4,0,1],[1,side*5.2,2.6,side*0.56,1.04]]) {
    const {pts,materials}=layers[i];
    H.popup(pts,null,{materials,x:x+scale*(dx*Math.cos(yaw)+dz*Math.sin(yaw)),z:z+scale*(dz*Math.cos(yaw)-dx*Math.sin(yaw)),scale:scale*size,yaw:yaw+turn});
  }
}

function paintGround({g, ppu, X, Z, W, H, rnd}) {
  g.save();
  g.fillStyle = '#dfede7'; g.fillRect(0,0,W,H);
  g.translate(X(0),Z(0)); g.scale(ppu,ppu);
  // Nested, irregular contour lines and alternating paper tints delineate the valley terraces.
  for (const [cx,cz,rx,rz,phase] of [[-114,-38,53,94,0.1],[8,-76,115,33,2],[94,-46,43,27,4],[-7,-9,61,17,5],[-22,41,100,27,1],[97,65,48,32,3]]) {
    for (let k=10;k>0;k--) {
      const radius=k/10;
      g.beginPath();
      for(let i=0;i<=108;i++) {
        const a=i*Math.PI/54, irregular=1+0.07*Math.sin(3*a+phase)+0.04*Math.sin(5*a+phase+radius);
        const x=cx+rx*radius*Math.cos(a)*irregular, z=cz+rz*radius*Math.sin(a)*irregular+radius*rx*0.07*Math.cos(a);
        if(i===0) g.moveTo(x,z); else g.lineTo(x,z);
      }
      g.closePath();
      if(k%3===1) {
        g.fillStyle = ['#c5dddd','#cfe3e1','#d8e8e5','#eaf1e9'][(10-k)/3];
        g.fill();
      }
      g.strokeStyle = k%3===1 ? '#aac6c7' : '#c1d7d5'; g.lineWidth=k%3===1 ? 0.18 : 0.1; g.stroke();
    }
  }
  // Printer's flecks and short slip marks catch the direction of the slope.
  for(let i=0;i<1500;i++) {
    const x=rnd()*360-180, z=rnd()*260-130, span=0.25+rnd()*1.45;
    g.strokeStyle=i%4 ? 'rgba(94,141,151,0.29)' : '#fff8e7'; g.lineWidth=0.13;
    g.beginPath(); g.moveTo(x,z); g.lineTo(x+span,z-0.28*span); g.stroke();
  }
  g.restore();
}

export const mountain = {
  id:'mountain', name:'Downhill Mountain', ctrl, prints, spreads,
  light: { key: '#f0f6ff', fill: '#d5eaff', sky: '#deeeff', ground: '#a8c3cf' },
  palette:{ground:'#deebe5',road:'#899ba4',roadLine:'#fff3d9',kerb:'#ae493f',cream:snow,shadow:'#516e78',haze:'#c9dedf'},
  footprint:{summit:21,sapling:6.5,spruce:13,lodge:16,gondola:14,pennant:9.8,bank:6.1,skis:7.4},
  crumbs:['sapling','sapling','bank'], crumbCount:24,
  crossed:['spruce','bank','sapling'], buildVolume, paintGround,
};
