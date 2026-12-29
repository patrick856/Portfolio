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
