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
