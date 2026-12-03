import { DEFAULT_SELECTIONS } from '../data/stopRatings.js';

const STORAGE_KEY = 'msc_sinfonia_guide_v5';

export function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.selections) {
      return {
        activeTab: saved.activeTab || 'dec13',
        portSubTab: 'stops',
        mobilePane: 'stops', // 'stops' | 'schedule' | 'map' | 'tips' | 'offline'
        tileStyle: saved.tileStyle || 'street',
        recommendedOrder: typeof saved.recommendedOrder === 'boolean' ? saved.recommendedOrder : true,
        selections: saved.selections
      };
    }
  } catch {
    // Ignore storage errors
  }

  return {
    activeTab: 'dec13',
    portSubTab: 'stops',
    mobilePane: 'stops',
    tileStyle: 'street',
    recommendedOrder: true,
    selections: JSON.parse(JSON.stringify(DEFAULT_SELECTIONS))
  };
}

export const state = loadState();

export function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        activeTab: state.activeTab,
        tileStyle: state.tileStyle,
        recommendedOrder: state.recommendedOrder,
        selections: state.selections
      })
    );
  } catch {
    // Ignore quota errors
  }
}

export function resetSelectionsToDefault() {
  state.selections = JSON.parse(JSON.stringify(DEFAULT_SELECTIONS));
  state.recommendedOrder = true;
  saveState();
}

export function isMobileViewport() {
  return window.innerWidth < 1024;
}
