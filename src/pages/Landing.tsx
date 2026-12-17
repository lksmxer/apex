import { useEffect } from 'react';
import landingHtml from '../landing/landing.html?raw';
import '../landing/landing.css';

const KIT_CSS = [
  '/assets/system.css',
  '/assets/ui/cards.css',
  '/assets/motion/motion.css',
  '/assets/backgrounds/backgrounds.css',
  '/assets/layout/layout.css',
  '/assets/layout/demo.css',
  '/assets/icons/icon.css',
];

// taste-skill kit modules self-initialise on import once the document is parsed.
const KIT_JS = ['/assets/system.js', '/assets/motion/motion.js', '/assets/layout/layout.js'];

// The designed landing is plain header/main/footer placed straight in <body> (the kit's page
// model), so it lives outside the React root and its router only while this route is active.
export default function Landing() {
  useEffect(() => {
    const tpl = document.createElement('template');
    tpl.innerHTML = landingHtml;
    const nodes = Array.from(tpl.content.children).filter((n) => ['HEADER', 'MAIN', 'FOOTER'].includes(n.tagName));
    const root = document.getElementById('root');
    if (root) root.style.display = 'none';
    nodes.forEach((n) => {
      n.setAttribute('data-landing', '');
      document.body.appendChild(n);
    });

    const links = KIT_CSS.map((href) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      document.head.appendChild(l);
      return l;
    });
    const html = document.documentElement;
    html.classList.add('m-enter', 'mo-js');
    const timer = window.setTimeout(() => html.classList.add('m-enter-done', 'mo-safe'), 700);

    // public/ files are served as-is; a native import keeps Vite from bundling them.
    const load = new Function('p', 'return import(p)') as (p: string) => Promise<unknown>;
    KIT_JS.forEach((p) => load(p).catch((e) => console.warn('kit module failed', p, e)));

    // In-page anchors scroll without touching the hash, which HashRouter owns for app routes.
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const a = target?.closest?.('a');
      if (!a || !a.closest('[data-landing]')) return;
      const href = a.getAttribute('href') ?? '';
      if (!href.startsWith('#') || href.startsWith('#/')) return;
      const el = document.getElementById(href.slice(1));
      if (el) {
        e.preventDefault();
        el.scrollIntoView();
      }
    };
    document.addEventListener('click', onClick);

    return () => {
      document.removeEventListener('click', onClick);
      window.clearTimeout(timer);
      nodes.forEach((n) => n.remove());
      if (root) root.style.display = '';
      links.forEach((l) => l.remove());
      html.classList.remove('m-enter', 'm-enter-done', 'mo-js', 'mo-safe');
    };
  }, []);

  return null;
}
