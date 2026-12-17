function friends(){
 draw("Friends","Weekly XP · resets Monday",'<p>Play five questions live. Friends see your nickname and weekly XP when you connect.</p><button class=primary id=host>Create invite</button><input class=wide id=code placeholder="Paste invite link or code"><button class="outline wide" id=join>Join battle</button><p id=status role=status></p><h3>Weekly leaderboard</h3><div id=board></div>');
 const scores=[["You",state.points[week()]||0],...Object.values(state.friends).filter(f=>f.week===week()).map(f=>[f.name,f.score])];
 scores.sort((a,b)=>b[1]-a[1]).forEach(([name,score],i)=>{
   const row=document.createElement("div");row.className="line";row.textContent=(i+1)+". "+name;
   const points=document.createElement("span");points.textContent=score+" XP";row.append(points);$("board").append(row);
 });
 $("host").onclick=()=>connect("");
 $("join").onclick=()=>{
   const code=$("code").value.trim().split("#battle=").pop();
   if(!/^[a-f0-9-]{36}$/.test(code)){$("status").textContent="Check the invite code.";return}
   connect(code);
 };
 if(location.hash.startsWith("#battle="))$("code").value=location.hash.slice(8);
}
function connect(code){
 const host=!code;
 draw("Battle","First to finish breaks a tie",'<p id=status>Connecting…</p><div id=invite></div><button id=exit class="outline wide">Leave</button>');
 $("exit").onclick=()=>go(3);
 if(!navigator.onLine||!window.Peer){$("status").textContent="Go online to play a friend.";return}
 const peer=new Peer();
 let conn,closed=false,pool,index=0,score=0,other=0,otherIndex=0,friend,first;
 const timeout=setTimeout(()=>fail("Connection timed out. Try a new invite."),20000);
 function dispose(){closed=true;clearTimeout(timeout);peer.destroy()}
 cleanup=dispose;
 function fail(text){
   if(closed)return;
   dispose();draw("Battle","Connection ended","<p>"+text+"</p><button class=primary id=retry>Back to friends</button>");
   $("retry").onclick=()=>go(3);
 }
 function send(type,data={}){if(conn?.open)conn.send({type,...data})}
 function info(){return {name:state.name,score:state.points[week()]||0}}
 function remember(data){
   if(typeof data.name!=="string"||!Number.isSafeInteger(data.score)||data.score<0)return;
   friend=data.name.slice(0,18);
   state.friends["player:"+friend]={name:friend,week:week(),score:data.score};persist();
 }
 function show(){
   if(index===5&&otherIndex===5){
     draw("Battle complete","You "+score+" · Friend "+other,"<h2>"+(score===other?(first?"You won the tie!":"Friend won the tie"):score>other?"You win!":"Friend wins!")+"</h2><button class=primary id=done>Leaderboard</button>");
     $("done").onclick=()=>go(3);return;
   }
   draw("Live battle","You "+score+" · Friend "+other,'<p id=opponent></p><h2>'+(index===5?"Waiting for your friend…":deck[pool[index]][0])+'</h2><div class=choices></div><button class="outline wide" id=leave>Leave battle</button>');
   $("opponent").textContent=friend+" · "+otherIndex+"/5 answered";
   $("leave").onclick=()=>go(3);
   if(index===5)return;
   const id=pool[index];
   for(const n of shuffle([id,...shuffle(ids.filter(i=>i!==id)).slice(0,3)])){
     const b=document.createElement("button");b.textContent=deck[n][1];view.querySelector(".choices").append(b);
     b.onclick=()=>{record(id,n===id);if(n===id)score++;index++;send("answer",{index,score,id:n,profile:info()});if(index===5&&host)first=otherIndex<5;show()};
   }
 }
 function attach(c){
   if(conn){c.close();return}
   conn=c;
   c.on("open",()=>{clearTimeout(timeout);send("hello",info())});
   c.on("data",data=>{
     if(closed||!data)return;
     if(data.type==="hello"&&!pool){
       remember(data);
       if(host){pool=shuffle(ids).slice(0,5);send("start",{pool});show()}
     }else if(!host&&!pool&&data.type==="start"&&Array.isArray(data.pool)&&data.pool.length===5&&data.pool.every(i=>ids.includes(i))){
       pool=data.pool;show();
     }else if(pool&&data.type==="answer"&&data.index===otherIndex+1&&otherIndex<5){
       if(data.id===pool[otherIndex])other++;
       otherIndex++;remember(data.profile);
       if(host&&otherIndex===5){first=index===5;send("order",{first:!first})}
       if(index===5){if(host||otherIndex<5||first!==undefined)show()}
       else{$("sub").textContent="You "+score+" · Friend "+other;$("opponent").textContent=friend+" · "+otherIndex+"/5 answered"}
     }else if(!host&&data.type==="order"){first=data.first;if(index===5)show()}
   });
   c.on("close",()=>{if(index!==5||otherIndex!==5)fail("Your friend disconnected.")});
   c.on("error",()=>fail("Try another connection."));
 }
 peer.on("connection",attach);
 peer.on("error",()=>fail("Room unavailable. Check the invite and your network."));
 peer.on("open",id=>{
   if(!host)return attach(peer.connect(code,{reliable:true}));
   clearTimeout(timeout);
   $("status").textContent="Send this link to a friend and keep this tab open.";
   $("invite").innerHTML='<input id=link readonly><button class="primary" id=copy>Copy invite</button>';
   $("link").value=location.origin+location.pathname+"#battle="+id;
   $("copy").onclick=async()=>{try{await navigator.clipboard.writeText($("link").value);$("copy").textContent="Copied!"}catch{$("link").select()}};
 });
}
if(location.hash.startsWith("#battle="))go(3);
fetch("words.json").then(r=>r.json()).then(data=>dictionary=new Map(Object.entries(data))).catch(()=>{});
if("serviceWorker" in navigator && location.protocol==="https:")navigator.serviceWorker.register("sw.js");
