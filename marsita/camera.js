const $ = s => document.querySelector(s);
const ramp = ' ░▒▓█';
const canvas = (w,h=w) => Object.assign(document.createElement('canvas'),{width:w,height:h});
function drawGrid(chars,rows,edge) {
  const c = canvas(640,rows*16), ctx = c.getContext('2d');
  ctx.fillStyle='black';
  ctx.fillRect(0,0,c.width,c.height);
  ctx.font='14px monospace';
  for(let i=0;i<chars.length;i++){
    const x=i%80*8, y=Math.floor(i/80)*16;
    if(edge){
      ctx.fillStyle='white';
      ctx.fillText(chars[i],x,y+13);
    }else{
      const v=ramp.indexOf(chars[i])*63;
      ctx.fillStyle='rgb('+[v,v,v]+')';
      ctx.fillRect(x,y,8,16);
    }
  }
  return c;
}

// Equivalent display orientation: unmirroring the proposal and the camera's
// horizontal mirror cancel. Source is pre-cropped to the grid's aspect ratio.
function encode(c,rows,edge){
  const ctx=canvas(80,rows).getContext('2d');
  ctx.drawImage(c,0,0,80,rows);
  const px=ctx.getImageData(0,0,80,rows).data;
  const lum=new Float32Array(rows*80);
  let low=255,high=0;
  for(let i=0;i<lum.length;i++){
    const k=i*4, v=.299*px[k]+.587*px[k+1]+.114*px[k+2];
    lum[i]=v;
    low=Math.min(low,v);
    high=Math.max(high,v);
  }
  if(edge) return outline(lum,rows);
  // BLOCKS, 3d7bc1b (30 rows) and 9ddd6a7 (40 rows).
  const span=Math.max(1,high-low);
  return Array.from(lum,v=>ramp[Math.min(4,Math.floor(5*Math.fround((v-low)/span)))]).join('');
}

// Historical outline camera, 4562f35. Preserve spaces for positional scoring.
function outline(lum,rows){
  const COLS=80;
  // Sobel: gradient magnitude and direction per cell
  const mag = new Float32Array(COLS * rows);
  const dir = new Uint8Array(COLS * rows);
  let peak = 0;
  const at = (x, y) => lum[Math.min(rows - 1, Math.max(0, y)) * COLS
                         + Math.min(COLS - 1, Math.max(0, x))];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < COLS; x++) {
      const gx = -at(x-1,y-1) - 2*at(x-1,y) - at(x-1,y+1)
               +  at(x+1,y-1) + 2*at(x+1,y) + at(x+1,y+1);
      const gy = -at(x-1,y-1) - 2*at(x,y-1) - at(x+1,y-1)
               +  at(x-1,y+1) + 2*at(x,y+1) + at(x+1,y+1);
      const m = Math.hypot(gx, gy);
      const i = y * COLS + x;
      mag[i] = m;
      if (m > peak) peak = m;
      // angle of the edge itself, perpendicular to the gradient
      let a = Math.atan2(gy, gx) + Math.PI / 2;
      a = ((a % Math.PI) + Math.PI) % Math.PI;   // 0..PI
      dir[i] = Math.round(a / Math.PI * 4) % 4;  // 0 - 1 / 2 | 3 \
    }
  }

  const STROKE = ['-', '/', '|', '\\'];
  return Array.from(mag,(v,i)=>v>=peak*.22?STROKE[dir[i]]:' ').join('');
}
