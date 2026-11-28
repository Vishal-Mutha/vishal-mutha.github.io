import type { GalleryItem } from '../lib/belt';

/** Show `items[index]` in the page's lightbox <dialog>. Arrow keys / buttons move, Esc or the backdrop closes. */
export function openLightbox(items: GalleryItem[], index: number, onClose?: () => void): void {
  const dlg = document.querySelector<HTMLDialogElement>('[data-lightbox]');
  if (!dlg || !items.length) return;
  const stage = dlg.querySelector<HTMLElement>('[data-lb-media]')!;
  const caption = dlg.querySelector<HTMLElement>('[data-lb-caption]')!;
  const project = dlg.querySelector<HTMLAnchorElement>('[data-lb-project]')!;
  const count = dlg.querySelector<HTMLElement>('[data-lb-count]')!;
  const prev = dlg.querySelector<HTMLButtonElement>('[data-lb-prev]')!;
  const next = dlg.querySelector<HTMLButtonElement>('[data-lb-next]')!;
  const close = dlg.querySelector<HTMLButtonElement>('[data-lb-close]')!;
  let i = ((index % items.length) + items.length) % items.length;

  const show = () => {
    const it = items[i];
    let media: HTMLElement;
    if (it.kind === 'video') {
      const v = Object.assign(document.createElement('video'), { src: it.full, controls: true, autoplay: true, loop: true, playsInline: true });
      v.muted = true;
      if (it.poster) v.poster = it.poster;
      media = v;
    } else {
      media = Object.assign(document.createElement('img'), { src: it.full, alt: it.caption || (it.title ? `Photo from ${it.title}` : 'Photo') });
    }
    if (it.contain) media.classList.add('is-render');
    stage.replaceChildren(media);
    caption.textContent = it.caption;
    caption.hidden = !it.caption;
    if (it.href && it.title) {
      project.href = it.href;
      project.textContent = `Read about ${it.title}`;
      project.hidden = false;
    } else project.hidden = true;
    count.textContent = `${i + 1} / ${items.length}`;
    prev.hidden = next.hidden = items.length < 2;
  };
  const go = (d: number) => {
    i = (i + d + items.length) % items.length;
    show();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
  };
  const onPrev = () => go(-1);
  const onNext = () => go(1);
  const onClose_ = () => dlg.close();
  const onBackdrop = (e: MouseEvent) => {
    if (e.target === dlg) dlg.close();
  };
  const cleanup = () => {
    stage.replaceChildren();
    dlg.removeEventListener('keydown', onKey);
    prev.removeEventListener('click', onPrev);
    next.removeEventListener('click', onNext);
    close.removeEventListener('click', onClose_);
    dlg.removeEventListener('click', onBackdrop);
    document.documentElement.style.overflow = '';
    onClose?.();
  };

  dlg.addEventListener('keydown', onKey);
  prev.addEventListener('click', onPrev);
  next.addEventListener('click', onNext);
  close.addEventListener('click', onClose_);
  dlg.addEventListener('click', onBackdrop);
  dlg.addEventListener('close', cleanup, { once: true });

  show();
  document.documentElement.style.overflow = 'hidden';
  dlg.showModal();
}
