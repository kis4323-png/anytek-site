/* ─────────────────────────────────────────────
   에니텍시스 시안 · 공용 스크립트 (a·b·c 같이 씀)
   - 모바일 메뉴 열고 닫기  : [data-menu-btn] / body.menu-open
   - 스크롤하면 머리글 진하게: header.scrolled
   - 화면에 들어오면 나타나기: .reveal → .in
   - 숫자 올라가기          : [data-count="1979"] (data-suffix="+")
   - 성과 배너 자동 넘김     : [data-rotator] 안의 .slide
   ───────────────────────────────────────────── */
(function () {
  const body = document.body;

  /* 1) 모바일 메뉴 */
  document.querySelectorAll('[data-menu-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const open = body.classList.toggle('menu-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  document.querySelectorAll('.mnav a').forEach((a) =>
    a.addEventListener('click', () => body.classList.remove('menu-open'))
  );
  /* 모바일 메뉴 안의 하위 메뉴 펼치기 (.mgrp > button) */
  document.querySelectorAll('.mgrp > button').forEach((b) => {
    b.addEventListener('click', () => {
      const g = b.parentElement;
      const open = !g.classList.contains('open');
      document.querySelectorAll('.mgrp.open').forEach((x) => x.classList.remove('open'));
      g.classList.toggle('open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* 2) 머리글 */
  const header = document.querySelector('header');
  const onScroll = () => header && header.classList.toggle('scrolled', window.scrollY > 24);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* 3) 나타나기 */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach((el) => (reduce ? el.classList.add('in') : io.observe(el)));

  /* 4) 숫자 */
  const fmt = (n) => n.toLocaleString('ko-KR');
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      countIO.unobserve(el);
      const end = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      const plain = el.dataset.plain === '1';
      if (reduce) { el.textContent = (plain ? end : fmt(end)) + suffix; return; }
      const t0 = performance.now(), dur = 1400;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        const v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        el.textContent = (plain ? v : fmt(v)) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('[data-count]').forEach((el) => countIO.observe(el));

  /* 5) 성과 배너 */
  document.querySelectorAll('[data-rotator]').forEach((box) => {
    const slides = [...box.querySelectorAll('.slide')];
    const dots = [...box.querySelectorAll('.dot')];
    if (slides.length < 2) return;
    let i = 0, timer;
    const show = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('on', k === i));
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
    };
    const play = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => show(i + 1), 4500); };
    dots.forEach((d, k) => d.addEventListener('click', () => { show(k); play(); }));
    box.querySelector('[data-prev]')?.addEventListener('click', () => { show(i - 1); play(); });
    box.querySelector('[data-next]')?.addEventListener('click', () => { show(i + 1); play(); });
    show(0); play();
  });

  /* 6) 하위 메뉴 탭: 지금 보고 있는 부분 표시 */
  const tabs = [...document.querySelectorAll('.subtabs a[href^="#"]')];
  if (tabs.length) {
    const map = new Map(tabs.map((a) => [a.getAttribute('href').slice(1), a]));
    const tabIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        tabs.forEach((a) => a.classList.remove('on'));
        const a = map.get(e.target.id);
        if (a) {
          a.classList.add('on');
          /* 탭 줄만 옆으로 이동 (scrollIntoView는 페이지 스크롤을 멈추게 해서 쓰지 않음) */
          const box = a.parentElement;
          const left = a.offsetLeft - box.offsetLeft - (box.clientWidth - a.offsetWidth) / 2;
          box.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        }
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    map.forEach((a, id) => { const s = document.getElementById(id); if (s) tabIO.observe(s); });
  }

  /* 7) 문의 양식 보내기 → 구글 시트 (주소는 form-config.js) */
  document.querySelectorAll('[data-contact-form]').forEach((form) => {
    const msg = form.querySelector('.formmsg');
    const btn = form.querySelector('button[type="submit"]');
    const say = (text, kind) => { msg.textContent = text; msg.className = 'formmsg full show ' + kind; };
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      form.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad'));
      const need = [...form.querySelectorAll('[required]')].filter((el) =>
        el.type === 'checkbox' ? !el.checked : !el.value.trim());
      const phone = form.querySelector('[name="phone"]');
      if (phone && phone.value.trim() && !/^[0-9\-\s()+]{8,}$/.test(phone.value.trim())) need.push(phone);
      if (need.length) {
        need.forEach((el) => el.classList.add('bad'));
        say(need.some((el) => el.type === 'checkbox') && need.length === 1
          ? '개인정보 수집·이용 동의에 체크해 주세요.'
          : '* 표시된 칸을 확인해 주세요.', 'err');
        need[0].focus();
        return;
      }
      const url = (window.ANYTEK_FORM_URL || '').trim();
      if (!url) { say('아직 접수 주소가 연결되지 않았어요. 급한 문의는 1577-9920으로 전화 주세요.', 'err'); return; }
      btn.disabled = true; btn.textContent = '보내는 중…';
      try {
        const data = new URLSearchParams(new FormData(form));
        data.delete('agree');
        await fetch(url, { method: 'POST', mode: 'no-cors', body: data });
        form.reset();
        say('문의가 접수되었어요. 확인 후 담당자가 연락드릴게요. 감사합니다!', 'ok');
      } catch (e) {
        say('보내지 못했어요. 인터넷 연결을 확인하시거나 1577-9920으로 전화 주세요.', 'err');
      } finally {
        btn.disabled = false; btn.textContent = '문의 보내기 →';
      }
    });
  });

  /* 8) 올해 */
  document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
})();
