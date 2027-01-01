(() => {
  const selector = [
    '.ds-card__media img',
    '.ds-review-card img',
    '.home-hero__art img',
    '.ds-console-showcase-card img',
    '.ds-article-image img',
    '.ds-gallery__slide img',
    '.home-release-art img',
    '.ds-rail-card img'
  ].join(',');
  const images = document.querySelectorAll(selector);
  for (const image of images) {
    if (image.hidden || !image.getAttribute('src')) continue;
    const ready = () => {
      image.classList.remove('gs-media-skeleton', 'gs-media-skeleton--failed');
      image.classList.add('gs-media-skeleton--ready');
      image.removeAttribute('aria-busy');
    };
    const failed = () => {
      image.classList.remove('gs-media-skeleton', 'gs-media-skeleton--ready');
      image.classList.add('gs-media-skeleton--failed');
      image.removeAttribute('src');
      image.removeAttribute('aria-busy');
    };
    image.classList.add('gs-media-skeleton');
    image.setAttribute('aria-busy', 'true');
    if (image.complete) {
      image.naturalWidth > 0 ? ready() : failed();
    } else {
      image.addEventListener('load', ready, {once: true});
      image.addEventListener('error', failed, {once: true});
    }
  }
})();