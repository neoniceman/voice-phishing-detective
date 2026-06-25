/* ============================================================
 *  보이스피싱 수사대 - 게임 엔진
 * ============================================================ */
(() => {
"use strict";

/* ---------- DOM ---------- */
const $ = id => document.getElementById(id);
const app = $("app");
const canvas = $("fx");
const cx = canvas.getContext("2d");

const flash = document.createElement("div");
flash.id = "flash";
app.appendChild(flash);

const el = {
  title:$("title"), game:$("game"), gameover:$("gameover"),
  stageNum:$("stageNum"), scoreNum:$("scoreNum"), gradeBadge:$("gradeBadge"),
  lives:$("lives"), comboWrap:$("comboWrap"),
  timerFill:$("timerFill"), timerText:$("timerText"),
  phoneCard:$("phoneCard"), avatar:$("avatar"), callerName:$("callerName"),
  callStatus:$("callStatus"), waveform:$("waveform"), subtitle:$("subtitle"),
  emergencyTag:$("emergencyTag"),
  answerArea:$("answerArea"), answerBtn:$("answerBtn"),
  choiceArea:$("choiceArea"), btnNormal:$("btnNormal"), btnScam:$("btnScam"),
  resultBanner:$("resultBanner"), resultIcon:$("resultIcon"),
  resultTitle:$("resultTitle"), resultWhy:$("resultWhy"),
  startBtn:$("startBtn"), howBtn:$("howBtn"), howto:$("howto"),
  titleStats:$("titleStats"), muteBtn:$("muteBtn"),
  retryBtn:$("retryBtn"), homeBtn:$("homeBtn"),
  goGrade:$("goGrade"), goScore:$("goScore"), goSolved:$("goSolved"),
  goCombo:$("goCombo"), goStage:$("goStage"), goBest:$("goBest"), goNew:$("goNew"),
};

/* ---------- 저장 데이터 ---------- */
const SAVE_KEY = "vp_save_v1";
const save = loadSave();
function loadSave(){
  try{ return JSON.parse(localStorage.getItem(SAVE_KEY)) ||
    {best:0,totalSolved:0,maxCombo:0,plays:0}; }
  catch(e){ return {best:0,totalSolved:0,maxCombo:0,plays:0}; }
}
function commitSave(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }catch(e){} }

/* ---------- 등급 ---------- */
const GRADES = [
  {min:0,     name:"Bronze",  emoji:"🥉"},
  {min:1500,  name:"Silver",  emoji:"🥈"},
  {min:4000,  name:"Gold",    emoji:"🥇"},
  {min:8000,  name:"Diamond", emoji:"💎"},
  {min:15000, name:"Master",  emoji:"👑"},
  {min:25000, name:"Legend",  emoji:"🏆"},
];
function gradeFor(score){
  let g = GRADES[0];
  for(const x of GRADES) if(score >= x.min) g = x;
  return g;
}

/* ---------- 콤보 타이틀 ---------- */
const COMBO_TIERS = [
  {n:3,  txt:"🔥 3 COMBO"},
  {n:5,  txt:"⚡ SUPER 5"},
  {n:10, txt:"🌟 수사의 신"},
  {n:15, txt:"💥 LEGEND"},
  {n:20, txt:"🏅 MASTER DETECTIVE"},
];

const PRAISE = ["수사 성공!","범인을 검거했습니다!","시민을 구했습니다!","완벽한 추리!",
  "베테랑 수사관!","추리가 날카롭습니다!","사건 해결!","피해를 막았습니다!"];
const BLAME = ["시민이 피해를 입었습니다.","범인을 놓쳤습니다.","잘못된 판단입니다.",
  "다시 집중하세요.","수사 실패…","한발 늦었습니다."];

/* ---------- 게임 상태 ---------- */
const G = {
  state:"title", phase:"idle",
  stage:1, score:0, combo:0, maxCombo:0, lives:3, solved:0,
  cur:null, recent:[], emergency:false,
  timeLimit:15, timeLeft:15, elapsed:0,
  revealTimes:[], revealed:0,
  locked:true, newRecord:false,
};

/* ---------- 화면 흔들림 / 플래시 ---------- */
let shakeT = 0, shakeMag = 0;
function shake(mag, dur){ shakeMag = mag; shakeT = dur; }
function doFlash(color, alpha){
  flash.style.background = color;
  flash.style.transition = "none";
  flash.style.opacity = alpha;
  requestAnimationFrame(()=>{ requestAnimationFrame(()=>{
    flash.style.transition = "opacity .5s ease";
    flash.style.opacity = 0;
  });});
}

/* ---------- 파티클 ---------- */
const parts = [];
function spawnConfetti(n){
  const cols = ["#1fd17a","#ffd152","#4d9bff","#ff7a3d","#ff4d5e","#7ef0b0","#fff"];
  for(let i=0;i<n;i++){
    parts.push({
      x:Math.random()*canvas.width, y:-20,
      vx:(Math.random()-.5)*4, vy:Math.random()*3+2,
      g:0.12, size:Math.random()*8+5,
      col:cols[(Math.random()*cols.length)|0],
      rot:Math.random()*6, vr:(Math.random()-.5)*0.4,
      life:120+Math.random()*60, t:0, shape:Math.random()<.5?"rect":"circ",
    });
  }
}
function spawnStars(x,y,n){
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2, sp=Math.random()*6+2;
    parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:0.05,
      size:Math.random()*6+3,col:Math.random()<.5?"#ffd152":"#fff",
      rot:0,vr:0.2,life:50,t:0,shape:"star"});
  }
}
function spawnFirework(x,y){
  const cols=["#ffd152","#4d9bff","#1fd17a","#ff7a3d","#ff4d5e"];
  const c=cols[(Math.random()*cols.length)|0];
  for(let i=0;i<26;i++){
    const a=(Math.PI*2*i)/26, sp=Math.random()*4+3;
    parts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:0.06,
      size:Math.random()*4+2,col:c,rot:0,vr:0,life:50,t:0,shape:"circ"});
  }
  Sound.firework();
}
function spawnGlass(){
  for(let i=0;i<30;i++){
    parts.push({x:canvas.width/2,y:canvas.height/2,
      vx:(Math.random()-.5)*16,vy:(Math.random()-.5)*16,g:0.3,
      size:Math.random()*10+4,col:"rgba(200,225,255,0.85)",
      rot:Math.random()*6,vr:(Math.random()-.5)*0.6,life:45,t:0,shape:"shard"});
  }
}
function updateParts(){
  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i];
    p.vy+=p.g; p.x+=p.vx; p.y+=p.vy; p.rot+=p.vr; p.t++;
    if(p.t>p.life || p.y>canvas.height+40) parts.splice(i,1);
  }
}
function drawStar(x,y,r){
  cx.beginPath();
  for(let i=0;i<5;i++){
    const a=-Math.PI/2+i*Math.PI*2/5;
    cx.lineTo(x+Math.cos(a)*r, y+Math.sin(a)*r);
    const a2=a+Math.PI/5;
    cx.lineTo(x+Math.cos(a2)*r*0.45, y+Math.sin(a2)*r*0.45);
  }
  cx.closePath(); cx.fill();
}

