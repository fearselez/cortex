/**
 * CORTEX — Hash-Based SPA Router
 */

const routes = {};
let currentPage = null;

export function registerRoute(path, renderFn) {
  routes[path] = renderFn;
}

export function navigate(path) {
  window.location.hash = path;
}

export function getCurrentRoute() {
  return window.location.hash.slice(1) || '/';
}

export function initRouter(appEl) {
  async function handleRoute() {
    const path = getCurrentRoute();
    const renderFn = routes[path] || routes['/'];
    if (renderFn) {
      currentPage = path;
      const html = await renderFn();
      appEl.innerHTML = html;
      // Fire page-specific init
      window.dispatchEvent(new CustomEvent('page:mounted', { detail: { path } }));
    }
  }

  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}
