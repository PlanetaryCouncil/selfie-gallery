const sheets = [];
const entries = [];
const slider = $('#wipe input');
slider.oninput = () => $('#wipe').style.setProperty('--pos', slider.value+'%');

function tile(i) {
  const sheet = sheets[Math.floor(i/4)], size = sheet.width/2;
  const c = canvas(size);
  c.getContext('2d').drawImage(sheet, i%2*size, Math.floor(i/2)%2*size, size,size,0,0,size,size);
  return c;
}

// Project each patch into its source band, anchoring the contrast range.
function fit(raw,target){
  const c=canvas(raw.width,raw.height), ctx=c.getContext('2d');
  ctx.drawImage(raw,0,0);
  const img=ctx.getImageData(0,0,c.width,c.height), p=img.data;
  const black=target.indexOf(' '), white=target.indexOf('█');
  for(let i=0;i<target.length;i++){
    const base=ramp.indexOf(target[i])*51;
    const start=(Math.floor(i/80)*16*c.width+i%80*8)*4;
    const indices=[];
    let sum=0;
    for(let y=0;y<16;y++) for(let x=0;x<8;x++){
      const k=start+4*(y*c.width+x);
      indices.push(k);
      sum+=p[k];
    }
    const shift=base+25-sum/128;
    for(const k of indices){
      const v=Math.max(base+2,Math.min(base+48,p[k]+shift));
      p[k]=p[k+1]=p[k+2]=i===black?0:i===white?255:v;
    }
  }
  ctx.putImageData(img,0,0);
  return c;
}

function showSteps(steps,art,id){
  const container=$('#steps');
  container.replaceChildren();
  steps.forEach(([name,view,description],i)=>{
    const button=document.createElement('button');
    const thumb=canvas(view.width,view.height);
    thumb.getContext('2d').drawImage(view,0,0);
    button.append(thumb,(i+1)+' / '+name);
    button.onclick=()=>{
      for(const el of container.children) el.setAttribute('aria-pressed',el===button);
      const stage=$('#stage'), save=$('#save');
      if(i===0){
        const pre=document.createElement('pre');
        pre.textContent=art;
        stage.replaceChildren(pre);
        fitText();
        save.href='data:text/plain;charset=utf-8,'+encodeURIComponent(art);
      }else{
        stage.replaceChildren(view);
        save.href=view.toDataURL();
      }
      save.download=id+'-'+name+(i?'.png':'.txt');
      $('#step').textContent=name;
      $('#explanation').textContent=description;
    };
    container.append(button);
  });
  container.firstChild.click();
}

function fitText(){
  const pre=$('#stage pre');
  if(!pre)return;
  const w=$('#stage').clientWidth,ctx=canvas(1).getContext('2d');
  ctx.font='100px monospace';
  pre.style.fontSize=w*100/(81*ctx.measureText('█').width)+'px';
  pre.style.lineHeight=w/40+'px';
}
window.addEventListener('resize',fitText);

