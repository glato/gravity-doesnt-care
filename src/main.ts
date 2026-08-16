/**
 * Main entry point
 */

import { App } from './app';
import { Logger } from './core/Logger';

// Get canvas element
const canvas = document.getElementById('renderCanvas') as HTMLCanvasElement;

if (!canvas) {
  Logger.error('Main', 'Canvas element not found!');
  throw new Error('Canvas element not found');
}

// Create and initialize app
const app = new App(canvas);

app.initialize().catch((error) => {
  Logger.error('Main', 'Failed to start application', error);
  
  // Show error to user
  const loadingElement = document.getElementById('loading');
  if (loadingElement) {
    loadingElement.innerHTML = `
      <div style="color: #ff4444;">
        <h2>Error Loading Application</h2>
        <p>${error.message}</p>
        <p style="font-size: 12px; opacity: 0.7;">Check console for details</p>
      </div>
    `;
  }
});

// Handle page unload
window.addEventListener('beforeunload', () => {
  app.dispose();
});

// Export for debugging
(window as any).app = app;



