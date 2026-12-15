const svgNamespace = 'http://www.w3.org/2000/svg';

export function label(button, icon, text) {
  const svg = document.createElementNS(svgNamespace, 'svg');
  const use = document.createElementNS(svgNamespace, 'use');
  use.setAttribute('href', '/lucide.svg#' + icon);
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  button.replaceChildren(svg, text);
}

export function setupIcons() {
  for (const button of document.querySelectorAll('button[data-icon]')) {
    label(button, button.dataset.icon, button.textContent.trim());
  }
}
