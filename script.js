/* ═══════════════════════════════════════════════════════
   AETHER WEATHER — SCRIPT
   Modular, clean, async/await throughout
═══════════════════════════════════════════════════════ */

'use strict';

/* ─────────────────────────────────────────────
   CONFIG
───────────────────────────────────────────── */
const CFG = {
  API_KEY:  'd89e9c43c69b48df29a7842318320f9e',
  OWM:      'https://api.openweathermap.org/data/2.5',
  GEO:      'https://api.openweathermap.org/geo/1.0',
  HISTORY_KEY: 'aether_history',
  FAV_KEY:     'aether_favs',
  MAX_HISTORY: 8,
};

/* ─────────────────────────────────────────────
   STATE
───────────────────────────────────────────── */
const S = {
  unit:      'metric',
  theme:     'dark',
  city:      null,
  weather:   null,
  forecast:  null,
  toastQueue:[],
  toastBusy: false,
  favs:      [],
  lastInsight: null,
};

/* ─────────────────────────────────────────────
   DOM
───────────────────────────────────────────── */
const $ = id => document.getElementById(id);
const D = {
  body:         document.body,
  html:         document.documentElement,
  scene:        $('scene'),
  canvas:       $('particleCanvas'),
  toastC:       $('toastContainer'),
  searchWrap:   $('searchWrap'),
  searchInput:  $('searchInput'),
  searchBtn:    $('searchBtn'),
  locateBtn:    $('locateBtn'),
  suggestions:  $('suggestions'),
  historyRow:   $('historyRow'),
  historyChips: $('historyChips'),
  clearHistory: $('clearHistory'),
  favBtn:       $('favBtn'),
  favPanel:     $('favPanel'),
  favList:      $('favList'),
  favEmpty:     $('favEmpty'),
  closeFavBtn:  $('closeFavBtn'),
  themeBtn:     $('themeBtn'),
  unitToggle:   $('unitToggle'),
  skeletonWrap: $('skeletonWrap'),
  errorWrap:    $('errorWrap'),
  errorEmoji:   $('errorEmoji'),
  errorTitle:   $('errorTitle'),
  errorBody:    $('errorBody'),
  retryBtn:     $('retryBtn'),
  weatherMain:  $('weatherMain'),
  city:         $('city'),
  country:      $('country'),
  localTime:    $('localTime'),
  favToggle:    $('favToggle'),
  tempBig:      $('tempBig'),
  condLabel:    $('condLabel'),
  feelsLike:    $('feelsLike'),
  feelsNote:    $('feelsNote'),
  tempHigh:     $('tempHigh'),
  tempLow:      $('tempLow'),
  wxIcon:       $('wxIcon'),
  wxHalo:       $('wxHalo'),
  aqiBadge:     $('aqiBadge'),
  insightBar:   $('insightBar'),
  insightIcon:  $('insightIcon'),
  insightText:  $('insightText'),
  statHumidity: $('statHumidity'),
  humidityBar:  $('humidityBar'),
  statWind:     $('statWind'),
  windNeedle:   $('windNeedle'),
  statVis:      $('statVis'),
  visLabel:     $('visLabel'),
  statUV:       $('statUV'),
  uvThumb:      $('uvThumb'),
  uvLabel:      $('uvLabel'),
  statPressure: $('statPressure'),
  pressureLabel:$('pressureLabel'),
  sunRise:      $('sunRise'),
  sunSet:       $('sunSet'),
  sunArc:       $('sunArc'),
  hourlyTrack:  $('hourlyTrack'),
  forecastList: $('forecastList'),
};

/* ─────────────────────────────────────────────
   ICON & SCENE MAPS
───────────────────────────────────────────── */
const ICONS = {
  '01d':'☀️','01n':'🌙','02d':'⛅','02n':'🌤',
  '03d':'☁️','03n':'☁️','04d':'☁️','04n':'☁️',
  '09d':'🌧','09n':'🌧','10d':'🌦','10n':'🌧',
  '11d':'⛈','11n':'⛈','13d':'❄️','13n':'❄️',
  '50d':'🌫','50n':'🌫',
};

const HALOS = {
  '01d':'rgba(255,210,50,.7)','01n':'rgba(130,120,255,.5)',
  '02d':'rgba(150,200,255,.4)','09d':'rgba(60,130,240,.55)',
  '10d':'rgba(80,150,240,.5)','11d':'rgba(200,180,50,.5)',
  '13d':'rgba(200,230,255,.65)','50d':'rgba(180,165,140,.4)',
};

const SCENE_CLASS = {
  Clear:  (night) => night ? 'scene-night' : 'scene-sunny',
  Clouds: () => 'scene-cloudy',
  Rain:   () => 'scene-rainy',
  Drizzle:() => 'scene-rainy',
  Thunderstorm:()=>'scene-stormy',
  Snow:   () => 'scene-snowy',
  Mist:   () => 'scene-hazy',
  Fog:    () => 'scene-hazy',
  Haze:   () => 'scene-hazy',
  Dust:   () => 'scene-hazy',
  Sand:   () => 'scene-hazy',
  Smoke:  () => 'scene-hazy',
};

