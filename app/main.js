// Start-up: open the workbook, then hand the page over to the router and keep it in step with every change.

import { openWorkbook, subscribe } from './core/store.js';
import { repaint, startRouter } from './core/router.js';
import { refreshHeader } from './ui/shell.js';

async function start() {
  await openWorkbook();
  refreshHeader();
  subscribe(() => {
    refreshHeader();
    repaint();
  });
  startRouter(document.getElementById('view'));
}

start();
