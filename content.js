// Runs on studio.youtube.com. Fills title, description and tags.
// Includes in-page floating widget + automated wizard progression (Next 3x, Public, Publish, Close).

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const el = fn();
    if (el) return el;
    await sleep(150);
  }
  return null;
}

// Fill a contenteditable box (title / description)
async function fillEditable(box, text) {
  box.focus();
  await sleep(80);
  document.execCommand('selectAll', false, null);
  document.execCommand('delete', false, null);
  document.execCommand('insertText', false, text);
  box.dispatchEvent(new Event('input', { bubbles: true }));
}

function findTitleBox() {
  return (
    document.querySelector('#title-textarea #textbox') ||
    document.querySelector('ytcp-social-suggestions-textbox[id="title-textarea"] #textbox') ||
    document.querySelector('#textbox[aria-label*="title" i]')
  );
}

function findDescriptionBox() {
  return (
    document.querySelector('#description-textarea #textbox') ||
    document.querySelector('#textbox[aria-label*="description" i]')
  );
}

function findTagsInput() {
  return (
    document.querySelector('#tags-container input') ||
    document.querySelector('ytcp-form-input-container#tags-container input') ||
    document.querySelector('input[aria-label*="tag" i]')
  );
}

async function openAdvanced() {
  if (findTagsInput()) return;
  const toggle =
    document.querySelector('ytcp-video-metadata-editor ytcp-button#toggle-button') ||
    document.querySelector('#toggle-button');
  if (toggle) toggle.click();
}

async function fillTags(tags) {
  await openAdvanced();
  const input = await waitFor(findTagsInput, 4000);
  if (!input) return false;

  // Trim to YouTube's 500 character limit
  const kept = [];
  let total = 0;
  for (const t of tags) {
    if (total + t.length + 1 > 500) break;
    kept.push(t);
    total += t.length + 1;
  }

  input.scrollIntoView({ block: 'center' });
  input.focus();
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, kept.join(',') + ',');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
  await sleep(200);
  input.blur();
  return kept.length;
}

// Ensure "Not made for kids" is checked if audience selection is required
function ensureAudienceSelected() {
  const notForKids =
    document.querySelector('tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]') ||
    document.querySelector('tp-yt-paper-radio-button[name*="NOT_MFK"]');
  const forKids =
    document.querySelector('tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_MFK"]') ||
    document.querySelector('tp-yt-paper-radio-button[name*="MFK"]');

  const isChecked = (el) => el && (el.checked || el.getAttribute('aria-checked') === 'true');

  if (notForKids && !isChecked(notForKids) && !isChecked(forKids)) {
    notForKids.click();
  }
}

// Locate Next button in YouTube Studio wizard dialog
function findNextButton() {
  const btn =
    document.querySelector('ytcp-button#next-button') ||
    document.querySelector('#next-button') ||
    document.querySelector('ytcp-button[id="next-button"]');
  if (btn) return btn;

  const dialog = document.querySelector('ytcp-uploads-dialog') || document.querySelector('ytcp-video-metadata-editor');
  if (dialog) {
    const buttons = dialog.querySelectorAll('ytcp-button, button');
    for (const b of buttons) {
      const txt = (b.textContent || '').trim().toLowerCase();
      if (txt === 'next' || txt === 'tiếp theo' || txt === 'tiếp') return b;
    }
  }
  return null;
}

// Click Next button once it is ready/enabled
async function clickNextStep(timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    ensureAudienceSelected();
    const btn = findNextButton();
    if (btn) {
      const isDisabled =
        btn.disabled ||
        btn.getAttribute('aria-disabled') === 'true' ||
        btn.classList.contains('disabled');
      if (!isDisabled) {
        btn.scrollIntoView({ block: 'center' });
        btn.click();
        return true;
      }
    }
    await sleep(250);
  }
  return false;
}

// Locate Public radio button in Visibility step
function findPublicRadio() {
  return (
    document.querySelector('tp-yt-paper-radio-button[name="PUBLIC"]') ||
    document.querySelector('tp-yt-paper-radio-button#public-radio') ||
    document.querySelector('#privacy-radios tp-yt-paper-radio-button[name="PUBLIC"]') ||
    document.querySelector('ytcp-video-visibility-select tp-yt-paper-radio-button[name="PUBLIC"]') ||
    document.querySelector('tp-yt-paper-radio-button[aria-label*="Public" i]') ||
    document.querySelector('tp-yt-paper-radio-button[aria-label*="Công khai" i]')
  );
}

// Click Public visibility radio button
async function selectPublicVisibility(timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const radio = findPublicRadio();
    if (radio) {
      radio.scrollIntoView({ block: 'center' });
      radio.click();
      radio.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    }
    await sleep(250);
  }
  return false;
}

// Locate Publish button (#done-button) on the Visibility step
function findPublishButton() {
  const btn =
    document.querySelector('ytcp-button#done-button') ||
    document.querySelector('#done-button') ||
    document.querySelector('ytcp-button[id="done-button"]') ||
    document.querySelector('ytcp-button[aria-label*="Publish" i]') ||
    document.querySelector('ytcp-button[aria-label*="Xuất bản" i]');
  if (btn) return btn;

  const dialog = document.querySelector('ytcp-uploads-dialog') || document.querySelector('ytcp-video-metadata-editor');
  if (dialog) {
    const buttons = dialog.querySelectorAll('ytcp-button, button');
    for (const b of buttons) {
      const txt = (b.textContent || '').trim().toLowerCase();
      if (txt === 'publish' || txt === 'xuất bản' || txt === 'save' || txt === 'lưu') {
        return b;
      }
    }
  }
  return null;
}

// Click Publish button with generous ready-check timeout
async function clickPublishButton(timeout = 15000, onProgress = () => {}) {
  const start = Date.now();
  onProgress('Waiting for Publish button to be ready...');

  while (Date.now() - start < timeout) {
    const btn = findPublishButton();
    if (btn) {
      const isDisabled =
        btn.disabled ||
        btn.getAttribute('aria-disabled') === 'true' ||
        btn.classList.contains('disabled');
      if (!isDisabled) {
        await sleep(350);
        btn.scrollIntoView({ block: 'center' });
        const target = btn.querySelector('button') || btn;
        target.focus();
        target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
        target.click();
        return true;
      }
    }
    await sleep(300);
  }
  return false;
}

