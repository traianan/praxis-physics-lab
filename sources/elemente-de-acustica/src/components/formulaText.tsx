export function formulaText(text: string) {
  return text.split(/([νT]_bătăi)/g).map((part, index) =>
    /^[νT]_bătăi$/.test(part) ? <span key={index}>{part[0]}<sub>bătăi</sub></span> : part
  );
}
