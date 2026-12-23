/* ==========================================================================
   LÕI TƯƠNG TÁC TRANG WEB CÁ NHÂN "MAI HƯỜNG" (BẢN NÂNG CẤP 4 KHU VỰC)
   - Mặt tiền Trang chủ gọn gàng 4 khu vực; bấm vào mở chuyên sâu mượt mà
   - Góc Sáng Tạo tách riêng (chỉ Xem trực tiếp & Mở trên YouTube)
   - Kho Bài Giảng & Tri Thức chia nhóm chủ đề, tự tách ID Google Drive sinh
     đủ 2 nút [Xem trước] & [Tải về], chỉ hiện nút nào bài đó có dữ liệu
   - Hành Trình Trải Nghiệm kiểu tạp chí bài báo, xếp chuẩn theo event_date,
     chú thích riêng dưới từng ảnh + Lightbox phóng to chuyển ảnh
   ========================================================================== */

(function () {
  'use strict';

  let creationsList = [];
  let knowledgeGroups = [];
  let knowledgeLessons = [];
  let journeyGroups = [];
  let journeyEntries = [];

  let selectedKnowledgeGroup = 'ALL';
  let selectedKnowledgeFormat = 'ALL';
  let selectedJourneyGroup = 'ALL';
  let journeySortDesc = true;
  let activeVoiceKey = null;

  let lightboxPhotos = [];
  let lightboxIndex = 0;

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normVN(s) {
    return String(s || '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function fmtDateVN(iso) {
    const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? m[3] + '/' + m[2] + '/' + m[1] : (iso || '');
  }

  let toastT = null;
  function toast(msg) {
    const el = document.getElementById('toastPop');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () {
      el.classList.remove('show');
    }, 2600);
  }

  /* ------------------------------------------------------------------------
     1. CHẾ ĐỘ SÁNG/TỐI, CỠ CHỮ A-/A+/A++ & GIỌNG ĐỌC TIẾNG VIỆT CHUẨN (.MP3)
        - Ưu tiên phát tệp .mp3 Neural tiếng Việt bằng HTML5 <audio>
        - CẤM TUYỆT ĐỐI fallback sang giọng tiếng Anh hoặc giọng khác vi-VN
        - Nếu bài chưa có .mp3 và thiết bị cũng không có giọng vi-VN thật -> ẨN NÚT NGHE
     ------------------------------------------------------------------------ */
  function setTheme(mode) {
    const m = mode === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', m);
    try { localStorage.setItem('mh_theme', m); } catch (e) {}
    const ic = document.getElementById('themeIcon');
    const tx = document.getElementById('themeText');
    if (ic && tx) {
      ic.textContent = m === 'dark' ? '☀️' : '🌙';
      tx.textContent = m === 'dark' ? 'Sáng' : 'Tối';
    }
  }

  window.toggleTheme = function () {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = cur === 'dark' ? 'light' : 'dark';
    setTheme(next);
    toast(next === 'light' ? '☀️ Đã bật giao diện Sáng' : '🌙 Đã bật giao diện Tối công nghệ');
  };

  window.setFontScale = function (val, quiet) {
    const n = Math.min(1.3, Math.max(0.88, Number(val) || 1));
    document.documentElement.style.setProperty('--font-scale', String(n));
    try { localStorage.setItem('mh_scale', String(n)); } catch (e) {}
    document.querySelectorAll('.font-box .f-btn').forEach(function (b) {
      b.classList.toggle('active', Math.abs(Number(b.getAttribute('data-scale')) - n) < 0.02);
    });
    if (!quiet) toast('🔤 Cỡ chữ: ' + Math.round(n * 100) + '%');
  };

  function getStrictVietnameseVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const viOnly = voices.filter(function (v) {
      const lang = String(v.lang || '').toLowerCase();
      const name = String(v.name || '').toLowerCase();
      return (
        lang.startsWith('vi') ||
        name.includes('hoaimy') ||
        name.includes('hoài my') ||
        name.includes('namminh') ||
        name.includes('nam minh') ||
        name.includes('vietnamese')
      );
    });
    if (!viOnly.length) return null;
    return (
      viOnly.find(function (v) {
        return /hoaimy|hoài my|linh|female/i.test(v.name || '');
      }) || viOnly[0]
    );
  }
  window.getStrictVietnameseVoice = getStrictVietnameseVoice;

  function canPlayVietnamese(audioUrl) {
    return Boolean((audioUrl && String(audioUrl).trim()) || getStrictVietnameseVoice());
  }
  window.canPlayVietnamese = canPlayVietnamese;

  window.stopVoice = function () {
    activeVoiceKey = null;
    const player = document.getElementById('vnAudioPlayer');
    if (player) {
      player.onerror = null;
      player.onended = null;
      try {
        player.pause();
        player.currentTime = 0;
      } catch (e) {}
    }
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) {}
    const bar = document.getElementById('ttsBar');
    if (bar) bar.classList.remove('show');
  };

  function speakWithStrictViBrowserVoice(key, title, content, triggerBtn) {
    const viVoice = getStrictVietnameseVoice();
    if (!viVoice) {
      // CẤM TUYỆT ĐỐI đọc bằng giọng tiếng Anh mặc định -> ẩn nút nghe ngay lập tức
      window.stopVoice();
      if (triggerBtn) triggerBtn.style.display = 'none';
      return;
    }
    const txt = String(content || '').trim();
    if (!txt) return;

    const player = document.getElementById('vnAudioPlayer');
    const titleEl = document.getElementById('ttsBarTitle');
    const bTxt = document.getElementById('ttsBarText');
    const bar = document.getElementById('ttsBar');

    if (player) player.style.display = 'none';
    if (titleEl) titleEl.textContent = '🎙️ Giọng đọc tiếng Việt (' + (viVoice.name || 'vi-VN') + '): ' + (title || '');
    if (bTxt) {
      bTxt.style.display = 'block';
      bTxt.textContent = txt;
    }
    if (bar) bar.classList.add('show');

    const u = new SpeechSynthesisUtterance(txt);
    u.voice = viVoice;
    u.lang = viVoice.lang || 'vi-VN';
    u.rate = 1.0;
    activeVoiceKey = key;
    u.onend = window.stopVoice;
    u.onerror = window.stopVoice;
    window.speechSynthesis.speak(u);
  }

  window.playVietnameseAudio = function (key, audioUrl, title, fallbackText, triggerBtn) {
    if (activeVoiceKey === key) {
      window.stopVoice();
      return;
    }
    window.stopVoice();

    const cleanUrl = String(audioUrl || '').trim();
    const player = document.getElementById('vnAudioPlayer');
    const titleEl = document.getElementById('ttsBarTitle');
    const bTxt = document.getElementById('ttsBarText');
    const bar = document.getElementById('ttsBar');

    if (cleanUrl && player) {
      activeVoiceKey = key;
      player.style.display = 'block';
      if (bTxt) bTxt.style.display = 'none';
      if (titleEl) titleEl.textContent = '🎙️ Giọng đọc tiếng Việt chuẩn: ' + (title || '');
      if (bar) bar.classList.add('show');

      player.onerror = null;
      player.src = cleanUrl;
      player.onerror = function () {
        player.onerror = null;
        speakWithStrictViBrowserVoice(key, title, fallbackText, triggerBtn);
      };
      player.onended = function () {
        activeVoiceKey = null;
      };
      const playPromise = player.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {
          // Nếu tệp MP3 không tồn tại -> chỉ dùng giọng vi-VN thật, nếu không có thì ẩn nút
          if (player.error) {
            speakWithStrictViBrowserVoice(key, title, fallbackText, triggerBtn);
          }
        });
      }
      return;
    }

    speakWithStrictViBrowserVoice(key, title, fallbackText, triggerBtn);
  };

  /* ------------------------------------------------------------------------
     2. ĐIỀU HƯỚNG 4 KHU VỰC ("Mặt Tiền Gọn – Bên Trong Sâu")
     ------------------------------------------------------------------------ */
  window.navigateView = function (viewName, groupId, skipHash) {
    const map = {
      home: 'viewHome',
      creative: 'viewCreative',
      knowledge: 'viewKnowledge',
      journey: 'viewJourney',
    };
    const targetId = map[viewName] || 'viewHome';
    document.querySelectorAll('.view-screen').forEach(function (el) {
      el.classList.toggle('active', el.id === targetId);
    });
    document.querySelectorAll('.nav-link-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-nav') === viewName);
    });

    if (viewName === 'knowledge') {
      selectedKnowledgeGroup = groupId || 'ALL';
      renderKnowledgeView();
    } else if (viewName === 'creative') {
      renderFullCreative();
    } else if (viewName === 'journey') {
      renderJourneyMagazine();
    }

    if (!skipHash) {
      let h = '#trang-chu';
      if (viewName === 'creative') h = '#goc-sang-tao';
      else if (viewName === 'knowledge') h = groupId && groupId !== 'ALL' ? ('#kho-tri-thuc/' + groupId) : '#kho-tri-thuc';
      else if (viewName === 'journey') h = '#hanh-trinh';
      try { history.replaceState(null, '', h); } catch (e) {}
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  function syncRouteFromHash() {
    const h = decodeURIComponent(window.location.hash || '').trim();
    if (h === '#goc-sang-tao') window.navigateView('creative', null, true);
    else if (h.startsWith('#kho-tri-thuc')) {
      const parts = h.split('/');
      window.navigateView('knowledge', parts[1] || 'ALL', true);
    } else if (h === '#hanh-trinh') window.navigateView('journey', null, true);
    else window.navigateView('home', null, true);
  }

  /* ------------------------------------------------------------------------
     3. BỘ PHÂN TÍCH LINK GOOGLE DRIVE & YOUTUBE THÔNG MINH
     ------------------------------------------------------------------------ */
  function parseYouTubeId(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
    const pats = [
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    ];
    for (let i = 0; i < pats.length; i++) {
      const m = raw.match(pats[i]);
      if (m && m[1]) return m[1];
    }
    return '';
  }

  function parseGoogleDrive(rawUrl, kind) {
    const u = String(rawUrl || '').trim();
    if (!u) return null;
    const isGoogle = /drive\.google\.com|docs\.google\.com/i.test(u);
    if (!isGoogle) return null;

    let fileId = '';
    const m1 = u.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
    const m2 = u.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
    if (m1 && m1[1]) fileId = m1[1];
    else if (m2 && m2[1]) fileId = m2[1];

    if (!fileId) {
      return { isDrive: true, id: '', previewUrl: u, downloadUrl: u };
    }

    const isSlides = /docs\.google\.com\/presentation/i.test(u);
    const isDoc = /docs\.google\.com\/document/i.test(u);

    let previewUrl = 'https://drive.google.com/file/d/' + fileId + '/preview';
    let downloadUrl = 'https://drive.google.com/uc?export=download&id=' + fileId;

    if (isSlides) {
      previewUrl = 'https://docs.google.com/presentation/d/' + fileId + '/embed?start=false&loop=false&delayms=5000';
      downloadUrl = 'https://docs.google.com/presentation/d/' + fileId + '/export/pptx';
    } else if (isDoc) {
      previewUrl = 'https://docs.google.com/document/d/' + fileId + '/preview';
      downloadUrl = kind === 'pdf'
        ? ('https://docs.google.com/document/d/' + fileId + '/export?format=pdf')
        : ('https://docs.google.com/document/d/' + fileId + '/export?format=docx');
    }

    return {
      isDrive: true,
      id: fileId,
      previewUrl: previewUrl,
      downloadUrl: downloadUrl,
    };
  }
  window.parseGoogleDrive = parseGoogleDrive;

  window.downloadResource = function (url, suggestedName) {
    const target = String(url || '').trim();
    if (!target) return;
    if (/^https?:\/\//i.test(target)) {
      window.open(target, '_blank', 'noopener,noreferrer');
      toast('📥 Đang bắt đầu tải tệp về máy...');
      return;
    }
    const fname = suggestedName || target.split('/').pop() || 'tai-lieu-mai-huong';
    if (window.location.protocol.startsWith('http')) {
      fetch(target)
        .then(function (r) { if (!r.ok) throw new Error(); return r.blob(); })
        .then(function (blob) {
          const bUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = bUrl;
          a.download = fname;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(bUrl); }, 2000);
          toast('📥 Đã tải xuống: ' + fname);
        })
        .catch(function () {
          window.open(target, '_blank');
        });
    } else {
      const a = document.createElement('a');
      a.href = target;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  /* ------------------------------------------------------------------------
     4. MODAL XEM TRỰC TIẾP (HTML / POWERPOINT / PDF / VIDEO / LIGHTBOX ẢNH)
     ------------------------------------------------------------------------ */
  function showModal(title, actionsHtml, bodyHtml, tallIframe) {
    const ov = document.getElementById('appModal');
    const bx = document.getElementById('appModalBox');
    const tl = document.getElementById('appModalTitle');
    const ac = document.getElementById('appModalActions');
    const bd = document.getElementById('appModalBody');
    if (!ov || !bx || !tl || !ac || !bd) return;

    tl.textContent = title;
    ac.innerHTML = (actionsHtml || '') + '<button type="button" class="modal-close" onclick="closeAppModal()">✕</button>';
    bx.classList.toggle('tall', Boolean(tallIframe));
    bd.classList.toggle('no-pad', Boolean(tallIframe));
    bd.innerHTML = bodyHtml;
    ov.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  window.closeAppModal = function () {
    const ov = document.getElementById('appModal');
    const bd = document.getElementById('appModalBody');
    if (bd) bd.innerHTML = '';
    if (ov) ov.classList.remove('open');
    document.body.style.overflow = '';
  };

  window.openEmbedPreview = function (title, embedUrl, downloadUrl, openRawUrl, dlLabel) {
    let acts = '';
    if (downloadUrl) {
      acts += '<button type="button" class="s-btn gold-outline" style="flex:0 0 auto;" onclick="downloadResource(\'' + esc(downloadUrl) + '\')">⬇️ ' + esc(dlLabel || 'Tải về máy') + '</button>';
    }
    if (openRawUrl) {
      acts += '<a href="' + esc(openRawUrl) + '" target="_blank" rel="noopener noreferrer" class="s-btn cyan" style="flex:0 0 auto;">↗ Mở cửa sổ lớn</a>';
    }
    const iframe = '<iframe src="' + esc(embedUrl) + '" title="' + esc(title) + '" allow="autoplay; fullscreen" allowfullscreen></iframe>';
    showModal(title, acts, iframe, true);
  };

  window.openYouTubeModal = function (title, ytUrlOrId) {
    const vid = parseYouTubeId(ytUrlOrId);
    const fullUrl = /^https?:\/\//i.test(ytUrlOrId) ? ytUrlOrId : ('https://www.youtube.com/watch?v=' + vid);
    const acts = '<a href="' + esc(fullUrl) + '" target="_blank" rel="noopener noreferrer" class="s-btn red" style="flex:0 0 auto;">↗ Mở trên YouTube</a>';
    const body =
      '<div class="video-frame-16x9">' +
      '<iframe src="https://www.youtube.com/embed/' + esc(vid) + '?autoplay=1&rel=0" title="' + esc(title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>' +
      '</div>';
    showModal('🎬 ' + title, acts, body, false);
  };

  /* Lightbox phóng to ảnh Hành trình kèm chú thích riêng */
  function renderLightboxSlide() {
    if (!lightboxPhotos.length) return;
    const cur = lightboxPhotos[lightboxIndex];
    const navBtns = lightboxPhotos.length > 1
      ? '<button type="button" class="s-btn ghost" style="flex:0 0 auto;" onclick="stepLightbox(-1)">‹ Ảnh trước</button>' +
        '<span style="font-size:0.82rem;font-weight:800;color:var(--cyan);">' + (lightboxIndex + 1) + ' / ' + lightboxPhotos.length + '</span>' +
        '<button type="button" class="s-btn ghost" style="flex:0 0 auto;" onclick="stepLightbox(1)">Ảnh tiếp ›</button>'
      : '';

    const body =
      '<div style="text-align:center;">' +
      '<img src="' + esc(cur.src) + '" alt="' + esc(cur.caption) + '" style="max-height:70vh;margin:0 auto;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,0.45);" />' +
      '<p style="margin:0.95rem auto 0;max-width:760px;font-size:0.96rem;font-weight:600;font-style:italic;color:var(--txt-main);">“' + esc(cur.caption) + '”</p>' +
      '</div>';
    showModal('📸 ' + (cur.articleTitle || 'Khoảnh khắc hành trình'), navBtns, body, false);
  }

  window.openJourneyLightbox = function (entryId, photoIdx) {
    const entry = journeyEntries.find(function (e) { return e.id === entryId; });
    if (!entry || !Array.isArray(entry.photos) || !entry.photos.length) return;
    lightboxPhotos = entry.photos.map(function (p) {
      return { src: p.src, caption: p.caption || '', articleTitle: entry.title };
    });
    lightboxIndex = Math.max(0, Math.min(photoIdx || 0, lightboxPhotos.length - 1));
    renderLightboxSlide();
  };

  window.stepLightbox = function (delta) {
    if (!lightboxPhotos.length) return;
    lightboxIndex = (lightboxIndex + delta + lightboxPhotos.length) % lightboxPhotos.length;
    renderLightboxSlide();
  };

  /* ------------------------------------------------------------------------
     5. KHU VỰC 2: RENDER GÓC SÁNG TẠO — NHẠC & VIDEO AI
        (TUYỆT ĐỐI KHÔNG CHỮ "BÀI GIẢNG", CHỈ 2 NÚT XEM TRỰC TIẾP & MỞ YOUTUBE)
     ------------------------------------------------------------------------ */
  function buildCreativeCardHtml(item) {
    const vid = parseYouTubeId(item.video_id || item.youtube_url);
    const thumb = item.thumbnail || (vid ? 'https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg' : '');
    const ytLink = item.youtube_url || ('https://www.youtube.com/watch?v=' + vid);

    return (
      '<article class="creative-card">' +
      '<div class="yt-thumb-box" onclick="openYouTubeModal(\'' + esc(item.title) + '\', \'' + esc(ytLink) + '\')">' +
      '<img src="' + esc(thumb) + '" alt="' + esc(item.title) + '" loading="lazy" />' +
      '<div class="play-badge"><span>▶</span></div>' +
      '</div>' +
      '<div class="card-pad">' +
      '<span class="genre-tag">🎶 ' + esc(item.genre || 'Sáng tác Nhạc & Video AI') + '</span>' +
      '<h3 class="card-h3">' + esc(item.title) + '</h3>' +
      '<p class="card-p">' + esc(item.description) + '</p>' +
      '<div class="action-row">' +
      '<button type="button" class="s-btn red" onclick="openYouTubeModal(\'' + esc(item.title) + '\', \'' + esc(ytLink) + '\')">▶️ Xem trực tiếp</button>' +
      '<a href="' + esc(ytLink) + '" target="_blank" rel="noopener noreferrer" class="s-btn ghost">↗ Mở trên YouTube</a>' +
      '</div>' +
      '</div>' +
      '</article>'
    );
  }

  function renderHomeCreative() {
    const grid = document.getElementById('homeCreativeGrid');
    if (!grid) return;
    grid.innerHTML = creationsList.slice(0, 3).map(buildCreativeCardHtml).join('');
  }

  function renderFullCreative() {
    const grid = document.getElementById('fullCreativeGrid');
    const inp = document.getElementById('creativeSearchInput');
    if (!grid) return;
    const q = normVN(inp ? inp.value : '');
    const list = creationsList.filter(function (c) {
      if (!q) return true;
      return normVN(c.title + ' ' + c.genre + ' ' + c.description).includes(q);
    });
    grid.innerHTML = list.length
      ? list.map(buildCreativeCardHtml).join('')
      : '<div style="grid-column:1/-1;text-align:center;padding:2rem;">Chưa có sáng tác khớp từ khóa tìm kiếm.</div>';
  }

  /* ------------------------------------------------------------------------
     6. KHU VỰC 3: KHO BÀI GIẢNG & TRI THỨC
        - Trang chủ: chỉ hiện các Thẻ Nhóm Chủ Đề
        - Bên trong: hiện bài theo nhóm + nút thông minh (có gì hiện nấy + tách Google Drive)
     ------------------------------------------------------------------------ */
  function renderHomeKnowledgeGroups() {
    const grid = document.getElementById('homeGroupsGrid');
    if (!grid) return;

    grid.innerHTML = knowledgeGroups
      .map(function (grp) {
        const cnt = knowledgeLessons.filter(function (l) { return l.group_id === grp.id; }).length;
        return (
          '<article class="group-card" onclick="navigateView(\'knowledge\', \'' + esc(grp.id) + '\')">' +
          '<div class="group-icon-row">' +
          '<div class="group-icon-bubble">' + esc(grp.icon || '📚') + '</div>' +
          '<span class="group-count-pill">' + cnt + ' chủ đề</span>' +
          '</div>' +
          '<span class="group-tagline">' + esc(grp.tagline || 'Chuyên mục tri thức mở') + '</span>' +
          '<h3 class="card-h3" style="font-size:1.2rem;">' + esc(grp.name) + '</h3>' +
          '<p class="card-p">' + esc(grp.description || '') + '</p>' +
          '<div style="padding-top:0.4rem;">' +
          '<span class="s-btn cyan-outline" style="width:100%;">Khám phá nhóm chủ đề →</span>' +
          '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  function buildSmartDocumentButtons(item) {
    const btns = [];

    // 1. File HTML tương tác
    if (item.html_url) {
      const hName = item.html_url.split('/').pop() || 'tuong-tac.html';
      btns.push(
        '<button type="button" class="s-btn cyan" onclick="openEmbedPreview(\'🌐 ' +
          esc(item.title) +
          '\', \'' +
          esc(item.html_url) +
          '\', \'' +
          esc(item.html_url) +
          '\', \'' +
          esc(item.html_url) +
          '\', \'Tải file HTML\')">🌐 Xem trực tiếp</button>'
      );
      btns.push(
        '<button type="button" class="s-btn cyan-outline" onclick="downloadResource(\'' +
          esc(item.html_url) +
          '\', \'' +
          esc(hName) +
          '\')">⬇️ Tải file HTML</button>'
      );
    }

    // 2. PowerPoint (.pptx — tự tách 1 link Google Drive thành 2 nút Xem trước & Tải về)
    if (item.pptx_url) {
      const gdPpt = parseGoogleDrive(item.pptx_url, 'pptx');
      if (gdPpt) {
        btns.push(
          '<button type="button" class="s-btn gold-outline" onclick="openEmbedPreview(\'📊 ' +
            esc(item.title) +
            '\', \'' +
            esc(gdPpt.previewUrl) +
            '\', \'' +
            esc(gdPpt.downloadUrl) +
            '\', \'' +
            esc(item.pptx_url) +
            '\', \'Tải PowerPoint\')">👁️ Xem trước PowerPoint</button>'
        );
        btns.push(
          '<button type="button" class="s-btn gold-outline" onclick="downloadResource(\'' +
            esc(gdPpt.downloadUrl) +
            '\')">⬇️ Tải PowerPoint</button>'
        );
      } else {
        const officePreview = window.location.protocol.startsWith('http') && !window.location.hostname.includes('127.0.0.1')
          ? ('https://view.officeapps.live.com/op/embed.aspx?src=' + encodeURIComponent(new URL(item.pptx_url, window.location.href).href))
          : item.pptx_url;
        btns.push(
          '<button type="button" class="s-btn gold-outline" onclick="openEmbedPreview(\'📊 ' +
            esc(item.title) +
            '\', \'' +
            esc(officePreview) +
            '\', \'' +
            esc(item.pptx_url) +
            '\', \'' +
            esc(item.pptx_url) +
            '\', \'Tải PowerPoint\')">👁️ Xem trước PowerPoint</button>'
        );
        btns.push(
          '<button type="button" class="s-btn gold-outline" onclick="downloadResource(\'' +
            esc(item.pptx_url) +
            '\')">⬇️ Tải PowerPoint</button>'
        );
      }
    }

    // 3. Video (Google Drive -> 2 nút Xem Video & Tải Video; YouTube -> 1 nút Xem Video)
    if (item.video_url) {
      const gdVid = parseGoogleDrive(item.video_url, 'video');
      const ytVid = parseYouTubeId(item.video_url);
      if (gdVid) {
        btns.push(
          '<button type="button" class="s-btn red" onclick="openEmbedPreview(\'🎬 ' +
            esc(item.title) +
            '\', \'' +
            esc(gdVid.previewUrl) +
            '\', \'' +
            esc(gdVid.downloadUrl) +
            '\', \'' +
            esc(item.video_url) +
            '\', \'Tải Video\')">▶️ Xem Video</button>'
        );
        btns.push(
          '<button type="button" class="s-btn rose-outline" onclick="downloadResource(\'' +
            esc(gdVid.downloadUrl) +
            '\')">⬇️ Tải Video</button>'
        );
      } else if (ytVid) {
        btns.push(
          '<button type="button" class="s-btn red" onclick="openYouTubeModal(\'' +
            esc(item.title) +
            '\', \'' +
            esc(item.video_url) +
            '\')">▶️ Xem Video</button>'
        );
      } else {
        btns.push(
          '<button type="button" class="s-btn red" onclick="openEmbedPreview(\'🎬 ' +
            esc(item.title) +
            '\', \'' +
            esc(item.video_url) +
            '\', \'' +
            esc(item.video_url) +
            '\', \'' +
            esc(item.video_url) +
            '\', \'Tải Video\')">▶️ Xem Video</button>'
        );
      }
    }

    // 4. PDF / Bản trình bày NotebookLM (2 nút Xem trước PDF & Tải PDF)
    if (item.pdf_url) {
      const gdPdf = parseGoogleDrive(item.pdf_url, 'pdf');
      const prevPdf = gdPdf ? gdPdf.previewUrl : item.pdf_url;
      const dlPdf = gdPdf ? gdPdf.downloadUrl : item.pdf_url;
      btns.push(
        '<button type="button" class="s-btn emerald-outline" onclick="openEmbedPreview(\'📄 ' +
          esc(item.title) +
          '\', \'' +
          esc(prevPdf) +
          '\', \'' +
          esc(dlPdf) +
          '\', \'' +
          esc(item.pdf_url) +
          '\', \'Tải PDF\')">👁️ Xem trước PDF</button>'
      );
      btns.push(
        '<button type="button" class="s-btn emerald-outline" onclick="downloadResource(\'' +
          esc(dlPdf) +
          '\')">⬇️ Tải PDF</button>'
      );
    }

    return btns.join('');
  }

  function renderKnowledgeView() {
    const grpBar = document.getElementById('knowledgeGroupChips');
    const grid = document.getElementById('knowledgeItemsGrid');
    const heading = document.getElementById('activeGroupHeading');
    const descEl = document.getElementById('activeGroupDesc');
    const cntLbl = document.getElementById('knowledgeCountLabel');
    const qInp = document.getElementById('knowledgeSearchInput');
    if (!grid) return;

    if (grpBar) {
      let chipsHtml =
        '<button type="button" class="chip ' +
        (selectedKnowledgeGroup === 'ALL' ? 'active' : '') +
        '" onclick="selectKnowledgeGroup(\'ALL\')">✨ Tất cả nhóm (' +
        knowledgeLessons.length +
        ')</button>';
      knowledgeGroups.forEach(function (g) {
        const c = knowledgeLessons.filter(function (x) { return x.group_id === g.id; }).length;
        chipsHtml +=
          '<button type="button" class="chip ' +
          (selectedKnowledgeGroup === g.id ? 'active' : '') +
          '" onclick="selectKnowledgeGroup(\'' +
          esc(g.id) +
          '\')">' +
          esc(g.icon || '📚') +
          ' ' +
          esc(g.name) +
          ' (' +
          c +
          ')</button>';
      });
      grpBar.innerHTML = chipsHtml;
    }

    const activeGrpObj = knowledgeGroups.find(function (g) { return g.id === selectedKnowledgeGroup; });
    if (heading) heading.textContent = activeGrpObj ? (activeGrpObj.icon + ' ' + activeGrpObj.name) : 'Kho Bài Giảng & Tri Thức';
    if (descEl) {
      descEl.textContent = activeGrpObj
        ? activeGrpObj.description
        : 'Khám phá trọn bộ tài liệu, trang tương tác HTML, slide PowerPoint, video và bản trình bày đúc kết.';
    }

    const q = normVN(qInp ? qInp.value : '');
    const filtered = knowledgeLessons.filter(function (it) {
      if (selectedKnowledgeGroup !== 'ALL' && it.group_id !== selectedKnowledgeGroup) return false;
      if (selectedKnowledgeFormat === 'html' && !it.html_url) return false;
      if (selectedKnowledgeFormat === 'pptx' && !it.pptx_url) return false;
      if (selectedKnowledgeFormat === 'video' && !it.video_url) return false;
      if (selectedKnowledgeFormat === 'pdf' && !it.pdf_url) return false;
      if (!q) return true;
      const kws = Array.isArray(it.keywords) ? it.keywords.join(' ') : '';
      return normVN(it.title + ' ' + it.group_name + ' ' + it.description + ' ' + kws).includes(q);
    });

    if (cntLbl) cntLbl.textContent = 'Đang hiển thị ' + filtered.length + ' chủ đề';

    if (!filtered.length) {
      grid.innerHTML =
        '<div style="grid-column:1/-1;text-align:center;padding:2.2rem;background:var(--bg-card);border-radius:18px;border:1px dashed var(--bd-glow);">' +
        'Chưa có nội dung khớp bộ lọc hiện tại.</div>';
      return;
    }

    grid.innerHTML = filtered
      .map(function (it) {
        const showListen = canPlayVietnamese(it.audio_url);
        const listenHtml = showListen
          ? '<div>' +
            '<button type="button" class="s-btn ghost" style="width:auto;padding:0.38rem 0.78rem;font-size:0.78rem;" onclick="speakLessonItem(\'' + esc(it.id) + '\', this)">🔊 Nghe tóm tắt tiếng Việt</button>' +
            '</div>'
          : '';
        return (
          '<article class="lesson-item-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">' +
          '<span class="article-group-pill">' + esc(it.group_name) + '</span>' +
          '<span style="font-size:0.78rem;font-weight:700;color:var(--txt-muted);">📅 ' + esc(fmtDateVN(it.updated_at)) + '</span>' +
          '</div>' +
          '<h3 class="card-h3" style="font-size:1.12rem;">' + esc(it.title) + '</h3>' +
          '<p class="card-p">' + esc(it.description) + '</p>' +
          listenHtml +
          '<div class="action-row">' +
          buildSmartDocumentButtons(it) +
          '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  window.selectKnowledgeGroup = function (gid) {
    selectedKnowledgeGroup = gid;
    renderKnowledgeView();
  };

  window.speakLessonItem = function (id, btnEl) {
    const it = knowledgeLessons.find(function (x) { return x.id === id; });
    if (!it) return;
    window.playVietnameseAudio(
      'lesson_' + id,
      it.audio_url || '',
      it.title,
      it.summary_tts || (it.title + '. ' + (it.description || '')),
      btnEl
    );
  };

  /* ------------------------------------------------------------------------
     7. KHU VỰC 4: HÀNH TRÌNH TRẢI NGHIỆM & HỌC AI
        - Tự động sắp xếp theo Ngày diễn ra (event_date)
        - Trang chủ: 3 khoảnh khắc mới nhất
        - Trang sâu: Tạp chí bài báo + chú thích riêng dưới từng ảnh + Lightbox
     ------------------------------------------------------------------------ */
  function getSortedJourneys(descOrder) {
    return journeyEntries.slice().sort(function (a, b) {
      const da = String(a.event_date || '');
      const db = String(b.event_date || '');
      return descOrder ? db.localeCompare(da) : da.localeCompare(db);
    });
  }

  function renderHomeJourneyPreview() {
    const grid = document.getElementById('homeJourneyGrid');
    if (!grid) return;
    const top3 = getSortedJourneys(true).slice(0, 3);
    grid.innerHTML = top3
      .map(function (entry) {
        const photos = Array.isArray(entry.photos) ? entry.photos : [];
        const cover = photos[0] ? photos[0].src : 'anh/avatar_portrait.jpg';
        const excerpt = String(entry.content || '').slice(0, 145) + (String(entry.content || '').length > 145 ? '...' : '');
        return (
          '<article class="journey-preview-card" onclick="openJourneyArticle(\'' + esc(entry.id) + '\')">' +
          '<div class="journey-preview-img">' +
          '<img src="' + esc(cover) + '" alt="' + esc(entry.title) + '" loading="lazy" />' +
          '<span class="photo-count-badge">📸 ' + photos.length + ' ảnh kỷ niệm</span>' +
          '</div>' +
          '<div class="card-pad">' +
          '<span class="genre-tag">📅 ' + esc(fmtDateVN(entry.event_date)) + ' • 📍 ' + esc(entry.location) + '</span>' +
          '<h3 class="card-h3">' + esc(entry.title) + '</h3>' +
          '<p class="card-p">' + esc(excerpt) + '</p>' +
          '<span style="font-size:0.82rem;font-weight:800;color:var(--cyan);">Đọc bài cảm nhận & xem chùm ảnh →</span>' +
          '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  window.openJourneyArticle = function (entryId) {
    selectedJourneyGroup = 'ALL';
    document.querySelectorAll('#journeyGroupChips .chip').forEach(function (c) {
      c.classList.toggle('active', c.getAttribute('data-jgrp') === 'ALL');
    });
    window.navigateView('journey');
    setTimeout(function () {
      const el = document.getElementById('jart-' + entryId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  window.toggleJourneySortOrder = function () {
    journeySortDesc = !journeySortDesc;
    const btn = document.getElementById('journeySortToggleBtn');
    if (btn) {
      btn.textContent = journeySortDesc
        ? '📅 Xếp theo ngày diễn ra: Mới nhất trước'
        : '📅 Xếp theo ngày diễn ra: Theo trình tự thời gian';
    }
    renderJourneyMagazine();
  };

  function renderJourneyMagazine() {
    const stack = document.getElementById('journeyMagazineList');
    if (!stack) return;

    const sorted = getSortedJourneys(journeySortDesc).filter(function (e) {
      if (selectedJourneyGroup === 'ALL') return true;
      return e.group === selectedJourneyGroup;
    });

    if (!sorted.length) {
      stack.innerHTML = '<div style="text-align:center;padding:2rem;">Chưa có bài nhật ký trong nhóm chặng đường này.</div>';
      return;
    }

    stack.innerHTML = sorted
      .map(function (entry) {
        const photos = Array.isArray(entry.photos) ? entry.photos : [];
        const photosHtml = photos
          .map(function (ph, idx) {
            return (
              '<figure class="article-figure">' +
              '<div class="article-figure-img" onclick="openJourneyLightbox(\'' + esc(entry.id) + '\', ' + idx + ')" title="Bấm để phóng to ảnh sắc nét">' +
              '<img src="' + esc(ph.src) + '" alt="' + esc(ph.caption) + '" loading="lazy" />' +
              '</div>' +
              '<figcaption class="article-figcaption">' + esc(ph.caption || '') + '</figcaption>' +
              '</figure>'
            );
          })
          .join('');

        const showJourneyListen = canPlayVietnamese(entry.audio_url);
        const journeyListenHtml = showJourneyListen
          ? '<div style="margin-bottom:1.15rem;">' +
            '<button type="button" class="s-btn ghost" style="width:auto;padding:0.42rem 0.88rem;font-size:0.8rem;" onclick="speakJourneyById(\'' + esc(entry.id) + '\', this)">🔊 Nghe đọc bài nhật ký cảm nhận</button>' +
            '</div>'
          : '';

        return (
          '<article class="magazine-article" id="jart-' + esc(entry.id) + '">' +
          '<div class="article-meta-bar">' +
          '<span class="article-group-pill">' + esc(entry.group) + '</span>' +
          '<span class="article-date-loc">📅 Ngày diễn ra: ' + esc(fmtDateVN(entry.event_date)) + ' &nbsp;•&nbsp; 📍 ' + esc(entry.location) + '</span>' +
          '</div>' +
          '<h2 class="article-title">' + esc(entry.title) + '</h2>' +
          '<p class="article-body">' + esc(entry.content) + '</p>' +
          journeyListenHtml +
          '<div class="article-photos-grid">' +
          photosHtml +
          '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  window.speakJourneyById = function (id, btnEl) {
    const e = journeyEntries.find(function (x) { return x.id === id; });
    if (!e) return;
    window.playVietnameseAudio(
      'journey_' + id,
      e.audio_url || '',
      e.title,
      e.title + '. Ngày ' + fmtDateVN(e.event_date) + ' tại ' + e.location + '. ' + e.content,
      btnEl
    );
  };

  /* ------------------------------------------------------------------------
     8. KHỞI TẠO SỰ KIỆN & NẠP DỮ LIỆU TỪ DATA/*.JSON
     ------------------------------------------------------------------------ */
  function bindListeners() {
    const cInp = document.getElementById('creativeSearchInput');
    if (cInp) cInp.addEventListener('input', renderFullCreative);

    const kInp = document.getElementById('knowledgeSearchInput');
    if (kInp) kInp.addEventListener('input', renderKnowledgeView);

    document.querySelectorAll('#knowledgeFormatChips .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('#knowledgeFormatChips .chip').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        selectedKnowledgeFormat = b.getAttribute('data-fmt') || 'ALL';
        renderKnowledgeView();
      });
    });

    document.querySelectorAll('#journeyGroupChips .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('#journeyGroupChips .chip').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        selectedJourneyGroup = b.getAttribute('data-jgrp') || 'ALL';
        renderJourneyMagazine();
      });
    });

    const ov = document.getElementById('appModal');
    if (ov) {
      ov.addEventListener('click', function (e) {
        if (e.target === ov) window.closeAppModal();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') window.closeAppModal();
      else if (lightboxPhotos.length > 1 && document.getElementById('appModal').classList.contains('open')) {
        if (e.key === 'ArrowRight') window.stepLightbox(1);
        else if (e.key === 'ArrowLeft') window.stepLightbox(-1);
      }
    });

    window.addEventListener('hashchange', syncRouteFromHash);
  }

  function loadJsonOrFallback(path, fallbackObj, cb) {
    fetch(path + '?v=' + Date.now())
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(cb)
      .catch(function () { if (fallbackObj) cb(fallbackObj); });
  }

  function init() {
    try {
      setTheme(localStorage.getItem('mh_theme') || 'dark');
      window.setFontScale(Number(localStorage.getItem('mh_scale') || 1), true);
    } catch (e) {
      setTheme('dark');
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = function () {
        window.speechSynthesis.getVoices();
        renderKnowledgeView();
        renderJourneyMagazine();
      };
    }

    bindListeners();

    loadJsonOrFallback('data/media_meta.json', window.__MAI_HUONG_MEDIA__, function (m) {
      if (!m) return;
      const bust = m.updated_at ? ('?v=' + encodeURIComponent(m.updated_at)) : '';
      const navAv = document.getElementById('navAvatarImg');
      const heroAv = document.getElementById('heroAvatarImg');
      if (navAv && m.avatar_url) navAv.src = m.avatar_url + bust;
      if (heroAv && m.avatar_portrait_url) heroAv.src = m.avatar_portrait_url + bust;
    });

    loadJsonOrFallback('data/creations.json', window.__MAI_HUONG_CREATIONS__, function (d) {
      creationsList = (d && Array.isArray(d.items)) ? d.items : [];
      renderHomeCreative();
      renderFullCreative();
    });

    loadJsonOrFallback('data/lessons.json', window.__MAI_HUONG_LESSONS__, function (d) {
      knowledgeGroups = (d && Array.isArray(d.groups)) ? d.groups : [];
      knowledgeLessons = (d && Array.isArray(d.lessons)) ? d.lessons : [];
      renderHomeKnowledgeGroups();
      renderKnowledgeView();
      syncRouteFromHash();
    });

    loadJsonOrFallback('data/journey.json', window.__MAI_HUONG_JOURNEY__, function (d) {
      journeyGroups = (d && Array.isArray(d.groups)) ? d.groups : [];
      journeyEntries = (d && Array.isArray(d.entries)) ? d.entries : [];
      renderHomeJourneyPreview();
      renderJourneyMagazine();
    });
  }

  init();
})();