// Locate the "Video published" modal dialog
function findPublishedDialog() {
  const shareDialog = document.querySelector('ytcp-video-share-dialog');
  if (shareDialog && shareDialog.offsetParent !== null) {
    return shareDialog;
  }

  const dialogs = document.querySelectorAll('ytcp-dialog, [role="dialog"], tp-yt-paper-dialog');
  for (const d of dialogs) {
    if (d.offsetParent !== null && d.style.display !== 'none') {
      const text = (d.textContent || '').toLowerCase();
      if (text.includes('video published') || text.includes('đã xuất bản') || text.includes('published')) {
        return d;
      }
    }
  }

  return null;
}

// Locate Close button inside the "Video published" modal dialog
function findCloseButtonInDialog(dialog) {
  if (!dialog) return null;

  // 1. Bottom-right "Close" action button
  const closeBtn =
    dialog.querySelector('ytcp-button#close-button') ||
    dialog.querySelector('#close-button') ||
    dialog.querySelector('ytcp-button[id="close-button"]');
  if (closeBtn) return closeBtn;

  // 2. Search by text "Close" or "Đóng"
  const buttons = dialog.querySelectorAll('ytcp-button, button');
  for (const b of buttons) {
    const txt = (b.textContent || '').trim().toLowerCase();
    if (txt === 'close' || txt === 'đóng') {
      return b;
    }
  }

  // 3. Fallback: Top-right 'X' icon button
  const xBtn = dialog.querySelector('ytcp-icon-button#close-button') || dialog.querySelector('[aria-label*="Close" i]');
  if (xBtn) return xBtn;

  return null;
}

// Wait for "Video published" dialog to appear, then wait a 2-second buffer before clicking Close
async function waitAndClickPublishedClose(maxWaitMs = 45000, postAppearDelayMs = 2000, onProgress = () => {}) {
  const start = Date.now();
  let dialog = null;
  let closeBtn = null;

  onProgress('Waiting for video to publish (YouTube server processing)...');

  // 1. Poll for the modal with up to 45 seconds timeout
  while (Date.now() - start < maxWaitMs) {
    dialog = findPublishedDialog();
    if (dialog) {
      closeBtn = findCloseButtonInDialog(dialog);
      if (closeBtn) {
        break; // Modal detected!
      }
    }
    await sleep(400);
  }

  if (!dialog || !closeBtn) {
    return false; // Dialog did not appear in time
  }

  // 2. Wait 2 seconds as requested after modal appears so YouTube finishes state transition
  onProgress('Video published! Waiting 2s before closing modal...');
  await sleep(postAppearDelayMs);

  function triggerClick(el) {
    el.scrollIntoView({ block: 'center' });
    const target = el.querySelector('button') || el;
    target.focus();
    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
    target.click();
  }

  triggerClick(closeBtn);

  // 3. Verification: if modal remains after 1.5s, trigger click again
  await sleep(1500);
  const stillOpen = findPublishedDialog();
  if (stillOpen) {
    const retryBtn = findCloseButtonInDialog(stillOpen);
    if (retryBtn) {
      triggerClick(retryBtn);
      await sleep(1000);
    }
  }

  return true;
}

// Full Wizard Automation: Click Next 3x, select Public, click Publish, wait for modal, and click Close
async function advanceAndPublish(onProgress = () => {}) {
  const report = [];
  await sleep(600);

  // If already at visibility step, skip next clicks
  if (!findPublicRadio()) {
    ensureAudienceSelected();

    // Click Next up to 3 times (Step 1 -> 2 -> 3 -> 4)
    for (let step = 1; step <= 3; step++) {
      onProgress(`Clicking Next (${step} of 3)...`);
      const clicked = await clickNextStep(8000);
      if (!clicked) {
        if (findPublicRadio()) break;
        return { ok: false, report: `Failed clicking Next (step ${step})` };
      }
      report.push(`Next ${step}`);
      await sleep(1000);

      if (findPublicRadio()) {
        break;
      }
    }
  }

  // 1. Select Public radio
  onProgress('Selecting Public visibility...');
  const pubSelected = await selectPublicVisibility(8000);
  if (!pubSelected) {
    return { ok: false, report: report.join(' → ') + ' (Public radio NOT found)' };
  }
  report.push('Public');
  await sleep(1000); // Wait after selecting Public

  // 2. Click Publish button
  onProgress('Clicking Publish button...');
  const pubClicked = await clickPublishButton(15000, onProgress);
  if (!pubClicked) {
    return { ok: false, report: report.join(' → ') + ' (Publish button NOT found or disabled)' };
  }
  report.push('Published');

  // 3. Wait for "Video published" modal (up to 45s) and wait 2s before clicking Close
  const closed = await waitAndClickPublishedClose(45000, 2000, onProgress);
  if (closed) {
    report.push('Closed');
  } else {
    report.push('(Publish confirmed, close manually if dialog remains)');
  }

  return { ok: true, report: report.join(' → ') };
}

async function fillAll(data) {
  if (!data) return { ok: false, error: 'No video metadata provided' };
  const report = [];

  const titleBox = await waitFor(findTitleBox);
  if (titleBox) {
    await fillEditable(titleBox, (data.title || '').slice(0, 100));
    report.push('title');
  } else report.push('title NOT found');

  const descBox = await waitFor(findDescriptionBox);
  if (descBox) {
    await fillEditable(descBox, (data.description || '').slice(0, 5000));
    report.push('description');
  } else report.push('description NOT found');

  if (data.tags && data.tags.length) {
    const n = await fillTags(data.tags);
    report.push(n ? `${n} tags` : 'tags NOT found');
  }

  const ok = !report.some((r) => r.includes('NOT'));
  return { ok, report: report.join(', '), error: ok ? null : 'Some fields were not found: ' + report.join(', ') };
}

