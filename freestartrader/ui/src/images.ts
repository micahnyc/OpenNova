/**
 * Builds a local UI artwork URL. The backend resolves it against the shared asset
 * folder and serves a placeholder if the requested artwork is not present.
 */
export function uiImage(name: string, alt: string): HTMLImageElement {
  const safeName = name.split('/').map(encodeURIComponent).join('/');
  const image = document.createElement('img');
  image.alt = alt;
  image.src = new URL(`images/${safeName}`, document.baseURI).toString();
  image.addEventListener('error', () => {
    if (image.dataset['fallback'] === 'true') return;
    image.dataset['fallback'] = 'true';
    image.src = new URL('placeholders/missing.svg', document.baseURI).toString();
  });
  return image;
}
