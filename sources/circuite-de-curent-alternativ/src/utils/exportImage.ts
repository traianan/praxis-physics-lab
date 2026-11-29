export interface SvgPngExportOptions {
  filename: string;
  title: string;
  subtitle?: string;
  footerLines?: string[];
  theme?: 'light' | 'dark' | 'crt';
  scale?: number;
}

const SVG_STYLE_PROPS = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-opacity',
  'opacity',
  'font-family',
  'font-size',
  'font-weight',
  'text-anchor',
  'dominant-baseline',
  'letter-spacing',
] as const;

function inlineSvgComputedStyles(source: Element, clone: Element) {
  const computed = window.getComputedStyle(source);
  const target = clone as HTMLElement | SVGElement;

  for (const prop of SVG_STYLE_PROPS) {
    const val = computed.getPropertyValue(prop);
    if (val && val !== 'normal' && val !== 'auto' && val !== 'none') {
      target.style.setProperty(prop, val);
    } else if ((prop === 'fill' || prop === 'stroke') && val === 'none') {
      target.style.setProperty(prop, 'none');
    }
  }

  // Ensure marker-end / marker-start references keep working cleanly
  const markerEnd = source.getAttribute('marker-end');
  if (markerEnd) clone.setAttribute('marker-end', markerEnd);

  const srcChildren = source.children;
  const cloneChildren = clone.children;
  for (let i = 0; i < srcChildren.length && i < cloneChildren.length; i++) {
    inlineSvgComputedStyles(srcChildren[i], cloneChildren[i]);
  }
}

export async function exportSvgToPng(
  svgElement: SVGSVGElement | null,
  options: SvgPngExportOptions
): Promise<boolean> {
  if (!svgElement) return false;

  const {
    filename,
    title,
    subtitle,
    footerLines = [],
    theme,
    scale = 3,
  } = options;

  const isDocDark = document.documentElement.classList.contains('dark');
  const resolvedTheme = theme ?? (isDocDark ? 'dark' : 'light');

  const vb = svgElement.viewBox.baseVal;
  const rect = svgElement.getBoundingClientRect();
  const svgWidth = vb && vb.width > 0 ? vb.width : rect.width || 400;
  const svgHeight = vb && vb.height > 0 ? vb.height : rect.height || 300;

  // Clone SVG and inline all computed CSS styles so Tailwind classes render faithfully
  const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
  clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clonedSvg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clonedSvg.setAttribute('width', String(svgWidth));
  clonedSvg.setAttribute('height', String(svgHeight));
  inlineSvgComputedStyles(svgElement, clonedSvg);

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(clonedSvg);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = svgUrl;
    });

    // Report card layout framing (crisp high-DPI PNG suitable for school lab reports)
    const padX = 28;
    const headerH = subtitle ? 56 : 40;
    const footerH = footerLines.length > 0 ? 18 + footerLines.length * 18 : 16;
    const targetDrawW = Math.max(560, svgWidth * 1.45);
    const targetDrawH = (svgHeight / svgWidth) * targetDrawW;

    const cardW = Math.round(targetDrawW + padX * 2);
    const cardH = Math.round(headerH + targetDrawH + footerH + 18);

    const canvas = document.createElement('canvas');
    canvas.width = cardW * scale;
    canvas.height = cardH * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    ctx.scale(scale, scale);

    // Theme palette
    const bgColor =
      resolvedTheme === 'crt'
        ? '#0D211C'
        : resolvedTheme === 'dark'
        ? '#141F1C'
        : '#FFFFFF';
    const borderColor =
      resolvedTheme === 'crt'
        ? '#1F493F'
        : resolvedTheme === 'dark'
        ? '#263832'
        : '#DCE3DF';
    const titleColor =
      resolvedTheme === 'crt' || resolvedTheme === 'dark' ? '#E8EFEA' : '#14201C';
    const subColor =
      resolvedTheme === 'crt'
        ? '#9CC5B8'
        : resolvedTheme === 'dark'
        ? '#98ABA3'
        : '#4C5E57';
    const footerBg =
      resolvedTheme === 'crt'
        ? '#081713'
        : resolvedTheme === 'dark'
        ? '#101917'
        : '#F7FAF8';

    // Background & outer frame
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, cardW, cardH);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, cardW - 1.5, cardH - 1.5);

    // Report Header
    ctx.fillStyle = titleColor;
    ctx.font = '700 16px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.fillText(title, padX, 26);

    if (subtitle) {
      ctx.fillStyle = subColor;
      ctx.font = '500 12px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.fillText(subtitle, padX, 44);
    }

    // Divider line under header
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, headerH - 4);
    ctx.lineTo(cardW - padX, headerH - 4);
    ctx.stroke();

    // Draw SVG Diagram
    ctx.drawImage(img, padX, headerH + 6, targetDrawW, targetDrawH);

    // Metadata footer for school lab reports
    if (footerLines.length > 0) {
      const footerY = headerH + targetDrawH + 14;
      ctx.fillStyle = footerBg;
      ctx.fillRect(padX, footerY, cardW - padX * 2, footerH - 4);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(padX, footerY, cardW - padX * 2, footerH - 4);

      ctx.fillStyle = subColor;
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      footerLines.forEach((line, idx) => {
        ctx.fillText(line, padX + 10, footerY + 17 + idx * 17);
      });
    }

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0)
    );
    if (!pngBlob) return false;

    const downloadUrl = URL.createObjectURL(pngBlob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);
    return true;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

