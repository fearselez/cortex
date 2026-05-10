/**
 * CORTEX — Toast Notification System
 */

let toastTimer = null;

export function showToast(message, type = '') {
  let toast = document.getElementById('cortex-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'cortex-toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }

  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.className = `toast ${type ? 'toast--' + type : ''}`;

  requestAnimationFrame(() => {
    toast.classList.add('toast--visible');
  });

  toastTimer = setTimeout(() => {
    toast.classList.remove('toast--visible');
  }, 2500);
}

/**
 * Format currency
 */
export function formatUSD(amount) {
  return '$' + Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
}

/**
 * Vibrate (if supported)
 */
export function vibrate(pattern = 50) {
  if ('vibrate' in navigator) {
    navigator.vibrate(pattern);
  }
}

/**
 * Format minutes to HH:MM
 */
export function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