const AQI_LEVELS = [
  null,
  {label:'Good',       bg:'rgba(74,222,128,.18)', fg:'#4ade80', border:'rgba(74,222,128,.4)'},
  {label:'Fair',       bg:'rgba(250,204,21,.18)',  fg:'#facc15', border:'rgba(250,204,21,.4)'},
  {label:'Moderate',   bg:'rgba(251,146,60,.18)',  fg:'#fb923c', border:'rgba(251,146,60,.4)'},
  {label:'Poor',       bg:'rgba(248,113,113,.18)', fg:'#f87171', border:'rgba(248,113,113,.4)'},
  {label:'Very Poor',  bg:'rgba(167,139,250,.18)', fg:'#a78bfa', border:'rgba(167,139,250,.4)'},
];

/* ─────────────────────────────────────────────
   SMART INSIGHTS ENGINE
───────────────────────────────────────────── */
const INSIGHTS = [
  // UV
  { test: d => d.uv >= 8,            icon:'☀️', title:'High UV Alert',    msg:"Don't forget SPF 50+ today — UV is intense." },
  { test: d => d.uv >= 5 && d.uv<8,  icon:'🌤', title:'Moderate UV',     msg:"Light sunscreen recommended if you're outside long." },
  // Rain / precipitation
  { test: d => ['Rain','Drizzle'].includes(d.main), icon:'🌧', title:'Rain Expected', msg:"Umbrella recommended — unless you like surprises." },
  { test: d => d.main==='Thunderstorm', icon:'⛈', title:'Storm Warning',  msg:"Stay indoors if you can. Lightning is no joke." },
  // Snow
  { test: d => d.main==='Snow',       icon:'❄️', title:'Snowfall',        msg:"Bundle up and allow extra travel time." },
  // Temperature feels
  { test: d => d.feelsC > 36,         icon:'🥵', title:'Heat Advisory',  msg:"Stay hydrated and avoid peak sun hours (11am–3pm)." },
  { test: d => d.feelsC < 2,          icon:'🧣', title:'Very Cold',       msg:"Layer up! Exposed skin can get frostbitten fast." },
  { test: d => d.feelsC < 10,         icon:'🧥', title:'Chilly',          msg:"A jacket will serve you well today." },
  // Wind
  { test: d => d.windMs > 12,         icon:'💨', title:'Windy',           msg:"Hold onto your hat — gusts can catch you off guard." },
  { test: d => d.windMs > 7,          icon:'🌬', title:'Breezy',          msg:"Great weather for a walk, but pack a light layer." },
  // Visibility
  { test: d => d.vis < 1000,          icon:'🌫', title:'Poor Visibility', msg:"Drive carefully — fog or haze is reducing visibility." },
  // Ideal weather
  { test: d => d.main==='Clear' && d.feelsC>=18 && d.feelsC<=28 && d.windMs<7,
                                       icon:'✨', title:'Perfect Day',    msg:"Ideal conditions outside. Don't waste it indoors!" },
  // Humidity
  { test: d => d.humidity > 85,       icon:'💧', title:'High Humidity',  msg:"Feels muggy — sweat won't cool you as effectively." },
  // Fallback
  { test: () => true,                 icon:'🌡', title:'Weather Update',  msg:"Stay weather-aware and dress for the forecast." },
];

function getInsight(data) {
  return INSIGHTS.find(i => i.test(data)) || INSIGHTS[INSIGHTS.length - 1];
}

