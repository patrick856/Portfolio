const pointer = matchMedia('(pointer: fine) and (min-width: 1251px) and (prefers-reduced-motion: no-preference)');
const cursor = document.querySelector('.cursor');
function hideCursor() {
  document.body.classList.remove('custom-pointer');
}
pointer.addEventListener('change', hideCursor);
document.addEventListener('mouseleave', hideCursor);
document.addEventListener('mousemove', event => {
  if (!pointer.matches || event.target.closest('input, textarea')) return hideCursor();
  cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
  cursor.classList.toggle('hover', !!event.target.closest('a, button'));
  document.body.classList.add('custom-pointer');
});

const nav = document.querySelector('.side-nav');
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link');

function updateNavigation() {
  let current = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= innerHeight * 0.4) current = section;
  }
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) {
    current = sections[sections.length - 1];
  }
  nav.classList.toggle('visible', current.id !== 'hero');
  for (const link of navLinks) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('resize', updateNavigation);
updateNavigation();

const form = document.getElementById('contact-form');
const submitBtn = form.querySelector('.form-btn');
const formStatus = form.querySelector('.form-status');

form.addEventListener('submit', async event => {
  event.preventDefault();
  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending...';
  formStatus.textContent = '';
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) throw new Error('Submission failed');
    form.reset();
    formStatus.textContent = 'Thanks. Your message was sent.';
  } catch {
    formStatus.textContent = 'Your message could not be sent. Please try again or use the email link.';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send message';
  }
});

// Only the two library links preview their own effects.
if (window.TitleEffects) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(hover: none)');
  const previewOnScroll = touch.matches && 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.intersectionRatio < 0.9) continue;
          previewOnScroll.unobserve(entry.target);
          playTitle(entry.target);
        }
      }, { threshold: 0.9 })
    : null;

  const rotations = {
    'words-in-motion': [
      ['rise', { by: 'chars', distance: 8, duration: 525, stagger: 20, mask: false, fade: false }],
      ['chunkedScramble', { revealBy: 'chunks', chunkSize: 3, corruptionRate: 0.8, duration: 1050 }],
      ['directionalReveal', { direction: 'center-out', by: 'chars', dropIn: true, dropDistance: 6, duration: 675 }],
      ['pixelResolve', { pixelSize: 5, steps: 7, duration: 650 }]
    ],
    'unstable-text': [
      ['scrambleMicro', { duration: 425, charset: 'abcdefghijklmnopqrstuvwxyz' }],
      ['shiftHoldChar', { duration: 575 }],
      ['swapWords', { duration: 625 }],
      ['neonColorChar', { duration: 675, neonColor: '#699c79', glowIntensity: 'subtle', neonFlickerEndChance: 0 }],
      ['corruptChar', { duration: 525 }]
    ]
  };

  const states = new WeakMap();

  async function playTitle(link) {
    if (reducedMotion.matches) return;
    const state = states.get(link);
    const effects = rotations[link.dataset.library];
    const [name, options] = effects[state.index];
    state.index = (state.index + 1) % effects.length;

    // Re-entry replaces the overlay. The original label always controls layout.
    state.animation?.cancel?.();
    state.copy?.remove();
    const copy = document.createElement('span');
    copy.className = 'effect-copy';
    copy.inert = true;
    // swapWords needs two whitespace-separated tokens. Keep the real label intact.
    const title = state.label.textContent;
    if (name === 'chunkedScramble') {
      // The library caps each word at two changes. Give each segment its own text node.
      copy.append(...title.split(/(?<=-)/));
    } else {
      copy.textContent = name === 'swapWords' ? title.replace('-', ' ') : title;
    }
    state.copy = copy;
    link.append(copy);
    link.classList.add('playing');
    try {
      // words-in-motion returns a handle, unstable-text returns a promise.
      state.animation = TitleEffects[name](copy, options);
      await (state.animation.finished ?? state.animation);
    } finally {
      if (state.copy === copy) {
        copy.remove();
        link.classList.remove('playing');
        state.copy = state.animation = null;
      }
    }
  }

  for (const link of document.querySelectorAll('.demo-title')) {
    const label = document.createElement('span');
    label.className = 'title-label';
    label.textContent = link.textContent;
    link.replaceChildren(label);
    states.set(link, { index: 0, label });
    link.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') playTitle(link);
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) playTitle(link);
    });
    previewOnScroll?.observe(link);
  }
}

