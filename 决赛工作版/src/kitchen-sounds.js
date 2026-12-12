(() => {
  'use strict';
  const preference = 'together-kitchen.sound.enabled';
  const POLYPHONY = 4;
  const buffers = new Map();
  const voices = new Set();
  const last = new Map();
  const writers = new Set();
  const chopSamples = ['chop', 'chop-2', 'chop-3'];
  const cooldowns = {'pet-cat':0,'pet-dog':50,click:26, paper:55, chop:65, stir:900, 'dry-stir':900, knead:450, pick:65, unpick:65, thunder:220, speech:180, alarm:500};
  const priorities = {click:0, paper:0, thinking:0, thunder:1, speech:2, serve:2, stars:2, alarm:3};
  // v31：42 个音效按三档归一：界面类 -28 dBFS、烹饪类 -24、奖励和提醒类 -20（闹钟 -21）。数值由均方根实测换算。
  const GAIN = {"alarm": 0.5, "answer": 0.5, "blend": 1.14, "chew": 1.45, "chop-2": 0.99, "chop-3": 1.0, "chop": 0.98, "chopsticks": 1.03, "click": 0.65, "diary-page": 0.83, "dry-stir": 0.95, "gulp": 0.61, "knead": 1.89, "lose": 1.28, "oven-in": 1.43, "oven-ready": 1.5, "paper": 2.38, "paste": 0.88, "pen": 2.02, "pick": 1.46, "pieces": 0.89, "pour": 0.68, "powder": 0.92, "resolve-fail": 1.75, "resolve-ok": 2.26, "serve": 1.19, "simmer": 0.75, "sip": 1.11, "sizzle": 2.63, "spicy": 2.25, "sprinkle": 1.95, "sprout": 0.75, "stamp": 0.67, "stars-1": 1.31, "stars-2": 1.19, "stars-3": 1.15, "stir": 0.96, "thunder": 0.58};
  let volume = {sfx:1, voice:.25};
  document.addEventListener('kitchen-volume', e => { volume = {...volume, ...e.detail}; });
  let catIndex = 0;
  let context, output, writerTimer, writerGeneration = 0;
  let enabled = true, revision = 0, chopIndex = 0;
  try { enabled = localStorage.getItem(preference) !== '0'; } catch {}

  async function unlock() {
    if (!enabled || document.hidden) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx || navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try {
      if (!context) {
        context = new Ctx();
        output = context.createGain();
        output.gain.value = .53;
        output.connect(context.destination);
      }
      if (context.state !== 'running') await context.resume();
    } catch {}
  }

  async function readSample(name) {
    const file = window.KitchenAudioFiles?.[name];
    const embedded = file?.startsWith('data:') ? file.slice(file.indexOf(',')+1) : window.KitchenAudioBank?.[name];
    if (embedded) {
      const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(embedded) : Uint8Array.from(atob(embedded), c => c.charCodeAt(0));
      return context.decodeAudioData(bytes.buffer);
    }
    if (!file && window.KitchenAudioBank) throw Error('Missing sound '+name);
    const response = await fetch(file || 'assets/sounds/'+encodeURIComponent(name)+'.mp3');
    if (!response.ok) throw Error('Missing sound '+name);
    return context.decodeAudioData(await response.arrayBuffer());
  }

  function decode(name) {
    if (!buffers.has(name)) {
      const decoded = readSample(name).catch(error => { buffers.delete(name); throw error; });
      buffers.set(name, decoded);
    }
    return buffers.get(name);
  }

  function stop(voice) {
    voices.delete(voice);
    try { voice.source.stop(); } catch {}
  }

  // A complete cue counts as one voice, including a two-note reaction.
  function start(name, buffer, rate = 1, level = 1) {
    const priority = priorities[name] ?? 1;
    if (['challenge-result','dish-sizzle','soup-simmer','drink-cold','drink-warm'].includes(name)) {
      for (const voice of voices) if (voice.name === name) stop(voice);
    }
    if (voices.size >= POLYPHONY) {
      let victim;
      for (const voice of voices) {
        if (!victim || voice.priority < victim.priority) victim = voice;
      }
      if (victim.priority > priority) return;
      stop(victim);
    }
    const mix = name === 'speech' ? volume.voice : volume.sfx;
    if (mix <= 0) return;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = level * mix;
    const filter = name==='speech' ? context.createBiquadFilter() : null;
    if (filter) {
      filter.type='highpass'; filter.frequency.value=260; filter.Q.value=.55;
      source.connect(filter); filter.connect(gain);
    } else source.connect(gain);
    gain.connect(output);
    const voice = {source, priority, name};
    voices.add(voice);
    source.onended = () => {
      voices.delete(voice); source.disconnect(); filter?.disconnect(); gain.disconnect();
    };
    source.start();
    document.dispatchEvent(new CustomEvent('kitchen-sfx-active', {
      detail:{name, durationMs:Math.ceil(buffer.duration*1000/rate)}
    }));
    if (name === 'alarm' && typeof navigator.vibrate === 'function') navigator.vibrate([180,90,180,90,280]);
  }

  async function render(name, prepare, valid = () => true) {
    if (!enabled || document.hidden) return;
    const now = performance.now(), id = revision;
    if (now - (last.get(name) ?? -Infinity) < (cooldowns[name] ?? 95)) return;
    last.set(name,now);
    try {
      await unlock();
      if (!context || context.state !== 'running' || revision !== id) return;
      const [buffer, rate, level] = await prepare();
      if (revision === id && !document.hidden && context.state === 'running' && performance.now()-now < 900 && valid()) {
        start(name, buffer, rate, level);
      }
    } catch {}
  }

  const recordings = {
    'dish-sizzle':['sfx-dish-sizzle',.38], 'soup-simmer':['sfx-soup-simmer',.38],
    'drink-cold':['sfx-drink-pour',.38], 'drink-warm':['sfx-drink-warm',.38],
    'challenge-result':['challenge-result',.7], 'pet-dog':['pet-dog',.72]
  };
  function play(name, options = {}) {
    if (name==='pet-cat') return render(name, async () => [await decode('pet-cat-'+(catIndex++%2+1)), 1, .72]);
    if (Object.hasOwn(recordings,name)) {
      const [file,gain] = recordings[name];
      return render(name, async () => [await decode(file),1,gain]);
    }
    return render(name, async () => {
      let sample = name, rate = 1, level = 1;
      switch (name) {
        case 'click': rate = .96 + Math.random()*.08; break;
        case 'unpick': sample = 'pick'; rate = .78; level = .8; break;
        case 'chop': sample = chopSamples[chopIndex++ % chopSamples.length]; break;
        case 'thunder': {
          const strength = Math.max(0, Math.min(1, Number(options.level) || 0));
          rate = 1.08 - strength*.38; level = .32 + strength*.66; break;
        }
        case 'stars': sample = 'stars-'+Math.max(1, Math.min(3, Math.round(Number(options.count) || 1))); break;
      }
      return [await decode(sample), rate, level * (GAIN[sample] ?? 1)];
    });
  }

  function thinking(on, owner = 'default') {
    if (on) {
      if (!enabled || document.hidden || writers.has(owner)) return;
      writers.add(owner);
      if (writers.size > 1) return;
      const session = ++writerGeneration;
      function stroke() {
        if (!writers.size || writerGeneration !== session) return;
        render('thinking', async () => [await decode('pen'), .92+Math.random()*.17, .66 * GAIN.pen],
          () => writers.size && writerGeneration === session);
        writerTimer = setTimeout(stroke, 950+Math.random()*540);
      }
      stroke();
    } else {
      writers.delete(owner);
      if (writers.size) return;
      clearTimeout(writerTimer); writerGeneration++;
      for (const voice of voices) if (voice.name === 'thinking') stop(voice);
    }
  }

  const scales = {normal:[587],happy:[523,784],sad:[659,523]};
  const timbres = new Map();
  function kalimba(mood) {
    if (timbres.has(mood)) return timbres.get(mood);
    const notes=scales[mood], spacing=.125, decay=.195, attack=.005;
    const sr=context.sampleRate, buffer=context.createBuffer(1,Math.ceil((decay+spacing*(notes.length-1))*sr),sr);
    const samples=buffer.getChannelData(0);
    notes.forEach((hz,n)=>{
      const offset=Math.round(n*spacing*sr);
      for (let k=0;k<Math.floor(decay*sr);k++){
        const t=k/sr, phase=2*Math.PI*hz*t;
        const envelope=t<attack?t/attack:Math.exp(-7*(t-attack)/(decay-attack));
        samples[offset+k]+=.64*envelope*(Math.sin(phase)+.16*Math.exp(-16*t)*Math.sin(2*phase));
      }
    });
    timbres.set(mood,buffer);return buffer;
  }
  function voice(mood='normal') {
    if (!Object.hasOwn(scales,mood)) mood='normal';
    if (volume.voice<=0) return;
    return render('speech',async ()=>{
      const name='kanshan-'+mood;
      if(window.KitchenAudioFiles?.[name]) {
        try { return [await decode(name),1,.8]; } catch {}
      }
      return [kalimba(mood),1,.95];
    });
  }

  const speaker = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/>';
  const svg = () => speaker+(enabled?'<path d="M16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>':'<path d="m16 10 5 5m0-5-5 5"/>')+'</svg>';
  const label = () => enabled ? '关闭音效' : '开启音效';
  // v31：音效开关并进 KitchenMusic 的声音面板，这里不再单独出按钮
  function button() { return window.KitchenMusic ? '' : '<button type="button" class="kitchen-sound-switch" data-kitchen-sound aria-label="厨房音效" aria-pressed="'+enabled+'" title="'+label()+'">'+svg()+'</button>'; }
  function setEnabled(on, feedback = true) { if (on !== enabled) toggle(feedback); }
  function quiet() {
    revision++; writers.clear(); clearTimeout(writerTimer); writerGeneration++;
    for (const voice of voices) stop(voice);
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(0);
    document.dispatchEvent(new CustomEvent('kitchen-sfx-stopall'));
    if (context?.state === 'running') context.suspend().catch(() => {});
  }
  function toggle(feedback = true) {
    enabled = !enabled;
    try { localStorage.setItem(preference, enabled?'1':'0'); } catch {}
    for (const node of document.querySelectorAll('[data-kitchen-sound]')) {
      node.title = label(); node.setAttribute('aria-pressed', String(enabled)); node.innerHTML = svg();
    }
    if (!enabled) quiet(); else if (feedback) play('pick');
  }
  document.addEventListener('pointerdown', unlock, {capture:true,passive:true});
  document.addEventListener('keydown', unlock, true);
  document.addEventListener('click', e => { if (e.target.closest?.('[data-kitchen-sound]')) toggle(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });
  window.addEventListener('pagehide',quiet);
  window.KitchenSound = {play,button,thinking,voice,setEnabled,enabled:()=>enabled};
})();
