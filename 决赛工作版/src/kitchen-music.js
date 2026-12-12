(() => {
  'use strict';
  const key = 'together-kitchen.music.enabled';
  const volKey = 'together-kitchen.volume.v2';
  const masterKey = 'together-kitchen.volume-master.v1';
  const dir = 'assets/soundscape/';
  const buffers = new Map();
  let enabled = true, activated = false;
  let ctx, master, bed, ambience, ambientVoice, season, media, track, clock;
  let duckUntil = 0, duckTimer, ambientRevision = 0;
  let volume = {music:.30,sfx:1,voice:.25};
  try {
    const oldMusic = localStorage.getItem(key);
    const oldSound = localStorage.getItem('together-kitchen.sound.enabled');
    const oldMaster = localStorage.getItem(masterKey);
    let saved = JSON.parse(localStorage.getItem(volKey) || 'null');
    if (!saved) {
      const legacy=JSON.parse(localStorage.getItem('together-kitchen.volume.v1') || 'null');
      // The previous release wrote all three sliders at 100% on first launch.
      if (legacy && !Object.keys(volume).every(k=>legacy[k]===1)) saved=legacy;
    }
    if (saved && typeof saved === 'object') {
      for (const k of Object.keys(volume)) if (Number.isFinite(saved[k])) volume[k] = Math.max(0, Math.min(1, saved[k]));
    }
    if (oldMaster !== null || saved) enabled = (oldMaster ?? oldMusic ?? oldSound) !== '0';
    else {
      const hadMusic = (oldMusic ?? oldSound) !== '0';
      const hadSound = oldSound !== '0';
      enabled = hadMusic || hadSound;
      if (enabled) {
        if (!hadMusic) volume.music=0;
        if (!hadSound) volume.sfx=volume.voice=0;
      }
    }
    localStorage.setItem(masterKey, enabled ? '1' : '0');
    localStorage.setItem(volKey, JSON.stringify(volume));
  } catch {}
  window.KitchenSound?.setEnabled?.(enabled, false);

  async function readAudio(name) {
    const embedded=window.KitchenScoreFiles?.[name];
    if (embedded) {
      const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(embedded):Uint8Array.from(atob(embedded),c=>c.charCodeAt(0));
      return ctx.decodeAudioData(bytes.buffer);
    }
    const response=await fetch(dir+encodeURIComponent(name)+'.mp3');
    if (!response.ok) throw Error('Missing ambience '+name);
    return ctx.decodeAudioData(await response.arrayBuffer());
  }
  function buffer(name) {
    if (!buffers.has(name)) buffers.set(name, readAudio(name).catch(err => { buffers.delete(name); throw err; }));
    return buffers.get(name);
  }
  function loop(audio, gain, when, offset = 0) {
    const source = ctx.createBufferSource();
    source.buffer = audio; source.loop = true; source.connect(gain);
    source.start(when, offset % audio.duration);
    return source;
  }
  async function loadAmbience() {
    if (!ctx || !enabled || !volume.music || document.hidden) return;
    const selected = window.KitchenSeasons?.term()?.season || 'winter';
    if (selected === season) return;
    season = selected;
    const revision = ++ambientRevision;
    try {
      const audio = await buffer(selected);
      if (revision !== ambientRevision || !enabled || document.hidden) { if(revision===ambientRevision)season=null; return; }
      const now = ctx.currentTime;
      const gain = ctx.createGain(); gain.connect(ambience);
      gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(1, now + .7);
      const source = loop(audio, gain, now, 0);
      if (ambientVoice) {
        const prev = ambientVoice;
        prev.gain.gain.setTargetAtTime(0, now, .12);
        prev.source.onended = () => {prev.source.disconnect(); prev.gain.disconnect();};
        prev.source.stop(now + .7);
      }
      ambientVoice = {source, gain};
    } catch { if (revision === ambientRevision) season = null; }
  }
  function selectTrack() {
    const time=window.KitchenTitle.timeOfDay();
    return window.KitchenAudioFiles.bgm?'bgm':['dusk','night'].includes(time)?'bgm-night':'bgm-day';
  }
  function bedLevel() {
    // Loudness matching across the two supplied masters, leaving space for utensils and voices.
    return volume.music*(track==='bgm-night'?.26:.38);
  }
  function refreshBed() {
    if (bed) bed.gain.setTargetAtTime(bedLevel()*(performance.now()<duckUntil?.50:1),ctx.currentTime,.04);
  }
  function setView() {
    if (!ctx || !enabled || document.hidden || !activated) return;
    const next=selectTrack();
    if (next!==track) {
      track=next;
      media.src=window.KitchenAudioFiles[next]; refreshBed();
    }
    if (volume.music) {
      if (media.paused) media.play().catch(()=>{});
      loadAmbience();
    } else media.pause();
  }
  function duck(ms) {
    if (!ctx || !enabled || !Number.isFinite(ms) || document.hidden) return;
    duckUntil=Math.max(duckUntil,performance.now()+ms+40);
    clearTimeout(duckTimer);
    bed.gain.setTargetAtTime(bedLevel()*.50,ctx.currentTime,.025);
    duckTimer=setTimeout(release,Math.max(0,duckUntil-performance.now()));
  }
  function release() {
    clearTimeout(duckTimer);duckUntil=0;
    if (bed) bed.gain.setTargetAtTime(bedLevel(),ctx.currentTime,.13);
  }
  function wake() {
    if (!enabled || !activated || document.hidden) return;
    try {
      if (!ctx) {
        const AudioCtx=window.AudioContext||window.webkitAudioContext;if (!AudioCtx) return;
        ctx=new AudioCtx();
        master=ctx.createGain(); master.connect(ctx.destination);
        bed=ctx.createGain(); bed.gain.value=bedLevel(); bed.connect(master);
        ambience=ctx.createGain(); ambience.gain.value=.13*volume.music; ambience.connect(master);
        media=new Audio();media.loop=true;media.preload='none';media.setAttribute('playsinline','');
        ctx.createMediaElementSource(media).connect(bed);
      }
      master.gain.value=1;
      if (ctx.state!=='running') ctx.resume().catch(()=>{});
      setView();
      if (!clock) clock=setInterval(setView,30000);
    } catch {}
  }
  function pause() {
    clearInterval(clock);clock=null;
    if(!ctx)return;
    media.pause();master.gain.value=0;release();
    ctx.suspend().catch(()=>{});
  }
  function gesture(e) {
    if (!e.isTrusted) return;
    activated = true;
    if (!e.target.closest?.('[data-kitchen-music],[data-volume]')) wake();
  }
  function setVolume(kind, value) {
    if (!Object.hasOwn(volume, kind)) return;
    volume[kind] = Math.max(0, Math.min(1, Number(value) || 0));
    try { localStorage.setItem(volKey, JSON.stringify(volume)); } catch {}
    document.querySelectorAll('input[data-volume="'+kind+'"]').forEach(input => {input.value = Math.round(volume[kind] * 100);});
    if (kind === 'music' && ctx) { refreshBed(); ambience.gain.setTargetAtTime(.13*volume.music,ctx.currentTime,.05); setView(); }
    document.dispatchEvent(new CustomEvent('kitchen-volume', {detail: {...volume}}));
  }
  function glyph() {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/>' +
      (enabled ? '<path d="M16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>' : '<path d="m16 10 5 5m0-5-5 5"/>') + '</svg>';
  }
  // v31：一个喇叭入口，点开是三条滑杆
  function button() {
    const row = (k, label) => `<label class="vol-row"><span>${label}</span><input type="range" min="0" max="100" step="5" value="${Math.round(volume[k]*100)}" data-volume="${k}" aria-label="${label}音量"></label>`;
    return `<details class="vol-menu"><summary class="kitchen-sound-switch" aria-label="声音设置" title="声音设置">${glyph()}</summary><div class="vol-pop">` +
      `<label class="vol-row vol-all"><span>声音</span><input type="checkbox" data-kitchen-music ${enabled ? 'checked' : ''}> <small>${enabled ? '开着' : '关着'}</small></label>` +
      row('music', '音乐') + row('sfx', '音效') + row('voice', '看山') + '</div></details>';
  }
  function toggle(force) {
    enabled = force ?? !enabled;
    try { localStorage.setItem(masterKey, enabled ? '1' : '0'); localStorage.setItem(key, enabled ? '1' : '0'); localStorage.setItem('together-kitchen.sound.enabled', enabled ? '1' : '0'); } catch {}
    document.querySelectorAll('.vol-menu').forEach(m => { m.querySelector('summary').innerHTML = glyph(); const c = m.querySelector('[data-kitchen-music]'); c.checked = enabled; c.nextElementSibling.textContent = enabled ? '开着' : '关着'; });
    window.KitchenSound?.setEnabled?.(enabled);
    if (enabled) { activated = true; wake(); } else pause();
  }
  document.addEventListener('pointerdown', gesture, {capture: true, passive: true});
  document.addEventListener('keydown', gesture, true);
  document.addEventListener('change', e => {
    if (e.target.matches?.('[data-kitchen-music]')) toggle(e.target.checked);
  });
  document.addEventListener('input', e => { const k = e.target.dataset?.volume; if (k) setVolume(k, e.target.value / 100); });
  document.addEventListener('click', e => {
    if (!e.target.closest?.('.vol-menu')) document.querySelectorAll('.vol-menu[open]').forEach(m => m.open = false);
    if (e.isTrusted && !activated && !e.target.closest?.('.vol-menu')) gesture(e);
  });
  document.addEventListener('kitchen-sfx-active', e => duck(e.detail?.durationMs));
  document.addEventListener('kitchen-sfx-stopall', release);
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : wake());
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', wake);
  window.KitchenMusic = {button, setView, volume: () => ({...volume}), setVolume};
  document.dispatchEvent(new CustomEvent('kitchen-volume', {detail:{...volume}}));
})();
