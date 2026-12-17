const $ = id => document.getElementById(id);
const view = $("view");
const modes = ["Daily","Unlimited","Flashcards","Word search"];
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let mode=0, xp=0, daily, puzzle, lookup=false;
try {
  xp=Number(localStorage.duolingenXP)||0;
  daily=JSON.parse(localStorage.duolingenDay||"null");
} catch {}
function save(){
  $("xp").textContent="★ "+xp+" XP";
  try {
    localStorage.duolingenXP=xp;
    localStorage.duolingenDay=JSON.stringify(daily);
  } catch {}
}
function shuffle(list,random=Math.random){
  const result=list.slice();
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
function round(ids){return {ids,index:0,score:0,selection:null}}
function checkDay(){
  const date=new Date().toDateString();
  if(daily?.date===date)return false;
  let seed=Date.parse(date)/1000;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  daily={...round(shuffle(deck.map((_,i)=>i),random).slice(0,5)),date};
  save();
  return true;
}
const ids=deck.map((_,i)=>i);
const endless=round(shuffle(ids));
const cards=shuffle(ids);
let cardIndex=0,reverse=false;
function draw(title,sub,html){
  $("title").textContent=title;
  $("sub").textContent=sub;
  view.innerHTML=html;
  if(!motion.matches)view.animate([{opacity:0,transform:"translateY(10px)"},{opacity:1,transform:"none"}],{duration:270,easing:"ease-out"});
}
function celebrate(){
  if(motion.matches)return;
  bounce(document.querySelector(".pal img"));
  $("xp").animate([{transform:"scale(1)"},{transform:"scale(1.22) rotate(5deg)"},{transform:"scale(1)"}],390);
  for(let i=0;i<20;i++){
    const dot=document.createElement("i");
    dot.style.cssText="position:fixed;pointer-events:none;top:43%;left:50%;width:7px;height:11px;border-radius:3px;background:"+["#ff7951","#ffab4a","#42d6a4"][i%3];
    document.body.append(dot);
    const x=Math.random()*360-180;
    dot.animate([{transform:"scale(0)"},{transform:"translate("+x+"px,-"+(50+Math.random()*140)+"px) rotate(170deg)",offset:.38},{transform:"translate("+x*1.3+"px,180px) rotate(510deg)",opacity:0}],{duration:900+Math.random()*300}).onfinish=()=>dot.remove();
  }
}
function quiz(){
  checkDay();
  const q=mode===0?daily:endless;
  if(!mode && q.index===5){
    draw("Daily complete","New questions tomorrow","<p>Today's score</p><h2>"+q.score+" / 5 correct</h2><p>You earned "+q.score*10+" XP today in Daily.</p><button class=primary id=more>Keep practicing →</button>");
    $("more").onclick=()=>openMode(1);
    return;
  }
  const id=q.ids[q.index%q.ids.length], word=deck[id], side=q.index%2;
  if(!q.options){
    const others=shuffle(ids.filter(i=>i!==id));
    others.sort((a,b)=>Number(deck[b][2]===word[2])-Number(deck[a][2]===word[2]));
    q.options=shuffle([id,...others.slice(0,3)]);
  }
  const count=mode?"Question "+(q.index+1):(q.index+1)+" / 5";
  draw(mode?"Unlimited":"Daily practice",mode?"Go at your own pace":"5 questions · 10 XP each",
    '<div class=row><small>'+word[2]+'</small>'+(mode?'<small>'+q.score+' correct</small>':'<progress aria-label="Daily progress" max="5" value="'+q.index+'"></progress>')+'<small>'+count+'</small></div><p>Choose the '+(side?"English":"Ganglanden")+' translation</p><h2>'+word[side]+'</h2><div class=choices>'+q.options.map((n,i)=>'<button><b>'+String.fromCharCode(65+i)+'</b>'+deck[n][1-side]+'</button>').join("")+'</div><p id=feedback role=status></p><button class=primary id=next disabled>Choose an answer</button>');
  const buttons=[...view.querySelectorAll(".choices button")];
  function feedback(){
    const right=q.selection===id;
    buttons.forEach((button,i)=>{
      button.disabled=true;
      const n=q.options[i];
      if(n===id)button.className="correct";
      else if(n===q.selection)button.className="wrong";
    });
    $("feedback").textContent=right?"Correct! +10 XP":"Answer · "+word[1-side];
    $("next").disabled=false;
    $("next").textContent=!mode && q.index===4?"See results":"Continue →";
    const progress=view.querySelector("progress");
    if(progress)progress.value=q.index+1;
  }
  if(q.selection!==null)feedback();
  buttons.forEach((button,i)=>button.onclick=()=>{
    if(!mode && checkDay())return quiz();
    if(q.selection!==null)return;
    q.selection=q.options[i];
    if(q.selection===id)q.score++;
    record(id,q.selection===id);
    feedback();save();
  });
  $("next").onclick=()=>{
    q.index++;q.selection=null;q.options=null;
    if(mode && q.index%deck.length===0)q.ids=shuffle(ids);
    save();quiz();
  };
}
function flash(){
  draw("Flashcards","Tap the card to flip",'<div class=row><small>'+deck[cards[cardIndex]][2]+'</small><small>'+(cardIndex+1)+' / '+cards.length+'</small></div><button class=card id=card></button><div class=controls><button class=outline id=prev>← Previous</button><button class=primary id=next>Next →</button></div>');
  function face(){
    $("card").innerHTML="<small>"+(reverse?"Ganglanden":"English")+"</small>"+deck[cards[cardIndex]][Number(reverse)];
  }
  face();
  $("card").onclick=async()=>{
    const card=$("card");
    card.disabled=true;
    if(!motion.matches)await card.animate([{transform:"perspective(800px) rotateY(0)"},{transform:"perspective(800px) rotateY(90deg)"}],145).finished;
    if(!card.isConnected)return;
    reverse=!reverse;face();card.disabled=false;
    if(!motion.matches)card.animate([{transform:"perspective(800px) rotateY(-90deg)"},{transform:"none"}],180);
  };
  function move(step){cardIndex=(cardIndex+step+cards.length)%cards.length;reverse=false;flash()}
  $("next").onclick=()=>move(1);
  $("prev").onclick=()=>move(-1);
}
function newPuzzle(){
  const words=shuffle(deck.filter(([en,g])=>/^[a-z]{3,7}$/.test(g))).slice(0,4);
  const cells=Array.from({length:64},()=>"abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random()*26)]);
  const rows=shuffle([0,1,2,3,4,5,6,7]);
  const vertical=Math.random()<.5;
  words.forEach(([,g],i)=>{
    const start=Math.floor(Math.random()*(9-g.length));
    [...g].forEach((letter,j)=>cells[vertical?rows[i]+8*(start+j):rows[i]*8+start+j]=letter);
  });
  return {words,cells,found:new Set(),marked:new Set()};
}
function search(){
  puzzle??=newPuzzle();
  draw("Word search",lookup?"English ↔ Ganglanden":"Find four Ganglanden words",'<div class=row><small>'+(lookup?"Dictionary":"Puzzle")+'</small><button class=outline id=toggle>'+(lookup?"Play puzzle":"Look up words")+'</button></div><div id=content></div>');
  $("toggle").onclick=()=>{lookup=!lookup;search()};
  if(lookup){
    $("content").innerHTML='<input id=query type=search placeholder="Search either language" aria-label="Search either language"><div id=list></div>';
    $("query").oninput=()=>{
      const query=$("query").value.toLowerCase().trim();
      $("list").innerHTML=deck.filter(([a,b])=>[a,b].some(s=>s.toLowerCase().includes(query))).map(([a,b])=>'<div class=line><span>'+a+'</span><span>'+b+'</span></div>').join("")||"<p>Try another word.</p>";
    };
    $("query").oninput();return;
  }
  const {words,cells,found,marked}=puzzle;
  $("content").innerHTML='<p id=hint role=status>Tap the first and last letter in a row or column.</p><div class=grid>'+cells.map(c=>'<button>'+c.toUpperCase()+'</button>').join("")+'</div><div id=targets></div><button class=primary id=fresh>New puzzle</button>';
  $("fresh").onclick=()=>{puzzle=newPuzzle();search()};
  const buttons=[...view.querySelectorAll(".grid button")];
  function update(){
    buttons.forEach((b,i)=>b.className=marked.has(i)?"found":"");
    $("targets").innerHTML=words.map(([en,g])=>'<div class=line><span>'+en+'</span><span>'+(found.has(g)?"✓ ":"")+g+'</span></div>').join("");
    if(found.size===4)$("hint").textContent="You found all four!";
  }
  update();
  let start=null;
  buttons.forEach((button,i)=>button.onclick=()=>{
    if(found.size===4)return;
    if(start===null){start=i;button.classList.add("selected");return}
    const indices=[];
    const step=start%8===i%8?8:1;
    if(step===8 || Math.floor(start/8)===Math.floor(i/8)){
      for(let j=Math.min(start,i);j<=Math.max(start,i);j+=step)indices.push(j);
    }
    const guess=indices.map(j=>cells[j]).join("");
    if(words.some(w=>w[1]===guess)){
      found.add(guess);indices.forEach(j=>marked.add(j));
      $("hint").textContent="Found "+guess+"!";
      if(found.size===4)record(null,true);
    }else $("hint").textContent="Try another row or column.";
    start=null;update();
  });
}
function openMode(index){
  mode=index;
  document.querySelector("nav").style.setProperty("--page",index);
  document.querySelectorAll("nav button").forEach((b,i)=>b.setAttribute("aria-pressed",i===mode));
  [quiz,quiz,flash,search][mode]();
}
modes.forEach((label,i)=>{
  const button=document.createElement("button");
  button.textContent=label;button.onclick=()=>openMode(i);
  document.querySelector("nav").append(button);
});
document.addEventListener("visibilitychange",()=>{if(!document.hidden && checkDay() && !mode && !tab)quiz()});
checkDay();save();openMode(0);


function bounce(fox){
  if(motion.matches)return;
  fox.animate([
    {transform:"scale(1)"},
    {transform:"scale(1.06,.9)",offset:.2},
    {transform:"translateY(-10%) rotate(9deg)",offset:.52},
    {transform:"scale(1.04,.96)",offset:.85},
    {transform:"none"}
  ],{duration:520,easing:"ease-out"});
}
document.querySelector(".pal").onclick=()=>bounce(document.querySelector(".pal img"));
document.addEventListener("click",event=>{
  const button=event.target.closest("button");
  if(!button || motion.matches || button.matches(".card,.pal,.correct,.wrong"))return;
  button.animate([{scale:".93"},{scale:"1.04",offset:.58},{scale:"1"}],{duration:275,easing:"ease-out"});
});

