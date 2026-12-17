const chorus=[["Doniten, doniten","Good night, good night"],["Iveloyen","I love you"],["Enthe noomen isy dancelyin","The moon is dancing"],["Enwe arely dancelyin entoo","We are dancing too"],["Doniten, doniten","Good night, good night"],["Eon remoen nosen","One more song"],["Enthe nusen isy ya enup","The sun is already up"],["Enwe nisy longaen","We sing along"]];
const stories=[
 [["Domorgen, mi nesdefren","Good morning, my friend"],["Suwaten?","What's up?"],["I veloy cotaens.","I love tacos."],["Wot cotaens?","Two tacos?"],["Kayoten!","Thank you!"]],
 [["Rouyen odiraen isy yaplyin.","Your radio is playing."],["Mi itevorfaen nosen!","My favorite song!"],["Enwe nisy longaen.","We sing along."],["Doniten!","Good night!"]]
];
function reader(song,index=0){
 clearInterval(timer);
 const lines=song?chorus:stories[index];
 draw(song?"Doniten":["Taco stop","Radio night"][index],"Tap a line for English",'<button id=play class=outline>'+(song?"▶ Play melody":"Next story →")+'</button>');
 lines.forEach(([g,en],i)=>{
   const b=document.createElement("button");b.className="bubble"+(i%2?" mine":"");
   b.innerHTML=g+"<em hidden>"+en+"</em>";b.onclick=()=>{b.lastChild.hidden=!b.lastChild.hidden};view.append(b);
 });
 $("play").onclick=()=>{
   if(!song)return reader(false,1-index);
   if(!state.sound){$("play").textContent="Enable sound in Profile";return}
   clearInterval(timer);
   let step=0;
   const notes=[392,494,587,494,440,392,330,294,330,392,494,523,494,440,392,330,392,494,587,659,587,523,494,392,330,392,440,494,440,392,330,294];
   const tick=()=>{
     view.querySelectorAll(".bubble").forEach((b,i)=>b.style.outline=i===Math.floor(step/4)?"3px solid #ee9441":"");
     if(step===notes.length){clearInterval(timer);return}
     tone(notes[step++],.5);
   };
   tick();timer=setInterval(tick,555);
 };
}
function chat(i){
 const turns=[["Domorgen!","Say good morning","Domorgen"],["Suwaten?","Tell Xofen you love tacos","I veloy cotaens"],["Wot cotaens!","Thank Xofen","Kayoten"],["Doniten!","Say good night","Doniten"]];
 if(i===turns.length){draw("Conversation","Chat complete","<h2>Kayoten!</h2><button id=again class=primary>Chat again</button>");$("again").onclick=()=>chat(0);return}
 const [message,hint,right]=turns[i];
 draw("Conversation","Xofen · "+(i+1)+" / 4",'<div id=thread></div><p>'+hint+'</p><div class=tiles id=replies></div><p id=feedback></p>');
 turns.slice(0,i+1).forEach(([m,,reply],j)=>$("thread").insertAdjacentHTML("beforeend",'<div class=bubble>'+m+'</div>'+(j<i?'<div class="bubble mine">'+reply+'</div>':"")));
 shuffle(turns).forEach(([,,answer])=>{
   const b=document.createElement("button");b.textContent=answer;$("replies").append(b);
   b.onclick=()=>{if(answer===right){record(null,true);chat(i+1)}else{b.disabled=true;$("feedback").textContent="Try another reply."}};
 });
}
function creator(){
 draw("Dictionary","Saved on this device",'<form id=add><input required maxlength=80 placeholder=English id=en><input required maxlength=80 placeholder=Ganglanden id=gl><button class=primary>Save exception</button></form><h3>Your entries</h3><div id=entries></div>');
 $("add").onsubmit=e=>{
   e.preventDefault();const a=$("en").value.trim(),b=$("gl").value.trim();if(!a||!b)return;
   state.custom=[[a,b],...state.custom.filter(r=>r[0].toLowerCase()!==a.toLowerCase())];persist();creator();
 };
 state.custom.forEach(([a,b],i)=>{
   const row=document.createElement("div");row.className="line";row.textContent=a+" → "+b;
   const remove=document.createElement("button");remove.textContent="Remove";remove.onclick=()=>{state.custom.splice(i,1);persist();creator()};
   row.append(remove);$("entries").append(row);
 });
}
function lab(){
 draw("Language lab","Preview endings on this device",'<label>English<input id=sample value="I love eating tacos"></label><div class=controls><label>Noun<input maxlength=8 id=noun value=en></label><label>Verb<input maxlength=8 id=verb placeholder="y / ly"></label><label>-ing<input maxlength=8 id=ing value=in></label></div><h2 id=preview></h2><p id=details></p>');
 function update(){
   const source=$("sample").value;
   const special=state.custom.find(r=>r[0].toLowerCase()===source.trim().toLowerCase());
   const {words}=convertToGanglanden(source);
   let n=0;
   $("preview").textContent=special?.[1]??source.replace(tokenPattern,s=>{
     const w=words[n++],override=state.custom.find(r=>r[0].toLowerCase()===s.toLowerCase());
     if(override)return override[1];
     const root=w.output.slice(0,w.output.length-(w.ending||"").length);
     if(w.suffix)return root.slice(0,-w.suffix.length)+($("verb").value||w.suffix)+(w.ending==="in"?$("ing").value:w.ending);
     return w.addEn?root.slice(0,-2)+$("noun").value+(w.ending||""):w.output;
   });
   $("details").textContent=special?"Your saved exception":words.map(w=>w.source+" · "+w.rule).join(" / ");
 }
 view.querySelectorAll("input").forEach(el=>el.oninput=update);update();
}
function reverseTool(){
 draw("Translate","Ganglanden → English",'<input id=phrase placeholder="Enter Ganglanden" value="Mi nesdefrens"><h2 id=translation></h2><p>Brackets mark unknown words.</p>');
 const map=new Map([...deck,...chorus.map(([g,e])=>[e,g]),...state.custom.slice().reverse()].map(([e,g])=>[g.toLowerCase(),e]));
 const keys=[...map.keys()].sort((a,b)=>b.length-a.length);
 const re=new RegExp("\\b(?:"+keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")\\b|[a-z]+","gi");
 $("phrase").oninput=()=>{$("translation").textContent=$("phrase").value.replace(re,s=>map.get(s.toLowerCase())??"["+s+"]")};
 $("phrase").oninput();
}