/* ---------- 배경 ---------- */
let bgT = 0;
function drawBackground(){
  bgT += 0.005;
  const w=canvas.width, h=canvas.height;
  const g=cx.createLinearGradient(0,0,0,h);
  const intensity = Math.min(G.combo,20)/20;
  g.addColorStop(0, "#0b1220");
  g.addColorStop(0.5, `rgb(${17+intensity*20},${28+intensity*10},${50+intensity*15})`);
  g.addColorStop(1, "#0b1220");
  cx.fillStyle=g; cx.fillRect(0,0,w,h);
  // 부드러운 빛 구체
  for(let i=0;i<3;i++){
    const x=w*(0.2+0.3*i)+Math.sin(bgT+i)*40;
    const y=h*(0.3+0.2*i)+Math.cos(bgT*1.3+i)*40;
    const r=120+i*30;
    const rg=cx.createRadialGradient(x,y,0,x,y,r);
    const col=i===0?"77,155,255":i===1?"31,209,122":"255,209,82";
    rg.addColorStop(0,`rgba(${col},${0.06+intensity*0.05})`);
    rg.addColorStop(1,"rgba(0,0,0,0)");
    cx.fillStyle=rg; cx.beginPath(); cx.arc(x,y,r,0,7); cx.fill();
  }
}

