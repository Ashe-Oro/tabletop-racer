// Die-cut illustrations for the picnic book. Each outline and its layered print come from the same drawing.
import { draw2 as D, drawnPiece } from 'papercraft/lib/paperkit-2d.js';
import { boxFold } from 'papercraft/lib/paperkit-3d.js';

const pine = '#426b58', sage = '#809960', mint = '#b3c39a', bark = '#92633d', cream = '#f7e9c9';
const brick = '#bd5141', saffron = '#e1b044', teal = '#518184', slate = '#395968';

function die(name, w, h, draw) {
  return drawnPiece(draw, { name, w, h, res: 24, layer: { depth: 0.75, lip: 0.8, shadow: 0.85 } });
}

export const gardenPrints = {
  pine: () => die('folded fir', 6.4, 8.4, (g, ink) => {
    g.fillStyle = ink(bark); D.poly(g, [[-0.65, 0], [0.58, 0], [0.41, 3.3], [-0.42, 3.3]]);
    for (const [y, w, h, col, shade] of [[1.2, 3.15, 4.7, pine, '#34584b'], [3.0, 2.65, 3.8, '#6a8b67', '#50765e'], [4.9, 1.95, 3.3, sage, '#688659']]) {
      g.fillStyle = ink(col); D.poly(g, [[-w, y + 0.14], [0, y + h], [w, y + 0.18], [w * 0.42, y + 0.31], [0, y], [-w * 0.5, y + 0.27]]);
      g.fillStyle = ink(shade, 'print'); D.poly(g, [[0, y + h], [w, y + 0.18], [w * 0.42, y + 0.31], [0, y]]);
    }
  }),
  orchard: () => die('apple tree', 6.9, 8.7, (g, ink) => {
    g.fillStyle = ink(bark); D.poly(g, [[-0.8, 0], [0.82, 0], [0.44, 3.3], [2.1, 5.1], [0.58, 4.3], [0.2, 6.0], [-0.42, 4.0], [-1.95, 5.2], [-0.56, 3.05]]);
    g.fillStyle = ink('#667f4e'); D.ell(g, 0, 5.7, 2.35, 2.65, -0.1);
    g.fillStyle = ink(sage); D.ell(g, -1.45, 5.2, 1.92, 1.88, 0.21);
    g.fillStyle = ink('#9ca957'); D.ell(g, 1.2, 6, 2.1, 1.88, -0.22);
    for (const [x,y] of [[-2.0,5.2],[-0.65,6.9],[1.55,5.55],[1.2,7.1]]) {
      g.fillStyle = ink(brick); D.ell(g,x,y,0.32,0.37);
      g.fillStyle = ink(cream, 'print'); D.ell(g,x-0.10,y+0.12,0.065,0.075);
    }
  }),
  bush: () => die('hedge', 6.4, 3.6, (g, ink) => {
    g.fillStyle = ink(pine); D.ell(g,-0.2,1.3,2.9,1.28);
    g.fillStyle = ink(sage); D.ell(g,0.7,1.9,1.65,1.56); D.ell(g,-1.65,1.3,1.38,1.11);
    g.fillStyle = ink(mint,'print');
    for (const [x,y] of [[-1.7,1.3],[-1.2,1.6],[0.2,2.1],[0.7,2.45],[1.35,2]]) D.ell(g,x,y,0.36,0.11,0.6);
  }),
  mushroom: () => die('fly agaric', 4.2, 4.25, (g, ink) => {
    g.fillStyle = ink('#efe0b9'); D.poly(g,[[-0.85,0],[0.84,0],[0.38,2.8],[-0.37,2.8]]);
    g.fillStyle = ink('#ddba83'); D.ell(g,0,2.22,1.95,0.51);
    g.fillStyle = ink(brick); D.poly(g,[[-2,2.27],[-1.73,2.99],[-0.73,3.89],[0,4.13],[0.87,3.82],[1.69,3.08],[2.02,2.32],[0.8,2.55],[-0.45,2.5]]);
    g.fillStyle = ink(cream,'print');
    for (const [x,y,r] of [[-1.2,2.91,0.2],[-0.52,3.58,0.23],[0.24,2.96,0.19],[0.68,3.48,0.15],[1.32,2.78,0.14]]) D.ell(g,x,y,r,r*0.8);
  }),
  flowers: () => die('meadow posy',5.1,4.85,(g,ink) => {
    g.fillStyle = ink(pine); D.poly(g,[[-0.28,0],[0.25,0],[0.39,2.1],[1.45,3.1],[1.18,3.28],[0.22,2.46],[0.09,4.07],[-0.21,4.02],[-0.2,2.18],[-1.42,2.92],[-1.55,2.7],[-0.32,1.7]]);
    g.fillStyle = ink(sage); D.ell(g,-0.75,1.16,1.02,0.35,-0.48); D.ell(g,0.66,0.88,0.91,0.33,0.48);
    for (const [x,y,r,col] of [[0,3.85,0.86,cream],[-1.48,2.87,0.73,'#d78471'],[1.43,3.17,0.75,saffron]]) {
      g.fillStyle = ink(col);
      g.beginPath();
      for (let i=0;i<6;i++) { const a=i*Math.PI/3; g.moveTo(x+Math.cos(a)*r*0.53,y+Math.sin(a)*r*0.53); g.ellipse(x+Math.cos(a)*r*0.53,y+Math.sin(a)*r*0.53,r*0.48,r*0.32,a,0,Math.PI*2); }
      g.fill();
      g.fillStyle = ink('#9a652e'); D.ell(g,x,y,r*0.27,r*0.27);
    }
  }),
  tent: () => die('striped canvas tent',8.4,5.8,(g,ink) => {
    g.fillStyle = ink('#c89048'); D.poly(g,[[-4.1,0],[3.98,0],[1.6,5.45],[-0.38,5.65]]);
    g.fillStyle = ink('#e7b557'); D.poly(g,[[-4.05,0],[-0.38,5.65],[2.54,0.08]]);
    g.fillStyle = ink('#604b3c'); D.poly(g,[[-2.77,0],[-0.34,4.05],[1.18,0]]);
    g.fillStyle = ink(cream); D.poly(g,[[-2.77,0],[-0.34,4.05],[-1.42,0.9]]);
    g.fillStyle = ink(cream,'print'); D.poly(g,[[2.64,0],[2.95,0],[0.02,5.56],[-0.17,5.58]]);
    g.fillStyle = ink('#9d6636','print'); D.poly(g,[[3.78,0],[4.01,0],[1.64,5.45],[1.46,5.46]]);
  }),
  teacup: () => die('china teacup',8.0,4.9,(g,ink) => {
    // A folded handle outlined in vintage blue, with the ceramic opening printed in warm shadow.
    g.fillStyle = ink(teal); D.ell(g,2.06,2.65,1.74,1.34,0.3);
    g.fillStyle = ink('#c6d3bb'); D.ell(g,2.37,2.72,0.88,0.66,0.36);
    g.fillStyle = ink(cream); D.poly(g,[[-3.51,4.07],[2.48,3.99],[2.15,2.11],[1.12,0.56],[-1.46,0.52],[-2.85,1.94]]);
    g.fillStyle = ink(teal); D.ell(g,-0.52,4.04,2.99,0.57); D.ell(g,-0.3,0.45,2.85,0.42);
    g.fillStyle = ink('#855335'); D.ell(g,-0.51,4.12,2.53,0.29);
    g.fillStyle = ink('#a85245'); D.ell(g,-0.35,2.14,0.42,0.36);
    g.fillStyle = ink(sage); D.ell(g,0.17,2.30,0.40,0.16,0.47); D.ell(g,-0.91,2.22,0.39,0.16,-0.49);
    g.fillStyle = ink(teal,'print'); D.poly(g,[[-2.84,3.25],[2.29,3.20],[2.20,3.01],[-2.8,3.06]]);
  }),
  windmill: () => die('paper windmill',8.1,8.8,(g,ink) => {
    g.fillStyle = ink('#e9d4a9'); D.poly(g,[[-2.05,0],[1.92,0],[1.18,5.8],[0,6.6],[-1.17,5.7]]);
    g.fillStyle = ink(brick); D.poly(g,[[-1.72,5.1],[0,7.12],[1.73,5.05]]);
    g.fillStyle = ink(slate); D.rect(g,-0.48,0,0.94,1.54,0.18);
    for (let i=0;i<4;i++) {
      g.save(); g.translate(0,4.95); g.rotate(0.56+i*Math.PI/2);
      g.fillStyle = ink(bark); D.rect(g,-0.11,0,0.22,3.62);
      g.fillStyle = ink(cream); D.poly(g,[[0.05,0.77],[0.77,1.1],[1.06,3.51],[-0.04,3.8]]);
      g.fillStyle = ink('#bd9b68','print'); for (const y of [1.33,1.82,2.31,2.8,3.28]) D.rect(g,0.10,y,0.68,0.09);
      g.restore();
    }
    g.fillStyle = ink(brick); D.ell(g,0,4.95,0.43,0.43);
  }),
  bunting: () => die('garden bunting',10.5,6.0,(g,ink) => {
    g.fillStyle = ink(bark); D.poly(g,[[-5.05,0],[-4.62,0],[-4.57,5.8],[-5.02,5.78]]); D.poly(g,[[4.6,0],[5.03,0],[4.95,5.76],[4.54,5.80]]);
    const line=x=>4.25+0.060*x*x;
    g.lineWidth=0.18; g.strokeStyle=ink('#916d49'); g.beginPath(); g.moveTo(-4.83,line(-4.83)); g.quadraticCurveTo(0,2.85,4.8,line(4.8)); g.stroke();
    for (let i=0;i<6;i++) {
      const x=-4.55+i*1.52;
      g.fillStyle = ink([brick,saffron,teal][i%3]); D.poly(g,[[x,line(x)+0.06],[x+1.38,line(x+1.38)+0.06],[x+0.86,line(x+0.7)-1.54]]);
      g.fillStyle = ink(cream,'print'); D.poly(g,[[x+0.17,line(x)-0.12],[x+1.18,line(x+1.25)-0.12],[x+1.11,line(x+1.15)-0.28],[x+0.26,line(x)-0.28]]);
    }
  }),
  lantern: () => die('paper lantern',4.6,6.35,(g,ink) => {
    g.fillStyle = ink(bark); D.rect(g,-1.91,0,0.44,6.05); D.rect(g,-1.7,5.61,3.53,0.40); D.rect(g,0.75,4.85,0.18,0.95);
    g.fillStyle = ink(brick); D.poly(g,[[-0.04,4.78],[1.74,4.78],[2.12,4.06],[1.83,2.4],[1.37,1.93],[0.25,1.93],[-0.39,2.56],[-0.59,4.04]]);
    g.fillStyle = ink(saffron); D.poly(g,[[0.17,4.55],[1.51,4.55],[1.77,3.98],[1.39,2.39],[0.27,2.39],[-0.19,3.97]]);
    g.fillStyle = ink(cream,'print'); D.poly(g,[[0.2,4.38],[0.38,4.39],[0.35,2.57],[0.12,2.58]]);
    g.fillStyle = ink(slate); D.rect(g,0.13,1.80,1.38,0.33,0.11); D.rect(g,-0.1,4.69,1.95,0.32,0.08);
  }),
  signpost: () => die('trail sign',6.8,5.8,(g,ink) => {
    g.fillStyle = ink(bark); D.rect(g,-0.40,0,0.68,5.70);
    g.fillStyle = ink(teal); D.poly(g,[[-2.47,3.52],[1.98,3.52],[3.31,4.53],[1.98,5.49],[-2.47,5.49]]);
    g.fillStyle = ink(cream,'print'); D.poly(g,[[-1.76,4.35],[1.02,4.35],[1.02,3.94],[1.85,4.55],[1.02,5.10],[1.02,4.72],[-1.76,4.72]]);
    g.fillStyle = ink('#db9b57'); D.poly(g,[[-3.10,2.55],[-2.05,3.24],[1.76,3.24],[1.76,1.95],[-2.05,1.95]]);
  }),
};

