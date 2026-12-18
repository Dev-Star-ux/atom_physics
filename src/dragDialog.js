// Drag a dialog by its title bar. Position is for this session only.
export function bindDrag(modal, handle) {
  if (!modal || !handle) return;
  handle.classList.add('drag-handle');
  let drag = null;
  handle.addEventListener('pointerdown', function (e) {
    if (e.button != null && e.button !== 0) return;
    if (e.target && e.target.closest && e.target.closest('button, input, select, textarea, a')) return;
    const rect = modal.getBoundingClientRect();
    modal.style.position = 'fixed';
    modal.style.margin = '0';
    modal.style.right = 'auto';
    modal.style.bottom = 'auto';
    modal.style.left = rect.left + 'px';
    modal.style.top = rect.top + 'px';
    modal.style.width = rect.width + 'px';
    drag = { x: e.clientX, y: e.clientY, l: rect.left, t: rect.top };
    modal.classList.add('is-dragging');
    if (handle.setPointerCapture) handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', function (e) {
    if (!drag) return;
    const nx = drag.l + (e.clientX - drag.x);
    const ny = drag.t + (e.clientY - drag.y);
    const maxX = Math.max(8, window.innerWidth - 80);
    const maxY = Math.max(8, window.innerHeight - 48);
    modal.style.left = Math.max(8, Math.min(maxX, nx)) + 'px';
    modal.style.top = Math.max(8, Math.min(maxY, ny)) + 'px';
  });
  function endDrag(e) {
    if (!drag) return;
    drag = null;
    modal.classList.remove('is-dragging');
    if (e && handle.releasePointerCapture && e.pointerId != null) {
      try { handle.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
    }
  }
  handle.addEventListener('pointerup', endDrag);
  handle.addEventListener('pointercancel', endDrag);
}
