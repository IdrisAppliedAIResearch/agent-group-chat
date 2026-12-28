import fs from 'node:fs';

/** Where Chrome is: CHROME_PATH, or its usual place on this system. */
export function findChrome() {
  const found = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(file => file && fs.existsSync(file));
  if (!found) throw new Error('Chrome was not found. Set CHROME_PATH to its program file.');
  return found;
}
