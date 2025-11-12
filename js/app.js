/* js/app.js
   - Replace SOUNDCLOUD_URL below with your SoundCloud playlist / set / user URL
   - Uses SC.Widget (available via https://w.soundcloud.com/player/api.js)
*/

(function(){
  // ========= CONFIG: put your soundcloud URL here =========
  // examples:
  // https://soundcloud.com/artistname/sets/playlist-name
  // https://soundcloud.com/artistname (profile - widget will show latest tracks)
  const SOUNDCLOUD_URL = "https://soundcloud.com/your-user/sets/your-playlist"; // <-- REPLACE THIS
  // ========================================================

  // DOM refs
  const scWrap = document.getElementById('sc-player-wrap');
  const trackListEl = document.getElementById('trackList');
  const playBtn = document.getElementById('playBtn');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const bigPlay = document.getElementById('bigPlay');
  const yearEl = document.getElementById('year');
  yearEl.textContent = new Date().getFullYear();

  // build iframe src using SoundCloud widget URL + options
  // widget parameters: auto_play=false, hide_related=true, show_comments=false, show_user=true, show_reposts=false, visual=true
  const params = new URLSearchParams({
    url: SOUNDCLOUD_URL,
    auto_play: "false",
    hide_related: "true",
    show_comments: "false",
    show_user: "true",
    show_reposts: "false",
    visual: "true"
  });

  const iframe = document.createElement('iframe');
  iframe.width = "100%";
  iframe.height = "166";
  iframe.scrolling = "no";
  iframe.frameBorder = "no";
  iframe.allow = "autoplay";
  iframe.src = `https://w.soundcloud.com/player/?${params.toString()}`;
  iframe.id = "sc-widget-iframe";

  scWrap.appendChild(iframe);

  // wait for soundcloud widget API to be available
  // SC is provided by https://w.soundcloud.com/player/api.js
  function whenWidgetReady(cb){
    if (window.SC && window.SC.Widget) return cb();
    const t0 = Date.now();
    const iv = setInterval(()=>{
      if (window.SC && window.SC.Widget){
        clearInterval(iv);
        cb();
      } else if (Date.now() - t0 > 8000){
        clearInterval(iv);
        console.warn("SoundCloud widget API not loaded.");
      }
    }, 100);
  }

  whenWidgetReady(initWidget);

  function initWidget(){
    const widget = SC.Widget(iframe);

    // populate track list using widget.getSounds()
    // getSounds returns the tracks embedded by the widget (for playlists/sets).
    widget.bind(SC.Widget.Events.READY, function(){
      // Try to fetch sounds
      widget.getSounds(function(sounds){
        // If widget wraps a profile or single track, 'sounds' might be limited.
        // We'll show available items.
        if (!sounds || !sounds.length){
          trackListEl.innerHTML = `<li class="empty">No tracks discovered inside this embed. Try a playlist/set URL.</li>`;
          return;
        }

        // build list
        trackListEl.innerHTML = '';
        sounds.forEach((s, idx) => {
          const li = document.createElement('li');
          li.dataset.index = idx;
          li.innerHTML = `<span class="title">${escapeHtml(s.title || 'Untitled')}</span>
                          <span class="dur">${formatDur(s.duration)}</span>`;
          li.addEventListener('click', () => {
            // skip to index then play
            widget.skip(idx);
            widget.play();
            highlightActive(idx);
          });
          trackListEl.appendChild(li);
        });

        // highlight first
        highlightActive(0);
      });
    });

    // Sync UI when track changes (PLAY / PAUSE / FINISH)
    widget.bind(SC.Widget.Events.PLAY, function(){
      // get current index and highlight
      widget.getCurrentSoundIndex(function(i){
        highlightActive(i);
        setPlayBtn(true);
      });
    });
    widget.bind(SC.Widget.Events.PAUSE, function(){ setPlayBtn(false); });
    widget.bind(SC.Widget.Events.FINISH, function(){
      // auto-advance is handled by widget when playlist continues.
      widget.getCurrentSoundIndex(function(i){
        highlightActive(i);
      });
    });

    // control buttons
    playBtn.onclick = () => {
      widget.isPaused(function(paused){
        widget.toggle(); // toggle works cross-browser in widget API
      });
    };
    prevBtn.onclick = () => { widget.prev(); };
    nextBtn.onclick = () => { widget.next(); };
    bigPlay.onclick = () => {
      // play first or resume
      widget.getCurrentSoundIndex(function(i){
        widget.play();
      });
    };

    function highlightActive(index){
      const items = trackListEl.querySelectorAll('li');
      items.forEach((li)=>li.classList.remove('active'));
      const active = trackListEl.querySelector(`li[data-index="${index}"]`);
      if(active) active.classList.add('active');
      // scroll into view
      if(active && active.scrollIntoView) active.scrollIntoView({behavior:'smooth',block:'nearest'});
    }

    function setPlayBtn(isPlaying){
      playBtn.textContent = isPlaying ? '⏸' : '⏯';
    }
  }

  // helpers
  function formatDur(ms){
    if (!ms && ms !== 0) return '';
    const sec = Math.floor(ms / 1000);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2,'0')}`;
  }

  function escapeHtml(unsafe){
    return unsafe ? unsafe.replace(/[&<>"']/g, function(m){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m];
    }) : '';
  }

})();
