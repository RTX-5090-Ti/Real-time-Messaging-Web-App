export function contextMenuPosition(row, viewport, menuHeight) {
  const margin = 12, gap = 8;
  const leftEdge = viewport.left + margin, topEdge = viewport.top + margin;
  const rightEdge = viewport.left + viewport.width - margin;
  const bottomEdge = viewport.top + viewport.height - margin;
  const width = Math.max(0, Math.min(row.width, rightEdge - leftEdge));
  const left = Math.max(leftEdge, Math.min(row.left, rightEdge - width));
  const height = Math.min(row.height, Math.max(0, bottomEdge - topEdge));
  const top = Math.max(topEdge, Math.min(row.top, bottomEdge - height));
  const below = Math.max(0, bottomEdge - (top + height + gap));
  const above = Math.max(0, top - gap - topEdge);
  const opensBelow = below >= menuHeight || below >= above;
  const maxHeight = opensBelow ? below : above;
  return { row: { left, top, width, height }, menu: {
    left, width: Math.min(280, width), maxHeight,
    top: opensBelow ? top + height + gap : top - gap - Math.min(menuHeight, maxHeight),
  }, placement: opensBelow ? "bottom" : "top" };
}