// Runtime message listener (from popup)
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'fill') {
    (async () => {
      try {
        const fillRes = await fillAll(msg.data);
        if (!fillRes.ok) return sendResponse(fillRes);

        // If autoPublic requested, also navigate wizard to Public, Publish, and Close
        if (msg.autoPublic) {
          const advRes = await advanceAndPublish();
          return sendResponse({
            ok: advRes.ok,
            report: fillRes.report + ' → ' + advRes.report,
            error: advRes.ok ? null : advRes.report
          });
        }
        return sendResponse(fillRes);
      } catch (err) {
        return sendResponse({ ok: false, error: String(err) });
      }
    })();
    return true; // async response
  }

  if (msg && msg.type === 'advanceToPublic') {
    advanceAndPublish()
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true; // async response
  }

  if (msg && msg.type === 'setWidgetVisibility') {
    const hostEl = document.getElementById('ytmf-host');
    if (hostEl) {
      hostEl.style.display = msg.visible ? 'block' : 'none';
    }
    chrome.storage.local.set({ showFloatingWidget: !!msg.visible });
    sendResponse({ ok: true, visible: !!msg.visible });
    return;
  }

  if (msg && msg.type === 'startDraftProcessor') {
    runAutoDraftProcessor((progressMsg) => {
      updateWidgetStatus(progressMsg, '');
    })
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true; // async
  }

  if (msg && msg.type === 'stopDraftProcessor') {
    stopDraftProcessor();
    updateWidgetStatus('Draft processor stopped.', '');
    sendResponse({ ok: true, stopped: true });
    return;
  }

  if (msg && msg.type === 'scanDrafts') {
    const drafts = scanDraftsOnPage();
    const matched = drafts.filter((d) => d.matched);
    sendResponse({ ok: true, total: drafts.length, matched: matched.length });
    return;
  }
});

/* ==========================================================================
   Draft Video Auto-Detection and Title Number Matching
   ========================================================================== */

let loadedVideos = [];
let currentIndex = 0;
let autoNext = true;
let autoPublic = true;
let updateWidgetStatus = () => {};
let updateWidgetUI = () => {};
let updateDraftBadgeUI = () => {};