function setupShowcase() {
  const section = document.querySelector('#projects');
  const stage = section.querySelector('.work-stage');
  const rows = [...stage.querySelectorAll('article')];
  const controls = section.querySelector('.work-actions');
  const backButton = section.querySelector('.work-index');
  const index = section.querySelector('#work-list');
  const count = controls.querySelector('.work-count');
  const pad = n => String(n).padStart(2, '0');
  let current = 0;
  const zoom = document.createElement('dialog');
  zoom.className = 'work-zoom';
  zoom.innerHTML = '<button aria-label="Close preview">&times;</button><img alt="">';
  section.append(zoom);
  zoom.onclick = () => zoom.close();

  function preview(row, title) {
    const gallery = document.createElement('div');
    gallery.className = 'work-images';
    const [slug, extension] = row.dataset.preview.split('.');
    const live = row.querySelector('[data-live]');
    for (const type of ['wide', 'phone']) {
      const detail = slug === 'pleni' ? ' product detail' : ' mobile view';
      const label = title + (type === 'wide' ? ' desktop view' : detail);
      const tile = document.createElement(live ? 'a' : 'button');
      tile.className = type;
      const img = new Image();
      img.src = 'assets/work/' + slug + '-' + type + '.' + extension;
      img.alt = label;
      tile.append(img);
      if (live) {
        tile.href = live.href;
        tile.target = '_blank';
        tile.rel = 'noopener noreferrer';
        tile.setAttribute('aria-label', 'Visit ' + title + ' in a new tab');
      } else {
        tile.type = 'button';
        tile.setAttribute('aria-label', 'Enlarge ' + label);
        tile.onclick = () => {
          const enlarged = zoom.querySelector('img');
          enlarged.src = img.src;
          enlarged.alt = label;
          zoom.showModal();
        };
      }
      gallery.append(tile);
    }
    row.prepend(gallery);
  }

  const heading = section.querySelector('.work-head h2');
  let listOffset = 0;
  function showIndex(open) {
    section.classList.toggle('index-open', open);
    heading.hidden = !open;
    index.hidden = !open;
    stage.hidden = open;
    controls.hidden = open;
    backButton.hidden = open;
  }

  function returnToIndex() {
    cancelNavigation();
    showIndex(true);
    const item = index.children[current].querySelector('.index-title');
    const rect = item.getBoundingClientRect();
    const top = scrollY + section.getBoundingClientRect().top;
    const desired = top + listOffset;
    const visible = Math.max(scrollY + rect.bottom - innerHeight + 12,
      Math.min(desired, scrollY + rect.top - 12));
    window.scrollTo({top: visible, behavior: 'instant'});
    item.focus({preventScroll: true});
    updateNavigation();
  }

  const names = rows.map(row => row.querySelector('h3').textContent.trim());
  function select(next, direction = 1) {
    current = (next + rows.length) % rows.length;
    rows.forEach((row, i) => {
      row.hidden = i !== current;
      index.children[i].querySelector('.index-title').setAttribute('aria-current', String(i === current));
    });
    const active = rows[current];
    count.textContent = pad(current + 1) + ' / ' + pad(rows.length);
    count.setAttribute('aria-label', count.textContent + ' ' + names[current]);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      active.getAnimations().forEach(animation => animation.cancel());
      active.animate([{transform: 'translateX(' + direction * 24 + '%)', opacity: 0},
        {transform: 'translateX(0)', opacity: 1}], {duration: 420, easing: 'cubic-bezier(.2,.7,.25,1)'});
    }
  }

  // Each project gets a scroll interval, including space to read tall captions.
  const panel = section.querySelector('.container');
  let step = 0;
  let pause = 0;
  let skipDirection = 0;
  let navigationFrame = 0;
  function measureTrack(sync = true) {
    pause = Math.max(90, panel.clientHeight * .15);
    const content = rows[0].hidden ? 0 : stage.scrollHeight - stage.clientHeight;
    step = Math.round(Math.max(panel.clientHeight * .8, content + pause * 2));
    section.style.setProperty('--track-height', (panel.clientHeight + step * rows.length) + 'px');
    if (sync) syncScroll();
  }

  function syncScroll() {
    if (!index.hidden || !step || zoom.open || navigationFrame) return;
    const position = -section.getBoundingClientRect().top;
    // Keep the outgoing project in place until the visitor re-enters the track.
    if (skipDirection) {
      if (skipDirection < 0 ? position <= 1 : position >= step * rows.length - 1) return;
      skipDirection = 0;
    }
    const offset = Math.max(0, position);
    const next = Math.min(rows.length - 1, Math.floor(offset / step));
    if (next !== current) select(next, Math.sign(next - current));
    const range = stage.scrollHeight - stage.clientHeight;
    const progress = (offset - next * step - pause) / (step - 2 * pause);
    stage.scrollTop = Math.round(range * Math.min(1, Math.max(0, progress)));
  }

  function goToProject(next, direction = 1) {
    cancelNavigation();
    skipDirection = 0;
    const opening = !index.hidden;
    if (opening) {
      listOffset = -section.getBoundingClientRect().top;
      showIndex(false);
    }
    select(next, direction);
    if (opening) measureTrack(false);
    const top = scrollY + section.getBoundingClientRect().top;
    window.scrollTo({ top: top + step * current + pause / 2, behavior: 'instant' });
    stage.scrollTop = 0;
  }

  window.addEventListener('scroll', syncScroll, { passive: true });
  window.addEventListener('resize', () => {
    if (!index.hidden) return;
    const top = section.getBoundingClientRect().top;
    const progress = -top / step;
    const position = scrollY + top;
    measureTrack();
    if (index.hidden && progress >= 0 && progress < rows.length) {
      window.scrollTo({ top: position + progress * step, behavior: 'instant' });
    }
  });
  function cancelNavigation() {
    if (!navigationFrame) return;
    cancelAnimationFrame(navigationFrame);
    navigationFrame = 0;
    syncScroll();
  }

  // Treat the pinned gallery as one screen for section links. At its two
  // boundaries the panel looks identical, so no intermediate slides are needed.
  function navigateTo(target) {
    cancelNavigation();
    const from = scrollY;
    const top = from + section.getBoundingClientRect().top;
    const distance = index.hidden ? section.offsetHeight - panel.offsetHeight : 0;
    const destination = Math.min(from + target.getBoundingClientRect().top,
      document.documentElement.scrollHeight - innerHeight);
    const collapse = y => y - Math.min(distance, Math.max(0, y - top));
    const startY = collapse(from);
    const delta = collapse(destination) - startY;
    const direction = Math.sign(destination - from);
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0 : Math.min(850, 350 + Math.abs(delta) * .2);
    const started = performance.now();

    function move(now) {
      const t = duration ? Math.min(1, (now - started) / duration) : 1;
      const eased = .5 - .5 * Math.cos(Math.PI * t);
      const y = startY + delta * eased;
      const actual = y > top ? y + distance : y;
      window.scrollTo({ top: t === 1 ? destination : actual, behavior: 'instant' });
      if (t < 1) {
        navigationFrame = requestAnimationFrame(move);
        return;
      }
      navigationFrame = 0;
      skipDirection = target === section ? 0 : direction;
      if (target === section && index.hidden) {
        showIndex(true);
        window.scrollTo({top, behavior: 'instant'});
      }
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
    navigationFrame = requestAnimationFrame(move);
  }

  document.querySelectorAll('a[href^="#"]').forEach(link => {
    const target = document.getElementById(link.hash.slice(1));
    if (!target || !target.matches('main > section')) return;
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!link.closest('.work-skip') && location.hash !== link.hash) {
        history.pushState(null, '', link.hash);
      }
      navigateTo(target);
    });
  });
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'resize']) {
    window.addEventListener(type, cancelNavigation, { passive: true, capture: true });
  }

  rows.forEach((row, i) => {
    preview(row, names[i]);
    const item = document.createElement('button');
    item.className = 'index-title';
    item.dataset.number = pad(i + 1);
    item.textContent = names[i];
    item.onclick = () => { goToProject(i, Math.sign(i - current)); backButton.focus({preventScroll:true}); };
    const entry = document.createElement('div');
    entry.className = 'index-entry';
    const details = document.createElement('div');
    details.className = 'index-details';
    details.id = 'project-details-' + i;
    const content = document.createElement('div');
    content.append(row.querySelector('.body-text').cloneNode(true),
      row.querySelector('.project-links').cloneNode(true));
    details.append(content);

    const expand = document.createElement('button');
    expand.type = 'button';
    expand.className = 'index-expand';
    expand.setAttribute('aria-label', 'Details for ' + names[i]);
    expand.setAttribute('aria-controls', details.id);
    expand.setAttribute('aria-expanded', 'false');
    expand.onclick = () => {
      const open = entry.classList.toggle('expanded');
      expand.setAttribute('aria-expanded', String(open));
    };
    entry.append(item, expand, details);
    index.append(entry);
  });
  controls.querySelectorAll('[data-step]').forEach(button => {
    const step = Number(button.dataset.step);
    button.onclick = () => goToProject(current + step, step);
  });
  backButton.onclick = returnToIndex;
  section.addEventListener('keydown', e => {
    if (zoom.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!index.hidden) return;
    if (e.key === 'Escape') returnToIndex();
    if (e.key === 'ArrowRight') goToProject(current + 1);
    if (e.key === 'ArrowLeft') goToProject(current - 1, -1);
  });
  let start;
  stage.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
  stage.addEventListener('touchend', e => {
    if (!start) return;
    const dx = start.clientX - e.changedTouches[0].clientX;
    const dy = start.clientY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.6)) goToProject(current + Math.sign(dx), Math.sign(dx));
    start = null;
  });
  section.classList.add('showcase');
  showIndex(true);
}
setupShowcase();