export function cottage(H, x, z, seed) {
  const window = (g,x,y) => {
    g.fillStyle=slate; D.rect(g,x,y,0.87,1.02); g.fillStyle=cream; D.rect(g,x+0.36,y,0.11,1.02); D.rect(g,x,y+0.49,0.87,0.10);
  };
  const node = boxFold({
    w: 5.4, d: 3.4, wallH: 3.6, roofH: 1.75, overhang: 0.20, seed, paper: H.paper,
    print: H.cardOpts(x,z,1,null,0.8),
    paints: {
      front(P) {
        P.gradient('#f6dbb2','#dcb988',0.25); P.felt(0.45);
        P.layer(g=>D.rect(g,-0.54,0,1.1,2.47,0.21),teal);
        P.draw(g=>{ window(g,-2.13,1.48); window(g,1.19,1.48); g.fillStyle=saffron; D.ell(g,0.28,1.14,0.10,0.10); });
      },
      gable(P) {
        P.fill('#ddbb91'); P.layer(g=>D.ell(g,P.box.x0+P.box.w/2,3.63,0.42,0.42),slate);
      },
      roof(P) {
        P.gradient('#bc614e','#a04d41',0.40); P.felt(0.4);
        P.draw(g=>{ g.strokeStyle='#d88b70'; g.lineWidth=0.07; for(let y=P.box.y0+0.3;y<P.box.y1;y+=0.52) {g.beginPath();g.moveTo(P.box.x0,y);g.lineTo(P.box.x1,y+0.06);g.stroke();} });
      },
    },
  });
  H.popup(null,null,{node,x,z,height:5.35,yaw:-0.35});
}
