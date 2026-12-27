// Four by eight samples per character. Each pass replaces each pixel with
// the mean of its neighbours, projected back into the allowed interval.
function smooth(text,rows,passes){
  const w=320,h=rows*8,n=w*h;
  const min=new Uint8Array(n), max=new Uint8Array(n);
  let a=new Uint8Array(n), b=new Uint8Array(n);
  const black=text.indexOf(' '),white=text.indexOf('█');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=y*w+x,cell=(y>>3)*80+(x>>2),band=ramp.indexOf(text[cell]);
    min[k]=51*band+2;
    max[k]=51*band+48;
    if(cell===black)min[k]=max[k]=0;
    if(cell===white)min[k]=max[k]=255;
    a[k]=(min[k]+max[k])>>1;
  }
  for(let t=0;t<passes;t++){
    for(let k=0;k<n;k++){
      const x=k%w;
      const sum=a[x?k-1:k]+a[x===w-1?k:k+1]+a[k<w?k:k-w]+a[k>=n-w?k:k+w];
      b[k]=Math.min(max[k],Math.max(min[k],(sum+2)>>2));
    }
    [a,b]=[b,a];
  }
  const c=canvas(w,h),ctx=c.getContext('2d'),frame=ctx.createImageData(w,h);
  for(let k=0;k<n;k++){
    frame.data[4*k]=frame.data[4*k+1]=frame.data[4*k+2]=a[k];
    frame.data[4*k+3]=255;
  }
  ctx.putImageData(frame,0,0);
  return c;
}

// The early edge camera discarded luminance. Keep only the directions.
function trace(text,rows){
  const c=canvas(640,rows*16),ctx=c.getContext('2d');
  ctx.fillStyle='black';ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='white';ctx.lineWidth=2;ctx.lineCap='round';
  const directions={'-':[4,0],'|':[0,8],'/':[4,-8],'\\':[4,8]};
  for(let k=0;k<text.length;k++){
    if(text[k]===' ')continue;
    const x=k%80*8+4,y=Math.floor(k/80)*16+8;
    const [dx,dy]=directions[text[k]];
    ctx.moveTo(x-dx,y-dy);ctx.lineTo(x+dx,y+dy);
  }
  ctx.stroke();
  return c;
}

function start(items){
  const records=marsitaFrames.map(({id,title,seed})=>{
    const {art}=items.find(item=>item.seed===seed);
    const lines=visibleRows(id,art),rows=lines.length,edge=id==='outline';
    const text=lines.map(line=>line.padEnd(80)).join('');
    const grid=drawGrid(text,rows,edge),a=document.createElement('a');
    a.href='#'+id;a.title=title;a.setAttribute('aria-label',title);
    a.append(grid);$('nav').append(a);
    return {id,title,rows,edge,text,a};
  });
  function render(){
    const item=records.find(r=>'#'+r.id===location.hash)||records[0];
    const {text,rows,edge,title,id}=item;
    for(const r of records){
      if(r===item)r.a.setAttribute('aria-current','page');
      else r.a.removeAttribute('aria-current');
    }
    $('#images').href=$('#ai').href='./#'+id;
    $('#name').textContent=title;
    $('#info').textContent='80 × '+rows+' / '+(edge?'outline':'five bands');
    $('#source').replaceChildren(drawGrid(text,rows,edge));
    $('#controls').style.display=edge?'none':'flex';
    $('#label').textContent=edge?'Directional strokes':'Smoothed within bands';
    $('#explain').textContent=edge?
      'The four stroke symbols preserve direction. The code draws a line through each occupied cell. Edges cannot tell us which side was brighter, so this stays a line drawing.':
      'Each cell starts at the midpoint of its brightness band. Each pass averages four neighbours and clamps the result inside the band. One black and one white cell anchor the camera contrast. Smoothness is a choice, not something the original text measured.';
    function update(){
      const passes=Number($('#passes').value);
      $('output').textContent=passes;
      const result=edge?trace(text,rows):smooth(text,rows,passes);
      $('#output').replaceChildren(result);
      const check=encode(result,rows,edge);
      let hits=0,total=0;
      for(let i=0;i<text.length;i++){
        if(edge&&text[i]===' ')continue;
        total++;
        if(text[i]===check[i])hits++;
      }
      $('#score').textContent=hits+' / '+total+(edge?' original strokes':' characters')+' match after re-encoding.'+(id==='laptop'?' Excludes ten blank rows at the bottom.':'');
      $('#download').href=result.toDataURL();
      $('#download').download=id+'-code.png';
    }
    $('#passes').oninput=update;
    update();
  }
  window.addEventListener('hashchange',render);
  render();
  $('main').hidden=false;
  $('#loading').hidden=true;
}
fetch('../gallery/manifest.json').then(r=>r.json()).then(start).catch(err=>{
  console.error(err);
  $('#loading').textContent='Could not read the gallery text. Reload to try again.';
});