function cleanAlphaNum(str) {
  return (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function extractPrimaryNumber(str) {
  if (!str) return null;
  const s = String(str);
  // Match prefixes like: Short Ep21, Short_Ep21, Episode 21, Ep21, Short 21, Part 21, #21, Row 21
  const m = s.match(/(?:short[\s_]*ep|episode|short|ep|part|p|row|video|#)\s*([0-9]+)/i);
  if (m) return parseInt(m[1], 10);
  // Match any standalone number
  const any = s.match(/\b([0-9]+)\b/);
  return any ? parseInt(any[1], 10) : null;
}

function tokenize(str) {
  return (str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function findMatchingVideo(draftTitle, videos = loadedVideos) {
  if (!draftTitle || !Array.isArray(videos) || !videos.length) return null;
  const draftNum = extractPrimaryNumber(draftTitle);
  const cleanDraft = cleanAlphaNum(draftTitle);

  // 1. MATCH BY FILENAME (exact or normalized match, e.g. "Short_Ep21_IKilledTheMainPlayer.mp4")
  for (let i = 0; i < videos.length; i++) {
    const v = videos[i];
    if (v && v.filename) {
      const cleanFile = cleanAlphaNum(String(v.filename).replace(/\.[^.]+$/, ''));
      if (cleanDraft && cleanFile && (cleanDraft === cleanFile || cleanDraft.includes(cleanFile) || cleanFile.includes(cleanDraft))) {
        return {
          video: v,
          index: i,
          rowNumber: i + 1,
          score: 1000,
          matchedBy: `Filename: ${v.filename}`
        };
      }
    }
  }

  // 2. MATCH BY EXPLICIT EPISODE FIELD (e.g. "episode": 21 or "ep": 21)
  if (draftNum !== null) {
    for (let i = 0; i < videos.length; i++) {
      const v = videos[i];
      if (v && (v.episode !== undefined || v.ep !== undefined)) {
        const epVal = parseInt(v.episode !== undefined ? v.episode : v.ep, 10);
        if (!isNaN(epVal) && epVal === draftNum) {
          return {
            video: v,
            index: i,
            rowNumber: i + 1,
            score: 950,
            matchedBy: `Episode #${epVal}`
          };
        }
      }
    }
  }

  // 3. MATCH BY EPISODE NUMBER IN TAGS, DESCRIPTION, OR TITLE (e.g. tags: ["Episode 21"] or "...Episode 21...")
  if (draftNum !== null) {
    for (let i = 0; i < videos.length; i++) {
      const v = videos[i];
      if (!v) continue;
      const allText = [v.title, (v.tags || []).join(' '), v.description].join(' ');
      const nums = [...allText.matchAll(/(?:short[\s_]*ep|episode|short|ep|part|#|\b)\s*([0-9]+)\b/gi)].map((m) => parseInt(m[1], 10));
      if (nums.includes(draftNum)) {
        return {
          video: v,
          index: i,
          rowNumber: i + 1,
          score: 900,
          matchedBy: `Episode #${draftNum} in tags/description`
        };
      }
    }
  }

  // 4. DIRECT 1-BASED ROW INDEX (e.g. Draft #1 -> Row 1)
  if (draftNum !== null && draftNum >= 1 && draftNum <= videos.length) {
    const idx = draftNum - 1;
    return {
      video: videos[idx],
      index: idx,
      rowNumber: draftNum,
      score: 800,
      matchedBy: `Row #${draftNum}`
    };
  }

  // 5. OFFSET ROW INDEX (e.g. list covers Ep 21-40; draft is Ep 25 -> index = 25 - 21 = 4)
  if (draftNum !== null && videos.length > 0) {
    const firstV = videos[0];
    const firstEp = firstV.episode !== undefined
      ? parseInt(firstV.episode, 10)
      : extractPrimaryNumber([firstV.title, (firstV.tags || []).join(' '), firstV.description].join(' '));
    if (firstEp !== null && !isNaN(firstEp)) {
      const offsetIndex = draftNum - firstEp;
      if (offsetIndex >= 0 && offsetIndex < videos.length) {
        return {
          video: videos[offsetIndex],
          index: offsetIndex,
          rowNumber: offsetIndex + 1,
          score: 750,
          matchedBy: `Offset (Ep ${draftNum} -> Row #${offsetIndex + 1})`
        };
      }
    }
  }

  // 6. FALLBACK: TEXT / KEYWORD SIMILARITY
  const draftTokens = new Set(tokenize(draftTitle));
  let best = null;
  let bestScore = -1;

  videos.forEach((v, idx) => {
    let score = 0;
    const vTokens = tokenize([v.title, (v.tags || []).join(' '), v.filename || ''].join(' '));
    let overlap = 0;
    for (const t of vTokens) {
      if (draftTokens.has(t)) overlap++;
    }
    score += overlap * 10;

    const cleanV = cleanAlphaNum(v.title || '');
    if (cleanDraft && cleanV && (cleanV.includes(cleanDraft) || cleanDraft.includes(cleanV))) {
      score += 40;
    }

    if (score > bestScore && score >= 20) {
      bestScore = score;
      best = {
        video: v,
        index: idx,
        rowNumber: idx + 1,
        score,
        matchedBy: 'Text keyword overlap'
      };
    }
  });

  return best;
}

function isDraftRow(row) {
  if (!row) return false;
  // 1. Direct edit-draft button or link
  if (row.querySelector('.edit-draft-button, #edit-draft-button, ytcp-button.edit-draft-button')) {
    return true;
  }
  // 2. Check visibility cell or row text for "Draft" / "Bản nháp"
  const visCell = row.querySelector('ytcp-video-list-cell-visibility, [cell-id="visibility"], .cell-body-visibility');
  const text = (visCell ? visCell.textContent : row.textContent || '').toLowerCase();
  if (text.includes('draft') || text.includes('bản nháp')) {
    return true;
  }
  return false;
}

function scanDraftsOnPage(videos = loadedVideos) {
  const rows = Array.from(document.querySelectorAll('ytcp-video-row'));
  const drafts = [];

  for (const row of rows) {
    if (!isDraftRow(row)) continue;

    const titleEl = row.querySelector('#video-title, a#video-title, .video-title, [id="video-title"], a.ytcp-video-list-cell-video');
    let title = (titleEl ? titleEl.textContent : '').trim();
    if (!title) continue;

    // Clean subtext if present (e.g. newline or 'Add description')
    if (title.includes('\n')) {
      title = title.split('\n')[0].trim();
    }
    title = title.replace(/\s*(?:Add description|Thêm nội dung mô tả)\s*$/i, '').trim();

    const match = findMatchingVideo(title, videos);

    drafts.push({
      row,
      title,
      matched: !!match,
      matchData: match ? match.video : null,
      matchIndex: match ? match.index : -1,
      rowNumber: match ? (match.rowNumber || match.index + 1) : -1,
      matchScore: match ? match.score : 0,
      matchedBy: match ? match.matchedBy : null
    });
  }

  // Sort ascending by row number (1 -> 2 -> 3 -> 4 ...) so lower rows run first
  drafts.sort((a, b) => {
    if (a.matchIndex === -1 && b.matchIndex === -1) return 0;
    if (a.matchIndex === -1) return 1;
    if (b.matchIndex === -1) return -1;
    return a.matchIndex - b.matchIndex;
  });

  return drafts;
}

async function clickEditDraft(row) {
  if (!row) return false;
  const editBtn =
    row.querySelector('.edit-draft-button') ||
    row.querySelector('#edit-draft-button') ||
    row.querySelector('ytcp-button.edit-draft-button') ||
    row.querySelector('a#video-title') ||
    row.querySelector('#video-title') ||
    row.querySelector('ytcp-icon-button[icon="icons:create"]') ||
    row.querySelector('[aria-label*="draft" i]') ||
    row.querySelector('[aria-label*="nháp" i]');

  if (!editBtn) return false;

  row.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
  row.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  row.scrollIntoView({ block: 'center', behavior: 'smooth' });
  await sleep(350);

  const target = editBtn.querySelector('button') || editBtn.querySelector('a') || editBtn;
  target.focus();
  target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
  target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
  target.click();
  return true;
}

async function waitForUploadWizard(timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const titleBox = findTitleBox();
    if (titleBox && titleBox.offsetParent !== null) {
      return titleBox;
    }
    await sleep(400);
  }
  return null;
}

let isDraftProcessingActive = false;

function stopDraftProcessor() {
  isDraftProcessingActive = false;
}

async function runAutoDraftProcessor(onProgress = () => {}) {
  if (isDraftProcessingActive) {
    onProgress('Draft auto-processor is already running.');
    return { ok: false, error: 'Already running' };
  }
  if (!loadedVideos || !loadedVideos.length) {
    onProgress('No videos loaded. Please import metadata in the extension popup first.');
    return { ok: false, error: 'No videos loaded' };
  }

  isDraftProcessingActive = true;
  let processedCount = 0;

  try {
    // Case 1: Check if upload dialog is ALREADY open on screen
    const openTitleBox = findTitleBox();
    if (openTitleBox && openTitleBox.offsetParent !== null) {
      const currentTitle = (openTitleBox.textContent || openTitleBox.innerText || '').trim();
      onProgress(`Dialog open ("${currentTitle.slice(0, 30)}..."). Matching data...`);
      const match = findMatchingVideo(currentTitle, loadedVideos) || { video: loadedVideos[currentIndex], index: currentIndex };
      if (match && match.video) {
        currentIndex = match.index;
        chrome.storage.local.set({ index: currentIndex });
        updateWidgetUI();

        onProgress(`Matched Row #${match.index + 1}. Filling metadata...`);
        const fillRes = await fillAll(match.video);
        if (fillRes.ok) {
          if (autoPublic) {
            onProgress('Advancing wizard & publishing...');
            const advRes = await advanceAndPublish(onProgress);
            if (!advRes.ok) {
              onProgress(`Wizard error: ${advRes.report}`);
              return { ok: false, error: advRes.report };
            }
          }
          processedCount++;
          onProgress(`✓ Successfully completed open draft (#${match.index + 1})!`);
        } else {
          onProgress(`Failed filling fields: ${fillRes.error}`);
          return { ok: false, error: fillRes.error };
        }
      }
      return { ok: true, count: processedCount };
    }

    // Case 2: Scan YouTube Studio video table for draft rows
    while (isDraftProcessingActive) {
      const drafts = scanDraftsOnPage();
      const matchedDrafts = drafts.filter((d) => d.matched);

      if (!matchedDrafts.length) {
        if (!drafts.length) {
          onProgress('No draft videos found. Go to YouTube Studio > Content tab.');
        } else {
          onProgress(`Found ${drafts.length} draft(s), but none matched loaded titles/numbers.`);
        }
        break;
      }

      // Sort ascending by row number: 1 -> 2 -> 3 -> 4 ...
      matchedDrafts.sort((a, b) => a.matchIndex - b.matchIndex);

      // Process the lowest row number first
      const targetDraft = matchedDrafts[0];
      onProgress(`Processing [${processedCount + 1}] "${targetDraft.title.slice(0, 28)}..." → Row #${targetDraft.matchIndex + 1} (${targetDraft.matchedBy})`);

      // Sync active index
      currentIndex = targetDraft.matchIndex;
      chrome.storage.local.set({ index: currentIndex });
      updateWidgetUI();

      // Click Edit Draft
      const clicked = await clickEditDraft(targetDraft.row);
      if (!clicked) {
        onProgress(`Could not click Edit on draft: "${targetDraft.title}".`);
        break;
      }

      // Wait for wizard dialog
      onProgress('Waiting for edit dialog to open...');
      const titleBox = await waitForUploadWizard(15000);
      if (!titleBox) {
        onProgress('Upload dialog did not open. Aborting.');
        break;
      }

      await sleep(1000); // settle buffer

      // Fill metadata
      onProgress(`Filling metadata from Row #${targetDraft.matchIndex + 1}...`);
      const fillRes = await fillAll(targetDraft.matchData);
      if (!fillRes.ok) {
        onProgress(`Error filling fields: ${fillRes.error}`);
        break;
      }

      // Advance wizard, Public, Publish, Close
      if (autoPublic) {
        onProgress('Advancing wizard to Public, Publishing, and Closing...');
        const advRes = await advanceAndPublish(onProgress);
        if (!advRes.ok) {
          onProgress(`Wizard step error: ${advRes.report}`);
          break;
        }
      }

      processedCount++;
      onProgress(`✓ Completed draft [${processedCount}]! Waiting for table to refresh...`);

      // Wait for dialog dismissal and table refresh
      await sleep(3500);

      if (!isDraftProcessingActive) break;
    }

    onProgress(`✓ Finished processing ${processedCount} draft video(s)!`);
    return { ok: true, count: processedCount };
  } catch (err) {
    onProgress(`Draft processor error: ${err.message}`);
    return { ok: false, error: err.message };
  } finally {
    isDraftProcessingActive = false;
  }
}

/* ==========================================================================
   In-Page Floating Selector Widget on YouTube Studio
   ========================================================================== */

function initFloatingWidget() {
  if (document.getElementById('ytmf-host')) return;

  const host = document.createElement('div');
  host.id = 'ytmf-host';
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });
  const logoUrl = chrome.runtime.getURL('icons/icon32.png');

  shadow.innerHTML = `
    <style>
      :host {
        all: initial;
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 2147483647;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 12px;
        color: #f4f4f5;
        user-select: none;
      }
      * {
        box-sizing: border-box;
      }

      /* Floating Card */
      .card {
        width: 330px;
        background: #141418;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 10px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.65);
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        backdrop-filter: blur(8px);
      }

      /* Header */
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        cursor: move;
        padding-bottom: 6px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 7px;
        font-weight: 600;
        font-size: 12px;
        color: #ffffff;
      }
      .brand-logo-img {
        width: 17px;
        height: 17px;
        border-radius: 3.5px;
        display: block;
        box-shadow: 0 1px 4px rgba(220, 38, 38, 0.35);
      }
      .header-actions {
        display: flex;
        gap: 4px;
      }
      .icon-btn {
        background: transparent;
        border: 0;
        color: #a1a1aa;
        cursor: pointer;
        font-size: 14px;
        width: 22px;
        height: 22px;
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .icon-btn:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #ffffff;
      }
      .icon-btn.close:hover {
        background: rgba(239, 68, 68, 0.2);
        color: #ef4444;
      }

      /* Video Select Row */
      .select-label {
        font-size: 10.5px;
        color: #a1a1aa;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        font-weight: 600;
      }
      select {
        width: 100%;
        height: 30px;
        background: #202026;
        color: #ffffff;
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 6px;
        padding: 0 8px;
        font-size: 12px;
        outline: none;
        cursor: pointer;
        text-overflow: ellipsis;
        white-space: nowrap;
        overflow: hidden;
      }
      select:focus {
        border-color: #dc2626;
      }
      option {
        background: #18181c;
        color: #ffffff;
      }

      /* Quick Preview */
      .snippet {
        background: #1c1c22;
        border: 1px solid rgba(255, 255, 255, 0.06);
        border-radius: 6px;
        padding: 8px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .snippet-title {
        color: #ffffff;
        font-weight: 500;
        line-height: 1.35;
        font-size: 11.5px;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .snippet-meta {
        font-size: 10px;
        color: #8b8b94;
        display: flex;
        align-items: center;
        gap: 8px;
        font-family: ui-monospace, Menlo, Consolas, monospace;
      }

      /* Stepper & Options */
      .nav-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .btn-group {
        display: flex;
        gap: 4px;
      }
      .nav-btn {
        height: 24px;
        padding: 0 8px;
        background: #24242c;
        color: #e4e4e7;
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 4px;
        font-size: 11px;
        cursor: pointer;
      }
      .nav-btn:hover:not(:disabled) {
        background: #2e2e38;
      }
      .nav-btn:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }

      .toggles-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 2px 0;
      }
      .auto-label {
        font-size: 11px;
        color: #a1a1aa;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        cursor: pointer;
      }
      .auto-label input {
        accent-color: #dc2626;
        cursor: pointer;
      }

      /* Action Buttons */
      .actions-group {
        display: flex;
        gap: 6px;
      }
      .fill-btn {
        flex: 1;
        height: 34px;
        background: #dc2626;
        color: #ffffff;
        font-weight: 600;
        font-size: 12px;
        border: 0;
        border-radius: 6px;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        transition: background 140ms ease, transform 80ms ease;
      }
      .fill-btn:hover:not(:disabled) {
        background: #b91c1c;
      }
      .fill-btn:active:not(:disabled) {
        transform: scale(0.98);
      }
      .fill-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .secondary-btn {
        height: 34px;
        padding: 0 10px;
        background: #22222a;
        color: #e4e4e7;
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 6px;
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 5px;
        white-space: nowrap;
      }
      .secondary-btn:hover:not(:disabled) {
        background: #2b2b34;
        border-color: rgba(255, 255, 255, 0.18);
      }

      /* Status */
      .status {
        min-height: 16px;
        font-size: 11px;
        color: #a1a1aa;
        text-align: center;
        line-height: 1.35;
      }
      .status.ok {
        color: #22c55e;
        font-weight: 500;
      }
      .status.err {
        color: #ef4444;
      }

      /* Minimized Pill Badge */
      .pill {
        display: none;
        background: #141418;
        border: 1px solid rgba(255, 255, 255, 0.18);
        border-radius: 20px;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
        padding: 4px 6px 4px 10px;
        align-items: center;
        gap: 6px;
        transition: transform 120ms ease, background 120ms ease, border-color 120ms ease;
      }
      .pill:hover {
        background: #202026;
        border-color: rgba(255, 255, 255, 0.28);
      }
      .pill-body {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
      }
      .pill-text {
        font-weight: 600;
        font-size: 11.5px;
        color: #ffffff;
      }
      .pill-count {
        font-size: 10.5px;
        font-family: ui-monospace, Menlo, Consolas, monospace;
        color: #a1a1aa;
        background: #22222a;
        padding: 1px 6px;
        border-radius: 10px;
      }
      .pill-close-btn {
        background: transparent;
        border: 0;
        color: #71717a;
        cursor: pointer;
        font-size: 14px;
        line-height: 1;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        margin-left: 2px;
        transition: background 120ms ease, color 120ms ease;
      }
      .pill-close-btn:hover {
        background: rgba(239, 68, 68, 0.2);
        color: #ef4444;
      }

      /* Draft Auto-Detection Section */
      .draft-box {
        background: #18181f;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 6px;
        padding: 8px 10px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .draft-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .draft-info {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .draft-label {
        font-size: 11px;
        font-weight: 600;
        color: #e4e4e7;
      }
      .draft-badge {
        font-size: 10px;
        font-family: ui-monospace, Menlo, Consolas, monospace;
        color: #a1a1aa;
        background: #272730;
        padding: 1px 6px;
        border-radius: 10px;
        white-space: nowrap;
      }
      .draft-badge.active {
        color: #22c55e;
        background: rgba(34, 197, 94, 0.15);
      }
      .draft-scan-btn {
        background: transparent;
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #a1a1aa;
        font-size: 10px;
        font-weight: 500;
        padding: 2px 7px;
        border-radius: 4px;
        cursor: pointer;
        transition: background 120ms ease, color 120ms ease;
      }
      .draft-scan-btn:hover {
        background: rgba(255, 255, 255, 0.08);
        color: #ffffff;
      }
      .draft-actions {
        display: flex;
        gap: 6px;
      }
      .draft-run-btn {
        flex: 1;
        height: 28px;
        background: #22222a;
        border: 1px solid rgba(220, 38, 38, 0.4);
        color: #fca5a5;
        border-radius: 5px;
        font-size: 11.5px;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        cursor: pointer;
        transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
      }
      .draft-run-btn:hover:not(:disabled) {
        background: rgba(220, 38, 38, 0.2);
        border-color: #dc2626;
        color: #ffffff;
      }
      .draft-stop-btn {
        height: 28px;
        padding: 0 10px;
        background: #7f1d1d;
        border: 1px solid #ef4444;
        color: #ffffff;
        border-radius: 5px;
        font-size: 11.5px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 5px;
        cursor: pointer;
      }
      .draft-stop-btn:hover {
        background: #991b1b;
      }
    </style>

    <div class="card" id="ytmf-card">
      <div class="header" id="ytmf-header" title="Drag to move">
        <div class="brand">
          <img src="${logoUrl}" class="brand-logo-img" alt="Logo">
          <span>YouTube Meta Filler</span>
        </div>
        <div class="header-actions">
          <button class="icon-btn" id="ytmf-min-btn" title="Minimize">–</button>
          <button class="icon-btn close" id="ytmf-close-btn" title="Close this tool (re-open anytime from extension popup)">×</button>
        </div>
      </div>

      <div>
        <div class="select-label" style="margin-bottom: 4px;">Select Video:</div>
        <select id="ytmf-select">
          <option value="-1">No videos loaded</option>
        </select>
      </div>

      <div class="snippet" id="ytmf-snippet">
        <div class="snippet-title" id="ytmf-snippet-title">No video selected</div>
        <div class="snippet-meta">
          <span id="ytmf-meta-chars">0 chars</span> &bull;
          <span id="ytmf-meta-tags">0 tags</span>
        </div>
      </div>

      <div class="nav-row">
        <div class="btn-group">
          <button class="nav-btn" id="ytmf-prev">&lt; Prev</button>
          <button class="nav-btn" id="ytmf-next">Next &gt;</button>
        </div>
        <div class="snippet-meta">Upload Wizard</div>
      </div>

      <div class="toggles-row">
        <label class="auto-label" title="Automatically advance to the next video in your file">
          <input type="checkbox" id="ytmf-auto" checked>
          <span>Auto-next</span>
        </label>
        <label class="auto-label" title="Automatically click Next 3x, select Public, click Publish, wait 2s, and click Close">
          <input type="checkbox" id="ytmf-auto-public" checked>
          <span>Auto-Publish</span>
        </label>
      </div>

      <div class="actions-group">
        <button class="fill-btn" id="ytmf-fill-btn" title="Fill metadata (+ Next 3x, Public, Publish, Close if Auto-Publish enabled)">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          Fill & Publish
        </button>
        <button class="secondary-btn" id="ytmf-next-public-btn" title="Only navigate wizard: Next 3x, select Public, click Publish, wait 2s, and click Close">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4l10 8-10 8V4zM19 5v14"/></svg>
          Publish & Close
        </button>
      </div>

      <!-- Draft Auto-Detection Section -->
      <div class="draft-box" id="ytmf-draft-box">
        <div class="draft-row">
          <div class="draft-info">
            <span class="draft-label">Draft Auto-Match</span>
            <span class="draft-badge" id="ytmf-draft-badge">Scan</span>
          </div>
          <button class="draft-scan-btn" id="ytmf-draft-scan" type="button" title="Scan YouTube video list for draft videos">Scan</button>
        </div>
        <div class="draft-actions">
          <button class="draft-run-btn" id="ytmf-draft-run-btn" type="button" title="Auto-detect draft numbers (e.g. Short 15), match to Row #15, edit, fill, and publish">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            Auto-Publish Drafts
          </button>
          <button class="draft-stop-btn" id="ytmf-draft-stop-btn" type="button" style="display: none;" title="Stop draft automation">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12"/></svg>
            Stop
          </button>
        </div>
      </div>

      <div class="status" id="ytmf-status">Ready</div>
    </div>

    <div class="pill" id="ytmf-pill">
      <div class="pill-body" id="ytmf-pill-expand" title="Click to expand YouTube Meta Filler">
        <img src="${logoUrl}" class="brand-logo-img" alt="Logo">
        <span class="pill-text">Meta Filler</span>
        <span class="pill-count" id="ytmf-pill-count">-</span>
      </div>
      <button class="pill-close-btn" id="ytmf-pill-close" title="Close this tool (re-open anytime from extension popup)">×</button>
    </div>
  `;

  // Element handles inside shadow root
  const cardEl = shadow.getElementById('ytmf-card');
  const pillEl = shadow.getElementById('ytmf-pill');
  const pillExpandEl = shadow.getElementById('ytmf-pill-expand');
  const pillCloseBtn = shadow.getElementById('ytmf-pill-close');
  const headerEl = shadow.getElementById('ytmf-header');
  const selectEl = shadow.getElementById('ytmf-select');
  const snippetTitle = shadow.getElementById('ytmf-snippet-title');
  const metaChars = shadow.getElementById('ytmf-meta-chars');
  const metaTags = shadow.getElementById('ytmf-meta-tags');
  const fillBtn = shadow.getElementById('ytmf-fill-btn');
  const nextPubBtn = shadow.getElementById('ytmf-next-public-btn');
  const prevBtn = shadow.getElementById('ytmf-prev');
  const nextBtn = shadow.getElementById('ytmf-next');
  const autoCheckbox = shadow.getElementById('ytmf-auto');
  const autoPublicCheckbox = shadow.getElementById('ytmf-auto-public');
  const statusEl = shadow.getElementById('ytmf-status');
  const minBtn = shadow.getElementById('ytmf-min-btn');
  const closeBtn = shadow.getElementById('ytmf-close-btn');
  const pillCount = shadow.getElementById('ytmf-pill-count');
  const draftScanBtn = shadow.getElementById('ytmf-draft-scan');
  const draftBadge = shadow.getElementById('ytmf-draft-badge');
  const draftRunBtn = shadow.getElementById('ytmf-draft-run-btn');
  const draftStopBtn = shadow.getElementById('ytmf-draft-stop-btn');

  function renderDraftBadge() {
    if (!draftBadge) return;
    const drafts = scanDraftsOnPage();
    const matched = drafts.filter((d) => d.matched);
    if (!drafts.length) {
      draftBadge.textContent = '0 drafts';
      draftBadge.className = 'draft-badge';
    } else {
      draftBadge.textContent = `${matched.length}/${drafts.length} matched`;
      draftBadge.className = 'draft-badge' + (matched.length > 0 ? ' active' : '');
    }
  }

  updateDraftBadgeUI = renderDraftBadge;

  function setWidgetVisible(visible) {
    host.style.display = visible ? 'block' : 'none';
  }

  function closeWidget() {
    setWidgetVisible(false);
    chrome.storage.local.set({ showFloatingWidget: false });
  }

  // Close buttons
  closeBtn.onclick = (e) => {
    e.stopPropagation();
    closeWidget();
  };
  pillCloseBtn.onclick = (e) => {
    e.stopPropagation();
    closeWidget();
  };

  function setStatus(msg, cls) {
    statusEl.textContent = msg;
    statusEl.className = 'status ' + (cls || '');
  }

  updateWidgetStatus = (msg, cls) => setStatus(msg, cls);

  function updateWidgetUI() {
    if (!loadedVideos || !loadedVideos.length) {
      selectEl.innerHTML = '<option value="-1">No videos loaded (open extension)</option>';
      selectEl.disabled = true;
      snippetTitle.textContent = 'Import a file in the extension popup';
      metaChars.textContent = '0 chars';
      metaTags.textContent = '0 tags';
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      fillBtn.disabled = true;
      pillCount.textContent = '0';
      renderDraftBadge();
      return;
    }

    currentIndex = Math.max(0, Math.min(currentIndex, loadedVideos.length - 1));
    const v = loadedVideos[currentIndex];

    // Populate select
    selectEl.disabled = false;
    selectEl.innerHTML = '';
    loadedVideos.forEach((item, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      const titleShort = item.title ? (item.title.length > 28 ? item.title.slice(0, 28) + '...' : item.title) : 'Untitled Video';
      opt.textContent = `${i + 1}. ${titleShort}`;
      if (i === currentIndex) opt.selected = true;
      selectEl.appendChild(opt);
    });
    selectEl.value = String(currentIndex);

    snippetTitle.textContent = v.title || '(No title)';
    metaChars.textContent = `${v.title.length}/100`;
    metaTags.textContent = `${v.tags.length} tag${v.tags.length === 1 ? '' : 's'}`;

    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex >= loadedVideos.length - 1;
    fillBtn.disabled = false;
    pillCount.textContent = `${currentIndex + 1} of ${loadedVideos.length}`;
    autoCheckbox.checked = autoNext;
    autoPublicCheckbox.checked = autoPublic;
    renderDraftBadge();
  }

  // Connect module-level handle
  updateWidgetUI = updateWidgetUI;

  // Minimize / Expand toggles
  minBtn.onclick = (e) => {
    e.stopPropagation();
    cardEl.style.display = 'none';
    pillEl.style.display = 'inline-flex';
  };
  pillExpandEl.onclick = () => {
    pillEl.style.display = 'none';
    cardEl.style.display = 'flex';
  };

  // Video dropdown change
  selectEl.onchange = () => {
    const val = parseInt(selectEl.value, 10);
    if (!isNaN(val) && val >= 0 && val < loadedVideos.length) {
      currentIndex = val;
      chrome.storage.local.set({ index: currentIndex });
      updateWidgetUI();
      setStatus(`Switched to video ${currentIndex + 1}`, '');
    }
  };

  // Stepper buttons
  prevBtn.onclick = () => {
    if (currentIndex > 0) {
      currentIndex--;
      chrome.storage.local.set({ index: currentIndex });
      updateWidgetUI();
    }
  };
  nextBtn.onclick = () => {
    if (currentIndex < loadedVideos.length - 1) {
      currentIndex++;
      chrome.storage.local.set({ index: currentIndex });
      updateWidgetUI();
    }
  };

  autoCheckbox.onchange = () => {
    autoNext = autoCheckbox.checked;
    chrome.storage.local.set({ auto: autoNext });
  };

  autoPublicCheckbox.onchange = () => {
    autoPublic = autoPublicCheckbox.checked;
    chrome.storage.local.set({ autoPublic });
  };

  // Fill action directly in page (with auto Next 3x, Public, Publish, Close if enabled)
  fillBtn.onclick = async () => {
    if (!loadedVideos || !loadedVideos.length) {
      setStatus('No video data loaded.', 'err');
      return;
    }

    // Auto-detect if open dialog title has a number matching one of our videos
    const openTitleBox = findTitleBox();
    if (openTitleBox) {
      const curTitle = (openTitleBox.textContent || openTitleBox.innerText || '').trim();
      const detectedMatch = findMatchingVideo(curTitle, loadedVideos);
      if (detectedMatch && detectedMatch.index !== currentIndex) {
        currentIndex = detectedMatch.index;
        chrome.storage.local.set({ index: currentIndex });
        updateWidgetUI();
        setStatus(`Auto-matched "${curTitle.slice(0, 24)}..." → Row #${currentIndex + 1}`, 'ok');
        await sleep(350);
      }
    }

    const v = loadedVideos[currentIndex];
    setStatus(autoPublic ? 'Filling & auto-publishing...' : 'Filling form...', '');
    fillBtn.disabled = true;
    nextPubBtn.disabled = true;

    try {
      const res = await fillAll(v);
      if (!res.ok) {
        setStatus((res && res.error) || 'Some fields not found.', 'err');
        return;
      }

      let finalReport = '✓ Filled: ' + res.report;

      // If auto-public is enabled, automatically click Next 3x, Public, Publish, Close
      if (autoPublic) {
        const advRes = await advanceAndPublish((stepMsg) => setStatus(stepMsg, ''));
        if (advRes.ok) {
          finalReport += ' → ' + advRes.report;
          setStatus(finalReport, 'ok');
        } else {
          setStatus(finalReport + ' (Step error: ' + advRes.report + ')', 'err');
        }
      } else {
        setStatus(finalReport, 'ok');
      }

      // Auto-advance to next video if enabled
      if (autoNext && currentIndex < loadedVideos.length - 1) {
        currentIndex++;
        chrome.storage.local.set({ index: currentIndex });
        updateWidgetUI();
      }
    } catch (err) {
      setStatus('Error: ' + err.message, 'err');
    } finally {
      fillBtn.disabled = false;
      nextPubBtn.disabled = false;
    }
  };

  // Standalone Next 3x, Public, Publish, Close button
  nextPubBtn.onclick = async () => {
    setStatus('Progressing wizard: Next 3x → Public → Publish → Close...', '');
    fillBtn.disabled = true;
    nextPubBtn.disabled = true;
    try {
      const advRes = await advanceAndPublish((stepMsg) => setStatus(stepMsg, ''));
      if (advRes.ok) {
        setStatus('✓ ' + advRes.report, 'ok');
        if (autoNext && currentIndex < loadedVideos.length - 1) {
          currentIndex++;
          chrome.storage.local.set({ index: currentIndex });
          updateWidgetUI();
        }
      } else {
        setStatus(advRes.report || 'Failed to complete publish flow.', 'err');
      }
    } catch (err) {
      setStatus('Error: ' + err.message, 'err');
    } finally {
      fillBtn.disabled = false;
      nextPubBtn.disabled = false;
    }
  };

  // Draft Auto-Detection & Batch actions
  draftScanBtn.onclick = () => {
    const drafts = scanDraftsOnPage();
    const matched = drafts.filter((d) => d.matched);
    renderDraftBadge();
    setStatus(`Found ${drafts.length} draft(s) on page (${matched.length} matched by title/number).`, matched.length ? 'ok' : '');
  };

  draftRunBtn.onclick = async () => {
    draftRunBtn.style.display = 'none';
    draftStopBtn.style.display = 'inline-flex';
    fillBtn.disabled = true;
    nextPubBtn.disabled = true;
    try {
      const res = await runAutoDraftProcessor((msg) => setStatus(msg, ''));
      if (res && res.ok) {
        setStatus(`✓ Auto-process complete (${res.count || 0} drafts published).`, 'ok');
      } else {
        setStatus((res && res.error) || 'Draft processor finished.', 'err');
      }
    } finally {
      draftRunBtn.style.display = 'flex';
      draftStopBtn.style.display = 'none';
      fillBtn.disabled = false;
      nextPubBtn.disabled = false;
      renderDraftBadge();
    }
  };

  draftStopBtn.onclick = () => {
    stopDraftProcessor();
    draftRunBtn.style.display = 'flex';
    draftStopBtn.style.display = 'none';
    setStatus('Draft processor stopped by user.', '');
  };

  // Drag-to-move handling
  let isDragging = false;
  let startX, startY, initialLeft, initialTop;

  headerEl.addEventListener('mousedown', (e) => {
    if (e.target.closest('button')) return;
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = host.getBoundingClientRect();
    initialLeft = rect.left;
    initialTop = rect.top;

    host.style.bottom = 'auto';
    host.style.right = 'auto';
    host.style.left = initialLeft + 'px';
    host.style.top = initialTop + 'px';

    const onMouseMove = (ev) => {
      if (!isDragging) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      host.style.left = Math.max(10, Math.min(window.innerWidth - 340, initialLeft + dx)) + 'px';
      host.style.top = Math.max(10, Math.min(window.innerHeight - 220, initialTop + dy)) + 'px';
    };

    const onMouseUp = () => {
      isDragging = false;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  });

  // Initial load
  chrome.storage.local.get(['videos', 'index', 'auto', 'autoPublic', 'showFloatingWidget'], (s) => {
    if (Array.isArray(s.videos)) loadedVideos = s.videos;
    if (typeof s.index === 'number') currentIndex = s.index;
    if (typeof s.auto === 'boolean') autoNext = s.auto;
    if (typeof s.autoPublic === 'boolean') autoPublic = s.autoPublic;
    if (s.showFloatingWidget === false) {
      setWidgetVisible(false);
    } else {
      setWidgetVisible(true);
    }
    updateWidgetUI();
  });

  // Sync when storage updates
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local') {
      if (changes.showFloatingWidget !== undefined) {
        setWidgetVisible(changes.showFloatingWidget.newValue !== false);
      }
      if (changes.videos && Array.isArray(changes.videos.newValue)) {
        loadedVideos = changes.videos.newValue;
      }
      if (changes.index && typeof changes.index.newValue === 'number') {
        currentIndex = changes.index.newValue;
      }
      if (changes.auto && typeof changes.auto.newValue === 'boolean') {
        autoNext = changes.auto.newValue;
      }
      if (changes.autoPublic && typeof changes.autoPublic.newValue === 'boolean') {
        autoPublic = changes.autoPublic.newValue;
      }
      updateWidgetUI();
    }
  });
}

// Initialize floating widget when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFloatingWidget);
} else {
  initFloatingWidget();
}
