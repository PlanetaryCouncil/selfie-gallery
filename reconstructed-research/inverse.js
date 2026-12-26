// encoder.js is from PlanetaryCouncil/selfie-gallery index.html at 9ddd6a7548e972e224b02c32284ede75a41d0434
const targetText=sources[3].art;
const cells=s=>s.replaceAll('\n','');
const bands=[...cells(targetText)].map(g=>' ░▒▓█'.indexOf(g));
const $=s=>document.querySelector(s);
function canvas(size){
 const c=document.createElement('canvas'); c.height=c.width=size;return c;
}
function camera(c){
 const input=canvas(c.width),ctx=input.getContext('2d');
 ctx.setTransform(-1,0,0,1,c.width,0);
 ctx.drawImage(c,0,0);
 return input;
}
function encode(input){
 return FILTERS[0].run(sample(input,input.width,input.height));
}
function showGrid(id,text){
 const c=$(id); c.width=c.height=320;
 const ctx=c.getContext('2d');
 [...cells(text)].forEach((g,i)=>{
  const v=' ░▒▓█'.indexOf(g)*63;
  ctx.fillStyle='rgb('+[v,v,v]+')';
  ctx.fillRect(i%80*4,Math.floor(i/80)*8,4,8);
 });
}
function score(text){
 let total=0,head=0;
 [...cells(text)].forEach((g,i)=>{
  if(' ░▒▓█'.indexOf(g)!==bands[i])return;
  total++;
  if(i%80>=26 && i%80<=52 && i<80*21)head++;
 });
 return {total,head};
}
function fit(raw){
 const c=canvas(640),ctx=c.getContext('2d');
 ctx.drawImage(raw,0,0,640,640);
 const frame=ctx.getImageData(0,0,640,640),p=frame.data;
 const black=bands.indexOf(0),white=bands.indexOf(4);
 bands.forEach((b,i)=>{
  const start=(Math.floor(i/80)*16*640+i%80*8)*4;
  const indices=[];
  let sum=0;
  for(let y=0;y<16;y++)for(let x=0;x<8;x++){
   const j=start+(y*640+x)*4;
   indices.push(j);sum+=p[j];
  }
  const offset=51*b+25-sum/128;
  for(const j of indices){
   const v=Math.max(51*b+2,Math.min(51*b+48,p[j]+offset));
   p[j]=p[j+1]=p[j+2]=i===black?0:i===white?255:v;
  }
 });
 ctx.putImageData(frame,0,0);
 return c;
}
async function load(url){
 const img=new Image();img.src=url;await img.decode();return img;
}
Promise.all([load('candidates.png'),load('portrait.png')]).then(([sheet,old])=>{
 showGrid('#target',targetText);
 for(let i=0;i<5;i++){
  const name='ABCD'[i]||'Earlier portrait';
  const size=i===4?old.width:sheet.width/2;
  const c=canvas(size);
  c.getContext('2d').drawImage(i===4?old:sheet,i%2*size,i===4?0:Math.floor(i/2)*size,size,size,0,0,size,size);
  const prediction=encode(camera(c)),s=score(prediction);
  const row=$('tbody').insertRow();
  for(const value of [name,s.head+' / 567',s.total+' / 3,200'])row.insertCell().textContent=value;
  if(i===4)continue;
  const btn=document.createElement('button');btn.append(c,name);$('nav').append(btn);
  btn.onclick=()=>{
   for(const el of $('nav').children)el.setAttribute('aria-pressed',el===btn);
   const fitted=fit(c),input=camera(fitted),out=encode(input);
   showGrid('#prediction',prediction);showGrid('#check',out);
   fitted.id='fitted';$('#fitted').replaceWith(fitted);
   $('#result').textContent=name+' · '+score(out).total.toLocaleString('en-US')+' / 3,200 characters match after fitting.';
   $('#download').href=input.toDataURL();
  };
 }
 $('nav button').click();
});