/* ─────────────────────────────────────────────
   PARTICLE CANVAS ENGINE
───────────────────────────────────────────── */
const Particles = (() => {
  const canvas = D.canvas;
  const ctx = canvas.getContext('2d');
  let particles = [], type = 'none', raf;

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  class P {
    constructor() { this.init(true); }
    init(fromRandom=false) {
      this.x = Math.random() * canvas.width;
      this.y = fromRandom ? Math.random()*canvas.height : -10;
      switch(type) {
        case 'rain':
          this.vx = -.6 + Math.random()*-.4;
          this.vy = 8 + Math.random()*6;
          this.size = .6 + Math.random()*.8;
          this.alpha = .3 + Math.random()*.4;
          this.length = 12 + Math.random()*10;
          break;
        case 'snow':
          this.vx = (Math.random()-.5)*.4;
          this.vy = .5 + Math.random()*1.2;
          this.size = 2 + Math.random()*3.5;
          this.alpha = .4 + Math.random()*.5;
          this.wobble = Math.random()*Math.PI*2;
          break;
        case 'stars':
          this.x = Math.random()*canvas.width;
          this.y = Math.random()*canvas.height*.6;
          this.vx = 0; this.vy = 0;
          this.size = .5 + Math.random()*1.5;
          this.alpha = .1 + Math.random()*.6;
          this.pulse = Math.random()*Math.PI*2;
          this.pulseSpeed = .005 + Math.random()*.015;
          break;
        case 'dust':
          this.vx = .1 + Math.random()*.4;
          this.vy = -.1 + Math.random()*.2;
          this.size = 15 + Math.random()*35;
          this.alpha = .03 + Math.random()*.06;
          break;
        default:
          this.vx = (Math.random()-.5)*.2;
          this.vy = .1 + Math.random()*.3;
          this.size = 1 + Math.random()*2;
          this.alpha = .05 + Math.random()*.12;
      }
    }
    update() {
      if(type==='snow') this.wobble += .02;
      if(type==='stars') {
        this.pulse += this.pulseSpeed;
        return;
      }
      this.x += this.vx + (type==='snow' ? Math.sin(this.wobble)*.4 : 0);
      this.y += this.vy;
      if(this.y > canvas.height+20 || this.x < -40 || this.x > canvas.width+40) this.init();
    }
    draw() {
      ctx.save();
      ctx.globalAlpha = type==='stars'
        ? this.alpha * (.5 + .5*Math.sin(this.pulse))
        : this.alpha;
      if(type==='rain') {
        ctx.strokeStyle = '#a8c8f0';
        ctx.lineWidth = this.size;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + this.vx*4, this.y + this.length);
        ctx.stroke();
      } else if(type==='snow') {
        ctx.fillStyle = '#e8f4fd';
        ctx.shadowColor = '#e8f4fd';
        ctx.shadowBlur = 4;
        ctx.beginPath(); ctx.arc(this.x,this.y,this.size,0,Math.PI*2); ctx.fill();
      } else if(type==='dust') {
        const g = ctx.createRadialGradient(this.x,this.y,0,this.x,this.y,this.size);
        g.addColorStop(0,'rgba(210,180,120,.15)'); g.addColorStop(1,'transparent');
        ctx.fillStyle=g; ctx.beginPath(); ctx.arc(this.x,this.y,this.size,0,Math.PI*2); ctx.fill();
      } else {
        ctx.fillStyle='#8ab4d4';
        ctx.beginPath(); ctx.arc(this.x,this.y,this.size,0,Math.PI*2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function set(t) {
    type = t;
    const count = {rain:140, snow:90, stars:120, dust:25, none:30}[t] || 30;
    particles = Array.from({length:count}, () => new P());
  }

  function loop() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    particles.forEach(p => { p.update(); p.draw(); });
    raf = requestAnimationFrame(loop);
  }

  function start(t) {
    if(raf) cancelAnimationFrame(raf);
    resize();
    set(t);
    loop();
  }

  window.addEventListener('resize', () => { resize(); set(type); });
  return { start };
})();

/* ─────────────────────────────────────────────
   API MODULE
───────────────────────────────────────────── */
const API = {
  async call(url) {
    let res;
    try { res = await fetch(url); }
    catch(e) {
      throw new Error('Network error — check your internet connection. If opening locally, use a live server.');
    }
    if(res.status===401) throw new Error('API key not active yet. New OpenWeatherMap keys take up to 2 hours. Please wait.');
    if(res.status===404) throw new Error('City not found. Check the spelling and try again.');
    if(res.status===429) throw new Error('Too many requests. Please wait a moment.');
    if(!res.ok)          throw new Error(`API error (${res.status}). Please try again.`);
    return res.json();
  },

  weather(city) {
    return this.call(`${CFG.OWM}/weather?q=${encodeURIComponent(city)}&units=${S.unit}&appid=${CFG.API_KEY}`);
  },
  forecast(city) {
    return this.call(`${CFG.OWM}/forecast?q=${encodeURIComponent(city)}&units=${S.unit}&cnt=56&appid=${CFG.API_KEY}`);
  },
  weatherByCoords(lat,lon) {
    return this.call(`${CFG.OWM}/weather?lat=${lat}&lon=${lon}&units=${S.unit}&appid=${CFG.API_KEY}`);
  },
  forecastByCoords(lat,lon) {
    return this.call(`${CFG.OWM}/forecast?lat=${lat}&lon=${lon}&units=${S.unit}&cnt=56&appid=${CFG.API_KEY}`);
  },
  uvByCoords(lat,lon) {
    return this.call(`${CFG.OWM}/uvi?lat=${lat}&lon=${lon}&appid=${CFG.API_KEY}`).catch(()=>({value:null}));
  },
  air(lat,lon) {
    return this.call(`${CFG.OWM}/air_pollution?lat=${lat}&lon=${lon}&appid=${CFG.API_KEY}`).catch(()=>null);
  },
  geo(q) {
    return this.call(`${CFG.GEO}/direct?q=${encodeURIComponent(q)}&limit=5&appid=${CFG.API_KEY}`);
  },
};

/* ─────────────────────────────────────────────
   HISTORY
───────────────────────────────────────────── */
const History = {
  get()  { try{return JSON.parse(localStorage.getItem(CFG.HISTORY_KEY))||[];}catch{return[]} },
  add(c) {
    let h = this.get().filter(x=>x.toLowerCase()!==c.toLowerCase());
    h.unshift(c); h=h.slice(0,CFG.MAX_HISTORY);
    localStorage.setItem(CFG.HISTORY_KEY,JSON.stringify(h));
    this.render();
  },
  clear(){ localStorage.removeItem(CFG.HISTORY_KEY); this.render(); },
  render(){
    const h=this.get();
    if(!h.length){D.historyRow.classList.remove('visible');return;}
    D.historyRow.classList.add('visible');
    D.historyChips.innerHTML=h.map(c=>
      `<button class="h-chip" data-city="${c}">${c}</button>`
    ).join('');
    D.historyChips.querySelectorAll('.h-chip').forEach(b=>
      b.addEventListener('click',()=>loadCity(b.dataset.city))
    );
  },
};

/* ─────────────────────────────────────────────
   FAVORITES
───────────────────────────────────────────── */
const Favs = {
  get()  { try{return JSON.parse(localStorage.getItem(CFG.FAV_KEY))||[];}catch{return[]} },
  isSaved(city){ return this.get().some(f=>f.name.toLowerCase()===city.toLowerCase()); },
  toggle(city,temp){
    let f=this.get();
    const idx=f.findIndex(x=>x.name.toLowerCase()===city.toLowerCase());
    if(idx>-1){ f.splice(idx,1); showToast('💔','Removed','Removed from saved places.'); }
    else       { f.push({name:city,temp}); showToast('❤️','Saved',`${city} added to favorites.`); }
    localStorage.setItem(CFG.FAV_KEY,JSON.stringify(f));
    this.renderToggle(city);
    this.renderPanel();
  },
  renderToggle(city){
    D.favToggle.textContent = this.isSaved(city) ? '♥' : '♡';
    D.favToggle.classList.toggle('saved', this.isSaved(city));
  },
  renderPanel(){
    const f=this.get();
    if(!f.length){ D.favList.innerHTML=''; D.favEmpty.style.display=''; return; }
    D.favEmpty.style.display='none';
    D.favList.innerHTML=f.map((x,i)=>`
      <div class="fav-item">
        <div>
          <div class="fav-item-name">${x.name}</div>
          <div class="fav-item-temp">${x.temp}</div>
        </div>
        <button class="fav-del" data-i="${i}">✕</button>
      </div>`).join('');
    D.favList.querySelectorAll('.fav-item').forEach(el=>{
      el.addEventListener('click',e=>{
        if(!e.target.classList.contains('fav-del')) loadCity(el.querySelector('.fav-item-name').textContent);
      });
    });
    D.favList.querySelectorAll('.fav-del').forEach(b=>{
      b.addEventListener('click',e=>{
        e.stopPropagation();
        let fa=this.get(); fa.splice(+b.dataset.i,1);
        localStorage.setItem(CFG.FAV_KEY,JSON.stringify(fa));
        this.renderPanel();
      });
    });
  },
};

/* ─────────────────────────────────────────────
   TOAST SYSTEM
───────────────────────────────────────────── */
function showToast(emoji,title,msg,duration=5000) {
  const el=document.createElement('div');
  el.className='toast';
  el.innerHTML=`
    <div class="toast-emoji">${emoji}</div>
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      <div class="toast-msg">${msg}</div>
    </div>
    <button class="toast-close">✕</button>`;
  D.toastC.prepend(el);
  el.querySelector('.toast-close').addEventListener('click',()=>dismissToast(el));
  el.addEventListener('click',()=>dismissToast(el));
  setTimeout(()=>dismissToast(el),duration);
}

function dismissToast(el) {
  if(!el.parentNode) return;
  el.classList.add('out');
  el.addEventListener('animationend',()=>el.remove());
}

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */
const fmtTemp = v => `${Math.round(v)}°${S.unit==='metric'?'C':'F'}`;
const fmtTime = (unix,tz) => {
  const d=new Date((unix+tz)*1000);
  const h=d.getUTCHours(), m=d.getUTCMinutes();
  const ampm=h>=12?'PM':'AM', hr=h%12||12;
  return `${hr}:${String(m).padStart(2,'0')} ${ampm}`;
};
const fmtHour = unix => {
  const d=new Date(unix*1000), h=d.getHours();
  return h===0?'12am':h<12?`${h}am`:h===12?'12pm':`${h-12}pm`;
};
const fmtDay = unix => new Date(unix*1000).toLocaleDateString('en',{weekday:'short'});
const toC = (v,u) => u==='imperial' ? (v-32)*(5/9) : v;
const windDir = deg => {
  const dirs=['N','NE','E','SE','S','SW','W','NW'];
  return dirs[Math.round(deg/45)%8];
};
const uvCategory = v => {
  if(v<=2)return'Low'; if(v<=5)return'Moderate'; if(v<=7)return'High';
  if(v<=10)return'Very High'; return'Extreme';
};
const visLabel = m => {
  if(m>=10000)return'Excellent'; if(m>=5000)return'Good';
  if(m>=2000)return'Moderate'; if(m>=1000)return'Poor'; return'Very Poor';
};

function drawSunArc(canvas,riseUnix,setUnix,tz) {
  const ctx=canvas.getContext('2d');
  const W=canvas.width,H=canvas.height;
  ctx.clearRect(0,0,W,H);
  const now=Date.now()/1000 + tz;
  const rise=riseUnix+tz, set=setUnix+tz;
  const progress=Math.max(0,Math.min(1,(now-rise)/(set-rise)));

  // Arc path
  ctx.beginPath();
  ctx.arc(W/2,H+4,W/2-6,Math.PI,0,false);
  ctx.strokeStyle='rgba(255,255,255,.12)'; ctx.lineWidth=2; ctx.stroke();

  // Filled portion
  const startAngle=Math.PI, endAngle=Math.PI+(Math.PI*progress);
  ctx.beginPath();
  ctx.arc(W/2,H+4,W/2-6,startAngle,endAngle,false);
  ctx.strokeStyle='rgba(251,191,36,.7)'; ctx.lineWidth=2.5; ctx.stroke();

  // Sun dot
  const angle=startAngle+Math.PI*progress;
  const sx=W/2+(W/2-6)*Math.cos(angle), sy=H+4+(W/2-6)*Math.sin(angle);
  ctx.beginPath(); ctx.arc(sx,sy,4,0,Math.PI*2);
  ctx.fillStyle='#fbbf24'; ctx.shadowColor='#fbbf24'; ctx.shadowBlur=8; ctx.fill();
}

/* ─────────────────────────────────────────────
   UI STATE MANAGERS
───────────────────────────────────────────── */
function showSkeleton() {
  D.skeletonWrap.classList.remove('hidden');
  D.errorWrap.classList.add('hidden');
  D.weatherMain.classList.add('hidden');
}
function showError(emoji,title,body) {
  D.skeletonWrap.classList.add('hidden');
  D.errorWrap.classList.remove('hidden');
  D.weatherMain.classList.add('hidden');
  D.errorEmoji.textContent=emoji;
  D.errorTitle.textContent=title;
  D.errorBody.textContent=body;
}
function showWeather() {
  D.skeletonWrap.classList.add('hidden');
  D.errorWrap.classList.add('hidden');
  D.weatherMain.classList.remove('hidden');
}

/* ─────────────────────────────────────────────
   SCENE / BACKGROUND
───────────────────────────────────────────── */
function applyScene(main,iconCode) {
  const isNight = iconCode && iconCode.endsWith('n');
  const cls = SCENE_CLASS[main]?.(isNight) || 'scene-cloudy';
  const scene=D.scene;
  scene.className = '';
  scene.classList.add(cls);

  const pType = main==='Rain'||main==='Drizzle' ? 'rain'
              : main==='Snow'                    ? 'snow'
              : main==='Thunderstorm'            ? 'rain'
              : main==='Mist'||main==='Fog'||main==='Haze' ? 'dust'
              : isNight                          ? 'stars'
              : 'none';
  Particles.start(pType);
}

/* ─────────────────────────────────────────────
   RENDER FUNCTIONS
───────────────────────────────────────────── */
function renderCurrent(w, uv, air) {
  const wx=w.weather[0];
  const main=w.main, wind=w.wind, sys=w.sys;
  const isNight=wx.icon.endsWith('n');
  const feelsC=toC(main.feels_like, S.unit);
  const tempC=toC(main.temp, S.unit);

  // Location
  D.city.textContent=w.name;
  D.country.textContent=sys.country||'';

  // Local time
  const localMs=(Date.now()/1000 + w.timezone)*1000;
  const lt=new Date(localMs);
  D.localTime.textContent=lt.toUTCString().slice(0,25);

  // Temp
  D.tempBig.textContent=fmtTemp(main.temp);
  D.condLabel.textContent=wx.description;
  D.feelsLike.textContent=`Feels like ${fmtTemp(main.feels_like)}`;

  // Feels-like note
  const diff=feelsC-tempC;
  D.feelsNote.textContent=
    main.humidity>80&&diff>1 ? 'Humidity making it feel hotter' :
    wind.speed>8&&diff<-2    ? 'Wind chill making it feel colder' :
    diff>2                   ? 'Feels warmer than actual temp' :
    diff<-2                  ? 'Feels cooler than actual temp' : '';

  // Hi/Lo (from forecast stored separately)
  D.tempHigh.textContent = S._hiLo ? fmtTemp(S._hiLo.high) : fmtTemp(main.temp_max||main.temp);
  D.tempLow.textContent  = S._hiLo ? fmtTemp(S._hiLo.low)  : fmtTemp(main.temp_min||main.temp);

  // Icon
  D.wxIcon.textContent=ICONS[wx.icon]||'🌡';
  D.wxHalo.style.background=HALOS[wx.icon]||HALOS[wx.icon.replace('n','d')]||'transparent';

  // AQI badge
  if(air && air.list && air.list[0]) {
    const aqi=air.list[0].main.aqi;
    const lvl=AQI_LEVELS[aqi];
    if(lvl){
      D.aqiBadge.textContent=`AQI · ${lvl.label}`;
      D.aqiBadge.style.cssText=
        `--aqi-bg:${lvl.bg};--aqi-fg:${lvl.fg};--aqi-border:${lvl.border};background:${lvl.bg};color:${lvl.fg};border-color:${lvl.border}`;
    }
  }

  // Stats
  D.statHumidity.textContent=`${main.humidity}%`;
  D.humidityBar.style.width=`${main.humidity}%`;
  const wSpd=S.unit==='metric'
    ? `${Math.round(wind.speed)} m/s ${windDir(wind.deg)}`
    : `${Math.round(wind.speed)} mph ${windDir(wind.deg)}`;
  D.statWind.textContent=wSpd;
  D.windNeedle.style.transform=`rotate(${wind.deg||0}deg)`;

  const visKm=(w.visibility||0)/1000;
  D.statVis.textContent=`${visKm.toFixed(1)} km`;
  D.visLabel.textContent=visLabel(w.visibility||0);

  const uvVal=uv?.value!=null?uv.value:null;
  if(uvVal!=null){
    D.statUV.textContent=uvVal.toFixed(1);
    D.uvLabel.textContent=uvCategory(uvVal);
    D.uvThumb.style.left=`${Math.min(uvVal/12*100,100)}%`;
  } else {
    D.statUV.textContent='—'; D.uvLabel.textContent='Unavailable';
  }

  D.statPressure.textContent=`${main.pressure} hPa`;
  D.pressureLabel.textContent=main.pressure>1013?'High pressure ↑':'Low pressure ↓';

  // Sun arc
  D.sunRise.textContent=fmtTime(sys.sunrise,w.timezone);
  D.sunSet.textContent =fmtTime(sys.sunset, w.timezone);
  drawSunArc(D.sunArc, sys.sunrise, sys.sunset, w.timezone);

  // Scene
  applyScene(wx.main, wx.icon);

  // Insight
  const insightData={
    main:wx.main, uv:uvVal||0,
    feelsC, humidity:main.humidity,
    windMs:w.wind.speed, vis:w.visibility||10000
  };
  const insight=getInsight(insightData);
  D.insightIcon.textContent=insight.icon;
  D.insightText.textContent=`${insight.title}: ${insight.msg}`;

  // Smart toast (once per session per condition)
  const insightKey=insight.title;
  if(insightKey!==S.lastInsight){
    S.lastInsight=insightKey;
    setTimeout(()=>showToast(insight.icon, insight.title, insight.msg), 1800);
  }

  // Favs
  Favs.renderToggle(w.name);
}

function renderHourly(forecastData) {
  const now=Date.now()/1000;
  const items=forecastData.list.filter(i=>i.dt>=now-1800).slice(0,16);
  D.hourlyTrack.innerHTML=items.map((item,idx)=>{
    const pop=item.pop>0?`<div class="h-pop">${Math.round(item.pop*100)}%</div>`:'';
    return `<div class="hour-card ${idx===0?'now':''}">
      <div class="h-time">${idx===0?'Now':fmtHour(item.dt)}</div>
      <div class="h-icon">${ICONS[item.weather[0].icon]||'🌡'}</div>
      <div class="h-temp">${fmtTemp(item.main.temp)}</div>
      ${pop}
    </div>`;
  }).join('');
}

function renderForecast(forecastData) {
  // Group by day
  const days={};
  forecastData.list.forEach(item=>{
    const key=new Date(item.dt*1000).toDateString();
    if(!days[key]) days[key]=[];
    days[key].push(item);
  });

  // Get today's hi/lo from first day
  const dayKeys=Object.keys(days);
  if(dayKeys[0]){
    const td=days[dayKeys[0]];
    S._hiLo={
      high:Math.max(...td.map(i=>i.main.temp_max||i.main.temp)),
      low: Math.min(...td.map(i=>i.main.temp_min||i.main.temp)),
    };
  }

  const allTemps=forecastData.list.map(i=>i.main.temp);
  const globalMin=Math.min(...allTemps), globalMax=Math.max(...allTemps);

  D.forecastList.innerHTML=dayKeys.slice(0,7).map(key=>{
    const items=days[key];
    const noon=items.find(i=>{const h=new Date(i.dt*1000).getHours();return h>=11&&h<=14;})||items[Math.floor(items.length/2)];
    const hi=Math.max(...items.map(i=>i.main.temp_max||i.main.temp));
    const lo=Math.min(...items.map(i=>i.main.temp_min||i.main.temp));
    const pop=Math.max(...items.map(i=>i.pop||0));
    const left=((lo-globalMin)/(globalMax-globalMin)*100).toFixed(1);
    const width=((hi-lo)/(globalMax-globalMin)*100).toFixed(1);
    return `<div class="fc-row">
      <div class="fc-day">${fmtDay(noon.dt)}</div>
      <div class="fc-icon">${ICONS[noon.weather[0].icon]||'🌡'}</div>
      <div class="fc-cond">${noon.weather[0].description}</div>
      <div class="fc-pop">${pop>0?Math.round(pop*100)+'%':''}</div>
      <div class="fc-bar-wrap"><div class="fc-bar" style="left:${left}%;width:${width}%"></div></div>
      <div class="fc-temps">
        <span class="fc-hi">${fmtTemp(hi)}</span>
        <span class="fc-lo">${fmtTemp(lo)}</span>
      </div>
    </div>`;
  }).join('');
}

/* ─────────────────────────────────────────────
   LOAD CITY
───────────────────────────────────────────── */
async function loadCity(city) {
  if(!city?.trim()) return;
  S.city=city.trim();
  D.searchInput.value=S.city;
  D.suggestions.classList.remove('open');
  showSkeleton();

  try {
    const [weather, forecast] = await Promise.all([
      API.weather(S.city),
      API.forecast(S.city),
    ]);
    S.weather=weather; S.forecast=forecast;

    // Parallel optional calls
    const {lat,lon}=weather.coord;
    const [uv,air]=await Promise.all([
      API.uvByCoords(lat,lon),
      API.air(lat,lon),
    ]);

    renderForecast(forecast);
    renderCurrent(weather,uv,air);
    renderHourly(forecast);
    showWeather();
    History.add(weather.name);
    setTimeout(()=>MapWidget.init(lat,lon), 300);

  } catch(err) {
    console.error('[Aether]',err);
    const isNetwork=err.message.includes('Network');
    showError(
      isNetwork?'📡':'🔍',
      isNetwork?'Connection Error':'Not Found',
      err.message
    );
  }
}

async function loadByCoords(lat,lon) {
  showSkeleton();
  try {
    const [weather,forecast,uv,air]=await Promise.all([
      API.weatherByCoords(lat,lon),
      API.forecastByCoords(lat,lon),
      API.uvByCoords(lat,lon),
      API.air(lat,lon),
    ]);
    S.weather=weather; S.forecast=forecast; S.city=weather.name;

    renderForecast(forecast);
    renderCurrent(weather,uv,air);
    renderHourly(forecast);
    showWeather();
    History.add(weather.name);
    setTimeout(()=>MapWidget.init(lat,lon), 300);
  } catch(err) {
    console.error('[Aether]',err);
    loadCity('London'); // graceful fallback
  }
}

/* ─────────────────────────────────────────────
   GEO AUTOCOMPLETE
───────────────────────────────────────────── */
let geoTimer;
async function handleSearchInput() {
  const val=D.searchInput.value.trim();
  clearTimeout(geoTimer);
  if(val.length<2){ D.suggestions.classList.remove('open'); return; }
  geoTimer=setTimeout(async()=>{
    try {
      const results=await API.geo(val);
      if(!results.length){ D.suggestions.classList.remove('open'); return; }
      D.suggestions.innerHTML=results.map(r=>`
        <div class="sugg-item" data-city="${r.name}, ${r.country}">
          <span class="sugg-icon">📍</span>
          <span>${r.name}, ${r.state?r.state+', ':''}${r.country}</span>
        </div>`).join('');
      D.suggestions.classList.add('open');
      D.suggestions.querySelectorAll('.sugg-item').forEach(el=>{
        el.addEventListener('click',()=>{
          loadCity(el.dataset.city);
          D.suggestions.classList.remove('open');
        });
      });
    } catch{}
  }, 350);
}

/* ─────────────────────────────────────────────
   EVENT LISTENERS
───────────────────────────────────────────── */
D.searchInput.addEventListener('input', handleSearchInput);
D.searchInput.addEventListener('keydown', e=>{
  if(e.key==='Enter'){ loadCity(D.searchInput.value); D.suggestions.classList.remove('open'); }
  if(e.key==='Escape') D.suggestions.classList.remove('open');
});
document.addEventListener('click',e=>{
  if(!D.searchWrap.contains(e.target)&&!D.suggestions.contains(e.target))
    D.suggestions.classList.remove('open');
});

D.searchBtn.addEventListener('click',()=>loadCity(D.searchInput.value));

D.locateBtn.addEventListener('click',()=>{
  if(!navigator.geolocation){ showError('📍','No Geolocation','Your browser doesn\'t support location detection.'); return; }
  showSkeleton();
  navigator.geolocation.getCurrentPosition(
    p=>loadByCoords(p.coords.latitude,p.coords.longitude),
    ()=>loadCity('London'),
    {timeout:8000}
  );
});

D.unitToggle.addEventListener('click',()=>{
  S.unit=S.unit==='metric'?'imperial':'metric';
  D.unitToggle.textContent=`°${S.unit==='metric'?'C':'F'} / °${S.unit==='metric'?'F':'C'}`;
  if(S.city) loadCity(S.city);
});

D.themeBtn.addEventListener('click',()=>{
  S.theme=S.theme==='dark'?'light':'dark';
  D.html.dataset.theme=S.theme;
  try{ localStorage.setItem('aether_theme',S.theme); }catch{}
});

D.favBtn.addEventListener('click',()=>{
  D.favPanel.classList.toggle('hidden');
  Favs.renderPanel();
});
D.closeFavBtn.addEventListener('click',()=>D.favPanel.classList.add('hidden'));
D.favToggle.addEventListener('click',()=>{
  if(!S.weather) return;
  Favs.toggle(S.weather.name, fmtTemp(S.weather.main.temp));
});

D.clearHistory.addEventListener('click',()=>History.clear());
D.retryBtn.addEventListener('click',()=>S.city?loadCity(S.city):geolocate());

/* ─────────────────────────────────────────────
   GEOLOCATION INIT
───────────────────────────────────────────── */
function geolocate() {
  if(!navigator.geolocation){ loadCity('London'); return; }
  showSkeleton();
  navigator.geolocation.getCurrentPosition(
    p=>loadByCoords(p.coords.latitude,p.coords.longitude),
    ()=>loadCity('London'),
    {timeout:6000}
  );
}

/* ─────────────────────────────────────────────
   CLOCK TICK
───────────────────────────────────────────── */
function tickClock() {
  if(!S.weather) return;
  const tz=S.weather.timezone;
  const localMs=(Date.now()/1000+tz)*1000;
  D.localTime.textContent=new Date(localMs).toUTCString().slice(0,25);
  // Redraw sun arc
  drawSunArc(D.sunArc,S.weather.sys.sunrise,S.weather.sys.sunset,tz);
}
setInterval(tickClock,60000);

/* ─────────────────────────────────────────────
   INIT
───────────────────────────────────────────── */
(function init(){
  // Restore theme
  try{
    const t=localStorage.getItem('aether_theme');
    if(t){ S.theme=t; D.html.dataset.theme=t; }
  }catch{}

  // Init canvas
  Particles.start('none');

  // Render history & favs
  History.render();
  Favs.renderPanel();

  // Welcome toast
  setTimeout(()=>showToast('🌤','Welcome to Aether','Detecting your location…'),500);

  // Load
  geolocate();
})();

/* ─────────────────────────────────────────────
   WEATHER MAP — Leaflet + OpenStreetMap (free)
   OWM weather overlay on real map tiles
───────────────────────────────────────────── */
const MapWidget = (() => {
  let map = null;
  let weatherLayer = null;
  let marker = null;
  let activeLayer = 'precipitation_new';
  let initialized = false;

  const LAYER_NAMES = {
    precipitation_new: 'rain',
    clouds_new:        'clouds',
    wind_new:          'wind',
    temp_new:          'temp',
  };

  function buildWeatherUrl(layer) {
    return `https://tile.openweathermap.org/map/${layer}/{z}/{x}/{y}.png?appid=${CFG.API_KEY}`;
  }

  function init(lat, lon) {
    if (!initialized) {
      // Create map with OSM base tiles
      map = L.map('wx-map-canvas', {
        center: [lat, lon],
        zoom: 7,
        zoomControl: true,
        attributionControl: false,
      });

      // OpenStreetMap base (free, no key)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '© OpenStreetMap',
      }).addTo(map);

      // OWM weather overlay
      weatherLayer = L.tileLayer(buildWeatherUrl(activeLayer), {
        opacity: 0.65,
        maxZoom: 18,
        attribution: '© OpenWeatherMap',
      }).addTo(map);

      // City marker
      const pulseIcon = L.divIcon({
        className: '',
        html: `<div style="
          width:14px;height:14px;border-radius:50%;
          background:#60a5fa;border:2px solid #fff;
          box-shadow:0 0 0 6px rgba(96,165,250,.25),0 0 16px #60a5fa;
          animation:pulse-marker 2s ease-in-out infinite;
        "></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });

      // Inject pulse keyframe once
      if (!document.getElementById('pulse-style')) {
        const s = document.createElement('style');
        s.id = 'pulse-style';
        s.textContent = `@keyframes pulse-marker{0%,100%{box-shadow:0 0 0 4px rgba(96,165,250,.3),0 0 16px #60a5fa}50%{box-shadow:0 0 0 10px rgba(96,165,250,.1),0 0 24px #60a5fa}}`;
        document.head.appendChild(s);
      }

      marker = L.marker([lat, lon], { icon: pulseIcon }).addTo(map);

      // City name tooltip
      const cityName = S.weather?.name || '';
      if (cityName) {
        marker.bindTooltip(cityName, {
          permanent: true,
          direction: 'top',
          offset: [0, -10],
          className: 'wx-city-label',
        }).openTooltip();
      }

      // Layer toggle buttons
      document.querySelectorAll('.map-layer-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.map-layer-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          activeLayer = btn.dataset.layer;
          if (weatherLayer) map.removeLayer(weatherLayer);
          weatherLayer = L.tileLayer(buildWeatherUrl(activeLayer), {
            opacity: 0.65, maxZoom: 18,
          }).addTo(map);
        });
      });

      initialized = true;

    } else {
      // Already initialized — just fly to new city
      map.flyTo([lat, lon], 7, { duration: 1.4 });

      if (marker) {
        marker.setLatLng([lat, lon]);
        const cityName = S.weather?.name || '';
        marker.setTooltipContent(cityName);
      }

      // Refresh weather layer with latest key/layer
      if (weatherLayer) map.removeLayer(weatherLayer);
      weatherLayer = L.tileLayer(buildWeatherUrl(activeLayer), {
        opacity: 0.65, maxZoom: 18,
      }).addTo(map);
    }

    // Force resize in case layout shifted
    setTimeout(() => map && map.invalidateSize(), 350);
  }

  return { init };
})();



</script>
