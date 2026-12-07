(() => {
  "use strict";
  const STORAGE = {
    tracks: "eve_player_v2_tracks",
    history: "eve_player_v2_history",
    theme: "eve_player_v2_theme",
    favorites: "eve_player_v2_favorites",
    playlists: "eve_player_v2_playlists",
    queue: "eve_player_v2_queue",
    savedQueues: "eve_player_v4_saved_queues",
    settings: "eve_player_v3_settings",
    playback: "eve_player_v3_playback",
    notes: "eve_player_v4_track_notes",
    stats: "eve_player_v415_listening_stats",
    dailyPick: "eve_player_v416_daily_pick", radio: "eve_player_v418_radio", smartRules: "eve_player_v420_smart_rules", smartSort: "eve_player_v422_smart_sort"
  };
  const $ = id => document.getElementById(id);
  let songs = [];
  let history = [];
  let favorites = new Set();
  let playlists = [];
  let folders = [];
  let activeFolderId = null;
  let playlistSortMode = "manual";
  let draggedPlaylistId = null;
  let playQueue = [];
  let savedQueues = [];
  let pendingDelete = null;
  let openedSwipeRow = null;
  let activePlaylistId = null;
  let randomPool = null;
  let randomScopeKey = "library";
  let randomCycle = { scopeKey: "", order: [], played: [] };
  let player = null;
  let apiReady = false;
  let nicoFrameReady = false;
  const NICO_ORIGIN = "https://embed.nicovideo.jp";
  const NICO_PLAYER_ID = "eve-player";
  let activePlatform = "youtube";
  let playbackToken = 0;
  let pendingTrack = null;
  let currentId = null;
  let currentTitle = "";
  let isPlaying = false;
  let failedThisRun = new Set();
  let toastTimer = null;
  let errorSkipTimer = null;
  let songSearchQuery = "";
  let platformFilter = "all";
  let suppressSongClickUntil = 0;
  let selectedDetailSongId = null;
  let detailReturnScreen = "library";
  let actionSongId = null;
  let autoNextEnabled = true;
  let repeatMode = "off";
  let repeatOncePending = false;
  let shuffleEnabled = true;
  let volumeLevel = 80;
  let fadeTransitionEnabled = false;
  let fadeDurationSeconds = 5;
  let fadePollTimer = null;
  let fadeAnimationTimer = null;
  let fadeOutStartedForToken = 0;
  let playbackSpeed = 1;
  let sleepTimerInterval = null;
  let sleepTimerDeadline = 0;
  let sleepTimerEndOfTrack = false;
  const SHUFFLE_PREVIEW_SIZE = 10;
  let listeningStats = { tracks: {} };
  let statsSessionToken = null;
  let statsCountedToken = null;
  let statsLastTick = 0;
  let statsTickTimer = null;
  let radioState = {active:false,mood:"all",seedId:null,order:[],played:[]};
  let customSmartRules = [];
  let editingSmartRuleId = null;
  const AMBIENT_STORAGE = "eve_player_v426_ambient";
  let ambientState = {enabled:false, sounds:{rain:{on:false,volume:30},ocean:{on:false,volume:30},fire:{on:false,volume:25},wind:{on:false,volume:25}},presets:[]};
  let ambientContext = null;
  const ambientNodes = {};

  function safeRead(key, fallback) {
    try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
    catch { return fallback; }
  }
  function getPlatform(item) {
    if (item && item.platform) return item.platform;
    return item && /^(sm|so)\d+$/.test(item.id) ? "niconico" : "youtube";
  }
  function save() {
    try {
      localStorage.setItem(STORAGE.tracks, JSON.stringify(songs));
      localStorage.setItem(STORAGE.history, JSON.stringify(history.slice(0,20)));
    } catch { showToast("保存できませんでした。ブラウザの保存容量を確認してください。"); }
  }
  function statsTrack(id) {
    if (!listeningStats.tracks[id]) listeningStats.tracks[id] = {playCount:0,totalSeconds:0,lastPlayed:null,days:{}};
    const item=listeningStats.tracks[id];
    if (!item.days || typeof item.days !== "object") item.days={};
    return item;
  }
  function saveListeningStats() { try { localStorage.setItem(STORAGE.stats,JSON.stringify(listeningStats)); } catch { showToast("統計データを保存できませんでした"); } }
  function startStatsSession() {
    if (!currentId || statsSessionToken === playbackToken) return;
    stopStatsSession();
    statsSessionToken=playbackToken; statsLastTick=Date.now();
    if(statsCountedToken!==playbackToken){const item=statsTrack(currentId); item.playCount=(Number(item.playCount)||0)+1; item.lastPlayed=new Date().toISOString(); const day=new Date().toISOString().slice(0,10); item.days[day]=(Number(item.days[day])||0)+1; statsCountedToken=playbackToken; saveListeningStats();}
    if (statsTickTimer) clearInterval(statsTickTimer);
    statsTickTimer=setInterval(()=>{ if(!isPlaying||statsSessionToken!==playbackToken){stopStatsSession();return;} const now=Date.now(); const elapsed=Math.max(0,Math.min(5,Math.floor((now-statsLastTick)/1000))); statsLastTick=now; if(elapsed){statsTrack(currentId).totalSeconds+=elapsed;saveListeningStats();} },1000);
  }
  function stopStatsSession() {
    if (statsTickTimer) { clearInterval(statsTickTimer); statsTickTimer=null; }
    if (statsSessionToken!==null && statsLastTick && currentId) {
      const elapsed=Math.max(0,Math.min(5,Math.floor((Date.now()-statsLastTick)/1000)));
      if(elapsed) statsTrack(currentId).totalSeconds+=elapsed;
      saveListeningStats();
    }
    statsSessionToken=null; statsLastTick=0;
  }
  function formatListeningTime(seconds) {
    const mins=Math.floor((Number(seconds)||0)/60); const hours=Math.floor(mins/60);
    return hours ? `${hours}時間${mins%60}分` : `${mins}分`;
  }
  function localDateKey(date = new Date()) { const y=date.getFullYear(); const m=String(date.getMonth()+1).padStart(2,"0"); const d=String(date.getDate()).padStart(2,"0"); return `${y}-${m}-${d}`; }
  let dailyPick = null;
  function chooseDailyPick(force = false) {
    if (!songs.length) { dailyPick=null; renderDailyPick(); return; }
    const today=localDateKey();
    const stored=safeRead(STORAGE.dailyPick,null);
    const validStored=stored && stored.date===today && typeof stored.id==="string" && songs.some(song=>song.id===stored.id);
    if (!force && validStored) dailyPick=stored;
    else {
      const previousId=stored && stored.id;
      let candidates=songs.filter(song=>song.id!==previousId);
      if(!candidates.length)candidates=songs.slice();
      const now=Date.now();
      const weighted=candidates.map(song=>{
        const stat=(listeningStats.tracks||{})[song.id]||{};
        const plays=Math.max(0,Number(stat.playCount)||0);
        const last=stat.lastPlayed ? Date.parse(stat.lastPlayed) : 0;
        const daysSince=last>0 ? Math.max(0,(now-last)/86400000) : 365;
        // Unplayed and long-unheard tracks receive more weight; frequently played tracks remain eligible.
        let weight=1 + (plays===0 ? 3 : 0) + Math.min(4,daysSince/14);
        weight*=1/(1+Math.log2(plays+1)*0.45);
        if(favorites.has(song.id)) weight*=1.2;
        return {song,weight:Math.max(0.15,weight)};
      });
      const total=weighted.reduce((sum,item)=>sum+item.weight,0);
      let pick=Math.random()*total, chosen=weighted[weighted.length-1].song;
      for(const item of weighted){pick-=item.weight;if(pick<=0){chosen=item.song;break;}}
      dailyPick={date:today,id:chosen.id};
      try { localStorage.setItem(STORAGE.dailyPick,JSON.stringify(dailyPick)); } catch {}
    }
    renderDailyPick();
  }
  function renderDailyPick() {
    const title=$("daily-pick-song-title"),meta=$("daily-pick-song-meta"),date=$("daily-pick-date"),reason=$("daily-pick-reason");
    if(!title)return;
    const song=dailyPick && songs.find(item=>item.id===dailyPick.id);
    if(!song){title.textContent="まだ曲が登録されていません";meta.textContent="ADD TRACKS TO YOUR LIBRARY";reason.textContent="曲を登録すると、今日の1曲を選べます。";$ ("daily-pick-play").disabled=true;return;}
    title.textContent=song.title||song.id;
    meta.textContent=`${getPlatform(song)==="niconico"?"NICONICO":"YOUTUBE"} · ${song.category||"未分類"}`;
    date.textContent=dailyPick.date===localDateKey()?"TODAY":dailyPick.date;
    const stats=listeningStats.tracks && listeningStats.tracks[song.id];
    const plays=stats ? Number(stats.playCount)||0 : 0;
    const last=stats && stats.lastPlayed ? Date.parse(stats.lastPlayed) : 0;
    const days=last>0 ? Math.floor((Date.now()-last)/86400000) : null;
    if(plays===0) reason.textContent="まだ再生していない曲。今日、新しいお気に入りに出会えるかも。";
    else if(days!==null && days>=30) reason.textContent=`最後に聴いたのは約${days}日前。久しぶりに聴いてみよう。`;
    else if(favorites.has(song.id)) reason.textContent=`お気に入りの1曲。これまで${plays}回再生しています。`;
    else reason.textContent=`これまで${plays}回再生。今日はこの曲を聴いてみよう。`;
    $("daily-pick-play").disabled=false;
  }

  function renderStatistics() {
    const entries=Object.entries(listeningStats.tracks||{}).map(([id,data])=>({id,...data}));
    const plays=entries.reduce((sum,item)=>sum+(Number(item.playCount)||0),0);
    const seconds=entries.reduce((sum,item)=>sum+(Number(item.totalSeconds)||0),0);
    const listened=entries.filter(item=>(Number(item.playCount)||0)>0).length;
    $("stats-play-count").textContent=plays.toLocaleString("ja-JP");
    $("stats-listening-time").textContent=formatListeningTime(seconds);
    $("stats-track-count").textContent=listened.toLocaleString("ja-JP");
    const ranking=$("stats-top-tracks"); ranking.replaceChildren();
    const top=entries.sort((a,b)=>(Number(b.playCount)||0)-(Number(a.playCount)||0)||(Number(b.totalSeconds)||0)-(Number(a.totalSeconds)||0)).slice(0,10);
    if(!top.length){ranking.innerHTML='<div class="empty">再生するとランキングが表示されます。</div>';}
    top.forEach((item,index)=>{const song=songs.find(track=>track.id===item.id)||history.find(track=>track.id===item.id)||{title:item.id};const row=document.createElement("div");row.className="stats-rank-row";const rank=document.createElement("span");rank.className="stats-rank-number";rank.textContent=String(index+1).padStart(2,"0");const info=document.createElement("span");info.className="stats-rank-info";const title=document.createElement("strong");title.textContent=song.title||item.id;const meta=document.createElement("small");meta.textContent=`${getPlatform(song)==="niconico"?"NICONICO":"YOUTUBE"} · ${formatListeningTime(item.totalSeconds)}`;info.append(title,meta);const value=document.createElement("span");value.className="stats-rank-value";value.textContent=`${Number(item.playCount)||0} 回`;row.append(rank,info,value);ranking.append(row);});
    const chart=$("stats-week-chart");chart.replaceChildren();const maxDate=new Date();maxDate.setHours(0,0,0,0);const days=[];for(let i=6;i>=0;i--){const d=new Date(maxDate);d.setDate(d.getDate()-i);const key=d.toISOString().slice(0,10);let value=0;entries.forEach(item=>{value+=(Number(item.days&&item.days[key])||0);});days.push({key,label:["日","月","火","水","木","金","土"][d.getDay()],value});}const max=Math.max(1,...days.map(d=>d.value));days.forEach(day=>{const col=document.createElement("div");col.className="stats-day";const count=document.createElement("small");count.textContent=`${day.value}回`;const wrap=document.createElement("div");wrap.className="stats-day-bar-wrap";const bar=document.createElement("div");bar.className="stats-day-bar";bar.style.height=`${Math.max(2,day.value/max*94)}px`;bar.title=`${day.key}: ${day.value}回`;wrap.append(bar);const label=document.createElement("strong");label.textContent=day.label;col.append(count,wrap,label);chart.append(col);});
  }

  function showToast(message) {
    $("toast").textContent = message;
    $("toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2500);
  }
  function getPreviousTrack() {
    if (history.length > 1) return history[1];
    return null;
  }
  function playPreviousTrack() {
    const previous = getPreviousTrack();
    if (previous) playTrack(previous.id, previous.title, true);
    else showToast("前の曲はありません");
  }
  let timelineTimer = null;
  let timelineSeeking = false;
  function formatPlaybackTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const value = Math.floor(seconds);
    const hours = Math.floor(value / 3600);
    const minutes = Math.floor((value % 3600) / 60);
    const secs = value % 60;
    return hours ? `${hours}:${String(minutes).padStart(2,"0")}:${String(secs).padStart(2,"0")}` : `${minutes}:${String(secs).padStart(2,"0")}`;
  }
  function updatePlaybackTimeline() {
    const slider = $("timeline-seek");
    if (!slider) return;
    const supported = activePlatform === "youtube" && !!player && apiReady;
    slider.disabled = !supported;
    $("timeline-note").textContent = supported ? "バーを動かして再生位置を変更" : (activePlatform === "niconico" ? "ニコニコ動画ではシーク操作に対応していません" : "YouTube再生時にシークできます");
    if (!supported) {
      if (!timelineSeeking) slider.value = "0";
      $("timeline-current").textContent = "0:00";
      $("timeline-duration").textContent = "0:00";
      return;
    }
    try {
      const duration = player.getDuration();
      const current = player.getCurrentTime();
      if (!Number.isFinite(duration) || duration <= 0) return;
      $("timeline-current").textContent = formatPlaybackTime(current);
      $("timeline-duration").textContent = formatPlaybackTime(duration);
      if (!timelineSeeking) slider.value = String(Math.round(Math.max(0,Math.min(1,current/duration))*1000));
    } catch {}
  }
  function startPlaybackTimeline() {
    if (timelineTimer !== null) clearInterval(timelineTimer);
    timelineTimer = setInterval(updatePlaybackTimeline, 500);
    updatePlaybackTimeline();
  }
  function openExpandedPlayer() {
    if (!currentId) { showToast("先に曲を再生してください"); return; }
    const track = songs.find(item => item.id === currentId) || history.find(item => item.id === currentId);
    const image = $("expanded-art-image");
    const mark = $("expanded-art-mark");
    if (activePlatform === "youtube" && currentId) {
      image.onload = () => { image.classList.add("loaded"); mark.style.display = "none"; };
      image.onerror = () => { image.classList.remove("loaded"); mark.style.display = "block"; };
      image.src = `https://img.youtube.com/vi/${encodeURIComponent(currentId)}/hqdefault.jpg`;
    } else {
      image.removeAttribute("src"); image.classList.remove("loaded"); mark.style.display = "block";
    }
    $("expanded-title").textContent = currentTitle || "曲を選択してください";
    $("expanded-sub").textContent = `${activePlatform === "niconico" ? "NICONICO" : "YOUTUBE"} · ${track?.category || "EVE PLAYER"}`;
    $("expanded-play-pause").textContent = isPlaying ? "Ⅱ" : "▶";
    $("expanded-favorite").textContent = favorites.has(currentId) ? "♥" : "♡";
    $("expanded-player").classList.add("open");
    $("expanded-player").setAttribute("aria-hidden", "false");
    updatePlaybackTimeline();
  }
  function closeExpandedPlayer() {
    $("expanded-player").classList.remove("open");
    $("expanded-player").setAttribute("aria-hidden", "true");
  }
  function updateMediaSession() {
    if (!("mediaSession" in navigator)) return;
    try {
      const track = songs.find(item => item.id === currentId) || history.find(item => item.id === currentId);
      if ("MediaMetadata" in window && track) {
        const artwork = getPlatform(track) === "youtube" ? [{src:`https://img.youtube.com/vi/${encodeURIComponent(track.id)}/hqdefault.jpg`,sizes:"480x360",type:"image/jpeg"}] : [];
        navigator.mediaSession.metadata = new MediaMetadata({title:currentTitle || track.title || "EVE PLAYER",artist:track.category || "EVE PLAYER",album:"EVE PLAYER",artwork});
      }
      navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
    } catch {}
  }
  function setupMediaSession() {
    if (!("mediaSession" in navigator)) return;
    const actions = {play:()=>togglePlayback(),pause:()=>togglePlayback(),nexttrack:()=>playNextTrack(),previoustrack:()=>playPreviousTrack()};
    Object.entries(actions).forEach(([action,handler])=>{try{navigator.mediaSession.setActionHandler(action,handler);}catch{}});
  }

  function updateMiniPlayer() {
    const mini = $("mini-player");
    if (!mini) return;
    const activeScreen = document.querySelector(".screen.active");
    const onPlayerScreen = activeScreen && activeScreen.id === "player-screen";
    const visible = Boolean(currentId) && !onPlayerScreen;
    mini.classList.toggle("visible", visible);
    document.body.classList.toggle("has-mini-player", visible);
    $("mini-title").textContent = currentTitle || "曲を選択してください";
    $("mini-sub").textContent = `${activePlatform === "niconico" ? "NICONICO" : "YOUTUBE"} · ${isPlaying ? "PLAYING" : "PAUSED"}`;
    $("mini-play-pause").textContent = isPlaying ? "Ⅱ" : "▶";
    if ($("expanded-player").classList.contains("open")) {
      $("expanded-title").textContent = currentTitle || "曲を選択してください";
      $("expanded-play-pause").textContent = isPlaying ? "Ⅱ" : "▶";
      $("expanded-favorite").textContent = currentId && favorites.has(currentId) ? "♥" : "♡";
    }
    updateMediaSession();
  }
  function showScreen(name) {
    const actual = name === "playlists" ? "playlists" : name;
    ["home","player","library","history","statistics","favorites","playlists","playlist-detail","song-detail","smart-playlists","settings"].forEach(screen => {
      $(`${screen}-screen`).classList.toggle("active", actual === screen);
    });
    window.scrollTo({top:0,behavior:"smooth"});
    updateMiniPlayer();
    if(name === "statistics") renderStatistics();
    if(name === "smart-playlists") renderSmartPlaylists();
    if(name === "home") chooseDailyPick(false);
  }
  function closeMenu() {
    $("menu-backdrop").classList.remove("open");
    $("menu-backdrop").setAttribute("aria-hidden", "true");
    $("menu-open").setAttribute("aria-expanded", "false");
  }
  function openMenu() {
    $("menu-backdrop").classList.add("open");
    $("menu-backdrop").setAttribute("aria-hidden", "false");
    $("menu-open").setAttribute("aria-expanded", "true");
  }
  function navigateMenu(target) {
    closeMenu();
    showScreen(target);
  }
  function setTheme(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    document.documentElement.style.setProperty("--accent", hex);
    document.documentElement.style.setProperty("--accent-rgb", `${r},${g},${b}`);
    document.documentElement.style.setProperty("--glow", `rgba(${r},${g},${b},.22)`);
    $("color-picker").value = hex;
    document.querySelectorAll(".swatch").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.color.toLowerCase() === hex.toLowerCase()));
    });
    try { localStorage.setItem(STORAGE.theme, hex); } catch {}
  }
  function extractYouTubeId(value) {
    const raw = value.trim();
    if (/^[\w-]{11}$/.test(raw)) return raw;
    try {
      const url = new URL(raw);
      if (url.hostname === "youtu.be") return url.pathname.slice(1).split("/")[0];
      if (url.hostname === "youtube.com" || url.hostname.endsWith(".youtube.com")) {
        if (url.pathname === "/watch") return url.searchParams.get("v");
        const match = url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/);
        if (match) return match[1];
      }
    } catch {}
    return null;
  }
  function extractNiconicoId(value) {
    const raw = value.trim();
    if (/^(sm|so)\d+$/.test(raw)) return raw;
    try {
      const url = new URL(raw);
      if (url.hostname === "nico.ms" || url.hostname === "nicovideo.jp" || url.hostname.endsWith(".nicovideo.jp")) {
        const match = url.pathname.match(/^\/watch\/((?:sm|so)\d+)/);
        if (match) return match[1];
      }
    } catch {}
    return null;
  }
  function renderSongs() {
    $("song-count").textContent = `${songs.length} TRACKS`;
    $("home-track-count").textContent = `${songs.length} TRACKS · YOUTUBE + NICONICO`;
    const root = $("song-list");
    root.replaceChildren();
    const query = songSearchQuery.trim().toLocaleLowerCase();
    const filtered = songs.map((song,index) => ({song,index})).filter(({song}) => {
      const platform = getPlatform(song);
      if (platformFilter !== "all" && platform !== platformFilter) return false;
      if (!query) return true;
      return [song.title, song.id, song.category, platform].some(value => String(value || "").toLocaleLowerCase().includes(query));
    });
    $("search-summary").textContent = query || platformFilter !== "all"
      ? `${filtered.length} / ${songs.length} TRACKS FOUND`
      : `${songs.length} TRACKS IN YOUR LIBRARY`;
    $("search-clear").hidden = !songSearchQuery;
    if (!songs.length) {
      root.innerHTML = '<div class="empty">楽曲がありません。YouTubeまたはニコニコ動画のURLを追加してください。</div>';
      return;
    }
    if (!filtered.length) {
      root.innerHTML = '<div class="empty">該当する曲が見つかりませんでした。検索語やサービスの絞り込みを変更してみてください。</div>';
      return;
    }
    filtered.forEach(({song,index}) => {
      const wrap = document.createElement("div"); wrap.className = "swipe-container";
      const deleteAction = document.createElement("button"); deleteAction.className = "swipe-delete-action"; deleteAction.type = "button"; deleteAction.innerHTML = "<span>▤</span><span>削除</span>";
      deleteAction.addEventListener("click", () => requestSongDelete(song, row));
      const row = document.createElement("div"); row.className = "song-row swipe-delete-enabled"; row.style.cursor = "pointer";
      const number = document.createElement("span"); number.className = "song-index"; number.textContent = String(index+1).padStart(3,"0");
      const info = document.createElement("div"); info.className = "song-info";
      const title = document.createElement("span"); title.className = "song-title"; title.textContent = song.title || "Music track";
      const id = document.createElement("span"); id.className = "song-id"; id.textContent = `${getPlatform(song) === "niconico" ? "NICONICO" : "YOUTUBE"} · ${song.category || ""} · ${song.id}`;
      const favorite = document.createElement("button"); favorite.className = "favorite-btn"; favorite.type = "button";
      favorite.textContent = favorites.has(song.id) ? "♥" : "♡";
      favorite.setAttribute("aria-label", favorites.has(song.id) ? "お気に入りから削除" : "お気に入りに追加");
      favorite.setAttribute("aria-pressed", String(favorites.has(song.id)));
      favorite.addEventListener("click", event => { event.stopPropagation(); toggleFavorite(song.id); });
      const add = document.createElement("button"); add.className = "song-actions-btn"; add.type = "button"; add.textContent = "追加 ▾"; add.title = "追加先を選択";
      add.addEventListener("click", event => { event.stopPropagation(); openSongActions(song); });
      info.append(title,id); row.append(number,info,add,favorite);
      attachSwipeToDelete(row, song, wrap);
      row.addEventListener("click", event => {
        if (Date.now() < suppressSongClickUntil || event.target === favorite || event.target === add) return;
        if (row.classList.contains("swipe-ready")) { closeOpenedSwipe(); return; }
        openSongDetail(song, "library");
      });
      wrap.append(deleteAction,row); root.append(wrap);
    });
  }

  function setPlatformFilter(value) {
    platformFilter = value;
    document.querySelectorAll("[data-platform-filter]").forEach(button => {
      const active = button.dataset.platformFilter === value;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    renderSongs();
  }
  function toggleFavorite(id) {
    if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
    try { localStorage.setItem(STORAGE.favorites, JSON.stringify([...favorites])); }
    catch { showToast("お気に入りを保存できませんでした"); }
    renderSongs(); renderFavorites();
    showToast(favorites.has(id) ? "お気に入りに追加しました" : "お気に入りから削除しました");
  }
  function closeOpenedSwipe() {
    if (openedSwipeRow) {
      openedSwipeRow.classList.remove("swipe-ready");
      const wrap = openedSwipeRow.closest(".swipe-container");
      if (wrap) wrap.classList.remove("swipe-revealed");
      openedSwipeRow = null;
    }
  }
  function attachSwipeToDelete(row, song, wrap) {
    let startX = 0, startY = 0, tracking = false, horizontal = false, currentDx = 0, activePointerId = null;
    const revealWidth = 88;
    row.addEventListener("pointerdown", event => {
      if (event.target.closest("button")) return;
      startX = event.clientX; startY = event.clientY; tracking = true; horizontal = false; activePointerId = event.pointerId; currentDx = row.classList.contains("swipe-ready") ? -revealWidth : 0;
      row.style.transition = "none";
    });
    row.addEventListener("pointermove", event => {
      if (!tracking) return;
      const dx = event.clientX - startX, dy = event.clientY - startY;
      if (!horizontal && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy) * 1.15) { horizontal = true; try { row.setPointerCapture(event.pointerId); } catch {} }
      if (!horizontal) return;
      event.preventDefault();
      const base = row.classList.contains("swipe-ready") ? -revealWidth : 0;
      const next = Math.max(-revealWidth, Math.min(0, base + dx));
      row.style.transform = `translateX(${next}px)`;
      currentDx = next;
      if (next < -8) wrap.classList.add("swipe-revealed");
    });
    const finish = () => {
      if (!tracking) return;
      tracking = false;
      row.style.transition = "";
      const reveal = currentDx <= -revealWidth * .42;
      if (reveal) {
        if (openedSwipeRow && openedSwipeRow !== row) closeOpenedSwipe();
        row.classList.add("swipe-ready"); wrap.classList.add("swipe-revealed"); openedSwipeRow = row;
      } else {
        row.classList.remove("swipe-ready"); wrap.classList.remove("swipe-revealed");
        if (openedSwipeRow === row) openedSwipeRow = null;
      }
      row.style.transform = "";
      // A normal tap must remain a tap. Suppress the following synthetic click
      // only when the pointer actually performed a horizontal swipe.
      if (horizontal || Math.abs(currentDx) > 2) {
        suppressSongClickUntil = Date.now() + 420;
      }
    };
    row.addEventListener("pointerup", finish);
    row.addEventListener("pointercancel", finish);
    row.addEventListener("click", event => {
      if (row.classList.contains("swipe-ready") && !event.target.closest("button")) { closeOpenedSwipe(); event.stopPropagation(); }
    }, true);
  }
  function requestSongDelete(song, row) {
    pendingDelete = {song, row};
    $("confirm-title").textContent = "曲を削除しますか？";
    $("confirm-message").textContent = `「${song.title || "この曲"}」を曲一覧から削除します。お気に入りとプレイリストからも削除されます。`;
    $("confirm-backdrop").classList.add("open");
    $("confirm-backdrop").setAttribute("aria-hidden", "false");
  }
  function closeConfirm() {
    $("confirm-backdrop").classList.remove("open");
    $("confirm-backdrop").setAttribute("aria-hidden", "true");
    if (pendingDelete && pendingDelete.row) { pendingDelete.row.classList.remove("swipe-ready"); const wrap=pendingDelete.row.closest(".swipe-container"); if(wrap)wrap.classList.remove("swipe-revealed"); }
    pendingDelete = null; closeOpenedSwipe();
  }
  function confirmSongDelete() {
    if (!pendingDelete) return;
    const {song} = pendingDelete;
    songs = songs.filter(item => item.id !== song.id);
    favorites.delete(song.id);
    playlists.forEach(list => { list.trackIds = list.trackIds.filter(id => id !== song.id); });
    playQueue = playQueue.filter(item => item.id !== song.id); saveQueue();
    savePlaylists();
    try { localStorage.setItem(STORAGE.favorites, JSON.stringify([...favorites])); } catch {}
    closeConfirm(); save(); renderSongs(); renderFavorites(); renderPlaylists(); renderQueue();
    if (activePlaylistId) renderPlaylistDetail(activePlaylistId);
    showToast("曲を削除しました");
  }
  function getSmartPlaylistItems(type) {
    const statFor = song => listeningStats.tracks && listeningStats.tracks[song.id] ? listeningStats.tracks[song.id] : {};
    const byLastPlayed = (a,b) => (Date.parse(statFor(a).lastPlayed)||0) - (Date.parse(statFor(b).lastPlayed)||0);
    if (type === "recent") return songs.slice(-20).reverse();
    if (type === "most") return [...songs].sort((a,b)=>(Number(statFor(b).playCount)||0)-(Number(statFor(a).playCount)||0)).filter(song=>(Number(statFor(song).playCount)||0)>0).slice(0,30);
    if (type === "rare") return [...songs].sort((a,b)=>(Number(statFor(a).playCount)||0)-(Number(statFor(b).playCount)||0)).slice(0,30);
    if (type === "favorites") return songs.filter(song=>favorites.has(song.id));
    if (type === "unrecent") return [...songs].sort(byLastPlayed).slice(0,30);
    return [];
  }
  function playSmartPlaylist(type) {
    const items=getSmartPlaylistItems(type);
    if(!items.length){showToast("この条件に合う曲はまだありません");return;}
    randomPool=items; randomScopeKey=`smart:${type}`; randomCycle={scopeKey:"",order:[],played:[]}; playRandom();
  }
  function evaluateSmartCondition(song, condition) {
    if (!condition || condition.field === "none") return true;
    const stat = listeningStats.tracks && listeningStats.tracks[song.id] ? listeningStats.tracks[song.id] : {};
    const expected = String(condition.value ?? "").trim();
    if (condition.field === "favorite") {
      const actual = favorites.has(song.id), wanted = /^(true|yes|はい|お気に入り)$/i.test(expected);
      return condition.op === "isNot" ? actual !== wanted : actual === wanted;
    }
    if (condition.field === "playCount") {
      const actual = Number(stat.playCount) || 0, n = Number(expected);
      if (!Number.isFinite(n) || n < 0) return false;
      if (condition.op === "gte") return actual >= n;
      if (condition.op === "lte") return actual <= n;
      if (condition.op === "isNot") return actual !== n;
      return actual === n;
    }
    if (condition.field === "platform") {
      const actual = getPlatform(song);
      const normalized = /nico/i.test(expected) ? "niconico" : /youtube|you/i.test(expected) ? "youtube" : expected.toLowerCase();
      return condition.op === "isNot" ? actual !== normalized : actual === normalized;
    }
    if (condition.field === "category") {
      const actual = String(song.category || "").toLowerCase();
      return condition.op === "isNot" ? !actual.includes(expected.toLowerCase()) : actual.includes(expected.toLowerCase());
    }
    return true;
  }
  function getCustomSmartItems(rule) {
    const conditions = (rule.conditions || []).filter(c => c && c.field !== "none");
    if (!conditions.length) return [];
    return songs.filter(song => rule.logic === "any" ? conditions.some(c => evaluateSmartCondition(song,c)) : conditions.every(c => evaluateSmartCondition(song,c)));
  }
  function saveCustomSmartRules() {
    try { localStorage.setItem(STORAGE.smartRules, JSON.stringify(customSmartRules)); }
    catch { showToast("スマートプレイリストを保存できませんでした"); }
  }
  function playCustomSmartPlaylist(id) {
    const rule = customSmartRules.find(item => item.id === id); if (!rule) return;
    const items = getCustomSmartItems(rule);
    if (!items.length) { showToast("この条件に合う曲はありません"); return; }
    randomPool = items; randomScopeKey = `smart-custom:${id}`; randomCycle = {scopeKey:"",order:[],played:[]}; playRandom();
  }
  let smartSortMode = safeRead(STORAGE.smartSort, "manual");
  let draggedSmartRuleId = null;
  function saveSmartSortMode() { try { localStorage.setItem(STORAGE.smartSort, smartSortMode); } catch {} }
  function getOrderedCustomSmartRules() {
    const list = [...customSmartRules];
    list.sort((a,b) => Number(!!b.pinned)-Number(!!a.pinned));
    if (smartSortMode === "name") list.sort((a,b) => Number(!!b.pinned)-Number(!!a.pinned) || a.name.localeCompare(b.name,"ja"));
    else if (smartSortMode === "created-new") list.sort((a,b) => Number(!!b.pinned)-Number(!!a.pinned) || (b.createdAt||0)-(a.createdAt||0));
    else if (smartSortMode === "created-old") list.sort((a,b) => Number(!!b.pinned)-Number(!!a.pinned) || (a.createdAt||0)-(b.createdAt||0));
    else list.sort((a,b) => Number(!!b.pinned)-Number(!!a.pinned) || (a.order??0)-(b.order??0));
    return list;
  }
  function moveSmartRule(dragId, targetId) {
    if (!dragId || !targetId || dragId === targetId || smartSortMode !== "manual") return;
    const ordered = getOrderedCustomSmartRules();
    const from = ordered.findIndex(x=>x.id===dragId), to = ordered.findIndex(x=>x.id===targetId);
    if (from<0 || to<0) return;
    const [item]=ordered.splice(from,1); ordered.splice(to,0,item);
    ordered.forEach((rule,index)=>rule.order=index);
    saveCustomSmartRules(); renderCustomSmartPlaylists();
  }
  function renderCustomSmartPlaylists() {
    const root = $("custom-smart-playlists"); if (!root) return;
    root.replaceChildren();
    const sort = $("smart-playlist-sort"); if(sort) sort.value=smartSortMode;
    if (!customSmartRules.length) { const empty=document.createElement("p"); empty.className="empty"; empty.textContent="作成したスマートプレイリストはここに表示されます。"; root.append(empty); return; }
    getOrderedCustomSmartRules().forEach(rule => {
      const items=getCustomSmartItems(rule), card=document.createElement("article"); card.className="custom-smart-card";
      card.draggable = smartSortMode === "manual";
      card.dataset.smartRuleId = rule.id;
      card.addEventListener("dragstart", event=>{draggedSmartRuleId=rule.id;card.classList.add("is-dragging");event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",rule.id);});
      card.addEventListener("dragend",()=>{draggedSmartRuleId=null;card.classList.remove("is-dragging");root.querySelectorAll(".drag-over").forEach(el=>el.classList.remove("drag-over"));});
      card.addEventListener("dragover",event=>{if(smartSortMode!=="manual")return;event.preventDefault();card.classList.add("drag-over");});
      card.addEventListener("dragleave",()=>card.classList.remove("drag-over"));
      card.addEventListener("drop",event=>{event.preventDefault();card.classList.remove("drag-over");moveSmartRule(draggedSmartRuleId||event.dataTransfer.getData("text/plain"),rule.id);});
      const info=document.createElement("div"), title=document.createElement("strong"), desc=document.createElement("small"), actions=document.createElement("div");
      title.textContent=rule.name; desc.textContent=`${items.length} TRACKS · ${rule.logic==="any"?"いずれか一致":"すべて一致"}`; info.append(title,desc);
      const play=document.createElement("button"); play.type="button"; play.className="primary-btn"; play.textContent="▶ シャッフル"; play.disabled=!items.length; play.addEventListener("click",()=>playCustomSmartPlaylist(rule.id));
      const edit=document.createElement("button"); edit.type="button"; edit.className="queue-clear"; edit.textContent="編集"; edit.addEventListener("click",()=>beginEditSmartRule(rule.id));
      const pin=document.createElement("button"); pin.type="button"; pin.className="queue-clear"; pin.textContent=rule.pinned?"★ 固定中":"☆ 固定"; pin.setAttribute("aria-pressed",String(!!rule.pinned)); pin.addEventListener("click",()=>{rule.pinned=!rule.pinned;saveCustomSmartRules();renderCustomSmartPlaylists();});
      const duplicate=document.createElement("button"); duplicate.type="button"; duplicate.className="queue-clear"; duplicate.textContent="複製"; duplicate.addEventListener("click",()=>{const copy={...rule,id:`smart-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name:`${rule.name} COPY`.slice(0,40),conditions:rule.conditions.map(c=>({...c})),pinned:false,createdAt:Date.now(),order:customSmartRules.length};customSmartRules.push(copy);saveCustomSmartRules();renderCustomSmartPlaylists();showToast("スマートプレイリストを複製しました");});
      const remove=document.createElement("button"); remove.type="button"; remove.className="queue-clear"; remove.textContent="削除"; remove.addEventListener("click",()=>{if(!confirm(`「${rule.name}」を削除しますか？`))return;customSmartRules=customSmartRules.filter(x=>x.id!==rule.id);if(editingSmartRuleId===rule.id)resetSmartRuleForm();saveCustomSmartRules();renderCustomSmartPlaylists();});
      actions.className="custom-smart-actions"; actions.append(play,edit,pin,duplicate,remove); card.append(info,actions); root.append(card);
    });
  }
  function setSmartConditionForm(index, condition) {
    $(`smart-rule-field-${index}`).value=condition?.field || (index===1?"favorite":"none");
    $(`smart-rule-op-${index}`).value=condition?.op || "is";
    $(`smart-rule-value-${index}`).value=condition?.value ?? (index===1?"true":"");
  }
  function beginEditSmartRule(id) {
    const rule=customSmartRules.find(item=>item.id===id); if(!rule)return;
    editingSmartRuleId=id; $("smart-rule-name").value=rule.name; $("smart-rule-logic").value=rule.logic;
    setSmartConditionForm(1,rule.conditions[0]); setSmartConditionForm(2,rule.conditions[1]);
    $("smart-builder-heading").textContent="EDIT SMART PLAYLIST";
    $("smart-rule-submit").textContent="変更を保存"; $("smart-rule-cancel").hidden=false;
    updateSmartRulePreview(); $("smart-rule-name").focus();
  }
  function resetSmartRuleForm() {
    editingSmartRuleId=null; $("smart-builder-form").reset();
    setSmartConditionForm(1,{field:"favorite",op:"is",value:"true"});
    setSmartConditionForm(2,{field:"none",op:"is",value:""});
    $("smart-builder-heading").textContent="CREATE YOUR SMART PLAYLIST";
    $("smart-rule-submit").textContent="＋　スマートプレイリストを作成"; $("smart-rule-cancel").hidden=true;
    updateSmartRulePreview();
  }
  function readSmartRuleForm() {
    return {name:$("smart-rule-name").value.trim(),logic:$("smart-rule-logic").value,
      conditions:[1,2].map(i=>({field:$(`smart-rule-field-${i}`).value,op:$(`smart-rule-op-${i}`).value,value:$(`smart-rule-value-${i}`).value.trim()})).filter(c=>c.field!=="none")};
  }
  function validateSmartRule(rule) {
    if(!rule.name || !rule.conditions.length){showToast("名前と条件を入力してください");return false;}
    if(rule.conditions.some(c=>c.field!=="favorite" && !c.value)){showToast("条件の値を入力してください");return false;}
    if(rule.conditions.some(c=>c.field==="playCount" && (!Number.isFinite(Number(c.value)) || Number(c.value)<0))){showToast("再生回数には0以上の数字を入力してください");return false;}
    if(rule.conditions.some(c=>c.field==="favorite" && !/^(true|false|yes|no|はい|いいえ|お気に入り|非お気に入り)$/i.test(c.value))){showToast("お気に入りの値は true または false にしてください");return false;}
    if(!["all","any"].includes(rule.logic)){showToast("条件の組み合わせを確認してください");return false;}
    return true;
  }
  function updateSmartRulePreview() {
    const preview=$("smart-builder-preview"); if(!preview)return;
    const rule=readSmartRuleForm();
    if(!rule.conditions.length || rule.conditions.some(c=>c.field!=="favorite"&&!c.value)){preview.textContent="条件に一致する曲：条件を入力してください";return;}
    preview.textContent=`条件に一致する曲：${getCustomSmartItems(rule).length}曲`;
  }

  function createCustomSmartPlaylist(event) {
    event.preventDefault(); const rule=readSmartRuleForm(); if(!validateSmartRule(rule))return;
    if(editingSmartRuleId) {
      const target=customSmartRules.find(item=>item.id===editingSmartRuleId);
      if(!target){resetSmartRuleForm();return;}
      Object.assign(target,rule); saveCustomSmartRules(); resetSmartRuleForm(); renderCustomSmartPlaylists(); showToast("スマートプレイリストを更新しました");
    } else {
      customSmartRules.push({id:`smart-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,...rule,createdAt:Date.now(),order:Math.max(-1,...customSmartRules.map(x=>Number.isFinite(x.order)?x.order:-1))+1,pinned:false});
      saveCustomSmartRules(); resetSmartRuleForm(); renderCustomSmartPlaylists(); showToast("スマートプレイリストを作成しました");
    }
  }

  function renderSmartPlaylists() {
    const root=$("smart-playlist-grid"); if(!root)return; root.replaceChildren();
    const definitions=[
      {id:"recent",title:"RECENTLY ADDED",desc:"ライブラリの末尾に追加された20曲",symbol:"＋"},
      {id:"most",title:"MOST PLAYED",desc:"再生回数の多い曲",symbol:"↗"},
      {id:"rare",title:"RARELY PLAYED",desc:"再生回数が少ない曲",symbol:"◇"},
      {id:"favorites",title:"FAVORITES",desc:"お気に入りに登録した曲",symbol:"♥"},
      {id:"unrecent",title:"NOT RECENTLY PLAYED",desc:"最後に再生した日時が古い曲・未再生の曲",symbol:"◷"}
    ];
    definitions.forEach(def=>{
      const items=getSmartPlaylistItems(def.id); const card=document.createElement("article"); card.className="panel smart-playlist-card";
      const mark=document.createElement("div");mark.className="smart-playlist-symbol";mark.textContent=def.symbol;
      const title=document.createElement("h3");title.textContent=def.title;
      const desc=document.createElement("p");desc.textContent=def.desc;
      const count=document.createElement("span");count.className="panel-count";count.textContent=`${items.length} TRACKS`;
      const play=document.createElement("button");play.type="button";play.className="primary-btn";play.textContent="▶　このリストをシャッフル";play.disabled=!items.length;play.addEventListener("click",()=>playSmartPlaylist(def.id));
      card.append(mark,title,desc,count,play);root.append(card);
    });
    renderCustomSmartPlaylists();
  }

  function renderFavorites() {
    const root = $("favorite-list");
    if (!root) return;
    root.replaceChildren();
    const items = songs.filter(song => favorites.has(song.id));
    $("favorite-count").textContent = `${items.length} TRACKS`;
    if (!items.length) {
      root.innerHTML = '<div class="empty">お気に入りはまだありません。曲一覧の♡を押して追加してください。</div>';
      return;
    }
    items.forEach((song,index) => {
      const row = document.createElement("div"); row.className = "song-row"; row.style.cursor = "pointer";
      const number = document.createElement("span"); number.className = "song-index"; number.textContent = String(index+1).padStart(3,"0");
      const info = document.createElement("div"); info.className = "song-info";
      const title = document.createElement("span"); title.className = "song-title"; title.textContent = song.title || "Music track";
      const meta = document.createElement("span"); meta.className = "song-id"; meta.textContent = `${getPlatform(song) === "niconico" ? "NICONICO" : "YOUTUBE"} · ${song.category || ""} · ${song.id}`;
      const add = document.createElement("button"); add.className = "song-actions-btn"; add.type = "button"; add.textContent = "追加 ▾"; add.title = "追加先を選択";
      add.addEventListener("click", event => { event.stopPropagation(); openSongActions(song); });
      const star = document.createElement("button"); star.className = "favorite-btn active"; star.type = "button"; star.textContent = "♥"; star.setAttribute("aria-label","お気に入りから削除");
      star.addEventListener("click", event => { event.stopPropagation(); toggleFavorite(song.id); });
      info.append(title,meta); row.append(number,info,add,star);
      row.addEventListener("click", event => { if (event.target.closest("button")) return; openSongDetail(song, "favorites"); });
      root.append(row);
    });
  }
  function playRandomFavorites() {
    const items = songs.filter(song => favorites.has(song.id));
    if (!items.length) { showToast("お気に入りに曲がありません"); return; }
    randomPool = items;
    randomScopeKey = "favorites";
    randomCycle = {scopeKey:"",order:[],played:[]};
    playRandom();
  }

  function savePlaylists() {
    try { localStorage.setItem(STORAGE.playlists, JSON.stringify(playlists)); localStorage.setItem("eve_player_v414_folders", JSON.stringify(folders)); }
    catch { showToast("プレイリストを保存できませんでした"); }
  }
  function renderPlaylists() {
    const root = $("playlist-grid"), folderRoot=$("folder-grid"); if (!root || !folderRoot) return;
    $("playlist-count").textContent = `${playlists.length} PLAYLISTS`;
    const sortSelect=$("playlist-sort-select"); if(sortSelect) sortSelect.value=playlistSortMode;
    $("playlist-sort-hint").textContent=playlistSortMode==="manual"?"カードをドラッグして並び替え":"選択した順番で表示中";
    const currentFolder=folders.find(f=>f.id===activeFolderId);
    $("folder-breadcrumb").textContent=currentFolder?`/ ${getFolderPath(currentFolder.id)}`:"/ すべて";
    $("folder-root-button").textContent=currentFolder?"← ひとつ上へ":"すべてのプレイリスト";
    const visibleFolders=folders.filter(f=>(f.parentId||null)===activeFolderId);
    folderRoot.replaceChildren();
    visibleFolders.forEach(folder=>{
      const card=document.createElement("article");card.className="folder-card";
      const title=document.createElement("h3");title.textContent=`▰ ${folder.name}`;
      const count=document.createElement("p");count.textContent=`${folders.filter(x=>x.parentId===folder.id).length} フォルダ · ${playlists.filter(x=>x.folderId===folder.id).length} プレイリスト`;
      const actions=document.createElement("div");actions.className="folder-card-actions";
      const open=document.createElement("button");open.textContent="開く";open.onclick=()=>{activeFolderId=folder.id;renderPlaylists();};
      const rename=document.createElement("button");rename.textContent="名前変更";rename.onclick=()=>{const name=prompt("新しいフォルダ名",folder.name);if(name&&name.trim()){folder.name=name.trim().slice(0,32);savePlaylists();renderPlaylists();}};
      const move=document.createElement("button");move.textContent="移動";move.onclick=()=>moveFolder(folder);
      const remove=document.createElement("button");remove.textContent="削除";remove.onclick=()=>{if(!confirm(`「${folder.name}」を削除しますか？中身はひとつ上に移動します。`))return;folders.filter(x=>x.parentId===folder.id).forEach(x=>x.parentId=folder.parentId||null);playlists.filter(x=>x.folderId===folder.id).forEach(x=>x.folderId=folder.parentId||null);folders=folders.filter(x=>x.id!==folder.id);if(activeFolderId===folder.id)activeFolderId=folder.parentId||null;savePlaylists();renderPlaylists();};
      actions.append(open,rename,move,remove);card.append(title,count,actions);folderRoot.append(card);
    });
    root.replaceChildren();
    const ordered=playlists.filter(x=>(x.folderId||null)===activeFolderId);
    if(playlistSortMode==="name") ordered.sort((a,b)=>a.name.localeCompare(b.name,"ja"));
    else if(playlistSortMode==="created") ordered.sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
    else if(playlistSortMode==="updated") ordered.sort((a,b)=>(b.updatedAt||b.createdAt||0)-(a.updatedAt||a.createdAt||0));
    else ordered.sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned));
    ordered.forEach(list=>{
      const card=document.createElement("article");card.className="playlist-card";card.dataset.playlistId=list.id;
      const heading=document.createElement("h3");heading.textContent=list.name;
      const count=document.createElement("p");count.textContent=`${list.trackIds.length} TRACKS`;
      const description=document.createElement("p");description.textContent=list.description||"説明はまだありません";description.className="playlist-card-description";
      const actions=document.createElement("div");actions.className="playlist-card-actions";
      const open=document.createElement("button");open.textContent="OPEN";open.onclick=()=>{activePlaylistId=list.id;renderPlaylistDetail(list.id);showScreen("playlist-detail");};
      const play=document.createElement("button");play.textContent="▶ RANDOM";play.onclick=()=>playPlaylistRandom(list.id);
      const pin=document.createElement("button");pin.textContent=list.pinned?"★ PINNED":"☆ PIN";if(list.pinned)pin.classList.add("playlist-card-pin");pin.onclick=()=>{list.pinned=!list.pinned;list.updatedAt=Date.now();savePlaylists();renderPlaylists();};
      const move=document.createElement("select");move.className="playlist-move-select";move.setAttribute("aria-label",`${list.name}の移動先`);move.innerHTML='<option value="">移動先...</option><option value="__root">すべて（ルート）</option>';folders.forEach(f=>{if(f.id!==list.folderId){const o=document.createElement("option");o.value=f.id;o.textContent=getFolderPath(f.id);move.append(o);}});move.value="";move.onchange=()=>{if(!move.value)return;list.folderId=move.value==="__root"?null:move.value;list.updatedAt=Date.now();savePlaylists();renderPlaylists();};
      const remove=document.createElement("button");remove.textContent="DELETE";remove.onclick=()=>{if(!confirm(`「${list.name}」を削除しますか？`))return;playlists=playlists.filter(x=>x.id!==list.id);savePlaylists();renderPlaylists();showToast("プレイリストを削除しました");};
      actions.append(open,play,pin,move,remove);card.append(heading,count);if(list.description)card.append(description);card.append(actions);root.append(card);
    });
    if(!visibleFolders.length&&!ordered.length)root.innerHTML='<div class="empty">この場所にはまだ項目がありません。</div>';
  }
  function getFolderPath(id){const names=[];let current=folders.find(f=>f.id===id),guard=0;while(current&&guard++<20){names.unshift(current.name);current=folders.find(f=>f.id===current.parentId);}return names.join(" / ");}
  function moveFolder(folder){const options=folders.filter(f=>f.id!==folder.id&&!getFolderPath(f.id).startsWith(getFolderPath(folder.id)+" / "));const labels=["ひとつ上（ルート）",...options.map(f=>getFolderPath(f.id))];const answer=prompt("移動先を番号で選択:\n"+labels.map((x,i)=>`${i+1}. ${x}`).join("\n"));const n=Number(answer);if(!Number.isInteger(n)||n<1||n>labels.length)return;folder.parentId=n===1?null:options[n-2].id;savePlaylists();renderPlaylists();}
  function renderPlaylistDetail(id) {
    const list = playlists.find(item => item.id === id); if (!list) { showScreen("playlists"); return; }
    $("playlist-detail-title").textContent = list.name;
    const descriptionInput = $("playlist-description-input"); descriptionInput.value = typeof list.description === "string" ? list.description : "";
    $("playlist-description-count").textContent = `${descriptionInput.value.length} / 500`;
    const items = list.trackIds.map(trackId => songs.find(song => song.id === trackId)).filter(Boolean);
    $("playlist-detail-count").textContent = `${items.length} TRACKS`;
    const root = $("playlist-detail-list"); root.replaceChildren();
    if (!items.length) { root.innerHTML = '<div class="empty">このプレイリストにはまだ曲がありません。曲一覧の＋から追加できます。</div>'; return; }
    items.forEach((song,index) => {
      const row=document.createElement("div"); row.className="playlist-track-row";
      const number=document.createElement("span"); number.className="song-index"; number.textContent=String(index+1).padStart(2,"0");
      const info=document.createElement("div"); info.className="song-info";
      const title=document.createElement("span"); title.className="song-title"; title.textContent=song.title||"Music track";
      const meta=document.createElement("span"); meta.className="song-id"; meta.textContent=`${getPlatform(song)==="niconico"?"NICONICO":"YOUTUBE"} · ${song.id}`;
      const remove=document.createElement("button"); remove.className="playlist-remove-btn"; remove.type="button"; remove.textContent="削除"; remove.addEventListener("click",()=>{list.trackIds=list.trackIds.filter(x=>x!==song.id);savePlaylists();renderPlaylistDetail(id);renderPlaylists();});
      info.append(title,meta); row.append(number,info,remove); row.addEventListener("click",event=>{if(event.target===remove)return;openSongDetail(song,"playlist-detail");}); root.append(row);
    });
  }
  function openSongActions(song) {
    actionSongId = song.id;
    $("song-actions-description").textContent = `「${song.title || "この曲"}」の追加先を選んでください。`;
    const select = $("action-playlist-select"); select.replaceChildren();
    const placeholder = document.createElement("option"); placeholder.value = ""; placeholder.textContent = playlists.length ? "プレイリストを選択" : "プレイリストは未作成です"; select.append(placeholder);
    playlists.forEach(list => { const option=document.createElement("option"); option.value=list.id; option.textContent=list.name; select.append(option); });
    $("song-actions-backdrop").classList.add("open"); $("song-actions-backdrop").setAttribute("aria-hidden","false");
  }
  function closeSongActions() { $("song-actions-backdrop").classList.remove("open"); $("song-actions-backdrop").setAttribute("aria-hidden","true"); actionSongId=null; }
  function addSelectedSongToPlaylist() {
    const song=songs.find(item=>item.id===actionSongId); const list=playlists.find(item=>item.id===$("action-playlist-select").value);
    if(!song){closeSongActions();return;}
    if(!list){showToast("プレイリストを選択してください");return;}
    if(list.trackIds.includes(song.id)){showToast("この曲は追加済みです");return;}
    list.trackIds.push(song.id);savePlaylists();renderPlaylists();if(activePlaylistId===list.id)renderPlaylistDetail(list.id);showToast(`「${list.name}」に追加しました`);closeSongActions();
  }
  function openSongDetail(song, from="library") {
    if (!song) return;
    closeOpenedSwipe();
    selectedDetailSongId = song.id; detailReturnScreen = from;
    $("detail-song-title").textContent = song.title || "Music track";
    $("detail-song-meta").textContent = `${getPlatform(song)==="niconico"?"NICONICO":"YOUTUBE"} · ${song.category || "カテゴリ未設定"} · ${song.id}`;
    $("track-note-input").value = getTrackNotes()[getTrackNoteKey(song)] || "";
    updateTrackNoteCount();
    const favorite = favorites.has(song.id);
    $("detail-favorite-button").textContent = favorite ? "♥　お気に入り登録済み" : "♡　お気に入りに追加";
    $("song-edit-form").hidden = true;
    $("edit-song-title").value = song.title || "";
    $("edit-song-category").value = song.category || "";
    showScreen("song-detail");
  }
  function getTrackNotes() { const value=safeRead(STORAGE.notes,{}); return value && typeof value==="object" && !Array.isArray(value) ? value : {}; }
  function getTrackNoteKey(song) { return `${getPlatform(song)}:${song.id}`; }
  function updateTrackNoteCount() { const input=$("track-note-input"); if(input) $("track-note-count").textContent=`${input.value.length} / 2000`; }
  function saveTrackNote() {
    const song=getDetailSong(); if(!song){showToast("対象の曲が見つかりません");return;}
    const notes=getTrackNotes(), key=getTrackNoteKey(song), value=$("track-note-input").value.trim();
    if(value) notes[key]=value; else delete notes[key];
    try { localStorage.setItem(STORAGE.notes,JSON.stringify(notes)); showToast(value?"楽曲メモを保存しました":"空のメモを保存しました"); }
    catch { showToast("メモを保存できませんでした。保存容量を確認してください。"); }
  }
  function deleteTrackNote() {
    const song=getDetailSong(); if(!song)return;
    const notes=getTrackNotes(); delete notes[getTrackNoteKey(song)];
    try { localStorage.setItem(STORAGE.notes,JSON.stringify(notes)); $("track-note-input").value=""; updateTrackNoteCount(); showToast("楽曲メモを削除しました"); }
    catch { showToast("メモを削除できませんでした"); }
  }
  function getDetailSong() { return songs.find(song=>song.id===selectedDetailSongId) || history.find(song=>song.id===selectedDetailSongId); }
  function saveSongEdits(event) {
    event.preventDefault();
    const song=songs.find(item=>item.id===selectedDetailSongId);
    if(!song){showToast("編集対象の曲が見つかりません");return;}
    const title=$("edit-song-title").value.trim();
    const category=$("edit-song-category").value.trim();
    if(!title){showToast("曲名を入力してください");return;}
    song.title=title; song.category=category;
    history=history.map(item=>item.id===song.id?{...item,title,category}:item);
    playQueue=playQueue.map(item=>item.id===song.id?{...item,title,category}:item);
    if(currentId===song.id){currentTitle=title;$("now-title").textContent=title;}
    save(); saveQueue(); renderSongs(); renderFavorites(); renderHistory(); renderQueue();
    $("detail-song-title").textContent=title;
    $("detail-song-meta").textContent=`${getPlatform(song)==="niconico"?"NICONICO":"YOUTUBE"} · ${category || "カテゴリ未設定"} · ${song.id}`;
    $("song-edit-form").hidden=true;
    showToast("曲情報を更新しました");
  }
  function playPlaylistRandom(id) {
    const list=playlists.find(item=>item.id===id); if(!list)return;
    const items=list.trackIds.map(trackId=>songs.find(song=>song.id===trackId)).filter(Boolean);
    if(!items.length){showToast("このプレイリストに曲がありません");return;}
    randomPool=items;
    randomScopeKey=`playlist:${id}`;
    randomCycle={scopeKey:"",order:[],played:[]};
    playRandom();
  }
  function renderHistory() {
    const root = $("history-list"); root.replaceChildren();
    if (!history.length) {
      root.innerHTML = '<div class="empty">再生履歴はまだありません。</div>';
      return;
    }
    history.slice(0,20).forEach((item,index) => {
      const button = document.createElement("button"); button.className = "history-row";
      const number = document.createElement("span"); number.className = "song-index"; number.textContent = String(index+1).padStart(2,"0");
      const info = document.createElement("span"); info.className = "song-info";
      const title = document.createElement("span"); title.className = "song-title"; title.textContent = item.title || "Music track";
      const id = document.createElement("span"); id.className = "song-id"; id.textContent = `${getPlatform(item) === "niconico" ? "NICONICO" : "YOUTUBE"} · ${item.id}`;
      info.append(title,id); button.append(number,info);
      button.addEventListener("click", () => openSongDetail(item,"history"));
      root.append(button);
    });
  }
  function addHistory(id,title,platform) {
    history = history.filter(item => item.id !== id);
    history.unshift({id,title:title || "再生中の曲",platform:platform || "youtube"});
    history = history.slice(0,20);
    save(); renderHistory();
  }
  function updateTitleFromPlayer() {
    if (!player) return;
    const data = player.getVideoData && player.getVideoData();
    if (data && data.title) {
      currentTitle = data.title;
      $("now-title").textContent = currentTitle;
      updateMiniPlayer();
      const song = songs.find(item => item.id === currentId);
      if (song) song.title = currentTitle;
      const past = history.find(item => item.id === currentId);
      if (past) past.title = currentTitle;
      save(); renderSongs(); renderHistory();
    }
  }
  function saveQueue() {
    try { localStorage.setItem(STORAGE.queue, JSON.stringify(playQueue)); } catch { showToast("キューを保存できませんでした"); }
  }
  function saveSavedQueues() {
    try { localStorage.setItem(STORAGE.savedQueues, JSON.stringify(savedQueues)); }
    catch { showToast("保存キューを保存できませんでした"); }
  }
  function renderSavedQueues() {
    const root=$("saved-queue-list"); if(!root) return;
    root.replaceChildren();
    $("saved-queue-count").textContent=`${savedQueues.length} SAVED`;
    if(!savedQueues.length){root.innerHTML='<div class="empty">保存したキューはありません。</div>';return;}
    savedQueues.forEach((saved,index)=>{
      const row=document.createElement("div"); row.className="saved-queue-item"; row.dataset.savedIndex=String(index); row.draggable=true;
      const copy=document.createElement("div"); copy.className="saved-queue-copy";
      const name=document.createElement("strong"); name.textContent=saved.name;
      const meta=document.createElement("small"); meta.textContent=`${saved.tracks.length} TRACKS`;
      copy.append(name,meta);
      const load=document.createElement("button"); load.type="button"; load.textContent="読み込む"; load.addEventListener("click",()=>loadSavedQueue(saved.id));
      const rename=document.createElement("button"); rename.type="button"; rename.textContent="名前変更"; rename.addEventListener("click",()=>renameSavedQueue(saved.id));
      const update=document.createElement("button"); update.type="button"; update.textContent="内容更新"; update.addEventListener("click",()=>updateSavedQueue(saved.id));
      const pin=document.createElement("button"); pin.type="button"; pin.className="queue-clear"; pin.textContent=rule.pinned?"★ 固定中":"☆ 固定"; pin.setAttribute("aria-pressed",String(!!rule.pinned)); pin.addEventListener("click",()=>{rule.pinned=!rule.pinned;saveCustomSmartRules();renderCustomSmartPlaylists();});
      const duplicate=document.createElement("button"); duplicate.type="button"; duplicate.className="queue-clear"; duplicate.textContent="複製"; duplicate.addEventListener("click",()=>{const copy={...rule,id:`smart-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name:`${rule.name} COPY`.slice(0,40),conditions:rule.conditions.map(c=>({...c})),pinned:false,createdAt:Date.now(),order:customSmartRules.length};customSmartRules.push(copy);saveCustomSmartRules();renderCustomSmartPlaylists();showToast("スマートプレイリストを複製しました");});
      const remove=document.createElement("button"); remove.type="button"; remove.className="delete"; remove.textContent="削除"; remove.addEventListener("click",()=>deleteSavedQueue(saved.id));
      row.append(copy,load,rename,update,remove); root.append(row);
      attachCardGestures(row, root, (from,to)=>{ if(from===to)return; const [item]=savedQueues.splice(from,1); savedQueues.splice(to,0,item); saveSavedQueues(); renderSavedQueues(); }, ()=>{ savedQueues.splice(index,1); saveSavedQueues(); renderSavedQueues(); showToast("保存キューを削除しました"); });
    });
  }
  function saveCurrentQueue() {
    if(!playQueue.length){showToast("保存するキューがありません");return;}
    const name=prompt("保存するキューの名前を入力してください",`キュー ${savedQueues.length+1}`);
    if(name===null)return;
    const cleanName=name.trim().slice(0,50);
    if(!cleanName){showToast("キュー名を入力してください");return;}
    savedQueues.push({id:`sq_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,name:cleanName,tracks:playQueue.map(item=>({...item}))});
    saveSavedQueues();renderSavedQueues();showToast("キューを保存しました");
  }
  function loadSavedQueue(id) {
    const saved=savedQueues.find(item=>item.id===id); if(!saved)return;
    const mode=prompt(`「${saved.name}」を読み込みます。\n1：現在のキューを置き換える\n2：現在のキューの末尾に追加する\nキャンセル：読み込みを中止`,"1");
    if(mode!=="1" && mode!=="2")return;
    const validTracks=saved.tracks.filter(item=>songs.some(song=>song.id===item.id)).map(item=>({...item,autoGenerated:false}));
    if(mode==="1") {
      if(playQueue.length && !confirm("現在の手動キューを置き換えます。よろしいですか？"))return;
      playQueue=validTracks;
    } else {
      const existing=new Set(playQueue.map(item=>item.id));
      validTracks.forEach(item=>{if(!existing.has(item.id)){playQueue.push(item);existing.add(item.id);}});
    }
    saveQueue();renderQueue();showToast(mode==="1"?"保存キューに置き換えました":"保存キューを末尾に追加しました");
  }
  function deleteSavedQueue(id) {
    const saved=savedQueues.find(item=>item.id===id);if(!saved)return;
    if(!confirm(`「${saved.name}」を削除しますか？`))return;
    savedQueues=savedQueues.filter(item=>item.id!==id);saveSavedQueues();renderSavedQueues();showToast("保存キューを削除しました");
  }
  function renameSavedQueue(id) {
    const saved=savedQueues.find(item=>item.id===id); if(!saved)return;
    const name=prompt("新しいキュー名を入力してください",saved.name);
    if(name===null)return;
    const cleanName=name.trim().slice(0,50);
    if(!cleanName){showToast("キュー名を入力してください");return;}
    saved.name=cleanName;saveSavedQueues();renderSavedQueues();showToast("キュー名を変更しました");
  }
  function updateSavedQueue(id) {
    const saved=savedQueues.find(item=>item.id===id); if(!saved)return;
    if(!playQueue.length){showToast("現在のキューが空のため更新できません");return;}
    if(!confirm(`「${saved.name}」を現在の手動キューの内容で上書きしますか？`))return;
    saved.tracks=playQueue.map(item=>({...item}));
    saveSavedQueues();renderSavedQueues();showToast("保存キューの内容を更新しました");
  }

  function addToQueue(song) {
    if (playQueue.some(item => item.id === song.id)) { showToast("この曲はすでにキューにあります"); return; }
    playQueue.push({id:song.id,title:song.title || "Music track",platform:getPlatform(song)});
    saveQueue(); renderQueue(); showToast("再生キューに追加しました");
  }
  function getNextUpTracks(limit = SHUFFLE_PREVIEW_SIZE) {
    const result = [];
    // Manual queue always has priority and does not alter the random-cycle played set.
    for (const item of playQueue) {
      const track = songs.find(song => song.id === item.id);
      if (track) result.push(track);
      if (result.length >= limit) return result;
    }

    if(radioState.active){const pool=radioCandidates(radioState.mood,radioState.seedId).filter(song=>!failedThisRun.has(song.id));let ids=radioState.order.filter(id=>!radioState.played.includes(id)&&!playQueue.some(item=>item.id===id));if(!ids.length)ids=shuffleArray(pool.map(song=>song.id));for(const id of ids){const track=pool.find(song=>song.id===id);if(track)result.push(track);if(result.length>=limit)break;}return result;}
    const source = (randomPool || songs).filter(song => !failedThisRun.has(song.id));
    if (!source.length) return result;

    if (shuffleEnabled || randomPool) {
      ensureRandomCycle(source);
      let remainingIds = randomCycle.order.filter(id =>
        !randomCycle.played.includes(id) && !playQueue.some(item => item.id === id)
      );
      // If the current cycle is exhausted, prepare the next cycle once for preview.
      if (!remainingIds.length && currentId && autoNextEnabled && repeatMode !== "infinite") {
        const first = chooseRandomTrack();
        if (first) remainingIds = randomCycle.order.filter(id => !randomCycle.played.includes(id) && !playQueue.some(item => item.id === id));
      }
      for (const id of remainingIds) {
        const track = source.find(song => song.id === id);
        if (track) result.push(track);
        if (result.length >= limit) break;
      }
      return result;
    }

    const currentIndex = songs.findIndex(song => song.id === currentId);
    for (let offset = 1; offset <= songs.length && result.length < limit; offset++) {
      const track = songs[(Math.max(currentIndex, -1) + offset) % songs.length];
      if (track && !failedThisRun.has(track.id) && !playQueue.some(item => item.id === track.id)) result.push(track);
    }
    return result;
  }
  const RADIO_MOODS = {
    energy:["rock","punk","metal","dance","edm","upbeat","energetic","激しい","ロック","アップテンポ","疾走","戦闘","盛り上が"],
    chill:["acoustic","piano","ambient","lofi","chill","slow","relax","落ち着","穏やか","静か","バラード","ピアノ"],
    dream:["dream","幻想","透明","浮遊","空","夜","星","world","ether","夢","神秘","electro"],
    intense:["intense","dark","heavy","power","激","重厚","力強","熱","fight","battle","怒り"]
  };
  function radioScore(song,terms){const text=[song.title,song.category,song.artist,song.artistName,song.description].filter(Boolean).join(" ").toLowerCase();return terms.reduce((n,t)=>n+(text.includes(t.toLowerCase())?1:0),0);}
  function radioCandidates(mood,seedId){
    let pool=mood==="favorites"?songs.filter(song=>favorites.has(song.id)):songs.slice();
    if(seedId){const seed=songs.find(song=>song.id===seedId);if(seed&&!pool.some(song=>song.id===seed.id))pool.unshift(seed);if(seed){const artist=String(seed.artist||seed.artistName||"").toLowerCase(),cat=String(seed.category||"").toLowerCase();pool.sort((a,b)=>{const score=x=>(String(x.artist||x.artistName||"").toLowerCase()===artist&&artist?5:0)+(String(x.category||"").toLowerCase()===cat&&cat?3:0)+radioScore(x,RADIO_MOODS[mood]||[]);return score(b)-score(a);});}}
    else if(RADIO_MOODS[mood]){const scored=pool.map(song=>({song,score:radioScore(song,RADIO_MOODS[mood])})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);if(scored.length>=3)pool=scored.map(x=>x.song);}
    return pool;
  }
  function startRadio(mood,seedId=null){const pool=radioCandidates(mood,seedId);if(!pool.length){showToast(mood==="favorites"?"お気に入りに曲がありません":"ラジオで再生できる曲がありません");return;}radioState={active:true,mood,seedId,order:shuffleArray(pool.map(x=>x.id)),played:[]};randomPool=null;randomScopeKey="library";randomCycle={scopeKey:"",order:[],played:[]};try{localStorage.setItem(STORAGE.radio,JSON.stringify(radioState));}catch{}renderRadio();const first=chooseRadioTrack();if(first)playTrack(first.id,first.title,false);showToast("RADIO MODEを開始しました");}
  function chooseRadioTrack(){const pool=radioCandidates(radioState.mood,radioState.seedId).filter(x=>!failedThisRun.has(x.id));const valid=new Set(pool.map(x=>x.id));radioState.order=radioState.order.filter(id=>valid.has(id));const added=pool.map(x=>x.id).filter(id=>!radioState.order.includes(id));if(added.length)radioState.order.push(...shuffleArray(added));let ids=radioState.order.filter(id=>!radioState.played.includes(id));if(!ids.length){radioState.order=shuffleArray(pool.map(x=>x.id));radioState.played=[];ids=radioState.order.slice();}if(ids.length>1&&ids[0]===currentId){const n=1+Math.floor(Math.random()*(ids.length-1));[ids[0],ids[n]]=[ids[n],ids[0]];}return pool.find(x=>x.id===ids[0])||null;}
  function stopRadio(){radioState={active:false,mood:"all",seedId:null,order:[],played:[]};try{localStorage.setItem(STORAGE.radio,JSON.stringify(radioState));}catch{}renderRadio();renderNextUp();showToast("RADIO MODEを終了しました");}
  function renderRadio(){const status=$("radio-mode-status"),start=$("radio-start"),stop=$("radio-stop"),desc=$("radio-description");if(!status)return;status.textContent=radioState.active?"RADIO IS ON":"READY TO TUNE";start.textContent=radioState.active?"↻　RADIOを再スタート":"▶　RADIO START";stop.disabled=!radioState.active;const label={all:"DISCOVERY",energy:"ENERGY",chill:"CHILL",dream:"DREAM",intense:"INTENSE",favorites:"FAVORITES"}[radioState.mood];desc.textContent=radioState.active?`${label} · ${radioState.played.length}/${radioState.order.length}曲を再生済み。手動キューを優先します。`:"ラジオを開始すると、テーマに沿った曲を一巡するまで重複を避けて再生します。";$("radio-mood").value=radioState.mood;$("radio-seed").value=radioState.seedId?"current":"none";}
  function renderNextUp() {
    const root = $("next-up-content");
    if (!root) return;
    root.replaceChildren();
    if (!currentId) {
      root.innerHTML='<div class="empty">再生を開始すると、次の曲がここに表示されます。</div>';
      $("next-up-label").textContent="WAITING";
      return;
    }
    if (repeatMode === "infinite" && currentId) {
      const current = songs.find(song => song.id === currentId);
      if (current) {
        appendNextUpRow(root, current, 0, "REPEAT");
        $("next-up-label").textContent="REPEAT CURRENT TRACK";
        return;
      }
    }
    const upcoming = getNextUpTracks(SHUFFLE_PREVIEW_SIZE);
    if (!upcoming.length) {
      root.innerHTML='<div class="empty">次に再生できる曲はありません。</div>';
      $("next-up-label").textContent="NO NEXT TRACK";
      return;
    }
    $("next-up-label").textContent = playQueue.length ? "QUEUE + NEXT UP" : (radioState.active ? `RADIO · ${radioState.mood.toUpperCase()}` : (randomPool ? "CURRENT PLAYLIST" : (shuffleEnabled ? "SHUFFLE CYCLE" : "LIBRARY ORDER")));
    upcoming.forEach((track,index) => appendNextUpRow(root, track, index, index === 0 ? "NEXT" : "UP NEXT"));
  }
  function appendNextUpRow(root, track, index, label) {
    const row=document.createElement("div"); row.className="next-up-song"; row.dataset.trackId=track.id; row.dataset.nextIndex=String(index); row.draggable=true;
    const number=document.createElement("span"); number.className="next-up-number"; number.textContent=label === "NEXT" ? "NEXT" : (label === "REPEAT" ? "REPEAT" : String(index + 1).padStart(2,"0"));
    const copy=document.createElement("div"); copy.className="next-up-copy";
    const title=document.createElement("strong"); title.className="next-up-title"; title.textContent=track.title || "Untitled";
    const meta=document.createElement("span"); meta.className="next-up-meta"; meta.textContent=(getPlatform(track)==="niconico"?"NICONICO":"YOUTUBE")+" · "+(track.category||"カテゴリ未設定");
    copy.append(title,meta); row.append(number,copy); root.append(row);
    attachCardGestures(row, root, (from,to)=>reorderNextUp(from,to), ()=>removeNextUpTrack(track.id));
  }
  function reorderNextUp(from,to) {
    const rows=[...$("next-up-content").querySelectorAll(".next-up-song")];
    if(from<0||to<0||from>=rows.length||to>=rows.length||from===to)return;
    const ids=rows.map(row=>row.dataset.trackId); const [moved]=ids.splice(from,1); ids.splice(to,0,moved);
    const manualIds=new Set(playQueue.map(item=>item.id));
    const orderedManual=ids.filter(id=>manualIds.has(id));
    const manualMap=new Map(playQueue.map(item=>[item.id,item]));
    if(orderedManual.length) playQueue=orderedManual.map(id=>manualMap.get(id)).concat(playQueue.filter(item=>!orderedManual.includes(item.id)));
    const generatedIds=ids.filter(id=>!manualIds.has(id));
    if(generatedIds.length && randomCycle && Array.isArray(randomCycle.order) && randomCycle.order.length) {
      const set=new Set(generatedIds); const positions=randomCycle.order.map((id,i)=>set.has(id)?i:-1).filter(i=>i>=0);
      generatedIds.forEach((id,i)=>{ if(positions[i]!==undefined) randomCycle.order[positions[i]]=id; });
    } else if(generatedIds.length) {
      const pool=randomPool || songs; const set=new Set(generatedIds); const positions=pool.map((song,i)=>set.has(song.id)?i:-1).filter(i=>i>=0);
      generatedIds.forEach((id,i)=>{ if(positions[i]!==undefined){ const at=pool.findIndex(song=>song.id===id); if(at>=0){ const [song]=pool.splice(at,1); pool.splice(positions[i],0,song); } } });
    }
    saveQueue(); renderQueue();
    showToast("NEXT UPの順番を変更しました");
  }
  function removeNextUpTrack(id) {
    const qi=playQueue.findIndex(item=>item.id===id);
    if(qi>=0){ playQueue.splice(qi,1); saveQueue(); renderQueue(); showToast("次の曲から削除しました"); return; }
    if(randomCycle && Array.isArray(randomCycle.order)) {
      randomCycle.order=randomCycle.order.filter(trackId=>trackId!==id);
      randomCycle.played=randomCycle.played.filter(trackId=>trackId!==id);
       renderNextUp(); showToast("次の曲から除外しました");
    }
  }
  function attachCardGestures(row, root, reorder, remove) {
    let sx=0,sy=0,dx=0,tracking=false,mode="",from=-1,ghost=null,grabOffsetX=0,grabOffsetY=0;
    const getIndex=()=>Number(row.dataset.queueIndex ?? row.dataset.nextIndex ?? row.dataset.savedIndex ?? -1);
    row.addEventListener("dragstart",event=>{ from=getIndex(); row.classList.add("is-dragging"); event.dataTransfer.effectAllowed="move"; event.dataTransfer.setData("text/plain",String(from)); const preview=row.cloneNode(true); preview.classList.remove("is-dragging","drop-target"); preview.style.width=row.getBoundingClientRect().width+"px"; preview.style.position="absolute"; preview.style.top="-10000px"; preview.style.left="-10000px"; document.body.append(preview); event.dataTransfer.setDragImage(preview,event.offsetX,event.offsetY); setTimeout(()=>preview.remove(),0); });
    row.addEventListener("dragover",event=>{ event.preventDefault(); row.classList.add("drop-target"); });
    row.addEventListener("dragleave",()=>row.classList.remove("drop-target"));
    row.addEventListener("drop",event=>{ event.preventDefault(); row.classList.remove("drop-target"); const a=Number(event.dataTransfer.getData("text/plain")); const b=getIndex(); if(Number.isInteger(a)&&Number.isInteger(b)) reorder(a,b); });
    row.addEventListener("dragend",()=>{ row.classList.remove("is-dragging"); root.querySelectorAll(".drop-target").forEach(el=>el.classList.remove("drop-target")); });
    row.addEventListener("pointerdown",event=>{ if(event.target.closest("button"))return; sx=event.clientX; sy=event.clientY; dx=0; tracking=true; mode=""; from=getIndex(); const bounds=row.getBoundingClientRect(); grabOffsetX=event.clientX-bounds.left; grabOffsetY=event.clientY-bounds.top; if(event.pointerType!=="mouse" && row.setPointerCapture) { try { row.setPointerCapture(event.pointerId); } catch {} } });
    row.addEventListener("pointermove",event=>{
      if(!tracking)return; const mx=event.clientX-sx,my=event.clientY-sy;
      if(!mode && (Math.abs(mx)>9||Math.abs(my)>9)) mode=Math.abs(mx)>Math.abs(my)*1.2?"swipe":"drag";
      if(mode==="swipe") { dx=mx; row.classList.add("queue-swiping"); row.style.transform=`translateX(${dx}px)`; if(Math.abs(dx)>=row.getBoundingClientRect().width/4) row.classList.add("delete-ready"); else row.classList.remove("delete-ready"); event.preventDefault(); }
      else if(mode==="drag") { if(!ghost){ ghost=row.cloneNode(true); ghost.classList.remove("is-dragging","drop-target","delete-ready"); ghost.classList.add("drag-card-ghost"); const rect=row.getBoundingClientRect(); ghost.style.width=rect.width+"px"; ghost.style.left=(event.clientX-grabOffsetX)+"px"; ghost.style.top=(event.clientY-grabOffsetY)+"px"; document.body.append(ghost); row.classList.add("is-dragging"); } if(ghost){ ghost.style.left=(event.clientX-grabOffsetX)+"px"; ghost.style.top=(event.clientY-grabOffsetY)+"px"; } const target=document.elementFromPoint(event.clientX,event.clientY)?.closest(".queue-row,.next-up-song,.saved-queue-item"); if(target&&target!==row&&target.parentElement===root){ root.querySelectorAll(".drop-target").forEach(el=>el.classList.remove("drop-target")); target.classList.add("drop-target"); const to=Number(target.dataset.queueIndex??target.dataset.nextIndex??target.dataset.savedIndex); if(Number.isInteger(to)) row.dataset.pendingIndex=String(to); } event.preventDefault(); }
    });
    const finish=()=>{ if(!tracking)return; tracking=false; if(mode==="swipe"){ const threshold=row.getBoundingClientRect().width/4; if(Math.abs(dx)>=threshold) remove(); row.style.transform=""; row.classList.remove("queue-swiping","delete-ready"); } else if(mode==="drag"){ const to=Number(row.dataset.pendingIndex); if(Number.isInteger(to)) reorder(from,to); delete row.dataset.pendingIndex; row.classList.remove("is-dragging"); if(ghost){ghost.remove();ghost=null;} root.querySelectorAll(".drop-target").forEach(el=>el.classList.remove("drop-target")); } };
    row.addEventListener("pointerup",finish); row.addEventListener("pointercancel",finish);
  }
  function renderQueue() {
    const root = $("queue-list"); if (!root) return;
    root.replaceChildren(); $("queue-count").textContent = `${playQueue.length} TRACKS`;
    if (!playQueue.length) { root.innerHTML = '<div class="empty">キューは空です。曲一覧の「追加」から追加できます。</div>'; renderNextUp(); return; }
    playQueue.forEach((item,index) => {
      const row=document.createElement("div"); row.className="queue-row"; row.dataset.queueIndex=String(index); row.draggable=true;
      const num=document.createElement("span"); num.className="song-index"; num.textContent=String(index+1).padStart(2,"0");
      const info=document.createElement("div"); info.className="song-info";
      const title=document.createElement("span"); title.className="song-title"; title.textContent=item.title;
      const meta=document.createElement("span"); meta.className="song-id"; meta.textContent=(item.autoGenerated?"SHUFFLED · ":"")+(getPlatform(item)==="niconico"?"NICONICO":"YOUTUBE");
      info.append(title,meta); row.append(num,info); root.append(row);
      attachCardGestures(row,root,(from,to)=>moveQueueItem(from,to),()=>removeQueueItem(index));
    });
    renderNextUp();
  }
  function removeQueueItem(index) {
    if(index<0 || index>=playQueue.length) return;
    playQueue.splice(index,1); saveQueue(); renderQueue(); showToast("キューから削除しました");
  }
  function moveQueueItem(from,to) {
    if (to<0 || to>=playQueue.length || from===to) return;
    const [item]=playQueue.splice(from,1);
    playQueue.splice(to,0,item);
    saveQueue(); renderQueue();
    showToast("再生キューの順番を変更しました");
  }
  function stopForSleepTimer(message) {
    clearSleepTimer(false);
    if (activePlatform === "niconico") {
      sendNicoCommand("pause");
      isPlaying = false;
      updateMiniPlayer();
    } else if (player && apiReady) {
      try { player.pauseVideo(); } catch {}
    }
    isPlaying = false;
    $("play-pause-button").textContent = "▶";
    $("play-status").textContent = "SLEEP TIMER STOPPED";
    $("player-message").textContent = message;
    updateMiniPlayer();
    showToast("スリープタイマー：再生を停止しました");
  }
  function clearSleepTimer(updateMessage=true) {
    if (sleepTimerInterval !== null) clearInterval(sleepTimerInterval);
    sleepTimerInterval = null;
    sleepTimerDeadline = 0;
    sleepTimerEndOfTrack = false;
    $("sleep-timer-cancel").disabled = true;
    if (updateMessage) $("sleep-timer-status").textContent = "タイマーを解除しました。";
  }
  function updateSleepTimerStatus() {
    const remaining = Math.max(0, sleepTimerDeadline - Date.now());
    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    $("sleep-timer-status").textContent = `あと ${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")} で再生を停止します。`;
    if (remaining <= 0) stopForSleepTimer("スリープタイマーにより再生を停止しました。");
  }
  function startSleepTimer(minutes) {
    if (!Number.isFinite(minutes) || minutes < 1) return;
    clearSleepTimer(false);
    sleepTimerDeadline = Date.now() + minutes * 60000;
    $("sleep-timer-cancel").disabled = false;
    updateSleepTimerStatus();
    sleepTimerInterval = setInterval(updateSleepTimerStatus, 1000);
    showToast(`スリープタイマーを ${minutes} 分に設定しました`);
  }
  function setSleepTimerForTrackEnd() {
    clearSleepTimer(false);
    sleepTimerEndOfTrack = true;
    $("sleep-timer-cancel").disabled = false;
    $("sleep-timer-status").textContent = "現在の曲が終わったら再生を停止します。";
    showToast("現在の曲の終了時に停止します");
  }

  function saveAmbientState() { try { localStorage.setItem(AMBIENT_STORAGE, JSON.stringify(ambientState)); } catch { showToast("環境音の設定を保存できませんでした"); } }
  function ambientNoiseBuffer(ctx) {
    const length = ctx.sampleRate * 4, buffer = ctx.createBuffer(1, length, ctx.sampleRate), data = buffer.getChannelData(0);
    let last = 0;
    for (let i=0;i<length;i++) { const white=Math.random()*2-1; last=(last+0.018*white)/1.018; data[i]=last*3.5; }
    return buffer;
  }
  function createAmbientSound(name) {
    if (!ambientContext) return;
    const ctx=ambientContext, source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    source.buffer=ambientNoiseBuffer(ctx); source.loop=true;
    const config={rain:{type:"highpass",freq:900,q:.45},ocean:{type:"lowpass",freq:420,q:.7},fire:{type:"bandpass",freq:650,q:.8},wind:{type:"lowpass",freq:180,q:.5}}[name];
    filter.type=config.type; filter.frequency.value=config.freq; filter.Q.value=config.q;
    source.connect(filter); filter.connect(gain); gain.connect(ctx.destination); gain.gain.value=0;
    source.start(); ambientNodes[name]={source,filter,gain};
    if(name==="ocean"||name==="wind") { const lfo=ctx.createOscillator(), depth=ctx.createGain(); lfo.frequency.value=name==="ocean"?.12:.035; depth.gain.value=name==="ocean"?config.freq*.45:config.freq*.25; lfo.connect(depth); depth.connect(filter.frequency); lfo.start(); ambientNodes[name].lfo=lfo; }
  }
  function ensureAmbientAudio() {
    const Ctx=window.AudioContext||window.webkitAudioContext;
    if(!Ctx){$("ambient-status").textContent="このブラウザはWeb Audioに対応していません。";return false;}
    if(!ambientContext) { ambientContext=new Ctx(); ["rain","ocean","fire","wind"].forEach(createAmbientSound); }
    if(ambientContext.state==="suspended") ambientContext.resume().catch(()=>{});
    return true;
  }
  function updateAmbientAudio() {
    const master=ambientState.enabled?1:0;
    Object.keys(ambientState.sounds).forEach(name=>{const item=ambientState.sounds[name],node=ambientNodes[name];if(node&&ambientContext){const target=master&&item.on?Math.pow(item.volume/100,1.7)*.22:0;node.gain.gain.setTargetAtTime(target,ambientContext.currentTime,.12);} const card=document.querySelector(`[data-ambient="${name}"]`);if(card)card.classList.toggle("is-active",!!(master&&item.on));});
    $("ambient-status").textContent=ambientState.enabled?"環境音ミキサー ON · 音量は各スライダーで調整できます。":"環境音ミキサー OFF";
  }
  function renderAmbientSettings() {
    $("ambient-master-toggle").checked=!!ambientState.enabled;
    Object.entries(ambientState.sounds).forEach(([name,item])=>{$(`ambient-${name}-toggle`).checked=!!item.on;$(`ambient-${name}-volume`).value=String(item.volume);$(`ambient-${name}-value`).textContent=`${item.volume}%`;});
    const select=$("ambient-preset-select"),selected=select.value;select.innerHTML='<option value="">プリセットを選択</option>';
    ambientState.presets.forEach(preset=>{const option=document.createElement("option");option.value=preset.id;option.textContent=preset.name;select.append(option);});
    if(ambientState.presets.some(x=>x.id===selected))select.value=selected;
    updateAmbientAudio();
  }
  function applyAmbientPreset(id) { const preset=ambientState.presets.find(x=>x.id===id);if(!preset)return;ambientState.enabled=!!preset.enabled;Object.keys(ambientState.sounds).forEach(name=>{if(preset.sounds&&preset.sounds[name])ambientState.sounds[name]={on:!!preset.sounds[name].on,volume:Math.max(0,Math.min(100,Number(preset.sounds[name].volume)||0))};});saveAmbientState();renderAmbientSettings(); }
  function setupAmbientMixer() {
    const saved=safeRead(AMBIENT_STORAGE,null);if(saved&&typeof saved==="object"&&saved.sounds){ambientState={...ambientState,...saved,sounds:{...ambientState.sounds,...saved.sounds},presets:Array.isArray(saved.presets)?saved.presets.filter(x=>x&&typeof x.id==="string"&&typeof x.name==="string"&&x.name.length<=30):[]};}
    $("ambient-master-toggle").addEventListener("change",event=>{ambientState.enabled=event.target.checked;if(ambientState.enabled)ensureAmbientAudio();saveAmbientState();updateAmbientAudio();});
    Object.keys(ambientState.sounds).forEach(name=>{$(`ambient-${name}-toggle`).addEventListener("change",event=>{ambientState.sounds[name].on=event.target.checked;if(event.target.checked)ensureAmbientAudio();saveAmbientState();updateAmbientAudio();});$(`ambient-${name}-volume`).addEventListener("input",event=>{ambientState.sounds[name].volume=Number(event.target.value);$(`ambient-${name}-value`).textContent=`${event.target.value}%`;saveAmbientState();updateAmbientAudio();});});
    $("ambient-preset-select").addEventListener("change",event=>applyAmbientPreset(event.target.value));
    $("ambient-preset-save").addEventListener("click",()=>{const name=prompt("このミックスの名前（30文字以内）");if(!name||!name.trim())return;const clean=name.trim().slice(0,30);if(ambientState.presets.length>=20){showToast("プリセットは20件まで保存できます");return;}ambientState.presets.push({id:`ambient-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name:clean,enabled:ambientState.enabled,sounds:JSON.parse(JSON.stringify(ambientState.sounds))});saveAmbientState();renderAmbientSettings();showToast("環境音ミックスを保存しました");});
    $("ambient-preset-delete").addEventListener("click",()=>{const id=$("ambient-preset-select").value;if(!id)return;const preset=ambientState.presets.find(x=>x.id===id);if(!preset||!confirm(`「${preset.name}」を削除しますか？`))return;ambientState.presets=ambientState.presets.filter(x=>x.id!==id);saveAmbientState();renderAmbientSettings();showToast("プリセットを削除しました");});
    $("settings-screen").addEventListener("pointerdown",()=>{if(ambientState.enabled){ensureAmbientAudio();updateAmbientAudio();}},{passive:true});
    renderAmbientSettings();
  }
  function savePlaybackSettings() {
    try { localStorage.setItem(STORAGE.settings, JSON.stringify({autoNextEnabled, repeatMode, shuffleEnabled, volumeLevel, playbackSpeed, fadeTransitionEnabled, fadeDurationSeconds})); }
    catch { showToast("再生設定を保存できませんでした"); }
  }
  function applyPlaybackSettings() {
    $("auto-next-toggle").checked = autoNextEnabled;
    $("repeat-mode").value = repeatMode;
    $("shuffle-toggle").checked = shuffleEnabled;
    $("volume-control").value = String(volumeLevel);
    $("volume-value").textContent = `${volumeLevel}%`;
    $("speed-mode").value = String(playbackSpeed);
    $("fade-transition-toggle").checked = fadeTransitionEnabled;
    $("fade-duration").value = String(fadeDurationSeconds);
    startFadeMonitor();
    if (player && apiReady) { try { player.setVolume(volumeLevel); player.setPlaybackRate(playbackSpeed); } catch {} }
    if (shuffleEnabled) fillShufflePreview();
  }
  function stopFadeAnimation() {
    if (fadeAnimationTimer) { clearInterval(fadeAnimationTimer); fadeAnimationTimer = null; }
  }
  function animatePlayerVolume(from, to, durationMs, token) {
    if (!player || !apiReady || activePlatform !== "youtube") return;
    stopFadeAnimation();
    const started = Date.now();
    const span = Math.max(1, durationMs);
    const tick = () => {
      if (token !== playbackToken || !player || activePlatform !== "youtube") { stopFadeAnimation(); return; }
      const ratio = Math.min(1, (Date.now() - started) / span);
      const value = Math.round(from + (to - from) * ratio);
      try { player.setVolume(Math.max(0, Math.min(100, value))); } catch {}
      if (ratio >= 1) stopFadeAnimation();
    };
    tick();
    if (durationMs > 0) fadeAnimationTimer = setInterval(tick, 100);
  }
  function startFadeMonitor() {
    if (fadePollTimer) clearInterval(fadePollTimer);
    fadePollTimer = setInterval(() => {
      if (!fadeTransitionEnabled || !autoNextEnabled || repeatMode !== "off" || !isPlaying || activePlatform !== "youtube" || !player || !apiReady || !currentId) return;
      if (fadeOutStartedForToken === playbackToken) return;
      try {
        const duration = Number(player.getDuration());
        const current = Number(player.getCurrentTime());
        const remaining = duration - current;
        if (duration > 0 && remaining > 0 && remaining <= fadeDurationSeconds + 0.15) {
          fadeOutStartedForToken = playbackToken;
          animatePlayerVolume(volumeLevel, 0, remaining * 1000, playbackToken);
        }
      } catch {}
    }, 200);
  }
  function handleTrackEnded() {
    stopStatsSession();
    isPlaying = false;
    if (sleepTimerEndOfTrack) { stopForSleepTimer("曲の終了に合わせて再生を停止しました。"); return; }
    if (!autoNextEnabled) {
      isPlaying = false;
      $("play-pause-button").textContent = "▶";
      $("play-status").textContent = "PLAYBACK ENDED";
      $("player-message").textContent = "曲が終了しました。自動で次の曲へ進む設定はOFFです。";
      return;
    }
    if (repeatMode === "infinite" && currentId) { playTrack(currentId, currentTitle, true); return; }
    if (repeatMode === "once" && currentId && !repeatOncePending) {
      repeatOncePending = true;
      playTrack(currentId, currentTitle, true);
      return;
    }
    if (repeatMode === "once" && repeatOncePending) repeatOncePending = false;
    if (playQueue.length) { playNextTrack(); return; }
    if(radioState.active){const next=chooseRadioTrack();if(next){playTrack(next.id,next.title,false);return;}}
    playRandom();
  }
  function playNextTrack() {
    // User-added queue entries keep priority. Generated shuffle previews are no longer used.
    while (playQueue.length) {
      const next=playQueue.shift(); saveQueue(); renderQueue();
      if (songs.some(song=>song.id===next.id)) { playTrack(next.id,next.title,false,true); return; }
    }
    if(radioState.active){const next=chooseRadioTrack();if(next){playTrack(next.id,next.title,false);return;}}
    playRandom();
  }
  function shuffleArray(items) {
    const result = [...items];
    for (let i=result.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  function ensureRandomCycle(source) {
    const validIds = new Set(source.map(song=>song.id));
    const orderStillValid = randomCycle.order.length &&
      randomCycle.order.every(id=>validIds.has(id)) &&
      randomCycle.order.length===validIds.size;
    if (randomCycle.scopeKey !== randomScopeKey || !orderStillValid) {
      randomCycle = {scopeKey:randomScopeKey,order:shuffleArray(source.map(song=>song.id)),played:[]};
      // Keep already-played IDs that remain in the same scope when its contents change.
    }
    randomCycle.played = randomCycle.played.filter(id=>validIds.has(id));
    const ordered = new Set(randomCycle.order);
    const added = source.map(song=>song.id).filter(id=>!ordered.has(id));
    if (added.length) randomCycle.order.push(...shuffleArray(added));
    return randomCycle;
  }
  function fillShufflePreview() {
    // Kept as a compatibility no-op: the cycle-based shuffle selects only one next track at a time.
    playQueue = playQueue.filter(item=>!item.autoGenerated);
    saveQueue();
    renderQueue();
  }
  function setShuffle(enabled) {
    shuffleEnabled = !!enabled;
    playQueue=playQueue.filter(item=>!item.autoGenerated);
    randomCycle={scopeKey:"",order:[],played:[]};
    if (shuffleEnabled && !randomPool) randomScopeKey="library";
    saveQueue(); renderQueue();
    savePlaybackSettings();
    renderNextUp();
    showToast(shuffleEnabled ? "シャッフルON：一巡するまで曲は重複しません" : "シャッフルOFF：通常順で再生します");
  }
  function applyVolumeAndSpeed() {
    if (activePlatform !== "youtube" || !player || !apiReady) return;
    try { player.setVolume(volumeLevel); player.setPlaybackRate(playbackSpeed); } catch {}
  }
  function chooseRandomTrack() {
    const source = (randomPool || songs).filter(song=>!failedThisRun.has(song.id));
    if (!source.length) return null;
    if (!shuffleEnabled && !randomPool) {
      const currentIndex = songs.findIndex(song => song.id === currentId);
      for (let offset=1; offset<=songs.length; offset++) {
        const candidate=songs[(Math.max(currentIndex,-1)+offset)%songs.length];
        if (candidate && !failedThisRun.has(candidate.id)) return candidate;
      }
      return null;
    }
    ensureRandomCycle(source);
    let remaining = randomCycle.order
      .filter(id=>!randomCycle.played.includes(id))
      .map(id=>source.find(song=>song.id===id))
      .filter(Boolean);
    if (!remaining.length) {
      // Every eligible track has been played: begin a fresh shuffled cycle.
      randomCycle = {scopeKey:randomScopeKey,order:shuffleArray(source.map(song=>song.id)),played:[]};
      remaining = randomCycle.order.map(id=>source.find(song=>song.id===id)).filter(Boolean);
    }
    // Avoid an immediate repeat at the cycle boundary when there is more than one track.
    if (remaining.length>1 && remaining[0].id===currentId) {
      const swapIndex=1+Math.floor(Math.random()*(remaining.length-1));
      [remaining[0],remaining[swapIndex]]=[remaining[swapIndex],remaining[0]];
    }
    return remaining[0] || null;
  }
  function playRandom() {
    const next = chooseRandomTrack();
    if (!next) { showToast("再生できる曲がありません"); return; }
    playTrack(next.id,next.title,false);
  }
  function clearPlaybackError() {
    clearTimeout(errorSkipTimer);
    errorSkipTimer = null;
    const actions = $("error-actions");
    if (actions) actions.hidden = true;
  }
  function explainYouTubeError(code) {
    const explanations = {
      2: "動画IDや再生パラメータが正しくない可能性があります。曲情報を確認してください。",
      5: "動画形式を再生できませんでした。ブラウザを更新するか、別のブラウザで試してください。",
      100: "動画が削除されたか、非公開・存在しない可能性があります。",
      101: "投稿者が外部サイトでの埋め込み再生を許可していません。YouTube上で再生できる場合があります。",
      150: "投稿者が外部サイトでの埋め込み再生を許可していません。YouTube上で再生できる場合があります。",
      153: "再生元の情報を確認できませんでした。ページを再読み込みして再度お試しください。"
    };
    return explanations[code] || "動画を再生できませんでした。通信環境や動画の公開状態を確認してください。";
  }
  function showPlaybackError(status, detail, autoSkip=true) {
    stopStatsSession();
    isPlaying = false;
    clearPlaybackError();
    $("play-status").textContent = status;
    $("player-message").textContent = `${detail}${autoSkip ? " しばらくすると次の曲へ進みます。" : ""}`;
    $("error-actions").hidden = false;
    if (autoSkip) {
      const token = playbackToken;
      errorSkipTimer = setTimeout(() => {
        if (playbackToken === token) playRandom();
      }, 6000);
    }
  }
  function playTrack(id,title,replay=false,fromManualQueue=false) {
    clearPlaybackError();
    const track = songs.find(song => song.id === id) || history.find(item => item.id === id);
    if (!track) { showToast("この曲はライブラリにありません"); return; }
    const platform = getPlatform(track);
    showScreen("player");
    if (!replay && id !== currentId) repeatOncePending = false;
    if(!replay&&!fromManualQueue&&radioState.active&&radioState.order.includes(id)&&!radioState.played.includes(id)){radioState.played.push(id);try{localStorage.setItem(STORAGE.radio,JSON.stringify(radioState));}catch{}renderRadio();}
    if (!replay && !fromManualQueue && !radioState.active && (shuffleEnabled || randomPool)) {
      const cycleSource = randomPool || songs;
      if (cycleSource.some(song => song.id === id)) {
        ensureRandomCycle(cycleSource);
        if (!randomCycle.played.includes(id)) randomCycle.played.push(id);
      }
    }
    stopStatsSession();
    isPlaying = false;
    currentId = id;
    currentTitle = title || track.title || "読み込み中…";
    renderNextUp();
    try { localStorage.setItem(STORAGE.playback, JSON.stringify({id, title:currentTitle, platform, savedAt:new Date().toISOString()})); } catch {}
    activePlatform = platform;
    timelineSeeking = false;
    updatePlaybackTimeline();
    const token = ++playbackToken;
    stopFadeAnimation();
    fadeOutStartedForToken = 0;
    if (platform === "youtube" && player && apiReady) { try { player.setVolume(fadeTransitionEnabled ? 0 : volumeLevel); } catch {} }
    $("now-title").textContent = currentTitle;
    $("now-category").textContent = track.category || (platform === "niconico" ? "ニコニコ動画" : "YouTube");
    $("player-platform-label").textContent = platform === "niconico" ? "NICONICO EMBED PLAYER" : "YOUTUBE IFRAME PLAYER";
    $("play-status").textContent = "LOADING";
    updateMiniPlayer();
    updateMediaSession();
    $("player-message").textContent = platform === "niconico" ? "ニコニコ動画プレイヤーで読み込み中…" : "YouTubeプレイヤーで読み込み中…";
    if (!replay) addHistory(id,currentTitle,platform);

    if (platform === "niconico") {
      if (player && apiReady) { try { player.pauseVideo(); } catch {} }
      $("youtube-player").style.display = "none";
      const frame = $("niconico-player");
      frame.style.display = "block";
      frame.onload = () => {
        if (token !== playbackToken) return;
        nicoFrameReady = true;
      };
      frame.src = `${NICO_ORIGIN}/watch/${encodeURIComponent(id)}?jsapi=1&playerId=${encodeURIComponent(NICO_PLAYER_ID)}`;
      isPlaying = true;
      $("play-pause-button").textContent = "Ⅱ";
      return;
    }

    $("niconico-player").style.display = "none";
    $("youtube-player").style.display = "block";
    try { sendNicoCommand("pause"); } catch {}
    nicoFrameReady = false;
    if (!apiReady || !player) {
      pendingTrack = {id,title:currentTitle,replay,token};
      loadYouTubeAPI();
      $("player-message").textContent = "YouTubeプレイヤーを準備しています…";
      return;
    }
    player.loadVideoById({videoId:id});
    isPlaying = true;
    $("play-pause-button").textContent = "Ⅱ";
  }
  function sendNicoCommand(eventName,data) {
    const frame = $("niconico-player");
    if (!frame || !frame.contentWindow) return;
    frame.contentWindow.postMessage({sourceConnectorType:1,eventName,playerId:NICO_PLAYER_ID,...(data ? {data} : {})},NICO_ORIGIN);
  }
  window.addEventListener("message", event => {
    if (event.origin !== NICO_ORIGIN || activePlatform !== "niconico") return;
    const message = event.data && event.data.data && event.data.eventName ? event.data : event.data;
    if (!message || typeof message !== "object") return;
    if (message.playerId && message.playerId !== NICO_PLAYER_ID) return;
    const payload = message.data || {};
    if (message.eventName === "loadComplete") {
      nicoFrameReady = true;
      const videoInfo = payload.videoInfo || {};
      if (videoInfo.title) {
        currentTitle = videoInfo.title;
        $("now-title").textContent = currentTitle;
        updateMiniPlayer();
        const song = songs.find(item => item.id === currentId);
        if (song) song.title = currentTitle;
        const past = history.find(item => item.id === currentId);
        if (past) past.title = currentTitle;
        save(); renderSongs(); renderHistory();
      }
      try { sendNicoCommand("play"); } catch {}
      $("play-status").textContent = "PLAYER READY";
    }
    if (message.eventName === "playerStatusChange" || message.eventName === "statusChange") {
      const status = payload.playerStatus;
      if (status === 2) {
        clearPlaybackError();
        isPlaying = true;
        startStatsSession();
        $("play-status").textContent = "PLAYING";
        $("play-pause-button").textContent = "Ⅱ";
        $("player-message").textContent = "再生中 · 終了すると自動で次の曲へ進みます";
      } else if (status === 3) {
        isPlaying = false;
        stopStatsSession();
        $("play-status").textContent = "PAUSED";
        $("play-pause-button").textContent = "▶";
      } else if (status === 4) {
        isPlaying = false;
        handleTrackEnded();
      }
    }
    if (message.eventName === "error") {
      failedThisRun.add(currentId);
      showPlaybackError("NICONICO VIDEO ERROR", "ニコニコ動画側で再生エラーが発生しました。動画の公開状態・年齢/ログイン制限・埋め込み再生の可否を確認してください。");
    }
  });
  function loadYouTubeAPI() {
    if (window.YT && window.YT.Player) { onYouTubeAPIReady(); return; }
    if (document.querySelector('script[data-youtube-api="true"]')) return;
    window.onYouTubeIframeAPIReady = onYouTubeAPIReady;
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.dataset.youtubeApi = "true";
    script.onerror = () => {
      script.remove();
      showPlaybackError("API LOAD ERROR", "YouTubeプレイヤーの読み込みに失敗しました。インターネット接続・広告/スクリプト制限・ブラウザ設定を確認してください。", false);
    };
    document.head.appendChild(script);
  }
  function onYouTubeAPIReady() {
    if (apiReady) return;
    apiReady = true;
    player = new YT.Player("youtube-player", {
      width:"100%", height:"100%", videoId:"",
      playerVars:{autoplay:0,controls:1,rel:0,playsinline:1,iv_load_policy:3},
      events:{
        onReady:() => {
          $("play-status").textContent = "PLAYER READY";
          applyVolumeAndSpeed();
          if (pendingTrack) {
            const request = pendingTrack; pendingTrack = null;
            if (request.token === playbackToken && activePlatform === "youtube") {
              player.loadVideoById({videoId:request.id});
            applyVolumeAndSpeed();
            }
          }
        },
        onStateChange:event => {
          if (activePlatform !== "youtube") return;
          if (event.data === YT.PlayerState.ENDED) handleTrackEnded();
          if (event.data === YT.PlayerState.PLAYING) {
            clearPlaybackError();
            isPlaying = true;
            startStatsSession();
            $("play-pause-button").textContent = "Ⅱ";
            $("play-status").textContent = "PLAYING";
            updateMiniPlayer();
            $("player-message").textContent = "再生中 · 終了すると自動で次の曲へ進みます";
            applyVolumeAndSpeed();
            if (fadeTransitionEnabled) animatePlayerVolume(0, volumeLevel, fadeDurationSeconds * 1000, playbackToken);
            updateTitleFromPlayer();
          }
          if (event.data === YT.PlayerState.PAUSED) {
            isPlaying = false;
            stopStatsSession();
            $("play-pause-button").textContent = "▶";
            $("play-status").textContent = "PAUSED";
            updateMiniPlayer();
          }
        },
        onError:event => {
          if (activePlatform !== "youtube") return;
          failedThisRun.add(currentId);
          showPlaybackError(`YOUTUBE ERROR ${event.data}`, explainYouTubeError(event.data));
        }
      }
    });
  }
  function togglePlayback() {
    if (!currentId) { playRandom(); return; }
    if (activePlatform === "niconico") {
      sendNicoCommand(isPlaying ? "pause" : "play");
      isPlaying = !isPlaying;
      if(isPlaying) startStatsSession(); else stopStatsSession();
      updateMiniPlayer();
      return;
    }
    if (!player || !apiReady) { playRandom(); return; }
    if (isPlaying) player.pauseVideo(); else player.playVideo();
  }
  function addTrack(raw) {
    const nicoId = extractNiconicoId(raw);
    const youtubeId = nicoId ? null : extractYouTubeId(raw);
    const id = nicoId || youtubeId;
    const platform = nicoId ? "niconico" : "youtube";
    if (!id) { showToast("YouTubeまたはニコニコ動画のURL・動画IDを確認してください"); return; }
    const duplicate=songs.find(song=>getPlatform(song)===platform && song.id.toLowerCase()===id.toLowerCase());
    if (duplicate) { showToast(`この動画は登録済みです：${duplicate.title || duplicate.id}`); return; }
    songs.push({id,title:platform === "niconico" ? "追加したニコニコ動画" : "追加したYouTube動画",category:"追加",platform});
    save(); renderSongs(); $("video-input").value = "";
    showToast("ライブラリに追加しました");
  }

  $("daily-pick-play").addEventListener("click",()=>{const song=dailyPick&&songs.find(item=>item.id===dailyPick.id);if(song)playTrack(song.id,song.title);});
  $("daily-pick-refresh").addEventListener("click",()=>{chooseDailyPick(true);showToast("今日のおすすめを引き直しました");});
  $("radio-start").addEventListener("click",()=>startRadio($("radio-mood").value,$("radio-seed").value==="current"?currentId:null));
  $("radio-stop").addEventListener("click",stopRadio);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)chooseDailyPick(false);});
  window.addEventListener("focus",()=>chooseDailyPick(false));
  $("menu-open").addEventListener("click", openMenu);
  $("menu-close").addEventListener("click", closeMenu);
  $("menu-backdrop").addEventListener("click", event => {
    if (event.target === $("menu-backdrop")) closeMenu();
  });
  document.querySelectorAll("[data-menu-target]").forEach(button => {
    button.addEventListener("click", () => navigateMenu(button.dataset.menuTarget));
  });
  document.addEventListener("keydown", event => { if (event.key === "Escape") { closeMenu(); if ($("confirm-backdrop").classList.contains("open")) closeConfirm(); if ($("song-actions-backdrop").classList.contains("open")) closeSongActions(); } });

  // Global playback shortcuts. Capture early so Space does not scroll the page
  // when focus is on a non-text control. Text entry remains untouched.
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : "";
    const typing = tag === "input" || tag === "textarea" || tag === "select" ||
      (target && (target.isContentEditable || target.closest("[contenteditable='true'], [role='textbox']")));
    const nativeControl = target && target.closest("button, a, summary, [role='button'], [role='link']");
    if (typing || (nativeControl && (event.code === "Space" || event.key === " "))) return;
    if ($("menu-backdrop").classList.contains("open") || $("confirm-backdrop").classList.contains("open") || $("song-actions-backdrop").classList.contains("open")) return;
    if (event.code === "Space" || event.key === " ") {
      event.preventDefault();
      togglePlayback();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      playPreviousTrack();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      playNextTrack();
    }
  }, true);

  $("start-button").addEventListener("click", () => {
    randomPool = null;
    randomScopeKey = "library";
    randomCycle = {scopeKey:"",order:[],played:[]};
    if (!songs.length) { showToast("再生できる曲がありません"); return; }
    playRandom();
  });
  $("add-form").addEventListener("submit",event => { event.preventDefault(); addTrack($("video-input").value); });
  $("song-search").addEventListener("input", event => { songSearchQuery = event.target.value; renderSongs(); });
  $("search-clear").addEventListener("click", () => { $("song-search").value = ""; songSearchQuery = ""; renderSongs(); $("song-search").focus(); });
  document.querySelectorAll("[data-platform-filter]").forEach(button => button.addEventListener("click", () => setPlatformFilter(button.dataset.platformFilter)));
  $("back-button").addEventListener("click",() => showScreen("home"));
  document.querySelectorAll("[data-go-home]").forEach(button => button.addEventListener("click",() => showScreen("home")));
  $("brand-home").addEventListener("click",() => showScreen("home"));
  $("next-button").addEventListener("click",playNextTrack);
  $("play-favorites-button").addEventListener("click",playRandomFavorites);
  $("playlist-create-form").addEventListener("submit", event => { event.preventDefault(); const name=$("playlist-name-input").value.trim(); if(!name){showToast("プレイリスト名を入力してください");return;} if(playlists.some(item=>item.name.toLowerCase()===name.toLowerCase())){showToast("同じ名前のプレイリストがあります");return;} playlists.push({id:`pl-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name,trackIds:[],pinned:false,folderId:activeFolderId,createdAt:Date.now(),updatedAt:Date.now()}); $("playlist-name-input").value=""; savePlaylists(); renderPlaylists(); showToast("プレイリストを作成しました"); });
  $("folder-create-form").addEventListener("submit",event=>{event.preventDefault();const name=$("folder-name-input").value.trim();if(!name){showToast("フォルダ名を入力してください");return;}if(folders.some(f=>f.parentId===activeFolderId&&f.name.toLowerCase()===name.toLowerCase())){showToast("同じ場所に同じ名前のフォルダがあります");return;}folders.push({id:`fd-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,name:name.slice(0,32),parentId:activeFolderId,createdAt:Date.now()});$("folder-name-input").value="";savePlaylists();renderPlaylists();showToast("フォルダを作成しました");});
  $("folder-root-button").addEventListener("click",()=>{const current=folders.find(f=>f.id===activeFolderId);activeFolderId=current?(current.parentId||null):null;renderPlaylists();});
  $("playlist-sort-select").addEventListener("change",event=>{playlistSortMode=event.target.value;try{localStorage.setItem("eve_player_v4_playlist_sort",playlistSortMode);}catch{}renderPlaylists();});
  $("playlist-detail-back").addEventListener("click",()=>showScreen("playlists"));
  $("playlist-description-input").addEventListener("input",event=>{ $("playlist-description-count").textContent = `${event.target.value.length} / 500`; });
  $("playlist-description-save").addEventListener("click",()=>{ const list=playlists.find(item=>item.id===activePlaylistId); if(!list)return; list.description=$("playlist-description-input").value.slice(0,500).trim(); list.updatedAt=Date.now(); savePlaylists(); renderPlaylists(); showToast("プレイリストの説明を保存しました"); });
  $("song-detail-back").addEventListener("click",()=>showScreen(detailReturnScreen));
  $("detail-play-button").addEventListener("click",()=>{const song=getDetailSong();if(song){randomPool=null;playTrack(song.id,song.title,true);}});
  $("detail-queue-button").addEventListener("click",()=>{const song=getDetailSong();if(song)addToQueue(song);});
  $("detail-playlist-button").addEventListener("click",()=>{const song=getDetailSong();if(song)openSongActions(song);});
  $("detail-favorite-button").addEventListener("click",()=>{const song=getDetailSong();if(song){toggleFavorite(song.id);$("detail-favorite-button").textContent=favorites.has(song.id)?"♥　お気に入り登録済み":"♡　お気に入りに追加";}});
  $("detail-edit-button").addEventListener("click",()=>{const form=$("song-edit-form");const song=getDetailSong();if(!song)return;$("edit-song-title").value=song.title||"";$("edit-song-category").value=song.category||"";form.hidden=!form.hidden; if(!form.hidden)$("edit-song-title").focus();});
  $("song-edit-form").addEventListener("submit",saveSongEdits);
  $("edit-song-cancel").addEventListener("click",()=>{$("song-edit-form").hidden=true;});
  $("action-add-queue").addEventListener("click",()=>{const song=songs.find(item=>item.id===actionSongId);if(song)addToQueue(song);closeSongActions();});
  $("action-add-playlist").addEventListener("click",addSelectedSongToPlaylist);
  $("action-cancel").addEventListener("click",closeSongActions);
  $("song-actions-backdrop").addEventListener("click",event=>{if(event.target.id==="song-actions-backdrop")closeSongActions();});
  $("playlist-play-random").addEventListener("click",()=>playPlaylistRandom(activePlaylistId));
  $("playlist-add-from-library").addEventListener("click",()=>{showScreen("library");showToast("追加したい曲の＋を押してください");});
  $("error-retry").addEventListener("click",()=>{ if(currentId) playTrack(currentId,currentTitle,true); });
  $("error-next").addEventListener("click",()=>{ clearPlaybackError(); playRandom(); });
  $("play-pause-button").addEventListener("click",togglePlayback);
  $("mini-play-pause").addEventListener("click",togglePlayback);
  $("mini-next").addEventListener("click",playNextTrack);
  $("mini-prev").addEventListener("click",playPreviousTrack);
  $("mini-expand").addEventListener("click",openExpandedPlayer);
  function setTheaterMode(enabled) {
    document.body.classList.toggle("theater-mode", enabled);
    $("theater-toggle").setAttribute("aria-pressed", enabled ? "true" : "false");
    $("theater-toggle").textContent = enabled ? "▣　THEATER ON" : "▣　THEATER MODE";
    if (enabled) { closeMenu(); closeExpandedPlayer(); }
  }
  $("theater-toggle").addEventListener("click", () => setTheaterMode(true));
  $("theater-exit").addEventListener("click", () => setTheaterMode(false));
  $("expanded-close").addEventListener("click",closeExpandedPlayer);
  $("timeline-seek").addEventListener("input", event => {
    timelineSeeking = true;
    if (activePlatform === "youtube" && player && apiReady) {
      try {
        const duration = player.getDuration();
        if (duration > 0) $("timeline-current").textContent = formatPlaybackTime(duration * Number(event.target.value) / 1000);
      } catch {}
    }
  });
  $("timeline-seek").addEventListener("change", event => {
    if (activePlatform === "youtube" && player && apiReady) {
      try { const duration = player.getDuration(); if (duration > 0) player.seekTo(duration * Number(event.target.value) / 1000, true); } catch {}
    }
    timelineSeeking = false;
    updatePlaybackTimeline();
  });
  $("expanded-player").addEventListener("click",event=>{if(event.target.id==="expanded-player")closeExpandedPlayer();});
  $("expanded-prev").addEventListener("click",playPreviousTrack);
  $("expanded-next").addEventListener("click",playNextTrack);
  $("expanded-play-pause").addEventListener("click",togglePlayback);
  $("expanded-favorite").addEventListener("click",()=>{if(!currentId)return;toggleFavorite(currentId);$("expanded-favorite").textContent=favorites.has(currentId)?"♥":"♡";});
  document.addEventListener("keydown",event=>{if(event.key==="Escape" && document.body.classList.contains("theater-mode")){setTheaterMode(false);return;} if(event.key==="Escape" && $("expanded-player").classList.contains("open"))closeExpandedPlayer();});
  $("mini-open-player").addEventListener("click",()=>showScreen("player"));
  $("mini-open-player").addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();showScreen("player");}});
  $("queue-clear").addEventListener("click",()=>{playQueue=[];saveQueue();renderQueue();showToast("キューを空にしました");});
  $("auto-next-toggle").addEventListener("change", event => {
    autoNextEnabled = event.target.checked; savePlaybackSettings();
    showToast(autoNextEnabled ? "自動で次の曲へ：ON" : "自動で次の曲へ：OFF");
  });
  $("repeat-mode").addEventListener("change", event => {
    repeatMode = ["off","once","infinite"].includes(event.target.value) ? event.target.value : "off"; repeatOncePending = false; savePlaybackSettings();
    showToast(repeatMode === "once" ? "1曲リピート（1回）をONにしました" : repeatMode === "infinite" ? "1曲リピート（無限）をONにしました" : "リピートをOFFにしました");
  });
  $("shuffle-toggle").addEventListener("change", event => setShuffle(event.target.checked));
  $("volume-control").addEventListener("input", event => {
    volumeLevel = Number(event.target.value); $("volume-value").textContent = `${volumeLevel}%`; stopFadeAnimation(); applyVolumeAndSpeed(); savePlaybackSettings();
  });
  $("fade-transition-toggle").addEventListener("change", event => {
    fadeTransitionEnabled = event.target.checked;
    fadeOutStartedForToken = 0;
    stopFadeAnimation();
    if (player && apiReady && activePlatform === "youtube") { try { player.setVolume(volumeLevel); } catch {} }
    savePlaybackSettings();
    showToast(fadeTransitionEnabled ? "フェード切り替え：ON" : "フェード切り替え：OFF");
  });
  $("fade-duration").addEventListener("change", event => {
    const value = Number(event.target.value);
    fadeDurationSeconds = [3,5,8].includes(value) ? value : 5;
    savePlaybackSettings();
    showToast(`フェード時間：${fadeDurationSeconds}秒`);
  });
  $("speed-mode").addEventListener("change", event => {
    const speed=Number(event.target.value); playbackSpeed=[0.75,1,1.25,1.5,2].includes(speed)?speed:1; applyVolumeAndSpeed(); savePlaybackSettings();
    if(activePlatform==="niconico") showToast("再生速度はYouTubeでのみ変更できます"); else showToast(`再生速度：${playbackSpeed.toFixed(2).replace(/0+$/,'').replace(/\.$/,'')}x`);
  });
  $("sleep-timer-start").addEventListener("click",()=>startSleepTimer(Number($("sleep-timer-duration").value)));
  $("sleep-timer-end-track").addEventListener("click",setSleepTimerForTrackEnd);
  $("sleep-timer-cancel").addEventListener("click",()=>clearSleepTimer(true));
  $("track-note-input").addEventListener("input",updateTrackNoteCount);
  $("track-note-save").addEventListener("click",saveTrackNote);
  $("track-note-delete").addEventListener("click",deleteTrackNote);
  $("smart-builder-form").addEventListener("submit",createCustomSmartPlaylist);
  $("smart-playlist-sort")?.addEventListener("change",event=>{smartSortMode=event.target.value;saveSmartSortMode();renderCustomSmartPlaylists();});
  $("smart-rule-cancel").addEventListener("click",resetSmartRuleForm);
  ["smart-rule-name","smart-rule-logic","smart-rule-field-1","smart-rule-op-1","smart-rule-value-1","smart-rule-field-2","smart-rule-op-2","smart-rule-value-2"].forEach(id=>$(id).addEventListener("input",updateSmartRulePreview));
  ["smart-rule-logic","smart-rule-field-1","smart-rule-op-1","smart-rule-field-2","smart-rule-op-2"].forEach(id=>$(id).addEventListener("change",updateSmartRulePreview));
  $("stats-reset").addEventListener("click",()=>{if(!confirm("これまでの再生統計をすべて削除します。この操作は取り消せません。よろしいですか？"))return;stopStatsSession();listeningStats={tracks:{}};saveListeningStats();if(isPlaying&&currentId)startStatsSession();renderStatistics();showToast("再生統計をリセットしました");});
  $("backup-export").addEventListener("click",exportBackup);
  $("backup-import-trigger").addEventListener("click",()=>$("backup-import-file").click());
  $("backup-import-file").addEventListener("change",event=>{importBackup(event.target.files && event.target.files[0]);event.target.value="";});
  $("confirm-cancel").addEventListener("click",closeConfirm);
  $("confirm-delete").addEventListener("click",confirmSongDelete);
  $("confirm-backdrop").addEventListener("click",event=>{if(event.target.id==="confirm-backdrop")closeConfirm();});
  $("prev-button").addEventListener("click",playPreviousTrack);
  document.querySelectorAll(".swatch").forEach(button => button.addEventListener("click",() => setTheme(button.dataset.color)));
  $("color-picker").addEventListener("input",event => setTheme(event.target.value));


  // Replace every native select with a coordinated EVE glass menu while
  // retaining the original select as the source of truth for app logic.
  const eveSelectInstances = new Map();
  function syncEveSelect(select) {
    const instance = eveSelectInstances.get(select);
    if (!instance) return;
    const current = select.options[select.selectedIndex];
    instance.label.textContent = current ? current.textContent : "選択してください";
    instance.menu.replaceChildren();
    Array.from(select.options).forEach((option, index) => {
      const item = document.createElement("button");
      item.type = "button"; item.className = "eve-select-option";
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", option.value === select.value ? "true" : "false");
      const title = document.createElement("span"); title.textContent = option.textContent;
      const check = document.createElement("span"); check.className = "eve-select-check"; check.textContent = "✓";
      item.append(title, check);
      item.disabled = option.disabled;
      item.addEventListener("click", () => {
        select.selectedIndex = index;
        select.dispatchEvent(new Event("change", {bubbles:true}));
        syncEveSelect(select); closeEveSelects(); instance.trigger.focus();
      });
      instance.menu.append(item);
    });
  }
  function closeEveSelects(except=null) {
    eveSelectInstances.forEach((instance, select) => {
      if (select !== except) { instance.root.classList.remove("open"); instance.trigger.setAttribute("aria-expanded","false"); }
    });
  }
  function enhanceEveSelect(select) {
    if (eveSelectInstances.has(select)) return;
    const root=document.createElement("div"); root.className="eve-select";
    const trigger=document.createElement("button"); trigger.type="button"; trigger.className="eve-select-trigger"; trigger.setAttribute("aria-haspopup","listbox"); trigger.setAttribute("aria-expanded","false");
    const label=document.createElement("span"); label.className="eve-select-label";
    const chevron=document.createElement("span"); chevron.className="eve-select-chevron"; chevron.setAttribute("aria-hidden","true");
    trigger.append(label,chevron);
    const menu=document.createElement("div"); menu.className="eve-select-menu"; menu.setAttribute("role","listbox");
    root.append(trigger,menu); select.classList.add("select-native-hidden");
    select.insertAdjacentElement("afterend",root);
    const instance={root,trigger,label,menu}; eveSelectInstances.set(select,instance);
    trigger.addEventListener("click",()=>{
      const willOpen=!root.classList.contains("open"); closeEveSelects(select);
      root.classList.toggle("open",willOpen); trigger.setAttribute("aria-expanded",String(willOpen));
      if(willOpen) syncEveSelect(select);
    });
    trigger.addEventListener("keydown",event=>{
      if(event.key==="ArrowDown"||event.key==="Enter"||event.key===" "){event.preventDefault();root.classList.add("open");trigger.setAttribute("aria-expanded","true");syncEveSelect(select);const first=menu.querySelector("button:not(:disabled)");if(first)first.focus();}
    });
    menu.addEventListener("keydown",event=>{
      const items=Array.from(menu.querySelectorAll("button:not(:disabled)"));const i=items.indexOf(document.activeElement);
      if(event.key==="Escape"){event.preventDefault();closeEveSelects();trigger.focus();}
      else if(event.key==="ArrowDown"){event.preventDefault();items[Math.min(i+1,items.length-1)]?.focus();}
      else if(event.key==="ArrowUp"){event.preventDefault();items[Math.max(i-1,0)]?.focus();}
    });
    select.addEventListener("change",()=>syncEveSelect(select));
    new MutationObserver(()=>syncEveSelect(select)).observe(select,{childList:true,subtree:true,attributes:true});
    syncEveSelect(select);
  }
  document.querySelectorAll("select").forEach(enhanceEveSelect);
  document.addEventListener("click",event=>{if(!event.target.closest(".eve-select"))closeEveSelects();});
  document.addEventListener("keydown",event=>{if(event.key==="Escape")closeEveSelects();});

  function exportBackup() {
    const payload = {
      app: "EVE PLAYER", formatVersion: 1, exportedAt: new Date().toISOString(),
      data: {
        tracks: safeRead(STORAGE.tracks, null), history: safeRead(STORAGE.history, []),
        theme: localStorage.getItem(STORAGE.theme) || "#8e9dff",
        favorites: safeRead(STORAGE.favorites, []), playlists: safeRead(STORAGE.playlists, []), folders:safeRead("eve_player_v414_folders", []), playlistSortMode: localStorage.getItem("eve_player_v4_playlist_sort") || "manual",
        queue: safeRead(STORAGE.queue, []), savedQueues: safeRead(STORAGE.savedQueues, []), settings: safeRead(STORAGE.settings, {autoNextEnabled:true,repeatMode:"off",shuffleEnabled:true,volumeLevel:80,playbackSpeed:1,fadeTransitionEnabled:false,fadeDurationSeconds:5}),
        playback: safeRead(STORAGE.playback, null), notes: safeRead(STORAGE.notes, {}), statistics:safeRead(STORAGE.stats,{tracks:{}}), dailyPick:safeRead(STORAGE.dailyPick,null), radio:safeRead(STORAGE.radio,{active:false,mood:"all",seedId:null,order:[],played:[]}), smartRules:safeRead(STORAGE.smartRules,[]), ambient:safeRead(AMBIENT_STORAGE,null)
      }
    };
    const blob = new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href=url; link.download=`eve-player-backup-${new Date().toISOString().slice(0,10)}.json`;
    document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    showToast("バックアップを書き出しました");
  }
  function validateBackup(value) {
    if (!value || value.app !== "EVE PLAYER" || value.formatVersion !== 1 || !value.data || typeof value.data !== "object") return false;
    const d=value.data;
    if (d.tracks !== null && (!Array.isArray(d.tracks) || d.tracks.some(x=>!x || typeof x.id!=="string" || typeof x.title!=="string"))) return false;
    if (d.history !== undefined && (!Array.isArray(d.history) || d.history.some(x=>!x || typeof x.id!=="string"))) return false;
    if (d.favorites !== undefined && (!Array.isArray(d.favorites) || d.favorites.some(x=>typeof x!=="string"))) return false;
    if (d.folders !== undefined && (!Array.isArray(d.folders) || d.folders.some(f=>!f||typeof f.id!=="string"||typeof f.name!=="string"||(f.parentId!==null&&f.parentId!==undefined&&typeof f.parentId!=="string")))) return false;
    if (d.playlistSortMode !== undefined && !["manual","name","created","updated"].includes(d.playlistSortMode)) return false;
    if (d.playlists !== undefined && (!Array.isArray(d.playlists) || d.playlists.some(x=>!x || typeof x.id!=="string" || typeof x.name!=="string" || !Array.isArray(x.trackIds) || (x.description!==undefined && (typeof x.description!=="string" || x.description.length>500))))) return false;
    if (d.queue !== undefined && (!Array.isArray(d.queue) || d.queue.some(x=>!x || typeof x.id!=="string" || typeof x.title!=="string"))) return false;
    if (d.savedQueues !== undefined && (!Array.isArray(d.savedQueues) || d.savedQueues.some(x=>!x || typeof x.id!=="string" || typeof x.name!=="string" || !Array.isArray(x.tracks) || x.tracks.some(t=>!t || typeof t.id!=="string" || typeof t.title!=="string")))) return false;
    if (d.settings !== undefined && (!d.settings || typeof d.settings.autoNextEnabled!=="boolean" || !["off","one","once","infinite"].includes(d.settings.repeatMode))) return false;
    if (d.theme !== undefined && (typeof d.theme!=="string" || !/^#[0-9a-f]{6}$/i.test(d.theme))) return false;
    if (d.statistics !== undefined && (!d.statistics || typeof d.statistics!=="object" || !d.statistics.tracks || typeof d.statistics.tracks!=="object" || Array.isArray(d.statistics.tracks))) return false;
    if(d.smartRules!==undefined&&(!Array.isArray(d.smartRules)||d.smartRules.some(r=>!r||typeof r.id!=="string"||typeof r.name!=="string"||r.name.length>40||!["all","any"].includes(r.logic)||!Array.isArray(r.conditions)||r.conditions.length<1||r.conditions.length>2||r.conditions.some(c=>!c||!["favorite","playCount","platform","category","none"].includes(c.field)||!["is","isNot","lte","gte","contains"].includes(c.op)||typeof c.value!=="string"||c.value.length>60))))return false;
    if(d.radio!==undefined&&(!d.radio||typeof d.radio!=="object"||typeof d.radio.active!=="boolean"||!["all","energy","chill","dream","intense","favorites"].includes(d.radio.mood)||!Array.isArray(d.radio.order)||!Array.isArray(d.radio.played)||d.radio.order.some(id=>typeof id!=="string")||d.radio.played.some(id=>typeof id!=="string")))return false;
    if (d.dailyPick !== undefined && d.dailyPick !== null && (!d.dailyPick || typeof d.dailyPick!=="object" || typeof d.dailyPick.id!=="string" || typeof d.dailyPick.date!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(d.dailyPick.date))) return false;
    if (d.ambient !== undefined && d.ambient !== null) {
      if (typeof d.ambient !== "object" || typeof d.ambient.enabled !== "boolean" || !d.ambient.sounds || !Array.isArray(d.ambient.presets) || d.ambient.presets.length > 20) return false;
      if (["rain","ocean","fire","wind"].some(k => !d.ambient.sounds[k] || typeof d.ambient.sounds[k].on !== "boolean" || !Number.isFinite(d.ambient.sounds[k].volume) || d.ambient.sounds[k].volume < 0 || d.ambient.sounds[k].volume > 100)) return false;
    }
    if (d.notes !== undefined && (!d.notes || typeof d.notes!=="object" || Array.isArray(d.notes) || Object.values(d.notes).some(value=>typeof value!=="string" || value.length>2000))) return false;
    return true;
  }
  async function importBackup(file) {
    if (!file) return;
    if (file.size > 2*1024*1024) { showToast("ファイルが大きすぎます（2MBまで）"); return; }
    try {
      const parsed=JSON.parse(await file.text());
      if (!validateBackup(parsed)) { showToast("EVE PLAYERのバックアップ形式ではないか、データに問題があります"); return; }
      if (!confirm("現在のEVE PLAYERの保存データを、バックアップの内容で置き換えます。よろしいですか？")) return;
      const d=parsed.data;
      const mapping={tracks:STORAGE.tracks,history:STORAGE.history,theme:STORAGE.theme,favorites:STORAGE.favorites,playlists:STORAGE.playlists,folders:"eve_player_v414_folders",playlistSortMode:"eve_player_v4_playlist_sort",queue:STORAGE.queue,savedQueues:STORAGE.savedQueues,settings:STORAGE.settings,playback:STORAGE.playback,notes:STORAGE.notes,statistics:STORAGE.stats,dailyPick:STORAGE.dailyPick,radio:STORAGE.radio,smartRules:STORAGE.smartRules,ambient:AMBIENT_STORAGE};
      Object.entries(mapping).forEach(([key,storageKey])=>{
        if (Object.prototype.hasOwnProperty.call(d,key)) {
          const value=d[key];
          if (value===null) localStorage.removeItem(storageKey);
          else localStorage.setItem(storageKey,typeof value==="string"?value:JSON.stringify(value));
        }
      });
      showToast("復元しました。画面を再読み込みします");
      setTimeout(()=>location.reload(),700);
    } catch { showToast("バックアップを読み込めませんでした"); }
  }
  function setupLastPlaybackRestore() {
    const saved=safeRead(STORAGE.playback,null);
    const box=$("last-playback-restore");
    const song=saved && songs.find(item=>item.id===saved.id);
    if (!song) { box.hidden=true; return; }
    box.hidden=false;
    $("last-playback-label").textContent=`前回の曲：${saved.title || song.title}`;
    $("restore-last-track").onclick=()=>playTrack(song.id,saved.title || song.title,true);
  }

  async function initialize() {
    // First load the external song list. User-added tracks saved in this browser are then merged in.
    let builtInTracks = [];
    try {
      const response = await fetch("./data/songs.json", { cache: "no-store" });
      if (!response.ok) throw new Error("songs.json could not be loaded");
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("songs.json must contain an array");
      builtInTracks = data;
    } catch (error) {
      console.error(error);
      $("play-status").textContent = "SONG LIST LOAD ERROR";
      $("player-message").textContent = "曲リストを読み込めません。data/songs.json が正しい場所にあるか確認してください。";
    }
    const savedTracks = safeRead(STORAGE.tracks, null);
    if (Array.isArray(savedTracks) && savedTracks.length) {
      // One-time migration: keep the user's old library and append the 62 new NicoNico entries.
      const migrated = localStorage.getItem("eve_player_v23_niconico_migrated") === "true";
      const savedIds = new Set(savedTracks.map(item => item && item.id));
      const newNicoTracks = migrated ? [] : builtInTracks.filter(item => getPlatform(item) === "niconico" && !savedIds.has(item.id));
      songs = [...savedTracks, ...newNicoTracks];
      try { localStorage.setItem("eve_player_v23_niconico_migrated", "true"); } catch {}
    } else {
      songs = builtInTracks;
      try { localStorage.setItem("eve_player_v23_niconico_migrated", "true"); } catch {}
    }
    songs = songs.filter(item => item && typeof item.id === "string" && (/^[\w-]{11}$/.test(item.id) || /^(sm|so)\d+$/.test(item.id)));
    const seenTrackKeys=new Set();
    songs=songs.filter(item=>{const key=`${getPlatform(item)}:${item.id.toLowerCase()}`;if(seenTrackKeys.has(key))return false;seenTrackKeys.add(key);return true;});
    listeningStats=safeRead(STORAGE.stats,{tracks:{}});if(!listeningStats||typeof listeningStats!=="object"||!listeningStats.tracks||typeof listeningStats.tracks!=="object"||Array.isArray(listeningStats.tracks))listeningStats={tracks:{}};
    history = safeRead(STORAGE.history, []);
    if (!Array.isArray(history)) history = [];
    const savedFavorites = safeRead(STORAGE.favorites, []);
    favorites = new Set(Array.isArray(savedFavorites) ? savedFavorites.filter(id => typeof id === "string") : []);
    const savedSmartRules=safeRead(STORAGE.smartRules,[]); customSmartRules=Array.isArray(savedSmartRules)?savedSmartRules.filter(r=>r&&typeof r.id==="string"&&typeof r.name==="string"&&["all","any"].includes(r.logic)&&Array.isArray(r.conditions)&&r.conditions.length>0&&r.conditions.length<=2).map((r,i)=>({...r,order:Number.isFinite(r.order)?r.order:i,createdAt:r.createdAt||0,pinned:!!r.pinned})):[];
    const savedRadio=safeRead(STORAGE.radio,null);if(savedRadio&&typeof savedRadio==="object"&&["all","energy","chill","dream","intense","favorites"].includes(savedRadio.mood)&&Array.isArray(savedRadio.order)&&Array.isArray(savedRadio.played))radioState={active:!!savedRadio.active,mood:savedRadio.mood,seedId:typeof savedRadio.seedId==="string"?savedRadio.seedId:null,order:savedRadio.order.filter(id=>typeof id==="string"),played:savedRadio.played.filter(id=>typeof id==="string")};
    const savedQueue = safeRead(STORAGE.queue, []);
    playQueue = Array.isArray(savedQueue) ? savedQueue.filter(item=>item && typeof item.id === "string" && typeof item.title === "string") : [];
    const storedSavedQueues=safeRead(STORAGE.savedQueues, []);
    savedQueues=Array.isArray(storedSavedQueues)?storedSavedQueues.filter(item=>item&&typeof item.id==="string"&&typeof item.name==="string"&&Array.isArray(item.tracks)).map(item=>({...item,tracks:item.tracks.filter(track=>track&&typeof track.id==="string"&&typeof track.title==="string")})):[];
    const savedSettings = safeRead(STORAGE.settings, {});
    autoNextEnabled = savedSettings && typeof savedSettings.autoNextEnabled === "boolean" ? savedSettings.autoNextEnabled : true;
    repeatMode = savedSettings && savedSettings.repeatMode === "one" ? "infinite" : savedSettings && ["off","once","infinite"].includes(savedSettings.repeatMode) ? savedSettings.repeatMode : "off";
    shuffleEnabled = savedSettings && typeof savedSettings.shuffleEnabled === "boolean" ? savedSettings.shuffleEnabled : true;
    volumeLevel = savedSettings && Number.isFinite(savedSettings.volumeLevel) ? Math.max(0,Math.min(100,savedSettings.volumeLevel)) : 80;
    playbackSpeed = savedSettings && [0.75,1,1.25,1.5,2].includes(savedSettings.playbackSpeed) ? savedSettings.playbackSpeed : 1;
    fadeTransitionEnabled = savedSettings && typeof savedSettings.fadeTransitionEnabled === "boolean" ? savedSettings.fadeTransitionEnabled : false;
    fadeDurationSeconds = savedSettings && [3,5,8].includes(savedSettings.fadeDurationSeconds) ? savedSettings.fadeDurationSeconds : 5;
    applyPlaybackSettings();
    setupAmbientMixer();
    const savedPlaylists = safeRead(STORAGE.playlists, []);
    playlists = Array.isArray(savedPlaylists) ? savedPlaylists.filter(item => item && typeof item.id === "string" && typeof item.name === "string" && Array.isArray(item.trackIds)).map((item,index) => ({...item,pinned:!!item.pinned,createdAt:Number.isFinite(item.createdAt)?item.createdAt:index,updatedAt:Number.isFinite(item.updatedAt)?item.updatedAt:(item.createdAt||index),trackIds:item.trackIds.filter(id=>typeof id==="string")})) : [];
    const savedFolders=safeRead("eve_player_v414_folders",[]);folders=Array.isArray(savedFolders)?savedFolders.filter(f=>f&&typeof f.id==="string"&&typeof f.name==="string").map(f=>({...f,parentId:typeof f.parentId==="string"?f.parentId:null})):[];
    const folderIds=new Set(folders.map(f=>f.id));playlists.forEach(p=>{if(!folderIds.has(p.folderId))p.folderId=null;});folders.forEach(f=>{if(!folderIds.has(f.parentId)||f.parentId===f.id)f.parentId=null;});
    playlistSortMode=["manual","name","created","updated"].includes(localStorage.getItem("eve_player_v4_playlist_sort"))?localStorage.getItem("eve_player_v4_playlist_sort"):"manual";
    history = history.filter(item => item && typeof item.id === "string" && (/^[\w-]{11}$/.test(item.id) || /^(sm|so)\d+$/.test(item.id))).slice(0,20);
    save();
    try { setTheme(localStorage.getItem(STORAGE.theme) || "#8e9dff"); }
    catch { setTheme("#8e9dff"); }
    renderSongs(); renderHistory(); renderFavorites(); renderPlaylists(); renderQueue(); renderSavedQueues();
    setupLastPlaybackRestore();
    updateMiniPlayer();
    chooseDailyPick(false);
    renderRadio();
    if (songs.length) $("play-status").textContent = "PLAYER STANDBY";
  }
  setupMediaSession();
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
  }
  startPlaybackTimeline();
  initialize();
})();