/* ---------- 메인 루프 ---------- */
let last = performance.now();
function loop(now){
  const dt = Math.min((now-last)/1000, 0.05); last = now;

  // 흔들림
  if(shakeT>0){
    shakeT -= dt;
    const m = shakeMag * (shakeT>0?1:0);
    app.style.transform = `translate(${(Math.random()-.5)*m}px,${(Math.random()-.5)*m}px)`;
    if(shakeT<=0) app.style.transform="";
  }

  // 타이머
  if(G.phase==="listen" && !G.locked){
    G.elapsed += dt;
    G.timeLeft = Math.max(0, G.timeLimit - G.elapsed);
    // 자막 라인 공개
    while(G.revealed < G.revealTimes.length && G.elapsed >= G.revealTimes[G.revealed]){
      revealLine(G.revealed); G.revealed++;
    }
    updateTimerUI();
    if(G.timeLeft<=0){ judge(null); }
  }

  // 캔버스
  cx.clearRect(0,0,canvas.width,canvas.height);
  drawBackground();
  updateParts();
  for(const p of parts){
    cx.save(); cx.globalAlpha=Math.max(0,1-p.t/p.life);
    cx.translate(p.x,p.y); cx.rotate(p.rot); cx.fillStyle=p.col;
    if(p.shape==="rect") cx.fillRect(-p.size/2,-p.size/2,p.size,p.size*0.6);
    else if(p.shape==="star") drawStar(0,0,p.size);
    else if(p.shape==="shard"){
      cx.beginPath(); cx.moveTo(0,-p.size); cx.lineTo(p.size*0.6,p.size*0.5);
      cx.lineTo(-p.size*0.5,p.size*0.4); cx.closePath(); cx.fill();
    } else { cx.beginPath(); cx.arc(0,0,p.size/2,0,7); cx.fill(); }
    cx.restore();
  }
  requestAnimationFrame(loop);
}

/* ---------- 리사이즈 ---------- */
function resize(){
  // 좌표계는 CSS 픽셀 기준으로 통일 (파티클·배경 모두 canvas.width/height 사용)
  const r = app.getBoundingClientRect();
  canvas.width = Math.round(r.width);
  canvas.height = Math.round(r.height);
}
window.addEventListener("resize", resize);

/* ============================================================
 *  게임 진행
 * ============================================================ */
function startGame(){
  Sound.init(); Sound.resume();
  G.state="playing"; G.stage=1; G.score=0; G.combo=0; G.maxCombo=0;
  G.lives=3; G.solved=0; G.recent=[]; G.newRecord=false;
  show("game");
  renderLives(); updateHUD();
  nextCall();
}

function difficultyPool(stage){
  if(stage<=10) return [1];
  if(stage<=25) return [1,2];
  if(stage<=45) return [2,3];
  if(stage<=65) return [3];
  if(stage<=85) return [3,4];
  if(stage<=100) return [4,5];
  return [5];
}

function pickScenario(){
  const pool = difficultyPool(G.stage);
  // 후보 id 모으기 (최근 사용 제외)
  let cand = [];
  pool.forEach(d => { cand = cand.concat(SCEN_BY_DIFF[d]); });
  cand = cand.filter(id => !G.recent.includes(id));
  if(cand.length===0){ G.recent=[]; pool.forEach(d=>cand=cand.concat(SCEN_BY_DIFF[d])); }
  const id = cand[(Math.random()*cand.length)|0];
  G.recent.push(id); if(G.recent.length>14) G.recent.shift();
  return SCENARIOS[id];
}

function timeForStage(stage){
  if(stage<=25) return 15;
  if(stage<=50) return 12;
  if(stage<=75) return 10;
  if(stage<=90) return 8;
  return 6;
}

function nextCall(){
  G.cur = pickScenario();
  G.phase = "ring"; G.locked = true;
  G.emergency = (G.stage>=8 && Math.random()<0.16);

  // 시간 설정
  let t = timeForStage(G.stage);
  if(G.emergency) t = Math.max(4, t-4);
  G.timeLimit = t; G.timeLeft = t; G.elapsed = 0;
  G.revealed = 0;

  // UI 리셋
  el.subtitle.innerHTML = "";
  el.choiceArea.classList.add("hidden");
  el.answerArea.classList.remove("hidden");
  el.resultBanner.classList.add("hidden");
  el.waveform.classList.remove("active");
  el.avatar.classList.add("ringing");
  el.avatar.textContent = "📞";
  el.callerName.textContent = G.cur.who;
  el.callStatus.textContent = "전화가 걸려옵니다…";
  el.emergencyTag.classList.toggle("hidden", !G.emergency);
  el.phoneCard.classList.remove("enter"); void el.phoneCard.offsetWidth;
  el.phoneCard.classList.add("enter");
  buildWaveform();
  updateTimerUI();
  updateHUD();

  Sound.ring();
}

function buildWaveform(){
  el.waveform.innerHTML="";
  for(let i=0;i<14;i++){
    const s=document.createElement("span");
    s.style.animationDelay=(i*0.06)+"s";
    el.waveform.appendChild(s);
  }
}

