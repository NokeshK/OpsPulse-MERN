import '@testing-library/jest-dom/vitest';

// jsdom does not implement native HTMLDialogElement.showModal/close yet
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
}
