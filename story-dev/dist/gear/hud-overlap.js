// Clear legacy dimming on hot reload. No per-frame collision or layout work.
for(const node of document.querySelectorAll('[data-leaf-overlap]'))node.removeAttribute('data-leaf-overlap');