function answerCall(){
  if(G.phase!=="ring") return;
  Sound.pickup();
  G.phase="listen"; G.locked=false; G.elapsed=0;
  el.avatar.classList.remove("ringing");
  el.avatar.textContent="🎧";
  el.callStatus.textContent="통화 연결됨 · 집중해서 들으세요";
  el.waveform.classList.add("active");
  el.answerArea.classList.add("hidden");
  el.choiceArea.classList.remove("hidden");
  if(navigator.vibrate) navigator.vibrate(20);

  // 자막 공개 시점 계산: 전체 라인을 제한시간의 65% 안에 공개
  const lines = G.cur.lines;
  const window_ = G.timeLimit*0.62;
  G.revealTimes = lines.map((_,i)=> (i*window_)/Math.max(1,lines.length-1||1) );
  // 첫 줄은 즉시
  if(G.revealTimes.length){ revealLine(0); G.revealed=1; }
}

function revealLine(i){
  const text = G.cur.lines[i];
  const div=document.createElement("div");
  div.className="sub-line";
  // 사기 단서 강조
  if(/계좌|OTP|인증번호|송금|이체|앱|설치|원격|비밀번호|핀번호|보안카드|화면 공유|권한|가상|보증금|수수료|선납|상품권/.test(text)
     && G.cur.p && i>=G.cur.lines.length-2){
    div.classList.add("tell");
  }
  div.textContent=text;
  el.subtitle.appendChild(div);
  el.subtitle.scrollTop=el.subtitle.scrollHeight;
  Sound.radio();
}

function judge(choice){
  if(G.locked) return;
  G.locked=true; G.phase="result";
  el.waveform.classList.remove("active");
  el.choiceArea.classList.add("hidden");

  // 남은 자막 모두 공개 (해설 위해)
  while(G.revealed < G.cur.lines.length){ revealLine(G.revealed); G.revealed++; }

  const correct = (choice!==null && choice===G.cur.p);
  const timeout = (choice===null);

  if(correct){
    G.combo++; G.solved++;
    if(G.combo>G.maxCombo) G.maxCombo=G.combo;
    const base = 100*G.cur.d;
    const timeBonus = Math.round(G.timeLeft*10);
    const comboMul = 1 + G.combo*0.15;
    const emBonus = G.emergency?2:1;
    const gain = Math.round((base+timeBonus)*comboMul*emBonus);
    G.score += gain;

    showResult(true, pick(PRAISE), G.cur.why, gain);
    fxCorrect();
    handleCombo();
  } else {
    G.combo=0; G.lives--;
    renderLives();
    const msg = timeout ? "시간 초과! "+pick(BLAME) : pick(BLAME);
    showResult(false, msg, G.cur.why, 0);
    fxWrong();
  }
  updateHUD();

  setTimeout(()=>{
    el.resultBanner.classList.add("hidden");
    if(G.lives<=0){ endGame(); }
    else { G.stage++; nextCall(); }
  }, correct?1500:2300);
}

function showResult(ok, title, why, gain){
  el.resultIcon.textContent = ok ? (G.emergency?"🚔":"🎯") : "💔";
  el.resultTitle.textContent = title + (ok && gain ? `  +${gain}` : "");
  el.resultTitle.className = "result-title " + (ok?"ok":"no");
  const ans = G.cur.p ? "🚨 보이스피싱" : "✅ 정상 통화";
  el.resultWhy.innerHTML = `<b>정답: ${ans}</b><br>${why}`;
  el.resultBanner.classList.remove("hidden");
}

function handleCombo(){
  let tier=null;
  for(const t of COMBO_TIERS) if(G.combo===t.n) tier=t;
  if(G.combo>=3){
    let label = "🔥 "+G.combo+" COMBO";
    for(const t of COMBO_TIERS) if(G.combo>=t.n) label=t.txt;
    el.comboWrap.innerHTML = `<div class="combo-tag">${label}</div>`;
    Sound.combo(G.combo);
    if(tier){
      // 콤보 마일스톤: 폭죽 다발
      for(let i=0;i<3;i++) setTimeout(()=>spawnFirework(
        Math.random()*canvas.width, canvas.height*(0.2+Math.random()*0.3)), i*180);
    }
  } else el.comboWrap.innerHTML="";
}

function fxCorrect(){
  doFlash("#1fd17a", 0.35);
  spawnConfetti(70);
  spawnStars(canvas.width/2, canvas.height*0.4, 16);
  spawnFirework(canvas.width*0.3, canvas.height*0.3);
  Sound.correct();
  if(navigator.vibrate) navigator.vibrate(50);
}
function fxWrong(){
  doFlash("#ff4d5e", 0.45);
  shake(18, 0.5);
  spawnGlass();
  Sound.glass(); Sound.siren();
  if(navigator.vibrate) navigator.vibrate(300);
}