function render(){
  const anchor = location.hash.slice(1);
  const section = anchor && document.getElementById(anchor);
  if(section && $('#steps').children.length) {
    const frame=$('nav a[aria-current]').hash.slice(1);
    history.replaceState(null,'','?frame='+frame+location.hash);
    return;
  }
  const selected = section ? new URLSearchParams(location.search).get('frame') : anchor;
  const found=marsitaFrames.findIndex(f=>f.id===selected);
  const i=found<0?0:found, {title,id,seed}=marsitaFrames[i];
  const {art,who,unix}=entries[i];
  const lines=visibleRows(id,art),rows=lines.length,edge=id==='outline';
  const target=lines.map(line=>line.padEnd(80)).join('');
  const decoded=drawGrid(target,rows,edge);
  const image=tile(i), raw=canvas(640,rows*16);
  // The wide references occupied the middle 75% of their square tiles.
  const h=rows===30?480:640;
  const ctx=raw.getContext('2d');
  ctx.fillStyle='black';
  ctx.fillRect(0,0,raw.width,raw.height);
  ctx.drawImage(image,0,h===480?image.height/8:0,image.width,image.height*h/640,0,0,640,h);
  const predicted=encode(raw,rows,edge);
  const compare=chars=>Array.from(chars).filter((ch,k)=>ch===target[k]).length;
  const score=(label,n,total)=>{
    const div=document.createElement('div'),b=document.createElement('b');
    b.textContent=n+' / '+total;
    div.append(label,b);
    $('#scores').append(div);
  };
  $('#scores').replaceChildren();
  score('Before fitting',compare(predicted),target.length);
  const steps=[
    ['Text',decoded,'The exact gallery submission, including spaces. Each line holds up to 80 characters.'],
    ['Grid',decoded,edge?'The marks trace changes in brightness. Their directions carry information that a solid block would lose.':'The five characters map to gray values 0, 63, 126, 189 and 252. Each character fills an 8 × 16 pixel rectangle.'],
    ['Candidate',raw,'One generated interpretation, cropped to the original grid. No facial measurements were specified.'],
    ['Prediction',drawGrid(predicted,rows,edge),edge?'A Sobel filter measures edges and chooses a stroke direction. The threshold here is 22% of the peak gradient, following the early gallery code.':'This is the candidate after shrinking, contrast stretching and quantization. Compare it with the Grid step.']
  ];
  if(edge){
    const strokes=Array.from(target).filter(ch=>ch!==' ').length;
    const hits=Array.from(target).filter((ch,k)=>ch!==' '&&ch===predicted[k]).length;
    score('Source strokes matched',hits,strokes);
    $('#caveat').textContent='Most cells are spaces. The stroke count excludes blank matches. No brightness fit applies to this outline.';
  }else{
    const fitted=fit(raw,target),check=encode(fitted,rows,false);
    score('After fitting',compare(check),target.length);
    steps.push(['Fitted',fitted,'Each patch is shifted into the brightness band of its source character. One dark and one light patch anchor the contrast range. This deliberately uses the answer.'],
      ['Retest',drawGrid(check,rows,false),'The fitted image goes back through the camera calculation. Even a perfect score leaves many possible faces.']);
    $('#caveat').textContent='Fitting uses the original grid to adjust brightness. The second score tests the fit, not the likeness.';
  }
  for(const [selector,c] of [['#photo',raw],['#before',decoded]]){
    const view=$(selector);
    view.width=c.width;view.height=c.height;
    view.getContext('2d').drawImage(c,0,0);
  }
  $('#number').textContent='0'+(i+1)+' / 08   ·   80 × '+rows+'   ·   '+new Date(unix*1000).toISOString().slice(0,10);
  $('#title').textContent=title;
  renderDrawing({text:target,rows,edge,title,id});
  $('#original').textContent=who+' · Original text ↓';
  $('#original').href='data:text/plain;charset=utf-8,'+encodeURIComponent(art);
  $('#original').download=id+'.txt';
  $('#note').textContent=[
    'The lamp behind the head puts much of the face in a single dark band. The model had little to go on inside that shadow.',
    'The diagonal pose and the rows of seats give the scene its shape. The cap and scarf are guesses.',
    'The first reconstruction missed the white rabbit. This time the prompt explicitly included it.',
    'A diagonal beam cuts across the bright background. The camera angle leaves the face in shadow.',
    'The saved grid has 40 rows. The last ten are blank. We now show and score the first 30, excluding 800 easy matches. The original download retains all 40 rows.',
    'The old camera recorded 30 rows. We cropped the generated square back to its wider 4:3 frame.',
    'This close-up fills almost the whole 4:3 frame. The hood is one interpretation of the dark area around the face.',
    'This early submission survives in the archive. We padded short lines with spaces for comparison and used the 41 surviving rows.'
  ][i];
  $('#prev').href='#'+marsitaFrames[(i+7)%8].id;
  $('#next').href='#'+marsitaFrames[(i+1)%8].id;
  for(const [j,a] of Array.from($('nav').children).entries()){
    if(i===j)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  showSteps(steps,art,id);
  if(section) section.scrollIntoView();
  else if(found>=0) $('#portraits').scrollIntoView();
}

async function start(){
  const manifest=await (await fetch('../gallery/manifest.json')).json();
  const images=await Promise.all([0,1].map(async j=>{
    const img=new Image();img.src='frames'+j+'.png';await img.decode();return img;
  }));
  sheets.push(...images);
  marsitaFrames.forEach(({title,id,seed},i)=>{
    entries.push(manifest.find(x=>x.seed===seed));
    const a=document.createElement('a');
    a.href='#'+id;a.title=title;a.setAttribute('aria-label',title);
    a.append(tile(i));$('nav').append(a);
  });
  $('article').hidden=false;
  render();
  $('#loading').hidden=true;
  window.addEventListener('hashchange',render);
}
start().catch(err=>{
  console.error(err);
  $('#loading').textContent='Could not load the portraits. Reload to try again.';
});
