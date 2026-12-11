const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
const groups = Array.from(document.querySelectorAll<HTMLElement>('.reviews [data-reveal]'));
const animations = new Set<Animation>();

const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    observer.unobserve(target);
    target.setAttribute('data-revealed', '');
    if (!motion.matches || target.contains(document.activeElement)) continue;

    const items = target.querySelectorAll<HTMLElement>(':scope > [data-reveal-item]');
    (items.length ? Array.from(items) : [target]).forEach((item, index) => {
      const animation = item.animate(
        [{ opacity: 0.45, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }],
        {
          duration: 700,
          delay: Math.min(index * 85, 255),
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        },
      );
      animations.add(animation);
      animation.finished.then(
        () => animations.delete(animation),
        () => animations.delete(animation),
      );
    });
  }
}, { rootMargin: '0px 0px -8% 0px' });

function updateMotion() {
  if (motion.matches) {
    groups.filter((group) => !group.hasAttribute('data-revealed')).forEach((group) => observer.observe(group));
  } else {
    observer.disconnect();
    animations.forEach((animation) => animation.cancel());
  }
}

motion.addEventListener('change', updateMotion);
updateMotion();
