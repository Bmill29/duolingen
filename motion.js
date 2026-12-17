function rollNumber(el,value,prefix,suffix=""){
  const previous=el.dataset.value;
  if(previous===String(value))return;
  el.dataset.value=value;
  const text=value.toLocaleString("en-US");
  const label=prefix+text+suffix;
  el.setAttribute("aria-label",label);
  if(previous===undefined || motion.matches){
    el.textContent=label;
    return;
  }
  const old=Number(previous).toLocaleString("en-US").padStart(text.length);
  const row=document.createElement("span");
  row.setAttribute("aria-hidden","true");
  row.append(prefix);
  [...text].forEach((digit,i)=>{
    if(digit==="," || old[i]===digit){row.append(digit);return}
    const slot=document.createElement("span");
    slot.className="slot";
    const reel=document.createElement("span");
    const steps=4+i%4;
    const start=Number(old[i])||0;
    reel.textContent=Array.from({length:steps},(_,j)=>(start+j)%10).concat(digit).join("\n");
    slot.append(reel);
    row.append(slot);
    const animation=reel.animate([{transform:"translateY(0)"},{transform:"translateY(-"+steps*1.3+"em)"}],
      {duration:430+i*45,easing:"cubic-bezier(.2,.75,.25,1)",fill:"forwards"});
    animation.onfinish=()=>{slot.textContent=digit};
  });
  row.append(suffix);
  el.replaceChildren(row);
}
let decodeFrame;
function decodeTitle(title){
  const el=$("title");
  if(el.dataset.title===title)return;
  cancelAnimationFrame(decodeFrame);
  el.dataset.title=title;
  el.textContent=title;
  if(motion.matches)return;
  const glyphs="<>#%&/?+=*";
  const start=performance.now();
  const layer=document.createElement("span");
  layer.className="cipher";
  layer.setAttribute("aria-hidden","true");
  el.append(layer);
  function tick(now){
    const t=(now-start)/410;
    if(t>=1){layer.remove();return}
    const count=Math.floor(t*title.length);
    const hidden=document.createElement("span");
    hidden.textContent=title.slice(0,count);
    hidden.style.visibility="hidden";
    const code=document.createElement("span");
    code.textContent=title.slice(count,count+3).replace(/\S/g,()=>glyphs[Math.floor(Math.random()*glyphs.length)]);
    layer.replaceChildren(hidden,code);
    decodeFrame=requestAnimationFrame(tick);
  }
  tick(start);
}
function switchSetting(key,button){
  function update(){
    state[key]=!state[key];
    persist();
    button.querySelector("i").textContent=state[key]?"✓":"–";
    button.querySelector("span").textContent=state[key]?"On":"Off";
    button.setAttribute("aria-pressed",state[key]);
  }
  if(key!=="dark" || motion.matches || !CSS.supports("mask-composite","intersect"))return update();
  const rect=button.querySelector("i").getBoundingClientRect();
  const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
  const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  const drops=Array.from({length:32},(_,i)=>{
    const angle=i*2.4;
    const distance=i%3===0?1.29:.94;
    return [Math.cos(angle)*distance,Math.sin(angle)*distance,i%3===0?.044:.16];
  });
  document.querySelector(".wipe")?.remove();
  const layer=document.createElement("div");
  layer.className="wipe"+(state.dark?" dark":"");
  layer.inert=true;
  layer.setAttribute("aria-hidden","true");
  const copy=document.createElement("div");
  copy.style.marginTop=-scrollY+"px";
  for(const node of document.querySelectorAll("#shell > header,#shell > main")){
    const clone=node.cloneNode(true);
    clone.querySelectorAll("input").forEach((el,i)=>el.value=node.querySelectorAll("input")[i].value);
    copy.append(clone);
  }
  layer.append(copy);
  document.body.append(layer);
  update();
  const start=performance.now();
  function frame(now){
    const t=Math.min(1,(now-start)/670);
    if(t>=1||!layer.isConnected){layer.remove();return}
    const r=radius*t*t*(3-2*t);
    layer.style.maskImage=[[0,0,1],...drops].map(([dx,dy,size])=>
      "radial-gradient(circle at "+(x+r*dx)+"px "+(y+r*dy)+"px, transparent "+r*size+"px, black "+(r*size+1)+"px)").join(",");
    requestAnimationFrame(frame);
  }
  frame(start);
}

