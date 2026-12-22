/* ==========================================================================
   LÕI TƯƠNG TÁC KHO BÀI GIẢNG & THƯƠNG HIỆU CÁ NHÂN "MAI HƯỜNG"
   - 100% Vanilla JavaScript siêu nhẹ, tối ưu RAM cho mọi thiết bị
   - Hỗ trợ: Chỉnh cỡ chữ A-/A+/A++, Light/Dark Tech Mode, Giọng đọc Việt TTS,
     Tìm kiếm tức thì không dấu, Lọc 4 Chủ đề & Loại tài liệu, Xem & Tải 1 chạm
   ========================================================================== */

(function () {
  'use strict';

  const TOPICS = [
    'Kế toán – Tài chính',
    'Học & Ứng dụng AI',
    'Kỹ năng sống & Hoạt động trải nghiệm',
    'Nhạc & Video truyền cảm hứng',
  ];

  let allLessons = [];
  let galleryData = null;
  let activeTopic = 'ALL';
  let activeFormat = 'ALL';
  let activeSpeechId = null;
  let activeSpeechBtn = null;

  /* ------------------------------------------------------------------------
     1. TIỆN ÍCH CHUỖI TIẾNG VIỆT & THÔNG BÁO TOAST
     ------------------------------------------------------------------------ */
  function escapeHtml(val) {
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stripVietnamese(str) {
    return String(str || '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  let toastTimer = null;
  function showToast(message) {
    const el = document.getElementById('toastMsg');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2800);
  }
  window.showToast = showToast;

  /* ------------------------------------------------------------------------
     2. KHUNG CHÂN DUNG CÔNG NGHỆ AI DỰ PHÒNG (KHI THƯ MỤC ANH/ TRỐNG)
     ------------------------------------------------------------------------ */
  function buildTechPortraitSvg(isMini) {
    if (isMini) {
      return (
        '<svg class="fallback-mini-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-label="Mai Hường">' +
        '<defs><linearGradient id="mhg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#10b981"/></linearGradient></defs>' +
        '<rect width="100" height="100" rx="50" fill="#0c1428"/>' +
        '<circle cx="50" cy="50" r="44" fill="none" stroke="url(#mhg1)" stroke-width="4"/>' +
        '<text x="50" y="62" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-weight="900" font-size="34" fill="#fbbf24">MH</text>' +
        '</svg>'
      );
    }
    return (
      '<div class="portrait-fallback-frame">' +
      '<svg width="116" height="116" viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<circle cx="70" cy="70" r="62" stroke="#22d3ee" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 6"/>' +
      '<circle cx="70" cy="52" r="24" stroke="#fbbf24" stroke-width="3.5" fill="rgba(34,211,238,0.12)"/>' +
      '<path d="M28 116C34 93 50 84 70 84C90 84 106 93 112 116" stroke="#34d399" stroke-width="3.5" stroke-linecap="round"/>' +
      '<text x="70" y="59" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-weight="900" font-size="18" fill="#fde047">MH</text>' +
      '</svg>' +
      '<div style="font-weight:900;font-size:0.92rem;color:#22d3ee;margin-top:4px;">MAI HƯỜNG • AI EDU</div>' +
      '<div style="font-size:0.72rem;color:#cbd5e1;margin-top:2px;">Khung chân dung công nghệ</div>' +
      '</div>'
    );
  }

  window.activateAvatarFallback = function () {
    const navWrap = document.getElementById('navAvatarWrap');
    const heroBox = document.getElementById('heroPortraitBox');
    if (navWrap && !navWrap.dataset.fallbackApplied) {
      navWrap.dataset.fallbackApplied = '1';
      navWrap.innerHTML = buildTechPortraitSvg(true);
    }
    if (heroBox && !heroBox.dataset.fallbackApplied) {
      heroBox.dataset.fallbackApplied = '1';
      heroBox.innerHTML = buildTechPortraitSvg(false);
    }
  };

  /* ------------------------------------------------------------------------
     3. CHẾ ĐỘ SÁNG / TỐI CÔNG NGHỆ & THANH CỠ CHỮ A- / A+ / A++
     ------------------------------------------------------------------------ */
  function applyTheme(theme) {
    const chosen = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', chosen);
    try {
      localStorage.setItem('maihuong_tech_theme', chosen);
    } catch (e) {}
    const iconEl = document.getElementById('themeIcon');
    const lblEl = document.getElementById('themeLabel');
    if (iconEl && lblEl) {
      if (chosen === 'dark') {
        iconEl.textContent = '☀️';
        lblEl.textContent = 'Chế độ Sáng';
      } else {
        iconEl.textContent = '🌙';
        lblEl.textContent = 'Chế độ Tối';
      }
    }
  }

  window.toggleTechTheme = function () {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = cur === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(next === 'light' ? '☀️ Đã chuyển sang Chế độ Sáng Công Nghệ' : '🌙 Đã chuyển sang Chế độ Tối Công Nghệ');
  };

  window.setFontScale = function (scale, silent) {
    const num = Math.min(1.3, Math.max(0.88, Number(scale) || 1));
    document.documentElement.style.setProperty('--font-scale', String(num));
    try {
      localStorage.setItem('maihuong_font_scale', String(num));
    } catch (e) {}
    document.querySelectorAll('.font-toolbar .font-btn').forEach(function (btn) {
      const bScale = Number(btn.getAttribute('data-scale') || 1);
      btn.classList.toggle('active', Math.abs(bScale - num) < 0.02);
    });
    if (!silent) {
      const pct = Math.round(num * 100);
      showToast('🔤 Cỡ chữ hiển thị: ' + pct + '%');
    }
  };

  /* ------------------------------------------------------------------------
     4. ĐỌC TÓM TẮT BÀI GIẢNG GIỌNG TIẾNG VIỆT (WEB SPEECH API)
     ------------------------------------------------------------------------ */
  function pickVietnameseVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const viList = voices.filter(function (v) {
      return (v.lang || '').toLowerCase().startsWith('vi');
    });
    if (!viList.length) return null;
    const femalePreferred = viList.find(function (v) {
      const n = (v.name || '').toLowerCase();
      return n.includes('hoaimy') || n.includes('linh') || n.includes('female') || n.includes('google');
    });
    return femalePreferred || viList[0];
  }

  function resetSpeechButtonState() {
    if (activeSpeechBtn) {
      activeSpeechBtn.classList.remove('speaking');
      const orig = activeSpeechBtn.getAttribute('data-orig-label');
      if (orig) activeSpeechBtn.innerHTML = orig;
    }
    activeSpeechBtn = null;
    activeSpeechId = null;
    const bar = document.getElementById('ttsBar');
    if (bar) bar.classList.remove('visible');
  }

  window.stopSpeech = function () {
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) {}
    resetSpeechButtonState();
  };

  window.speakSummary = function (id, text, btnEl, titleLabel) {
    if (!('speechSynthesis' in window)) {
      showToast('⚠️ Trình duyệt hiện tại chưa hỗ trợ tính năng đọc giọng nói.');
      return;
    }
    if (activeSpeechId === id) {
      window.stopSpeech();
      return;
    }
    window.stopSpeech();

    const cleanText = String(text || '').trim();
    if (!cleanText) return;

    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = 'vi-VN';
    const speedSel = document.getElementById('voiceSpeedSelect');
    utter.rate = speedSel ? Number(speedSel.value) || 1 : 1;
    utter.pitch = 1.05;
    const viVoice = pickVietnameseVoice();
    if (viVoice) utter.voice = viVoice;

    activeSpeechId = id;
    if (btnEl) {
      if (!btnEl.getAttribute('data-orig-label')) {
        btnEl.setAttribute('data-orig-label', btnEl.innerHTML);
      }
      btnEl.classList.add('speaking');
      btnEl.innerHTML = '⏹ Dừng đọc';
      activeSpeechBtn = btnEl;
    }

    const bar = document.getElementById('ttsBar');
    const titleEl = document.getElementById('ttsTitle');
    const textEl = document.getElementById('ttsText');
    if (titleEl) titleEl.textContent = titleLabel ? ('🔊 Đang đọc: ' + titleLabel) : '🔊 Đang đọc tóm tắt giọng Việt';
    if (textEl) textEl.textContent = cleanText;
    if (bar) bar.classList.add('visible');

    utter.onend = function () {
      resetSpeechButtonState();
    };
    utter.onerror = function () {
      resetSpeechButtonState();
    };

    window.speechSynthesis.speak(utter);
  };

  /* ------------------------------------------------------------------------
     5. XỬ LÝ YOUTUBE ID & TẢI TRỰC TIẾP TÀI LIỆU 1 CHẠM VỀ MÁY
     ------------------------------------------------------------------------ */
  function extractYouTubeId(urlOrId) {
    const raw = String(urlOrId || '').trim();
    if (!raw) return '';
    if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
    const patterns = [
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    ];
    for (let i = 0; i < patterns.length; i++) {
      const m = raw.match(patterns[i]);
      if (m && m[1]) return m[1];
    }
    return '';
  }

  function isExternalUrl(url) {
    return /^https?:\/\//i.test(String(url || '').trim());
  }

  window.triggerDirectDownload = function (fileUrl, suggestedName) {
    const target = String(fileUrl || '').trim();
    if (!target) return;

    // Nếu là link ngoài (ví dụ Google Drive) -> mở tab tải an toàn
    if (isExternalUrl(target)) {
      window.open(target, '_blank', 'noopener,noreferrer');
      showToast('↗ Đang mở đường dẫn tải tài liệu...');
      return;
    }

    const fileName = suggestedName || target.split('/').pop() || 'tai-lieu-mai-huong';

    // Nếu chạy trên HTTP/HTTPS (GitHub Pages hoặc Local Server) -> fetch Blob để ép trình duyệt tải thẳng về máy
    if (window.location.protocol.startsWith('http')) {
      fetch(target)
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.blob();
        })
        .then(function (blob) {
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () {
            URL.revokeObjectURL(blobUrl);
          }, 2000);
          showToast('📥 Đã bắt đầu tải về máy: ' + fileName);
        })
        .catch(function () {
          const a = document.createElement('a');
          a.href = target;
          a.download = fileName;
          a.target = '_blank';
          document.body.appendChild(a);
          a.click();
          a.remove();
        });
    } else {
      const a = document.createElement('a');
      a.href = target;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('📥 Đang mở tệp tải xuống: ' + fileName);
    }
  };

  /* ------------------------------------------------------------------------
     6. RENDER KHO BÀI GIẢNG ĐA ĐỊNH DẠNG (CHỈ HIỆN NÚT BÀI CÓ DỮ LIỆU)
     ------------------------------------------------------------------------ */
  function getCategoryStyle(topic) {
    if (topic === 'Kế toán – Tài chính') {
      return { cls: 'cat-ketoan', icon: '📊', sub: 'Chuẩn mực Kế toán • Quản trị Tài chính Số' };
    }
    if (topic === 'Học & Ứng dụng AI') {
      return { cls: 'cat-ai', icon: '🤖', sub: 'Thực hành Trí tuệ Nhân tạo • Nhân đôi Hiệu suất' };
    }
    if (topic === 'Kỹ năng sống & Hoạt động trải nghiệm') {
      return { cls: 'cat-kynang', icon: '🌱', sub: 'Sống Tỉnh thức • Trải nghiệm & Cân bằng Thân – Tâm – Trí' };
    }
    return { cls: 'cat-nhac', icon: '🎵', sub: 'Âm nhạc Chữa lành • Giai điệu Truyền cảm hứng' };
  }

  function hasFormat(lesson, fmt) {
    if (fmt === 'html') return Boolean(lesson.html_url);
    if (fmt === 'pdf') return Boolean(lesson.pdf_url);
    if (fmt === 'pptx') return Boolean(lesson.pptx_url);
    if (fmt === 'video') return Boolean(lesson.youtube_url || lesson.video_id || lesson.video_url);
    return true;
  }

  function formatDisplayDate(dateStr) {
    const s = String(dateStr || '').trim();
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return m[3] + '/' + m[2] + '/' + m[1];
    return s || 'Mới cập nhật';
  }

  function updateTopicCounts() {
    document.querySelectorAll('#topicFilterBar .filter-chip').forEach(function (btn) {
      const t = btn.getAttribute('data-topic');
      const cnt =
        t === 'ALL'
          ? allLessons.length
          : allLessons.filter(function (item) {
              return item.topic === t;
            }).length;
      let badge = btn.querySelector('.chip-count');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'chip-count';
        btn.appendChild(badge);
      }
      badge.textContent = String(cnt);
    });
  }

  function buildLessonActionButtons(lesson) {
    const parts = [];
    const safeId = escapeHtml(lesson.id);

    if (lesson.html_url) {
      const htmlFile = lesson.html_filename || lesson.html_url.split('/').pop() || (lesson.id + '.html');
      parts.push(
        '<button type="button" class="act-btn act-html-view" onclick="openHtmlViewer(\'' +
          safeId +
          '\')">🌐 Xem HTML tương tác</button>'
      );
      parts.push(
        '<button type="button" class="act-btn act-html-dl" onclick="triggerDirectDownload(\'' +
          escapeHtml(lesson.html_url) +
          '\', \'' +
          escapeHtml(htmlFile) +
          '\')">⬇️ Tải file HTML</button>'
      );
    }

    if (lesson.pdf_url) {
      const pdfFile = lesson.pdf_filename || lesson.pdf_url.split('/').pop() || (lesson.id + '.pdf');
      const pdfLabel = isExternalUrl(lesson.pdf_url) ? '📄 Mở / Tải PDF' : '📄 Tải PDF';
      parts.push(
        '<button type="button" class="act-btn act-pdf-dl" onclick="triggerDirectDownload(\'' +
          escapeHtml(lesson.pdf_url) +
          '\', \'' +
          escapeHtml(pdfFile) +
          '\')">' +
          pdfLabel +
          '</button>'
      );
    }

    if (lesson.pptx_url) {
      const pptFile = lesson.pptx_filename || lesson.pptx_url.split('/').pop() || (lesson.id + '.pptx');
      const pptLabel = isExternalUrl(lesson.pptx_url) ? '📊 Mở / Tải PowerPoint' : '📊 Tải PowerPoint';
      parts.push(
        '<button type="button" class="act-btn act-pptx-dl" onclick="triggerDirectDownload(\'' +
          escapeHtml(lesson.pptx_url) +
          '\', \'' +
          escapeHtml(pptFile) +
          '\')">' +
          pptLabel +
          '</button>'
      );
    }

    const ytId = extractYouTubeId(lesson.video_id || lesson.youtube_url);
    if (ytId || lesson.video_url) {
      parts.push(
        '<button type="button" class="act-btn act-video-view" onclick="openVideoViewer(\'' +
          safeId +
          '\')">▶️ Xem Video / YouTube</button>'
      );
    }

    return parts.join('');
  }

  function renderLessons() {
    const grid = document.getElementById('lessonsGrid');
    const counter = document.getElementById('filterResultCounter');
    const searchEl = document.getElementById('lessonSearchInput');
    const clearBtn = document.getElementById('searchClearBtn');
    if (!grid) return;

    const rawQuery = (searchEl ? searchEl.value : '').trim();
    if (clearBtn) clearBtn.classList.toggle('show', rawQuery.length > 0);
    const qNorm = stripVietnamese(rawQuery);
    const tokens = qNorm ? qNorm.split(' ').filter(Boolean) : [];

    const filtered = allLessons.filter(function (item) {
      if (activeTopic !== 'ALL' && item.topic !== activeTopic) return false;
      if (activeFormat !== 'ALL' && !hasFormat(item, activeFormat)) return false;
      if (!tokens.length) return true;
      const kwStr = Array.isArray(item.keywords) ? item.keywords.join(' ') : String(item.keywords || '');
      const haystack = stripVietnamese([item.title, item.topic, item.description, item.summary_tts, kwStr].join(' '));
      return tokens.every(function (tk) {
        return haystack.includes(tk);
      });
    });

    if (counter) {
      counter.textContent =
        'Đang hiển thị ' + filtered.length + ' / ' + allLessons.length + ' bài giảng & tác phẩm';
    }

    const statEl = document.getElementById('statTotalLessons');
    if (statEl && allLessons.length) {
      statEl.textContent = String(allLessons.length);
    }

    if (!filtered.length) {
      grid.innerHTML =
        '<div class="empty-state">' +
        '<div style="font-size:2rem;margin-bottom:0.5rem;">🔎</div>' +
        '<h3 style="margin:0 0 0.4rem;">Không tìm thấy bài giảng phù hợp</h3>' +
        '<p style="margin:0 0 1rem;color:var(--text-secondary);">Hãy thử từ khóa khác hoặc bấm Đặt lại bộ lọc để xem toàn bộ kho học liệu của cô Mai Hường.</p>' +
        '<button type="button" class="btn btn-primary-tech" onclick="resetAllFilters()">↺ Xem tất cả bài giảng</button>' +
        '</div>';
      return;
    }

    grid.innerHTML = filtered
      .map(function (item) {
        const ytId = extractYouTubeId(item.video_id || item.youtube_url);
        const thumbUrl = item.thumbnail || (ytId ? 'https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg' : '');
        const catMeta = getCategoryStyle(item.topic);

        const badges = [];
        if (item.html_url) badges.push('<span class="fmt-tag">HTML 4D</span>');
        if (item.pdf_url) badges.push('<span class="fmt-tag">PDF</span>');
        if (item.pptx_url) badges.push('<span class="fmt-tag">PPTX</span>');
        if (ytId || item.video_url) badges.push('<span class="fmt-tag">VIDEO</span>');

        const primaryClick = item.html_url
          ? "openHtmlViewer('" + escapeHtml(item.id) + "')"
          : ytId || item.video_url
          ? "openVideoViewer('" + escapeHtml(item.id) + "')"
          : "openLessonDetail('" + escapeHtml(item.id) + "')";

        let mediaHtml = '';
        if (thumbUrl) {
          mediaHtml =
            '<div class="lesson-thumb" onclick="' +
            primaryClick +
            '">' +
            '<img src="' +
            escapeHtml(thumbUrl) +
            '" alt="' +
            escapeHtml(item.title) +
            '" loading="lazy" />' +
            (ytId
              ? '<div class="thumb-play-overlay"><span class="play-circle">▶</span></div>'
              : '') +
            '<div class="format-badges-float">' +
            badges.join('') +
            '</div>' +
            '</div>';
        } else {
          mediaHtml =
            '<div class="lesson-thumb" onclick="' +
            primaryClick +
            '">' +
            '<div class="lesson-art-banner ' +
            catMeta.cls +
            '">' +
            '<div class="banner-icon-big">' +
            escapeHtml(item.icon || catMeta.icon) +
            '</div>' +
            '<div>' +
            '<div style="font-weight:900;font-size:1rem;color:#fde047;margin-bottom:2px;">' +
            escapeHtml(item.topic) +
            '</div>' +
            '<div class="banner-tagline">' +
            escapeHtml(catMeta.sub) +
            '</div>' +
            '</div>' +
            '</div>' +
            '<div class="format-badges-float">' +
            badges.join('') +
            '</div>' +
            '</div>';
        }

        const ttsSummary = item.summary_tts || (item.title + '. Thuộc chủ đề ' + item.topic + '. ' + (item.description || ''));

        return (
          '<article class="lesson-card" data-id="' +
          escapeHtml(item.id) +
          '">' +
          mediaHtml +
          '<div class="lesson-body">' +
          '<div class="lesson-meta-row">' +
          '<span class="topic-badge">' +
          escapeHtml(item.topic) +
          '</span>' +
          '<time class="lesson-date">📅 ' +
          escapeHtml(formatDisplayDate(item.updated_at)) +
          '</time>' +
          '</div>' +
          '<h3 class="lesson-title" onclick="openLessonDetail(\'' +
          escapeHtml(item.id) +
          '\')">' +
          escapeHtml(item.title) +
          '</h3>' +
          '<p class="lesson-desc">' +
          escapeHtml(item.description) +
          '</p>' +
          '<div class="lesson-voice-row">' +
          '<button type="button" class="btn-voice-read" data-tts-id="' +
          escapeHtml(item.id) +
          '" onclick="speakLessonById(\'' +
          escapeHtml(item.id) +
          '\', this)">🔊 Nghe tóm tắt</button>' +
          '<button type="button" class="btn-detail-link" onclick="openLessonDetail(\'' +
          escapeHtml(item.id) +
          '\')">Chi tiết bài giảng →</button>' +
          '</div>' +
          '<div class="lesson-actions">' +
          buildLessonActionButtons(item) +
          '</div>' +
          '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  window.speakLessonById = function (lessonId, btnEl) {
    const found = allLessons.find(function (x) {
      return x.id === lessonId;
    });
    if (!found) return;
    const text =
      found.summary_tts ||
      found.title + '. Chủ đề: ' + found.topic + '. ' + (found.description || '');
    window.speakSummary('lesson_' + found.id, text, btnEl, found.title);
  };

  window.resetAllFilters = function () {
    activeTopic = 'ALL';
    activeFormat = 'ALL';
    const searchEl = document.getElementById('lessonSearchInput');
    if (searchEl) searchEl.value = '';
    document.querySelectorAll('#topicFilterBar .filter-chip').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-topic') === 'ALL');
    });
    document.querySelectorAll('#formatFilterBar .filter-chip').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-format') === 'ALL');
    });
    renderLessons();
  };

  /* ------------------------------------------------------------------------
     7. CỬA SỔ MODAL XEM HTML TƯƠNG TÁC / VIDEO YOUTUBE / CHI TIẾT BÀI GIẢNG
     ------------------------------------------------------------------------ */
  function openModalShell(title, headerActionsHtml, bodyHtml, isFullscreenIframe) {
    const backdrop = document.getElementById('viewerModal');
    const win = document.getElementById('modalWindow');
    const titleEl = document.getElementById('modalTitle');
    const actionsEl = document.getElementById('modalHeaderActions');
    const bodyEl = document.getElementById('modalBody');
    if (!backdrop || !win || !titleEl || !actionsEl || !bodyEl) return;

    titleEl.textContent = title;
    actionsEl.innerHTML =
      (headerActionsHtml || '') +
      '<button type="button" class="modal-close-btn" onclick="closeViewerModal()" aria-label="Đóng cửa sổ">✕</button>';

    win.classList.toggle('fullscreen-html', Boolean(isFullscreenIframe));
    bodyEl.classList.toggle('iframe-mode', Boolean(isFullscreenIframe));
    bodyEl.innerHTML = bodyHtml;
    backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  window.closeViewerModal = function () {
    const backdrop = document.getElementById('viewerModal');
    const bodyEl = document.getElementById('modalBody');
    if (bodyEl) bodyEl.innerHTML = '';
    if (backdrop) backdrop.classList.remove('open');
    document.body.style.overflow = '';
  };

  window.openHtmlViewer = function (lessonId) {
    const item = allLessons.find(function (x) {
      return x.id === lessonId;
    });
    if (!item || !item.html_url) return;
    const htmlFile = item.html_filename || item.html_url.split('/').pop() || (item.id + '.html');
    const actions =
      '<button type="button" class="act-btn act-html-dl" style="flex:0 0 auto;" onclick="triggerDirectDownload(\'' +
      escapeHtml(item.html_url) +
      '\', \'' +
      escapeHtml(htmlFile) +
      '\')">⬇️ Tải file HTML</button>' +
      '<a href="' +
      escapeHtml(item.html_url) +
      '" target="_blank" rel="noopener noreferrer" class="act-btn act-html-view" style="flex:0 0 auto;">↗ Mở toàn màn hình tab mới</a>';

    const body =
      '<iframe src="' +
      escapeHtml(item.html_url) +
      '" title="' +
      escapeHtml(item.title) +
      '" allowfullscreen></iframe>';

    openModalShell('🌐 ' + item.title, actions, body, true);
  };

  window.openVideoViewer = function (lessonId) {
    const item = allLessons.find(function (x) {
      return x.id === lessonId;
    });
    if (!item) return;
    const ytId = extractYouTubeId(item.video_id || item.youtube_url);
    const ytLink = item.youtube_url || (ytId ? 'https://www.youtube.com/watch?v=' + ytId : item.video_url);

    const actions = ytLink
      ? '<a href="' +
        escapeHtml(ytLink) +
        '" target="_blank" rel="noopener noreferrer" class="act-btn act-video-view" style="flex:0 0 auto;">▶️ Mở trên YouTube ↗</a>'
      : '';

    let playerHtml = '';
    if (ytId) {
      playerHtml =
        '<div class="video-aspect-box" style="margin-bottom:1rem;">' +
        '<iframe src="https://www.youtube.com/embed/' +
        escapeHtml(ytId) +
        '?autoplay=1&rel=0" title="' +
        escapeHtml(item.title) +
        '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>' +
        '</div>';
    } else if (item.video_url) {
      playerHtml =
        '<video controls autoplay style="width:100%;border-radius:12px;margin-bottom:1rem;" src="' +
        escapeHtml(item.video_url) +
        '"></video>';
    }

    const body =
      playerHtml +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;margin-bottom:0.6rem;">' +
      '<span class="topic-badge">' +
      escapeHtml(item.topic) +
      '</span>' +
      '<span class="lesson-date">📅 Cập nhật: ' +
      escapeHtml(formatDisplayDate(item.updated_at)) +
      '</span>' +
      '</div>' +
      '<p style="margin:0 0 1rem;color:var(--text-secondary);">' +
      escapeHtml(item.description) +
      '</p>' +
      '<div style="display:flex;gap:0.5rem;flex-wrap:wrap;">' +
      '<button type="button" class="btn-voice-read" onclick="speakLessonById(\'' +
      escapeHtml(item.id) +
      '\', this)">🔊 Nghe đọc tóm tắt giọng Việt</button>' +
      buildLessonActionButtons(item) +
      '</div>';

    openModalShell('🎬 ' + item.title, actions, body, false);
  };

  window.openLessonDetail = function (lessonId) {
    const item = allLessons.find(function (x) {
      return x.id === lessonId;
    });
    if (!item) return;
    const ytId = extractYouTubeId(item.video_id || item.youtube_url);

    let previewBlock = '';
    if (ytId) {
      previewBlock =
        '<div class="video-aspect-box" style="margin-bottom:1rem;">' +
        '<iframe src="https://www.youtube.com/embed/' +
        escapeHtml(ytId) +
        '?rel=0" title="' +
        escapeHtml(item.title) +
        '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>' +
        '</div>';
    } else if (item.html_url) {
      previewBlock =
        '<div style="border-radius:14px;overflow:hidden;border:1px solid var(--border-subtle);height:380px;margin-bottom:1rem;">' +
        '<iframe src="' +
        escapeHtml(item.html_url) +
        '" title="Xem trước bài giảng HTML" style="width:100%;height:100%;border:0;"></iframe>' +
        '</div>';
    }

    const body =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.6rem;flex-wrap:wrap;margin-bottom:0.85rem;">' +
      '<span class="topic-badge">' +
      escapeHtml(item.topic) +
      '</span>' +
      '<span class="lesson-date">📅 Ngày cập nhật: ' +
      escapeHtml(formatDisplayDate(item.updated_at)) +
      '</span>' +
      '</div>' +
      previewBlock +
      '<h4 style="margin:0 0 0.4rem;font-size:1.05rem;">Tóm tắt nội dung bài giảng</h4>' +
      '<p style="margin:0 0 1.1rem;color:var(--text-secondary);">' +
      escapeHtml(item.description) +
      '</p>' +
      '<div style="margin-bottom:1rem;">' +
      '<button type="button" class="btn-voice-read" onclick="speakLessonById(\'' +
      escapeHtml(item.id) +
      '\', this)">🔊 Nghe đọc tóm tắt tiếng Việt</button>' +
      '</div>' +
      '<div class="lesson-actions">' +
      buildLessonActionButtons(item) +
      '</div>';

    openModalShell('📘 ' + item.title, '', body, false);
  };

  /* ------------------------------------------------------------------------
     8. RENDER BỘ SƯU TẬP ẢNH CÁ NHÂN TỪ DATA/GALLERY.JSON (QUÉT TỪ ANH/)
     ------------------------------------------------------------------------ */
  function applyGallery(data) {
    galleryData = data || {};
    if (galleryData.has_avatar === false) {
      window.activateAvatarFallback();
    } else if (galleryData.avatar_url) {
      const bust = galleryData.updated_at ? '?v=' + encodeURIComponent(galleryData.updated_at) : '';
      const navImg = document.getElementById('navAvatarImg');
      const heroImg = document.getElementById('heroAvatarImg');
      if (navImg) navImg.src = galleryData.avatar_url + bust;
      if (heroImg) heroImg.src = galleryData.avatar_url + bust;
    }

    const sec = document.getElementById('gallerySection');
    const navLink = document.getElementById('navGalleryLink');
    const grid = document.getElementById('galleryGrid');
    const items = Array.isArray(galleryData.items) ? galleryData.items : [];

    if (!items.length) {
      if (sec) sec.style.display = 'none';
      if (navLink) navLink.style.display = 'none';
      return;
    }

    if (sec) sec.style.display = '';
    if (navLink) navLink.style.display = '';
    if (!grid) return;

    // Ưu tiên hiển thị các ảnh banner AI & hoạt động tiêu biểu
    const ordered = items.slice().sort(function (a, b) {
      const score = function (x) {
        if (x.id === 'a9' || x.id === 'a10') return 0;
        if (x.id === 'a1') return 1;
        return 2;
      };
      return score(a) - score(b);
    });

    grid.innerHTML = ordered
      .map(function (img) {
        return (
          '<figure class="gallery-item" style="margin:0;" onclick="openGalleryLightbox(\'' +
          escapeHtml(img.src) +
          '\', \'' +
          escapeHtml(img.caption) +
          '\')">' +
          '<img src="' +
          escapeHtml(img.src) +
          '" alt="' +
          escapeHtml(img.caption) +
          '" loading="lazy" />' +
          '<figcaption class="gallery-caption">' +
          escapeHtml(img.caption) +
          '</figcaption>' +
          '</figure>'
        );
      })
      .join('');
  }

  window.openGalleryLightbox = function (src, caption) {
    const body =
      '<div style="text-align:center;">' +
      '<img src="' +
      escapeHtml(src) +
      '" alt="' +
      escapeHtml(caption) +
      '" style="max-height:74vh;margin:0 auto;border-radius:14px;" />' +
      '<p style="margin:0.85rem 0 0;font-weight:700;color:var(--text-secondary);">' +
      escapeHtml(caption) +
      '</p>' +
      '</div>';
    openModalShell('📸 Khoảnh Khắc Truyền Cảm Hứng — Cô Mai Hường', '', body, false);
  };

  /* ------------------------------------------------------------------------
     9. CHIA SẺ LINK & LƯU DANH THIẾP SỐ (.VCF)
     ------------------------------------------------------------------------ */
  window.copyPageLink = function () {
    const url = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(function () {
          showToast('✅ Đã sao chép đường link Kho bài giảng Cô Mai Hường!');
        })
        .catch(function () {
          showToast('🔗 Link trang: ' + url);
        });
    } else {
      showToast('🔗 Link trang: ' + url);
    }
  };

  window.downloadTeacherVCard = function () {
    const vcf = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'FN:Cô giáo Mai Hường',
      'N:Hường;Mai;;;',
      'TITLE:Giảng viên - Phó Trưởng khoa Kế toán – Tài chính',
      'NOTE:Kho bài giảng mở Kế toán – Tài chính, Học & Ứng dụng AI, Kỹ năng sống và Âm nhạc truyền cảm hứng.',
      'URL:' + window.location.href,
      'X-SOCIALPROFILE;type=facebook:https://www.facebook.com/huong.tn.34518',
      'X-SOCIALPROFILE;type=youtube:https://www.youtube.com/@MaiH%C6%B0%E1%BB%9Dng-TN',
      'END:VCARD',
    ].join('\r\n');
    const blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Co-Giao-Mai-Huong.vcf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
    }, 1500);
    showToast('📇 Đã tải Danh thiếp số Cô giáo Mai Hường (.vcf)!');
  };

  /* ------------------------------------------------------------------------
     10. KHỞI TẠO SỰ KIỆN & NẠP DỮ LIỆU TỪ DATA/LESSONS.JSON + GALLERY.JSON
     ------------------------------------------------------------------------ */
  function bindEvents() {
    const searchEl = document.getElementById('lessonSearchInput');
    if (searchEl) {
      searchEl.addEventListener('input', renderLessons);
    }
    const clearBtn = document.getElementById('searchClearBtn');
    if (clearBtn && searchEl) {
      clearBtn.addEventListener('click', function () {
        searchEl.value = '';
        searchEl.focus();
        renderLessons();
      });
    }

    document.querySelectorAll('#topicFilterBar .filter-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('#topicFilterBar .filter-chip').forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');
        activeTopic = btn.getAttribute('data-topic') || 'ALL';
        renderLessons();
      });
    });

    document.querySelectorAll('#formatFilterBar .filter-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('#formatFilterBar .filter-chip').forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');
        activeFormat = btn.getAttribute('data-format') || 'ALL';
        renderLessons();
      });
    });

    const resetBtn = document.getElementById('resetFilterBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', window.resetAllFilters);
    }

    const backdrop = document.getElementById('viewerModal');
    if (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) window.closeViewerModal();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') window.closeViewerModal();
    });

    const topBtn = document.getElementById('scrollTopBtn');
    window.addEventListener(
      'scroll',
      function () {
        if (topBtn) topBtn.classList.toggle('show', window.scrollY > 380);
      },
      { passive: true }
    );
  }

  function loadData() {
    const stamp = Date.now();

    // 1. Nạp danh sách bài giảng từ data/lessons.json (kèm dự phòng file://)
    fetch('data/lessons.json?v=' + stamp)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (payload) {
        allLessons = Array.isArray(payload) ? payload : payload.lessons || [];
        updateTopicCounts();
        renderLessons();
      })
      .catch(function () {
        if (window.__MAI_HUONG_LESSONS__) {
          const fb = window.__MAI_HUONG_LESSONS__;
          allLessons = Array.isArray(fb) ? fb : fb.lessons || [];
        }
        updateTopicCounts();
        renderLessons();
      });

    // 2. Nạp thông tin ảnh cá nhân từ data/gallery.json
    fetch('data/gallery.json?v=' + stamp)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (gData) {
        applyGallery(gData);
      })
      .catch(function () {
        if (window.__MAI_HUONG_GALLERY__) {
          applyGallery(window.__MAI_HUONG_GALLERY__);
        }
      });
  }

  /* Khởi động hệ thống */
  try {
    const savedTheme = localStorage.getItem('maihuong_tech_theme') || 'dark';
    applyTheme(savedTheme);
    const savedScale = Number(localStorage.getItem('maihuong_font_scale') || 1);
    window.setFontScale(savedScale, true);
  } catch (e) {
    applyTheme('dark');
  }

  if ('speechSynthesis' in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = function () {
      window.speechSynthesis.getVoices();
    };
  }

  bindEvents();
  loadData();
})();