function endGame(){
  G.state="gameover";
  save.plays++;
  save.totalSolved += G.solved;
  if(G.maxCombo>save.maxCombo) save.maxCombo=G.maxCombo;
  G.newRecord = G.score > save.best;
  if(G.newRecord) save.best=G.score;
  commitSave();

  const grade = gradeFor(G.score);
  el.goGrade.textContent = `${grade.emoji} ${grade.name}`;
  el.goScore.textContent = G.score.toLocaleString();
  el.goSolved.textContent = G.solved;
  el.goCombo.textContent = G.maxCombo;
  el.goStage.textContent = G.stage;
  el.goBest.textContent = `최고 기록 ${save.best.toLocaleString()}점 · 통산 ${save.totalSolved}건 해결`;
  el.goNew.classList.toggle("hidden", !G.newRecord);
  if(G.newRecord){ spawnConfetti(120); Sound.levelup(); }
  show("gameover");
}

/* ---------- UI 갱신 ---------- */
function updateHUD(){
  el.stageNum.textContent=G.stage;
  el.scoreNum.textContent=G.score.toLocaleString();
  const g=gradeFor(G.score);
  el.gradeBadge.textContent=`${g.emoji} ${g.name}`;
}
function renderLives(){
  el.lives.innerHTML="";
  for(let i=0;i<3;i++){
    const h=document.createElement("span");
    h.className="heart"+(i>=G.lives?" lost":"");
    h.textContent="❤️";
    el.lives.appendChild(h);
  }
}
function updateTimerUI(){
  const pct=Math.max(0,G.timeLeft/G.timeLimit)*100;
  el.timerFill.style.width=pct+"%";
  el.timerText.textContent=G.timeLeft.toFixed(1);
  el.timerFill.classList.toggle("warn", pct<=50 && pct>25);
  el.timerFill.classList.toggle("danger", pct<=25);
  if(G.phase==="listen" && pct<=25 && Math.floor(G.timeLeft*2)!==G._lastTick){
    G._lastTick=Math.floor(G.timeLeft*2); Sound.tick();
  }
}

/* ---------- 화면 전환 ---------- */
function show(name){
  el.title.classList.toggle("hidden", name!=="title");
  el.game.classList.toggle("hidden", name!=="game");
  el.gameover.classList.toggle("hidden", name!=="gameover");
  if(name==="title") renderTitleStats();
}
function renderTitleStats(){
  const g=gradeFor(save.best);
  el.titleStats.innerHTML=`
    <div class="tstat"><div class="v">${save.best.toLocaleString()}</div><div class="l">최고 점수</div></div>
    <div class="tstat"><div class="v">${g.emoji} ${g.name}</div><div class="l">최고 등급</div></div>
    <div class="tstat"><div class="v">${save.totalSolved}</div><div class="l">해결한 사건</div></div>
    <div class="tstat"><div class="v">${save.maxCombo}</div><div class="l">최고 콤보</div></div>`;
}

/* ---------- 유틸 ---------- */
function pick(arr){ return arr[(Math.random()*arr.length)|0]; }

/* ---------- 이벤트 ---------- */
el.startBtn.addEventListener("click", ()=>{ Sound.init();Sound.resume();Sound.click(); startGame(); });
el.retryBtn.addEventListener("click", ()=>{ Sound.click(); startGame(); });
el.homeBtn.addEventListener("click", ()=>{ Sound.click(); G.state="title"; show("title"); });
el.howBtn.addEventListener("click", ()=>{ Sound.click(); el.howto.classList.toggle("hidden"); });
el.answerBtn.addEventListener("click", ()=>{ Sound.click(); answerCall(); });
el.btnNormal.addEventListener("click", ()=>{ if(!G.locked){Sound.click(); judge(false);} });
el.btnScam.addEventListener("click", ()=>{ if(!G.locked){Sound.click(); judge(true);} });
el.muteBtn.addEventListener("click", ()=>{
  const m=!Sound.isMuted(); Sound.setMuted(m);
  el.muteBtn.textContent=m?"🔇":"🔊"; if(!m)Sound.click();
});
// 첫 터치에서 오디오 컨텍스트 활성화
document.addEventListener("pointerdown", ()=>{ Sound.init(); Sound.resume(); }, {once:false});

/* ---------- 시작 ---------- */
resize();
show("title");
requestAnimationFrame(loop);

})();
