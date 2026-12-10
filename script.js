(() => {
const $ = id => document.getElementById(id);
const screens = {menu:$("menuScreen"),game:$("gameScreen")};
const TYPES = {
 question:{label:"คำถาม",icon:"❓",cls:"question"},
 shop:{label:"ร้านค้า",icon:"🛍️",cls:"shop"},
 bonus:{label:"โบนัส",icon:"💰",cls:"bonus"},
 penalty:{label:"เหตุการณ์",icon:"⚡",cls:"penalty"},
 event:{label:"พิเศษ",icon:"⭐",cls:"event"},
 normal:{label:"ทางเดิน",icon:"·",cls:"normal"}
};
const TOTAL=80,ROLL_MAX=6;
const BASE=["question","normal","bonus","question","shop","normal","penalty","question","normal","bonus","question","normal","shop","event","question","penalty","normal","bonus","question","shop","normal","question","penalty","normal","question","bonus","normal","question"];
const tiles=Array.from({length:TOTAL},(_,i)=>i===0?"start":i===TOTAL-1?"finish":BASE[(i-1)%BASE.length]);
const items = [
 {id:"shield",name:"โล่ป้องกัน",icon:"🛡️",price:150,desc:"ป้องกันผลเสียจากช่องบทลงโทษ 1 ครั้ง",effect:"shield"},
 {id:"reroll",name:"ลูกเต๋าวิเศษ",icon:"🎲",price:200,desc:"ทอยทันทีและเดินตามแต้มที่สุ่มได้ โดยไม่ต้องรอเทิร์นถัดไป",effect:"reroll"},
 {id:"magnet",name:"แม่เหล็กดูดเงิน",icon:"🧲",price:250,desc:"เลือกคู่แข่ง 1 คน แล้วขโมยเงิน 100 เหรียญ",effect:"steal"},
 {id:"rocket",name:"รองเท้าจรวด",icon:"🚀",price:220,desc:"เพิ่มระยะเดินอีก 3 ช่องในการทอยครั้งถัดไป",effect:"boost"},
 {id:"clover",name:"ใบโคลเวอร์",icon:"🍀",price:180,desc:"ตัดตัวเลือกที่ผิดออก 2 ตัวเลือกในคำถามถัดไป",effect:"clover"},
 {id:"coupon",name:"คูปองส่วนลด",icon:"🏷️",price:120,desc:"ลดราคาไอเทมชิ้นถัดไป 50%",effect:"coupon"},
 {id:"slow",name:"นาฬิกาหน่วง",icon:"⏳",price:300,desc:"เลือกคู่แข่ง 1 คนให้ข้ามเทิร์นถัดไป",effect:"slow"},
 {id:"back15",name:"คลื่นถอยหลัง",icon:"🌀",price:1600,desc:"เลือกผู้เล่น 1 คนให้ถอยหลัง 15 ช่อง",effect:"back15"},
 {id:"gun",name:"ปืนผลักถอย",icon:"🔫",price:500,desc:"ยิงผู้เล่น 1 คนให้ถอยหลัง 3 ช่อง",effect:"gun"}
];
const players = [
 {id:0,name:"คุณ",avatar:"🧑‍🚀",color:"#f14c4c",pos:0,money:200,inventory:[],level:"คุณ",human:true,shield:0,skip:0,cooldowns:{}},
 {id:1,name:"บอท ครูกาน",avatar:"👩🏼‍✈️",color:"#eb6bab",pos:0,money:200,inventory:[],level:"ง่าย",skill:.48,shield:0,skip:0,cooldowns:{}},
 {id:2,name:"บอท ครูเอ๋",avatar:"👩🏼‍🏫",color:"#e09854",pos:0,money:200,inventory:[],level:"ปานกลาง",skill:.68,shield:0,skip:0,cooldowns:{}},
 {id:3,name:"บอท ครูหน่อง",avatar:"🐶",color:"#f1a761",pos:0,money:200,inventory:[],level:"ยาก",skill:.88,shield:0,skip:0,cooldowns:{}}
];


// Firebase Realtime Database multiplayer
const firebaseConfig = {
 apiKey: "AIzaSyAEaYSMEMNRDAz3M4QGWj-aebl51MpOe_E",
 authDomain: "math-race-48dee.firebaseapp.com",
 databaseURL: "https://math-race-48dee-default-rtdb.asia-southeast1.firebasedatabase.app",
 projectId: "math-race-48dee",
 storageBucket: "math-race-48dee.firebasestorage.app",
 messagingSenderId: "28963693091",
 appId: "1:28963693091:web:71ff0f25f0ef1955be0796",
 measurementId: "G-FEQDDHNX7M"
};
let onlineDb=null, roomRef=null, roomCode=null, myPlayerId=0, isOnline=false;
let roomListener=null, stateListener=null, roomHost=false, applyingRemote=false;
let writeQueue=Promise.resolve(), lastAppliedRevision=0, localRevision=0, pendingRemoteState=null;
let connectionRef=null, connectionListener=null;
const PLAYER_AVATARS=["🧑‍🚀","🦊","🐼","🐸"];
const PLAYER_COLORS=["#f14c4c","#eb6bab","#e09854","#58a7db"];
function initFirebase(){
 if(onlineDb)return true;
 try{
  if(!window.firebase){throw new Error("โหลด Firebase ไม่สำเร็จ กรุณาเปิดผ่านอินเทอร์เน็ต");}
  const app=window.firebase.apps.length?window.firebase.app():window.firebase.initializeApp(firebaseConfig);
  onlineDb=window.firebase.database(app);
  return true;
 }catch(err){alert("เชื่อมต่อ Firebase ไม่สำเร็จ: "+err.message);return false;}
}
function makeRoomCode(){return String(Math.floor(100000+Math.random()*900000));}
function cleanName(v){return String(v||"ผู้เล่น").trim().slice(0,14)||"ผู้เล่น";}
function onlineMenu(){
 modal(`<h2 id="modalTitle">🎮 เล่นออนไลน์</h2><div class="online-menu">
  <label>ชื่อผู้เล่น<input id="onlineName" maxlength="14" placeholder="ใส่ชื่อของคุณ" value="ผู้เล่น"></label>
  <button class="btn primary" id="createRoomBtn">＋ สร้างห้องใหม่</button>
  <div style="text-align:center;color:#91a4ad;font-size:12px">หรือเข้าร่วมห้องของเพื่อน</div>
  <label>รหัสห้อง<input id="joinCode" maxlength="6" inputmode="numeric" placeholder="กรอกรหัส 6 หลัก"></label>
  <button class="btn secondary" id="joinRoomBtn">เข้าร่วมห้อง</button>
  <p class="online-help">ผู้เล่นได้สูงสุด 4 คน ต้องมีอย่างน้อย 2 คนจึงเริ่มเกมได้</p>
 </div>`);
 $("createRoomBtn").onclick=()=>createOnlineRoom(cleanName($("onlineName").value));
 $("joinRoomBtn").onclick=()=>joinOnlineRoom(cleanName($("onlineName").value),$("joinCode").value.trim());
}

function escapeHtml(value){
 return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function showLobby(){
 const host=roomHost;
 modal(`<div class="online-lobby">
  <span class="question-tag">ONLINE ROOM · ห้องรอผู้เล่น</span>
  <h2 id="modalTitle">รอเพื่อนเข้าร่วม</h2>
  <p>รหัสห้องของคุณ</p>
  <div style="font-size:32px;font-weight:900;letter-spacing:8px;text-align:center;padding:12px;background:#f1f7f7;border-radius:12px">${roomCode||"------"}</div>
  <button class="btn secondary" id="copyRoomCode" style="width:100%;margin-top:8px">คัดลอกรหัสห้อง</button>
  <div id="lobbyPlayers" style="margin:14px 0">กำลังโหลดรายชื่อผู้เล่น...</div>
  <p id="lobbyHint" class="online-help">ต้องมีผู้เล่นอย่างน้อย 2 คนจึงเริ่มเกมได้</p>
  ${host?'<button class="btn primary" id="startOnlineBtn" style="width:100%" disabled>เริ่มเกม</button>':""}
  <button class="btn secondary" id="leaveLobbyBtn" style="width:100%;margin-top:8px">ออกจากห้อง</button>
 </div>`,true);
 $("copyRoomCode").onclick=()=>{if(navigator.clipboard?.writeText)navigator.clipboard.writeText(String(roomCode));$("lobbyHint").textContent="คัดลอกรหัสห้องแล้ว ส่งให้เพื่อนได้เลย";};
 $("leaveLobbyBtn").onclick=()=>leaveOnlineRoom(true);
 if(host)$("startOnlineBtn").onclick=startOnlineGame;
 onlineDb.ref("rooms/"+roomCode).once("value").then(snap=>{if(snap.exists())updateLobby(snap.val());});
}
function updateLobby(data){
 const list=Array.isArray(data?.players)?data.players:[];
 const el=$("lobbyPlayers");
 if(el)el.innerHTML=list.map((p,i)=>`<div style="display:flex;align-items:center;gap:10px;padding:9px;border-bottom:1px solid #e7eeee"><span style="font-size:24px">${PLAYER_AVATARS[i]||"🙂"}</span><strong>${escapeHtml(p.name||"ผู้เล่น")}</strong><span style="margin-left:auto;color:#789">${i===0?"เจ้าของห้อง":"ผู้เล่น"}</span></div>`).join("")||"ยังไม่มีผู้เล่น";
 const start=$("startOnlineBtn");
 if(start){start.disabled=list.length<2;start.textContent=list.length<2?"รอผู้เล่นอย่างน้อย 2 คน":"เริ่มเกม";}
 const hint=$("lobbyHint");
 if(hint)hint.textContent=`มีผู้เล่น ${list.length}/4 คน · ส่งรหัส ${roomCode} ให้เพื่อนเข้าร่วม`;
}
async function startOnlineGame(){
 if(!roomHost||!roomRef)return;
 try{
  const snap=await roomRef.once("value"),data=snap.val();
  const list=Array.isArray(data?.players)?data.players:[];
  if(list.length<2){alert("ต้องมีผู้เล่นอย่างน้อย 2 คน");return;}
  const state={players:list.map((p,i)=>({...p,id:i,avatar:PLAYER_AVATARS[i],color:PLAYER_COLORS[i],pos:0,money:200,inventory:[],human:true,shield:0,skip:0,cooldowns:{}})),current:0,gameOver:false,winnerId:null,revision:1,writer:myPlayerId};
  await roomRef.update({status:"playing",state});
  startOnlineClient(state);
 }catch(err){alert("เริ่มเกมไม่สำเร็จ: "+err.message);}
}
function startOnlineClient(state){
 if(!state||!Array.isArray(state.players))return;
 players.splice(0,players.length,...state.players.map((p,i)=>({...p,id:i,inventory:p.inventory||[],cooldowns:p.cooldowns||{},human:true})));
 current=Number(state.current)||0;gameOver=!!state.gameOver;winnerId=state.winnerId??null;
 lastAppliedRevision=Number(state.revision)||0;localRevision=lastAppliedRevision;pendingRemoteState=null;
 endModalShown=false;rolling=false;
 closeModal();resetOnlineBoard();
}
function resetOnlineBoard(){
 $("roomBadge").textContent=roomCode?`ห้อง ${roomCode}`:"ออนไลน์";
 questionPool=shuffle(window.PERCENT_QUESTIONS||[]);
 $("diceFace").textContent="?";$("turnHint").textContent=current===myPlayerId?"ถึงตาคุณแล้ว กดทอยลูกเต๋า":"รอ "+(players[current]?.name||"ผู้เล่น")+" เล่น...";
 $("rollBtn").disabled=current!==myPlayerId;
 showScreen("game");
 Scene3D.init($("board"),tiles,players,$("diceBox"));Scene3D.reset();render();
}

async function createOnlineRoom(name){
 if(!initFirebase())return;
 try{
  let code=makeRoomCode(),ref=onlineDb.ref("rooms/"+code);
  for(let tries=0;tries<5;tries++){
   const snap=await ref.once("value");
   if(!snap.exists())break;
   code=makeRoomCode();ref=onlineDb.ref("rooms/"+code);
  }
  roomCode=code;roomRef=ref;roomHost=true;isOnline=true;myPlayerId=0;
  const p={id:0,name,avatar:PLAYER_AVATARS[0],color:PLAYER_COLORS[0],pos:0,money:200,inventory:[],human:true,shield:0,skip:0,cooldowns:{}};
  await ref.set({status:"waiting",host:0,players:[p],createdAt:Date.now()});
  watchRoom();showLobby();
 }catch(err){alert("สร้างห้องไม่สำเร็จ: "+err.message);}
}
async function joinOnlineRoom(name,code){
 if(!initFirebase())return;
 if(!/^\d{6}$/.test(code)){alert("กรุณากรอกรหัสห้อง 6 หลัก");return;}
 try{
  const ref=onlineDb.ref("rooms/"+code),snap=await ref.once("value");
  if(!snap.exists()){alert("ไม่พบห้องนี้ กรุณาตรวจสอบรหัส");return;}
  const data=snap.val();
  if(data.status!=="waiting"){alert("ห้องนี้เริ่มเกมไปแล้ว");return;}
  const list=Array.isArray(data.players)?data.players:[];
  if(list.length>=4){alert("ห้องเต็มแล้ว (สูงสุด 4 คน)");return;}
  if(list.some(p=>p.name===name)){name=name+" "+(list.length+1);}
  myPlayerId=list.length;roomCode=code;roomRef=ref;roomHost=false;isOnline=true;
  const p={id:myPlayerId,name,avatar:PLAYER_AVATARS[myPlayerId],color:PLAYER_COLORS[myPlayerId],pos:0,money:200,inventory:[],human:true,shield:0,skip:0,cooldowns:{}};
  await ref.child("players").set([...list,p]);
  watchRoom();showLobby();
 }catch(err){alert("เข้าห้องไม่สำเร็จ: "+err.message);}
}
function watchRoom(){
  if(roomListener&&roomRef)roomRef.off("value",roomListener);
  if(connectionRef&&connectionListener)connectionRef.off("value",connectionListener);
  connectionRef=onlineDb.ref(".info/connected");
  connectionListener=snap=>{
    const connected=!!snap.val(),hint=$("turnHint");
    if(!connected){if(hint)hint.textContent="การเชื่อมต่อขาดหาย กำลังเชื่อมต่อใหม่...";}
    else if(isOnline&&hint){
      hint.textContent=current===myPlayerId?"เชื่อมต่อแล้ว · ถึงตาคุณ":"เชื่อมต่อแล้ว · รอ "+(players[current]?.name||"ผู้เล่น")+" เล่น...";
    }
  };
  connectionRef.on("value",connectionListener);
  roomListener=snap=>{
    const data=snap.val();
    if(!data){alert("ห้องถูกปิดแล้ว");leaveOnlineRoom(false);return;}
    if(data.status==="waiting"){updateLobby(data);return;}
    if(data.status==="playing"&&data.state){applyRemoteState(data.state);}
    if(data.status==="ended"){showRoomEnded(data.state?.winnerId??data.winnerId);}
  };
  roomRef.on("value",roomListener,err=>{
    console.error("Firebase room listener:",err);
    const hint=$("turnHint");
    if(hint)hint.textContent="เชื่อมต่อห้องไม่สำเร็จ กำลังลองใหม่...";
  });
}
function publishGameState(){
  if(!isOnline||!roomRef||applyingRemote)return;
  const targetRoom=roomRef;
  const revision=Math.max(localRevision,lastAppliedRevision)+1;
  localRevision=revision;lastAppliedRevision=Math.max(lastAppliedRevision,revision);
  const state={
    players:players.map(p=>({...p,inventory:[...(p.inventory||[])],cooldowns:{...(p.cooldowns||{})}})),
    current,gameOver,winnerId,revision,writer:myPlayerId
  };
  // Queue writes in order to avoid an older request finishing after a newer one.
  writeQueue=writeQueue.catch(()=>{}).then(()=>{
    if(targetRoom!==roomRef)return;
    return targetRoom.child("state").set(state);
  }).catch(err=>{
    console.error("Firebase sync:",err);
    const hint=$("turnHint");
    if(hint)hint.textContent="ส่งข้อมูลไม่สำเร็จ กำลังเชื่อมต่อใหม่...";
  });
}
function applyRemoteState(state){
  if(!state||!Array.isArray(state.players))return;
  const revision=Number(state.revision)||0;
  if(state.writer===myPlayerId||revision<=lastAppliedRevision)return;
  // Do not overwrite local state while the dice or character is moving.
  if(rolling){
    if(!pendingRemoteState||(Number(pendingRemoteState.revision)||0)<revision)pendingRemoteState=state;
    return;
  }
  if(!$("gameScreen")||$("gameScreen").classList.contains("hidden")){
    startOnlineClient(state);
    return;
  }
  applyingRemote=true;
  players.splice(0,players.length,...state.players.map(p=>({...p,inventory:p.inventory||[],cooldowns:p.cooldowns||{},human:true})));
  current=Number(state.current)||0;gameOver=!!state.gameOver;winnerId=state.winnerId??winnerId;
  lastAppliedRevision=revision;localRevision=Math.max(localRevision,revision);
  render();
  if(gameOver&&winnerId!==null)showWinnerModal(players.find(p=>p.id===winnerId)||players[0],true);
  $("turnHint").textContent=current===myPlayerId?"ถึงตาคุณแล้ว กดทอยลูกเต๋า":"รอ "+(players[current]?.name||"ผู้เล่น")+" เล่น...";
  applyingRemote=false;
}
function flushPendingRemoteState(){
  if(rolling||!pendingRemoteState)return;
  const pending=pendingRemoteState;pendingRemoteState=null;
  if((Number(pending.revision)||0)>lastAppliedRevision)applyRemoteState(pending);
}
async function leaveOnlineRoom(removePlayer=true){
 try{
  if(roomRef&&removePlayer){
   if(roomHost)await roomRef.remove();
   else{
    const snap=await roomRef.once("value"),data=snap.val();
    if(data&&data.status==="waiting"){
     const list=(data.players||[]).filter(p=>p.id!==myPlayerId).map((p,i)=>({...p,id:i}));
     await roomRef.child("players").set(list);
    }
   }
  }
 }catch(e){console.warn(e);}
 if(roomRef&&roomListener)roomRef.off("value",roomListener);
 roomRef=null;roomCode=null;isOnline=false;roomHost=false;myPlayerId=0;
 $("roomBadge").textContent="";closeModal();showScreen("menu");
}

let current=0,rolling=false,gameOver=false,questionPool=[],soundOn=true,turns=0,questionLocked=false,playerReroll=false,cloverReady=false,couponReady=false,rocketReady=0,winnerId=null,endModalShown=false;

// Original sound effects generated with Web Audio (no external audio files required).
let sfxContext=null, sfxNoiseBuffer=null;
function audioReady(){
 if(!soundOn)return null;
 const AudioCtx=window.AudioContext||window.webkitAudioContext;
 if(!AudioCtx)return null;
 if(!sfxContext)sfxContext=new AudioCtx();
 if(sfxContext.state==="suspended")sfxContext.resume();
 return sfxContext;
}
function tone(ctx,frequency,start,duration,volume,type="sine",endFrequency=null){
 const osc=ctx.createOscillator(),gain=ctx.createGain();
 osc.type=type;osc.frequency.setValueAtTime(frequency,start);
 if(endFrequency!==null)osc.frequency.exponentialRampToValueAtTime(Math.max(1,endFrequency),start+duration);
 gain.gain.setValueAtTime(.0001,start);
 gain.gain.exponentialRampToValueAtTime(Math.min(volume*3,0.9),start+.012);
 gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
 osc.connect(gain);gain.connect(ctx.destination);osc.start(start);osc.stop(start+duration+.02);
}
function noiseHit(ctx,start,duration,volume,filterFreq=1500){
 if(!sfxNoiseBuffer){
  const length=Math.floor(ctx.sampleRate*.25),buffer=ctx.createBuffer(1,length,ctx.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<length;i++)data[i]=Math.random()*2-1;
  sfxNoiseBuffer=buffer;
 }
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
 source.buffer=sfxNoiseBuffer;filter.type="lowpass";filter.frequency.setValueAtTime(filterFreq,start);
 gain.gain.setValueAtTime(Math.min(volume*3,0.9),start);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
 source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);source.start(start);source.stop(start+duration);
}
function playSfx(kind){
 const ctx=audioReady();if(!ctx)return;
 const now=ctx.currentTime;
 if(kind==="click"){
  tone(ctx,620,now,.07,.045,"triangle",880);
  tone(ctx,920,now+.045,.08,.025,"sine",1120);
 }else if(kind==="enter"){
  tone(ctx,440,now,.12,.045,"sine",660);
  tone(ctx,660,now+.09,.16,.05,"sine",990);
  tone(ctx,990,now+.21,.22,.04,"sine",1320);
 }else if(kind==="diceRoll"){
  // A short sequence of soft rattles timed to the 3D dice animation.
  for(let i=0;i<8;i++){
   const t=now+i*.17;
   noiseHit(ctx,t,.055,.055,900+Math.random()*1500);
   tone(ctx,180+Math.random()*100,t,.07,.018,"triangle",90);
  }
 }else if(kind==="diceStop"){
  noiseHit(ctx,now,.11,.09,1100);
  tone(ctx,260,now,.12,.055,"triangle",170);
  tone(ctx,660,now+.07,.13,.045,"sine",880);
  tone(ctx,990,now+.16,.2,.035,"sine",1180);
 }else if(kind==="reward"){
  [523,659,784,1047].forEach((f,i)=>tone(ctx,f,now+i*.09,.22,.055,"sine",f*1.18));
 }else if(kind==="penalty"){
  tone(ctx,240,now,.24,.07,"sawtooth",110);tone(ctx,150,now+.16,.3,.05,"triangle",70);
 }else if(kind==="steal"){
  tone(ctx,700,now,.08,.05,"triangle",420);tone(ctx,950,now+.09,.18,.055,"sine",1250);
 }
}

const modal = (html,locked=false) => { $("modalContent").innerHTML=html; $("modalBackdrop").classList.remove("hidden"); $("modalBackdrop").querySelector(".modal-close").classList.toggle("hidden",locked); };
const closeModal = () => { $("modalBackdrop").classList.add("hidden"); $("modalBackdrop").querySelector(".modal-close").classList.remove("hidden"); };
const log = msg => {const el=$("gameLog");el.innerHTML=`<div>• ${msg}</div>`+el.innerHTML;};
const shuffle = arr => [...arr].sort(()=>Math.random()-.5);
function showScreen(name){screens.menu.classList.toggle("hidden",name!=="menu");screens.game.classList.toggle("hidden",name!=="game");}
function resetGame(){
 $("roomBadge").textContent="";
 players.forEach(p=>{p.pos=0;p.money=200;p.inventory=[];p.shield=0;p.skip=0;p.cooldowns={};});
 current=0;rolling=false;gameOver=false;turns=0;questionLocked=false;playerReroll=false;cloverReady=false;couponReady=false;rocketReady=0;
 questionPool=shuffle(window.PERCENT_QUESTIONS||[]);
 $("diceFace").textContent="?";$("turnHint").textContent="กดทอยเพื่อเริ่มเดิน";$("rollBtn").disabled=false;
 $("gameLog").textContent="เริ่มการแข่งขันได้เลย!";
 showScreen("game");Scene3D.init($("board"),tiles,players,$("diceBox"));Scene3D.reset();render();log("การแข่งขันเริ่มต้นแล้ว!");
}
function render(){
 renderBoard();renderStatus();renderLeaderboard();renderInventory();
 $("turnLabel").textContent=(isOnline?current===myPlayerId:players[current].human)?"ตาของคุณ":`ตาของ${players[current].name}`;
 $("rollBtn").disabled=rolling||gameOver||(isOnline?current!==myPlayerId:!players[current].human);
}
function renderStatus(){
 $("playerStatus").innerHTML=players.map((p,i)=>`<div class="player-card ${i===current&&!gameOver?"active":""}">
 <div class="avatar" style="background:${p.color}">${p.avatar}</div><div class="player-meta"><div class="player-name">${p.name}</div><div class="player-detail">ช่อง ${p.pos+1}/80 · ${p.money} เหรียญ</div></div></div>`).join("");
}
function renderBoard(){Scene3D.sync(players,current);}
function renderLeaderboard(){
 const sorted=[...players].sort((a,b)=>b.pos-a.pos||b.money-a.money);
 $("leaderboard").innerHTML=sorted.map((p,i)=>`<div class="rank-row"><span class="rank">${i+1}.</span><span class="rank-avatar">${p.avatar}</span><span class="rank-name">${p.name}</span><strong>${p.pos+1}/80</strong></div>`).join("");
}
function renderInventory(){
 const p=players[isOnline?myPlayerId:0];
 const active=[p.shield?"🛡️ โล่พร้อมป้องกัน":"",cloverReady?"🍀 โคลเวอร์พร้อมใช้":"",couponReady?"🏷️ คูปองพร้อมใช้":"",rocketReady?"🚀 รองเท้าจรวดพร้อมใช้":""].filter(Boolean);
 $("inventory").innerHTML=`${active.length?`<div class="active-effects">${active.map(x=>`<span>${x}</span>`).join("")}</div>`:""}${p.inventory.length?`<div class="inventory-list">${p.inventory.map((id,i)=>{const item=items.find(x=>x.id===id);return `<div class="inventory-item"><div class="inventory-item-icon">${item.icon}</div><div class="inventory-item-info"><strong>${item.name}</strong><small>${item.desc}</small></div><button data-use="${i}" ${current!==(isOnline?myPlayerId:0)||rolling||gameOver||p.cooldowns?.[id]?"disabled":""}>${p.cooldowns?.[id]?"คูลดาวน์":"ใช้เลย"}</button></div>`}).join("")}</div>`:"<div class='inventory-empty'>🎒 ยังไม่มีไอเทม<br><small>ไปที่ร้านค้าเพื่อซื้อไอเทม</small></div>"}`;
 $("inventory").querySelectorAll("[data-use]").forEach(b=>b.addEventListener("click",()=>useItem(Number(b.dataset.use))));
}
function preparePlayerTurn(p){p.cooldowns={};}
function nextTurn(){
 if(gameOver)return;
 current=(current+1)%players.length;preparePlayerTurn(players[current]);
 if(isOnline){
  let checked=0;
  while(players[current].skip>0&&checked<players.length){
   players[current].skip--;
   log(`${players[current].name} ถูกหน่วง ต้องข้ามเทิร์นนี้`);
   current=(current+1)%players.length;
   preparePlayerTurn(players[current]);
   checked++;
  }
  publishGameState();render();
  $("turnHint").textContent=current===myPlayerId?"ถึงตาคุณแล้ว กดทอยลูกเต๋า":"รอ "+players[current].name+" เล่น...";
  if(current===myPlayerId)log("ถึงตาของคุณ");
  return;
 }
 publishGameState();render();
 if(players[current].skip>0&&players[current].human){players[current].skip--;log("คุณถูกนาฬิกาหน่วง ต้องข้ามเทิร์นนี้");render();setTimeout(nextTurn,700);return;}
 if(!players[current].human){rolling=true;$("rollBtn").disabled=true;$("turnHint").textContent=`${players[current].name} กำลังคิด...`;setTimeout(botTurn,850+Math.random()*700);}
 else{$("turnHint").textContent="ถึงตาคุณแล้ว กดทอยลูกเต๋า";log("ถึงตาของคุณ");}
}
function rollFor(p){return 1+Math.floor(Math.random()*ROLL_MAX);}
function move(p,steps){
 rolling=true;
 p.pos=Math.min(TOTAL-1,p.pos+steps);
 publishGameState();
 $("diceFace").textContent=steps;
 log(`${p.name} เดิน ${steps} ช่อง ไปยังช่อง ${p.pos+1}`);
 render();
 Scene3D.whenIdle(p.id).then(()=>{rolling=false;flushPendingRemoteState();if(p.pos>=TOTAL-1){finishGame(p);return;}resolveTile(p);});
}
function playerRoll(){
 if(rolling||gameOver||current!==(isOnline?myPlayerId:0))return;
 rolling=true;$("rollBtn").disabled=true;
 const me=players[isOnline?myPlayerId:0];
 let steps=rollFor(me);
 if(playerReroll){const second=rollFor(me);steps=Math.max(steps,second);playerReroll=false;log(`ใช้ลูกเต๋าวิเศษ เลือกผลที่ดีกว่า (${steps})`);}
 if(rocketReady){steps=Math.min(ROLL_MAX+3,steps+rocketReady);log(`รองเท้าจรวดเพิ่มระยะเดิน ${rocketReady} ช่อง`);rocketReady=0;}
 $("diceFace").textContent="…";
 playSfx("diceRoll");Scene3D.throwDice(steps).then(()=>{playSfx("diceStop");rolling=false;move(me,steps);});
}
function resolveTile(p){
 const type=tiles[p.pos];
 if(type==="question"){if(p.human)askQuestion(p);else botQuestion(p);}
 else if(type==="shop"){if(p.human){openShop(true);}else{botShop(p);if(!gameOver)setTimeout(nextTurn,650);}}
 else if(type==="bonus"){const gain=30+Math.floor(Math.random()*41);p.money+=gain;log(`${p.name} ได้โบนัส ${gain} เหรียญ`);publishGameState();render();if(p.human){playSfx("reward");modal(`<div class="reward-popup"><div class="reward-emoji">💰</div><span class="question-tag">BONUS · ช่องรับเงิน</span><h2 id="modalTitle">ยินดีด้วย! ได้รับเงินรางวัล</h2><div class="reward-amount">+${gain} <small>เหรียญ</small></div><p>ยอดเงินของคุณเพิ่มขึ้นแล้ว</p><button class="btn primary" id="rewardContinue" style="width:100%">รับเงินแล้ว ไปต่อ!</button></div>`,true);$("rewardContinue").onclick=()=>{closeModal();nextTurn();};}else setTimeout(nextTurn,700);}
 else if(type==="penalty"){const back=Math.min(3,p.pos);p.pos-=back;log(`${p.name} ตกช่องบทลงโทษ ต้องถอยหลัง ${back} ช่อง`);playSfx("penalty");publishGameState();render();if(p.human){modal(`<div class="reward-popup penalty-popup"><div class="reward-emoji">↩️</div><span class="question-tag">PENALTY · ช่องบทลงโทษ</span><h2 id="modalTitle">โดนลงโทษถอยหลัง!</h2><div class="reward-amount negative">-${back} <small>ช่อง</small></div><p>คุณถูกบังคับให้ถอยหลัง ${back} ช่อง</p><button class="btn primary" id="penaltyContinue" style="width:100%">รับทราบ</button></div>`,true);$("penaltyContinue").onclick=()=>{closeModal();nextTurn();};}else setTimeout(nextTurn,750);}
 else if(type==="event"){const events=[()=>{const gain=30+Math.floor(Math.random()*41);p.money+=gain;log(`${p.name} ได้รับเงินพิเศษ ${gain} เหรียญ`)},()=>{const loss=Math.min(p.money,50);p.money-=loss;log(`${p.name} จ่ายค่าธรรมเนียม 50 เหรียญ`)},()=>{p.pos=Math.min(TOTAL-2,p.pos+1);log(`${p.name} ได้ขยับเพิ่ม 1 ช่อง`)}];events[Math.floor(Math.random()*events.length)]();publishGameState();render();if(!p.human)setTimeout(nextTurn,750);else nextTurn();}
 else {if(p.human)nextTurn();else setTimeout(nextTurn,550);}
}
function getQuestion(){if(!questionPool.length)questionPool=shuffle(window.PERCENT_QUESTIONS||[]);return questionPool.pop();}
function askQuestion(p){
 const q=getQuestion();questionLocked=false;
 let choices=q.a.map((a,i)=>({a,i}));
 if(p.human&&cloverReady){cloverReady=false;const wrong=shuffle(choices.filter(x=>x.i!==q.correct)).slice(0,2).map(x=>x.i);choices=choices.filter(x=>!wrong.includes(x.i));log("คุณใช้ใบโคลเวอร์ ตัดตัวเลือกผิด 2 ข้อ");}
 modal(`<span class="question-tag">โจทย์ร้อยละ · รับรางวัล 200 เหรียญ</span><h2 id="modalTitle">ตอบคำถามให้ถูก!</h2><p class="question-text">${q.q}</p><div class="answer-options">${choices.map(x=>`<button class="answer-option" data-answer="${x.i}">${["A","B","C","D"][x.i]}. ${x.a}</button>`).join("")}</div><div id="answerFeedback"></div>`);
 document.querySelectorAll("[data-answer]").forEach(btn=>btn.addEventListener("click",()=>{if(questionLocked)return;questionLocked=true;const correct=Number(btn.dataset.answer)===q.correct;document.querySelectorAll("[data-answer]").forEach(b=>b.disabled=true);if(correct){p.money+=200;$("answerFeedback").innerHTML=`<div class="feedback good">✓ ถูกต้อง! ได้รับ 200 เหรียญ<br>${q.explain}</div>`;}else{$("answerFeedback").innerHTML=`<div class="feedback bad">ยังไม่ถูกต้อง ไม่ได้รับเงิน<br>คำตอบที่ถูก: ${q.a[q.correct]}<br>${q.explain}</div>`;}publishGameState();render();const next=document.createElement("button");next.className="btn primary";next.style.width="100%";next.style.marginTop="14px";next.textContent="ไปต่อ";next.onclick=()=>{closeModal();nextTurn();};$("answerFeedback").appendChild(next);}));
}
function botQuestion(p){
 const q=getQuestion();const correct=Math.random()<p.skill;
 if(correct){p.money+=200;log(`${p.name} ตอบคำถามถูก ได้ 200 เหรียญ`);}else{log(`${p.name} ตอบคำถามผิด`);}
 render();setTimeout(nextTurn,750);
}
function openShop(fromTile=false){
 const p=players[isOnline?myPlayerId:0];const coupon=couponReady;const discount=coupon?.5:1;
 modal(`<span class="question-tag">SHOP · ร้านค้า</span><h2 id="modalTitle">เลือกไอเทมช่วยวางแผน</h2><p>เงินของคุณ: <strong>${p.money} เหรียญ</strong>${coupon?" · มีคูปองลด 50%":""}</p><div class="shop-grid">${items.map(it=>{const price=Math.floor(it.price*discount);return `<div class="shop-item"><div class="item-icon">${it.icon}</div><h4>${it.name}</h4><p>${it.desc}</p><button data-buy="${it.id}" ${p.money<price?"disabled":""}>ซื้อ ${price} เหรียญ</button></div>`}).join("")}</div><div class="modal-actions"><button class="btn secondary" id="shopDone">${fromTile?"เสร็จแล้ว":"ปิดร้านค้า"}</button></div>`, true);
 document.querySelectorAll("[data-buy]").forEach(b=>b.addEventListener("click",()=>{const it=items.find(x=>x.id===b.dataset.buy);const price=Math.floor(it.price*(coupon?.5:1));if(p.money<price)return;p.money-=price;p.inventory.push(it.id);if(coupon){couponReady=false;}log(`คุณซื้อ${it.name} ราคา ${price} เหรียญ`);publishGameState();render();openShop(fromTile);}));
 $("shopDone").onclick=()=>{closeModal();if(fromTile&&current===(isOnline?myPlayerId:0))nextTurn();};
}
function botShop(p){
 const affordable=items.filter(it=>p.money>=it.price);
 if(affordable.length&&Math.random()<(p.skill*.75)){const it=affordable.sort((a,b)=>b.price-a.price)[0];p.money-=it.price;p.inventory.push(it.id);log(`${p.name} ซื้อ${it.name}`);render();}
}
function rollItemNow(p){
 if(rolling||gameOver||current!==p.id)return;
 rolling=true;$("rollBtn").disabled=true;render();
 const steps=rollFor(p);$("diceFace").textContent="…";playSfx("diceRoll");
 Scene3D.throwDice(steps).then(()=>{playSfx("diceStop");move(p,steps);});
}
function useItem(index){
 const p=players[isOnline?myPlayerId:0],id=p.inventory[index],it=items.find(x=>x.id===id);if(!id||!it)return;
 p.cooldowns=p.cooldowns||{};if(p.cooldowns[id]){log(`ไอเทม${it.name}กำลังคูลดาวน์ ต้องรอจนถึงเทิร์นถัดไป`);render();return;}
 const targets=players.filter(x=>x.id!==p.id);
 const askTarget=(title,description,onChoose)=>{
  modal(`<span class="question-tag">เลือกเป้าหมาย</span><h2 id="modalTitle">${title}</h2><p>${description}</p><div class="target-list">${targets.map(t=>`<button class="target-option" data-target="${t.id}"><span>${t.avatar}</span><strong>${t.name}</strong><small>ช่อง ${t.pos+1} · ${t.money} เหรียญ</small></button>`).join("")}</div><button class="btn secondary" id="cancelTarget" style="width:100%;margin-top:10px">ยกเลิก</button>`);
  document.querySelectorAll("[data-target]").forEach(b=>b.onclick=()=>{const target=players.find(x=>x.id===Number(b.dataset.target));const success=onChoose(target);if(success){p.inventory.splice(index,1);p.cooldowns[id]=true;closeModal();publishGameState();render();} });
  $("cancelTarget").onclick=closeModal;
 };
 if(id==="shield") {p.shield++;p.inventory.splice(index,1);log("คุณเปิดใช้งานโล่แล้ว โล่จะบล็อกการโจมตีครั้งถัดไป");}
 else if(id==="reroll"){p.inventory.splice(index,1);p.cooldowns[id]=true;log("ใช้ลูกเต๋าวิเศษ! ทอยเพิ่มทันทีและเดินตามแต้มที่ได้");publishGameState();render();rollItemNow(p);return;}
 else if(id==="clover"){cloverReady=true;p.inventory.splice(index,1);log("เปิดใช้ใบโคลเวอร์แล้ว จะตัดตัวเลือกผิด 2 ข้อในคำถามถัดไป");}
 else if(id==="coupon"){couponReady=true;p.inventory.splice(index,1);log("เปิดใช้คูปองแล้ว ร้านค้าครั้งถัดไปลด 50%");}
 else if(id==="rocket"){rocketReady+=3;p.inventory.splice(index,1);log("เปิดใช้รองเท้าจรวดแล้ว จะเดินเพิ่ม 3 ช่องในการทอยครั้งถัดไป");}
 else if(id==="magnet"){
  askTarget("🧲 แม่เหล็กดูดเงิน","เลือกคู่แข่งที่จะขโมยเงิน 100 เหรียญ",target=>{
   if(target.shield>0){target.shield--;log(`${target.name} ใช้โล่ป้องกันแม่เหล็กของคุณ!`);return true;}
   const stolen=Math.min(100,target.money);target.money-=stolen;p.money+=stolen;log(`คุณใช้แม่เหล็กดูดเงิน ${stolen} เหรียญจาก${target.name}`);playSfx("steal");return true;
  });return;
 }
 else if(id==="back15"){
  askTarget("🌀 คลื่นถอยหลัง","เลือกผู้เล่น 1 คนให้ถอยหลัง 15 ช่อง",target=>{
   if(target.shield>0){target.shield--;log(`${target.name} ใช้โล่ป้องกันคลื่นถอยหลัง!`);return true;}
   const back=Math.min(15,target.pos);target.pos-=back;log(`คุณใช้คลื่นถอยหลัง ทำให้${target.name}ถอยหลัง ${back} ช่อง`);playSfx("penalty");return true;
  });return;
 }
 else if(id==="gun"){
  askTarget("🔫 ปืนผลักถอย","เลือกผู้เล่น 1 คนให้ถอยหลัง 3 ช่อง",target=>{
   if(target.shield>0){target.shield--;log(`${target.name} ใช้โล่ป้องกันกระสุน!`);return true;}
   const back=Math.min(3,target.pos);target.pos-=back;log(`คุณยิง${target.name} ถอยหลัง ${back} ช่อง`);playSfx("penalty");return true;
  });return;
 }
 else if(id==="slow"){
  askTarget("⏳ นาฬิกาหน่วง","เลือกคู่แข่งให้ข้ามเทิร์นถัดไป 1 รอบ",target=>{
   if(target.shield>0){target.shield--;log(`${target.name} ใช้โล่ป้องกันนาฬิกาหน่วง`);}
   else{target.skip++;log(`คุณใช้นาฬิกาหน่วง ทำให้${target.name} ข้ามเทิร์นถัดไป`);}return true;
  });return;
 }
 if(!p.cooldowns[id])p.cooldowns[id]=true;playSfx("click");publishGameState();render();
}
function botUseItem(p){
 p.cooldowns=p.cooldowns||{};
 const use=(id)=>{if(p.cooldowns[id])return false;const i=p.inventory.indexOf(id);if(i<0)return false;p.inventory.splice(i,1);p.cooldowns[id]=true;return true;};
 if(p.inventory.includes("shield")&&p.shield===0&&use("shield")){p.shield=1;log(`${p.name} เตรียมโล่ป้องกัน`);}
 if(p.inventory.includes("magnet")&&use("magnet")){const target=players[isOnline?myPlayerId:0];if(target.shield>0){target.shield--;log(`${target.name} ใช้โล่ป้องกันแม่เหล็กจาก${p.name}`);}else{const stolen=Math.min(100,target.money);target.money-=stolen;p.money+=stolen;log(`${p.name} ใช้แม่เหล็กขโมยเงิน ${stolen} เหรียญจากคุณ`);}}
 if(p.inventory.includes("slow")&&use("slow")){const target=players[isOnline?myPlayerId:0];if(target.shield>0){target.shield--;log(`โล่ของคุณป้องกันนาฬิกาหน่วงจาก${p.name}`);}else{target.skip++;log(`${p.name} ใช้นาฬิกาหน่วง ทำให้คุณข้ามเทิร์นถัดไป`);}}
 for(const id of ["back15","gun"]){if(p.inventory.includes(id)&&use(id)){const target=players[isOnline?myPlayerId:0];const n=id==="back15"?15:3;if(target.shield>0){target.shield--;log(`โล่ของคุณป้องกันการโจมตีจาก${p.name}`);}else{const back=Math.min(n,target.pos);target.pos-=back;log(`${p.name} ใช้${id==="back15"?"คลื่นถอยหลัง":"ปืน"} ทำให้คุณถอยหลัง ${back} ช่อง`);}}}
 render();
}
function botTurn(){
 if(gameOver)return;const p=players[current];
 botUseItem(p);
 if(p.skip>0){p.skip--;log(`${p.name} ถูกหน่วง ต้องข้ามเทิร์นนี้`);rolling=false;setTimeout(nextTurn,650);return;}
 const steps=rollFor(p);$("diceFace").textContent="…";playSfx("diceRoll");Scene3D.throwDice(steps).then(()=>{playSfx("diceStop");rolling=false;move(p,steps);});
}
function showWinnerModal(winner,remote=false){
 if(endModalShown)return;endModalShown=true;
 const sorted=[...players].sort((a,b)=>b.pos-a.pos);
 const won=isOnline?winner.id===myPlayerId:winner.human;
 modal(`<div class="winner"><div class="trophy">🏆</div><span class="question-tag">การแข่งขันสิ้นสุด</span><h2 id="modalTitle">${won?"คุณชนะแล้ว!":winner.name+" ชนะการแข่งขัน!"}</h2><p class="winner-score">${winner.avatar} ${winner.name} เข้าเส้นชัยเป็นคนแรก</p><div class="leaderboard" style="text-align:left;margin:18px 0">${sorted.map((p,i)=>`<div class="rank-row"><span class="rank">${i+1}.</span><span class="rank-avatar">${p.avatar}</span><span class="rank-name">${p.name}</span><strong>${p.money} เหรียญ</strong></div>`).join("")}</div>${isOnline?'<button class="btn primary" id="exitFinishedBtn" style="width:100%">ออกจากเกม</button>':'<button class="btn primary" id="againBtn" style="width:100%">เล่นอีกครั้ง</button><button class="btn secondary" id="menuAgainBtn" style="width:100%;margin-top:9px">กลับหน้าแรก</button>'}</div>`);
 if(isOnline){$("exitFinishedBtn").onclick=async()=>{if(roomRef)await roomRef.update({status:"ended",winnerId:winner.id,endedAt:Date.now()});await leaveOnlineRoom(false);};}
 else{$("againBtn").onclick=()=>{endModalShown=false;closeModal();resetGame();};$("menuAgainBtn").onclick=()=>{endModalShown=false;closeModal();showScreen("menu");};}
}
function showRoomEnded(id){
 endModalShown=false;
 const winner=players.find(p=>p.id===Number(id));
 modal(`<div class="winner"><div class="trophy">🏁</div><h2 id="modalTitle">เกมออนไลน์สิ้นสุดแล้ว</h2><p>${winner?`${winner.avatar} ${escapeHtml(winner.name)} เป็นผู้ชนะ`:"เจ้าของห้องจบการแข่งขัน"}</p><p>คุณสามารถกลับไปหน้าแรกได้แล้ว</p><button class="btn primary" id="leaveEndedBtn" style="width:100%">กลับหน้าแรก</button></div>`,true);
 $("leaveEndedBtn").onclick=()=>leaveOnlineRoom(false);
}
function finishGame(winner){
 gameOver=true;rolling=true;winnerId=winner.id;publishGameState();render();$("rollBtn").disabled=true;
 showWinnerModal(winner,false);
}
function showRules(){modal(`<h2 id="modalTitle">วิธีเล่น PERCENT RACE</h2><ol class="rule-list"><li>โหมดออนไลน์: เล่นกับเพื่อนได้ 2–4 คน หรือทดลองเล่นคนเดียวกับบอท</li><li>ทอยลูกเต๋าเพื่อเดินไปตามกระดาน 80 ช่อง</li><li>ช่องคำถาม: ตอบโจทย์ร้อยละถูก รับ 200 เหรียญ</li><li>ช่องร้านค้า: ซื้อไอเทม แล้วกดใช้เองจากคลังไอเทม</li><li>แม่เหล็กดูดเงิน นาฬิกาหน่วง คลื่นถอยหลัง และปืนสามารถเลือกเป้าหมายได้</li><li>ไอเทมชนิดเดิมจะคูลดาวน์จนถึงเทิร์นถัดไป</li><li>ลูกเต๋าวิเศษทอยเพิ่มและเดินได้ทันที ส่วนนาฬิกาหน่วงทำให้เป้าหมายข้ามเทิร์น</li><li>โล่ต้องกดใช้ก่อน จึงจะป้องกันการโจมตีครั้งถัดไป</li><li>ช่องโบนัสให้เงิน 30–70 เหรียญ และช่องบทลงโทษทำให้ถอยหลัง 3 ช่อง</li><li>ใครเดินถึงเส้นชัยเป็นคนแรกชนะ</li></ol><button class="btn primary" id="rulesOk" style="width:100%">เข้าใจแล้ว</button>`);$("rulesOk").onclick=closeModal;}
function showSettings(){modal(`<h2 id="modalTitle">ตั้งค่า</h2><p>เสียงเอฟเฟกต์: ${soundOn?"เปิด":"ปิด"}</p><button class="btn secondary" id="soundToggle" style="width:100%">${soundOn?"ปิดเสียง":"เปิดเสียง"}</button><p>เวอร์ชันเริ่มต้น: PERCENT RACE 1.0</p>`);$("soundToggle").onclick=()=>{soundOn=!soundOn;showSettings();if(soundOn)playSfx("click");};}
$("playBtn").addEventListener("click",()=>{playSfx("click");onlineMenu();});
$("localPlayBtn").addEventListener("click",()=>{playSfx("enter");isOnline=false;resetGame();});$("rulesBtn").addEventListener("click",()=>{playSfx("click");showRules();});$("settingsBtn").addEventListener("click",()=>{playSfx("click");showSettings();});
$("rulesInGame").addEventListener("click",()=>{playSfx("click");showRules();});$("homeBtn").addEventListener("click",()=>{playSfx("click");if(confirm("กลับหน้าแรก? ความคืบหน้าเกมนี้จะหายไป"))showScreen("menu");});
$("rollBtn").addEventListener("click",()=>{playSfx("click");playerRoll();});const shopBtn=$("shopBtn");if(shopBtn)shopBtn.addEventListener("click",()=>{playSfx("click");openShop(false);});
$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))closeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("modalBackdrop").classList.contains("hidden"))closeModal();});
showScreen("menu");
})();