const HTML_STYLE_PROPS = [
  'box-sizing',
  'display',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'width',
  'height',
  'min-width',
  'max-width',
  'min-height',
  'max-height',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'overflow',
  'overflow-x',
  'overflow-y',
  'flex-direction',
  'flex-wrap',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'align-items',
  'align-content',
  'align-self',
  'justify-content',
  'justify-items',
  'gap',
  'row-gap',
  'column-gap',
  'grid-template-columns',
  'grid-template-rows',
  'grid-column',
  'grid-row',
  'place-items',
  'background-color',
  'background-image',
  'color',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'box-shadow',
  'opacity',
  'visibility',
  'border-collapse',
  'border-spacing',
  'table-layout',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'font-variant-numeric',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-decoration-line',
  'text-transform',
  'white-space',
  'text-overflow',
  'vertical-align',
  'word-break',
  '-webkit-line-clamp',
  '-webkit-box-orient',
] as const;

function inlineFullTreeStylesAndState(source: Element, clone: Element) {
  const computed = window.getComputedStyle(source);

  if (source instanceof SVGElement && clone instanceof SVGElement) {
    if (source.tagName.toLowerCase() === 'svg') {
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const rect = source.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        clone.style.setProperty('width', `${rect.width}px`);
        clone.style.setProperty('height', `${rect.height}px`);
      }
      clone.style.setProperty('display', computed.getPropertyValue('display') || 'block');
      clone.style.setProperty('flex-shrink', computed.getPropertyValue('flex-shrink'));
    }
    for (const prop of SVG_STYLE_PROPS) {
      const val = computed.getPropertyValue(prop);
      if (val && val !== 'normal' && val !== 'auto' && val !== 'none') {
        clone.style.setProperty(prop, val);
      } else if ((prop === 'fill' || prop === 'stroke') && val === 'none') {
        clone.style.setProperty(prop, 'none');
      }
    }
    const markerEnd = source.getAttribute('marker-end');
    if (markerEnd) clone.setAttribute('marker-end', markerEnd);
  } else if (source instanceof HTMLElement && clone instanceof HTMLElement) {
    for (const prop of HTML_STYLE_PROPS) {
      const val = computed.getPropertyValue(prop);
      if (val !== '') {
        clone.style.setProperty(prop, val);
      }
    }

    // Preserve live form control states in cloned DOM
    if (source instanceof HTMLInputElement && clone instanceof HTMLInputElement) {
      clone.setAttribute('value', source.value);
      if (source.type === 'checkbox' || source.type === 'radio') {
        if (source.checked) {
          clone.setAttribute('checked', 'checked');
        } else {
          clone.removeAttribute('checked');
        }
      }
    } else if (source instanceof HTMLTextAreaElement && clone instanceof HTMLTextAreaElement) {
      clone.textContent = source.value;
    } else if (source instanceof HTMLSelectElement && clone instanceof HTMLSelectElement) {
      const srcOpts = source.options;
      const cloneOpts = clone.options;
      for (let i = 0; i < srcOpts.length && i < cloneOpts.length; i++) {
        if (srcOpts[i].selected) {
          cloneOpts[i].setAttribute('selected', 'selected');
        } else {
          cloneOpts[i].removeAttribute('selected');
        }
      }
    }
  }

  const srcChildren = source.children;
  const cloneChildren = clone.children;
  for (let i = 0; i < srcChildren.length && i < cloneChildren.length; i++) {
    inlineFullTreeStylesAndState(srcChildren[i], cloneChildren[i]);
  }
}

