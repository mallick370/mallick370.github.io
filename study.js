// case studies: the section index marks the section being read
(() => {
  const links = [...document.querySelectorAll('.cs-toc a')];
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const mark = (id) => links.forEach((a) => {
    const on = a === byId.get(id);
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) mark(e.target.id); }),
    { rootMargin: '-30% 0px -65% 0px' });
  document.querySelectorAll('.s[id]').forEach((s) => byId.has(s.id) && io.observe(s));
  if (links[0]) mark(links[0].getAttribute('href').slice(1));
})();
