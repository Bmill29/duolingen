let tab=0,timer,cleanup,context;
const state={name:"Learner",days:[],mistakes:[],level:0,points:{},friends:{},custom:[],gear:"",sound:true,haptic:true,dark:matchMedia("(prefers-color-scheme:dark)").matches};
try{Object.assign(state,JSON.parse(localStorage.duolingenProfile||"{}"))}catch{}
const day=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};
const week=()=>Math.floor((day()+3)/7);
function streak(){
  let d=day(),n=0;
  if(!state.days.includes(d))d--;
  while(state.days.includes(d--))n++;
  return n;
}
function persist(){
  try{localStorage.duolingenProfile=JSON.stringify(state)}catch{}
  rollNumber($("streak"),streak(),"🔥 ");
  document.documentElement.classList.toggle("night",state.dark);
  $("shell").classList.toggle("dark",state.dark);
  $("gear").textContent=state.gear;
}
document.querySelector(".pal").insertAdjacentHTML("beforeend",'<span id="gear"></span>');
persist();
function tone(freq,length=.12){
  if(!state.sound || !window.AudioContext)return;
  context??=new AudioContext();
  context.resume();
  const osc=context.createOscillator(),gain=context.createGain();
  osc.frequency.value=freq;
  gain.gain.setValueAtTime(.07,context.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+length);
  osc.connect(gain).connect(context.destination);osc.start();osc.stop(context.currentTime+length);
}
function record(id,ok){
  if(!state.days.includes(day()))state.days.push(day());
  if(id!=null){
    state.mistakes=state.mistakes.filter(i=>i!==id);
    if(!ok)state.mistakes.push(id);
  }
  if(ok){
    xp+=10;state.points[week()]=(state.points[week()]||0)+10;
    celebrate();tone(740);
  }else tone(190);
  if(state.haptic)navigator.vibrate?.(ok?18:[22,40,22]);
  persist();save();
}
const icons=["M3 10L12 3l9 7v11h-6v-7H9v7H3Z","M7 5h10a4 4 0 0 1 0 8H7a4 4 0 0 0 0 8h11M4 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0","M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-3 5-5 3 3-5Z","M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 21a7 7 0 0 1 14 0M16 5q6 3 0 7m1 3q5 1 5 6","M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 8 0 0 1 16 0Z"];
document.querySelectorAll("footer button").forEach((b,i)=>{
 b.insertAdjacentHTML("afterbegin",'<svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>');
 b.onclick=()=>go(i);
});
$("profile").onclick=()=>go(4);
function go(i){
 clearInterval(timer);cleanup?.();cleanup=null;
 window.speechSynthesis?.cancel();
 tab=i;
 document.querySelector("nav").hidden=i!==0;
 document.querySelectorAll("footer button").forEach((b,j)=>b.setAttribute("aria-pressed",i===j));
 [()=>openMode(mode),path,explore,()=>friends(),profile][i]();
 window.scrollTo(0,0);
}
function menu(items){
 const list=document.createElement("div");list.className="menu";
 for(const [symbol,title,desc,action] of items){
   const b=document.createElement("button");b.className="item";b.disabled=!action;
   b.innerHTML="<i></i><div><div></div><span></span></div>";
   b.firstChild.textContent=symbol;b.lastChild.firstChild.textContent=title;b.querySelector("span").textContent=desc;
   b.onclick=action||null;list.append(b);
 }
 view.append(list);
}
const lessons=[["First greetings",0,7,"Some whole phrases become one word."],["Short words",7,16,"Keep special spellings like mi and ya."],["Nouns",16,26,"Swap outer sounds and add en."],["Longer words",26,42,"Swap the outside syllables. Keep the middle."],["Actions",42,60,"Verbs end in y or ly. Add in for -ing."],["Counting",60,74,"Read two digits one at a time."],["Sentences",74,88,"Keep the words in English order."]];
function path(){
 draw("Your path",Math.min(7,state.level)+" of 7 lessons complete","<p>Get four out of five to unlock the next lesson.</p><br>");
 menu(lessons.map(([name,a,b,hint],i)=>[i<state.level?"✓":i+1,name,i>state.level?"Locked":hint,i<=state.level&&(()=>drill(name,shuffle(ids.slice(a,b)).slice(0,5),i))]));
}
function explore(){
 draw("Explore","Choose a workout","");
 menu([
 ["♫","Listening","Match sound to meaning",()=>drill("Listening",shuffle(ids).slice(0,6))],
 ["Aa","Sentence builder","Put the words in order",()=>builder()],
 ["↺","Mistakes",state.mistakes.length+" to review",state.mistakes.length&&(()=>drill("Mistakes",[...state.mistakes]))],
 ["60","Speed round","Beat the clock",()=>drill("Speed round",shuffle(ids))],
 ["☀","Stories","Tap a line to translate",()=>reader(false)],
 ["♪","Doniten","Play and learn the chorus",()=>reader(true)],
 ["…","Conversation","Chat with Xofen",()=>chat(0)],
 ["+","Creator dictionary","Your words and exceptions",creator],
 ["⚗","Language lab","Try new endings",lab],
 ["⇄","Reverse translator","Ganglanden to English",reverseTool]
 ]);
}
function drill(name,pool,lesson){
 let i=0,score=0,finished=false;
 const speed=name==="Speed round",audio=name==="Listening",deadline=Date.now()+60000;
 function finish(){
   if(finished)return;
   finished=true;clearInterval(timer);
   if(lesson!==undefined&&score>=4){state.level=Math.max(state.level,lesson+1);persist()}
   draw(name,"Session complete","<h2>"+score+" correct</h2><p>"+(lesson!==undefined?(score>=4?"Lesson passed!":"Get four correct to pass."):"You earned "+score*10+" XP.")+"</p><button class=primary id=back>Done</button>");
   $("back").onclick=()=>go(tab);
 }
 function ask(){
   if(!view.isConnected||finished)return;
   if(!speed&&i===pool.length)return finish();
   const id=pool[i%pool.length],word=deck[id];
   const choices=shuffle([id,...shuffle(ids.filter(n=>n!==id)).slice(0,3)]);
   draw(name,speed?"60 seconds":(i+1)+" of "+pool.length,'<p id=clock></p><h2 id=prompt></h2><div class=choices></div><p id=feedback role=status></p><button class=primary id=advance disabled>Continue</button>');
   if(audio){
     $("prompt").innerHTML='<button class=outline id=hear>▶ Listen</button>';
     $("hear").onclick=()=>speak(word[1],$("prompt"));$("hear").click();
   }else $("prompt").textContent=word[1];
   for(const n of choices){
     const b=document.createElement("button");b.textContent=deck[n][0];
     view.querySelector(".choices").append(b);
     b.onclick=()=>{
       if(speed&&Date.now()>=deadline)return finish();
       const right=n===id;
       record(id,right);if(right)score++;
       view.querySelectorAll(".choices button").forEach((el,k)=>{el.disabled=true;if(choices[k]===id)el.className="correct"});
       if(!right)b.className="wrong";
       $("feedback").textContent=word[1]+" → "+word[0];
       $("advance").disabled=false;
       if(speed){const current=view.firstChild;setTimeout(()=>{if(current.isConnected)$("advance").click()},450)}
     };
   }
   $("advance").onclick=()=>{i++;ask()};
 }
 ask();
 if(speed)timer=setInterval(()=>{
   const left=Math.ceil((deadline-Date.now())/1000);
   if(left<=0)return finish();
   $("clock").textContent=left+"s · "+score+" correct";
 },150);
}
function speak(text,fallback){
 const fail=()=>{if(fallback?.isConnected)fallback.textContent=text};
 if(!window.speechSynthesis)return fail();
 speechSynthesis.cancel();
 const voice=new SpeechSynthesisUtterance(text);voice.rate=.8;voice.lang="en-US";
 voice.onerror=e=>{if(!["interrupted","canceled"].includes(e.error))fail()};
 speechSynthesis.speak(voice);
}
function builder(){
 const id=shuffle(ids.slice(74).filter(i=>deck[i][1].includes(" ")))[0];
 const [en,g]=deck[id];
 draw("Build a sentence","Tap words to move them","<h2>"+en+"</h2><div class=tiles id=answer></div><hr><div class=tiles id=bank></div><p id=feedback></p><button class=primary id=check>Check</button>");
 shuffle(g.split(" ")).forEach(w=>{
   const b=document.createElement("button");b.textContent=w;
   b.onclick=()=>($(b.parentElement.id==="bank"?"answer":"bank")).append(b);
   $("bank").append(b);
 });
 $("check").onclick=()=>{
   if($("bank").children.length){$("feedback").textContent="Use every word.";return}
   const ok=[...$("answer").children].map(b=>b.textContent).join(" ")===g;
   record(id,ok);$("feedback").textContent=ok?"Correct! +10 XP":g;
   $("check").textContent="Next sentence";$("check").onclick=builder;
 };
}
function profile(){
 const ranks=["Beginner","Explorer","Speaker","Fluent"];
 const rank=ranks[Math.min(3,Math.floor(xp/250))];
 draw("Profile",rank+" · "+xp+" XP",'<label>Nickname<input id=nickname maxlength=18></label><h3>Xofen’s wardrobe</h3><div class=tiles id=closet></div><h3>Achievements</h3><div id=badges></div><h3>Settings</h3>');
 $("nickname").value=state.name;
 $("nickname").onchange=()=>{state.name=$("nickname").value.trim()||"Learner";persist()};
 ["None","🧢","👑","🎓","🎩"].forEach((hat,i)=>{
   const b=document.createElement("button");b.textContent=hat+(xp<i*50?" "+i*50+" XP":"");b.disabled=xp<i*50;
   b.onclick=()=>{state.gear=i?hat:"";persist();bounce(document.querySelector(".pal img"))};$("closet").append(b);
 });
 for(const [label,ok] of [["First 10 XP",xp>=10],["Three-day streak",streak()>=3],["Path complete",state.level>=7],["500 XP",xp>=500]]){
   $("badges").insertAdjacentHTML("beforeend",'<div class=line>'+label+"<span>"+(ok?"✓ Earned":"Locked")+"</span></div>");
 }
 menu([["dark","Dark mode"],["sound","Sound effects"],["haptic","Haptics"]].map(([key,title])=>[state[key]?"✓":"–",title,state[key]?"On":"Off",event=>switchSetting(key,event.currentTarget)]));
}
go(0);