export interface FullLabCaptureOptions {
  filename: string;
  title: string;
  subtitle?: string;
  scale?: number;
}

export async function captureLabLayoutToPng(
  element: HTMLElement | null,
  options: FullLabCaptureOptions
): Promise<boolean> {
  if (!element) return false;

  const { filename, title, subtitle, scale = 2 } = options;
  const isDocDark = document.documentElement.classList.contains('dark');
  const bgColor = isDocDark ? '#0D1412' : '#F4F6F4';
  const cardBorder = isDocDark ? '#263832' : '#DCE3DF';
  const titleColor = isDocDark ? '#E8EFEA' : '#14201C';
  const subColor = isDocDark ? '#98ABA3' : '#4C5E57';

  const rect = element.getBoundingClientRect();
  const contentW = Math.max(1, Math.ceil(element.scrollWidth || rect.width));
  const contentH = Math.max(1, Math.ceil(element.scrollHeight || rect.height));

  const cloned = element.cloneNode(true) as HTMLElement;
  inlineFullTreeStylesAndState(element, cloned);

  // Strip interactive-only capture exclusions (e.g. elements marked data-capture-ignore="true")
  cloned.querySelectorAll('[data-capture-ignore="true"]').forEach((node) => node.remove());

  cloned.style.setProperty('width', `${contentW}px`);
  cloned.style.setProperty('height', `${contentH}px`);
  cloned.style.setProperty('margin', '0');
  cloned.style.setProperty('box-sizing', 'border-box');

  const xhtmlWrapper = document.createElementNS('http://www.w3.org/1999/xhtml', 'div');
  xhtmlWrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  xhtmlWrapper.style.cssText = `width:${contentW}px;height:${contentH}px;margin:0;padding:0;background:${bgColor};font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;`;

  const inlineStyle = document.createElementNS('http://www.w3.org/1999/xhtml', 'style');
  inlineStyle.textContent = `
    * { box-sizing: border-box; }
    input[type="range"].praxis-slider { -webkit-appearance: none; appearance: none; height: 8px; border-radius: 9999px; background: ${isDocDark ? '#273832' : '#DDE4E0'}; }
    input[type="range"].praxis-slider::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 18px; height: 18px; border-radius: 9999px; background: ${isDocDark ? '#1B2924' : '#FFFFFF'}; border: 2px solid ${isDocDark ? '#34D399' : '#115E4B'}; }
  `;
  xhtmlWrapper.appendChild(inlineStyle);
  xhtmlWrapper.appendChild(cloned);

  const svgNs = 'http://www.w3.org/2000/svg';
  const svgWrapper = document.createElementNS(svgNs, 'svg');
  svgWrapper.setAttribute('xmlns', svgNs);
  svgWrapper.setAttribute('width', String(contentW));
  svgWrapper.setAttribute('height', String(contentH));

  const foreignObj = document.createElementNS(svgNs, 'foreignObject');
  foreignObj.setAttribute('x', '0');
  foreignObj.setAttribute('y', '0');
  foreignObj.setAttribute('width', '100%');
  foreignObj.setAttribute('height', '100%');
  foreignObj.appendChild(xhtmlWrapper);
  svgWrapper.appendChild(foreignObj);

  const svgString = new XMLSerializer().serializeToString(svgWrapper);
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = (err) => reject(err);
    image.src = dataUrl;
  });

  const pad = 24;
  const bannerH = subtitle ? 64 : 46;
  const totalW = contentW + pad * 2;
  const totalH = contentH + bannerH + pad * 2;
  const effectiveScale = Math.min(scale, Math.max(1, 8000 / Math.max(1, totalH)));

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(totalW * effectiveScale);
  canvas.height = Math.round(totalH * effectiveScale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.scale(effectiveScale, effectiveScale);

  // Page backdrop
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, totalW, totalH);

  // Report Header
  ctx.fillStyle = titleColor;
  ctx.font = '700 18px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  ctx.fillText(title, pad, pad + 18);

  if (subtitle) {
    ctx.fillStyle = subColor;
    ctx.font = '500 12px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.fillText(subtitle, pad, pad + 38);
  }

  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, pad + bannerH - 10);
  ctx.lineTo(totalW - pad, pad + bannerH - 10);
  ctx.stroke();

  // Render full captured experiment layout
  ctx.drawImage(img, pad, pad + bannerH, contentW, contentH);

  const pngBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0)
  );
  if (!pngBlob) return false;

  const downloadUrl = URL.createObjectURL(pngBlob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(downloadUrl);
  return true;
}
