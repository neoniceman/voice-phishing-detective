/* ============================================================
 *  보이스피싱 수사대 - 사운드 엔진 (WebAudio API)
 *  모든 효과음을 코드로 합성 (외부 파일 0)
 *  ============================================================ */

const Sound = (() => {
  let ctx = null;
  let master = null;
  let muted = false;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  function resume(){ if (ctx && ctx.state === "suspended") ctx.resume(); }

  // 기본 톤
  function tone(freq, dur, type="sine", vol=0.3, when=0, slideTo=null){
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  // 노이즈 버스트 (충돌/유리/사이렌용)
  function noise(dur, vol=0.3, filterFreq=1000, when=0){
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i=0;i<len;i++) data[i] = (Math.random()*2-1) * (1 - i/len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type="bandpass"; f.frequency.value=filterFreq; f.Q.value=1.2;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  const API = {
    init, resume,
    setMuted(m){ muted = m; },
    isMuted(){ return muted; },

    click(){ tone(520,0.06,"square",0.18); tone(720,0.05,"square",0.12,0.02); },

    ring(){ // 전화벨 (두 번 따르릉)
      [0,0.5].forEach(off=>{
        tone(1100,0.12,"sine",0.25,off);
        tone(1400,0.12,"sine",0.2,off+0.13);
      });
    },

    pickup(){ tone(660,0.08,"sine",0.2); tone(880,0.1,"sine",0.2,0.08); },

    correct(){
      tone(660,0.1,"triangle",0.3,0);
      tone(880,0.1,"triangle",0.3,0.1);
      tone(1320,0.22,"triangle",0.32,0.2);
    },

    wrong(){
      tone(300,0.25,"sawtooth",0.3,0,120);
      noise(0.35,0.25,800);
    },

    glass(){ // 유리 깨짐
      noise(0.18,0.3,3000);
      noise(0.25,0.2,5000,0.05);
      tone(2200,0.08,"square",0.15,0.02,400);
    },

    siren(){ // 사이렌 (오답 강조)
      for(let i=0;i<3;i++){
        tone(700,0.3,"sawtooth",0.18,i*0.32,1100);
        tone(1100,0.3,"sawtooth",0.15,i*0.32+0.16,700);
      }
    },

    combo(level){ // 콤보 상승음 (레벨 높을수록 화려)
      const base = 520 + level*40;
      tone(base,0.08,"square",0.25,0);
      tone(base*1.25,0.08,"square",0.25,0.07);
      tone(base*1.5,0.14,"square",0.28,0.14);
      if (level>=5) tone(base*2,0.2,"triangle",0.25,0.2);
    },

    levelup(){
      [523,659,784,1047].forEach((f,i)=>tone(f,0.18,"triangle",0.3,i*0.1));
    },

    firework(){
      noise(0.1,0.2,2000);
      tone(1500+Math.random()*800,0.3,"sine",0.18,0.02,300);
    },

    tick(){ tone(1800,0.03,"square",0.08); },

    bonus(){
      [880,1175,1568,2093].forEach((f,i)=>tone(f,0.12,"sine",0.25,i*0.06));
    },

    radio(){ // 무전기 효과
      noise(0.08,0.15,1500);
      tone(900,0.05,"square",0.1,0.05);
    },
  };
  return API;
})();

if (typeof module !== "undefined") module.exports = { Sound };
