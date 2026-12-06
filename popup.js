const $ = (id) => document.getElementById(id);
let videos = [];
let index = 0;

const TEMPLATES = {
  csv: `Title,Description,Tags
"Episode 1: How to Build Your First Web App","In this video, we walk through the steps to build and launch your first web application from scratch.

Timestamps:
0:00 - Introduction
1:30 - Setup & Installation
5:45 - Building the UI
12:20 - Testing & Deployment

Subscribe for weekly tutorials!","web development, coding tutorial, beginner programming, javascript, software engineering"
"Episode 2: Mastering CSS Flexbox & Grid","Learn everything you need to know about modern CSS layouts with Flexbox and CSS Grid.

Topics covered:
- Flexbox axis alignment
- Grid templates & responsive layouts
- Common layout patterns

Don't forget to like and subscribe!","css, web design, flexbox, css grid, frontend tutorial"
"Episode 3: Deploying Full-Stack Apps to the Cloud","Step-by-step guide to deploying your frontend and backend to production environments with CI/CD.

Check the links below for the configuration files and deployment scripts.","devops, cloud deployment, docker, hosting, tutorial"`,

  txt: `TITLE: Episode 1: How to Build Your First Web App
DESCRIPTION: In this video, we walk through the steps to build and launch your first web application from scratch.

Timestamps:
0:00 - Introduction
1:30 - Setup & Installation
5:45 - Building the UI
12:20 - Testing & Deployment

Subscribe for weekly tutorials!
TAGS: web development, coding tutorial, beginner programming, javascript, software engineering
---
TITLE: Episode 2: Mastering CSS Flexbox & Grid
DESCRIPTION: Learn everything you need to know about modern CSS layouts with Flexbox and CSS Grid.

Topics covered:
- Flexbox axis alignment
- Grid templates & responsive layouts
- Common layout patterns

Don't forget to like and subscribe!
TAGS: css, web design, flexbox, css grid, frontend tutorial
---
TITLE: Episode 3: Deploying Full-Stack Apps to the Cloud
DESCRIPTION: Step-by-step guide to deploying your frontend and backend to production environments with CI/CD.

Check the links below for the configuration files and deployment scripts.
TAGS: devops, cloud deployment, docker, hosting, tutorial`,

  json: JSON.stringify(
    [
      {
        title: "Episode 1: How to Build Your First Web App",
        description: "In this video, we walk through the steps to build and launch your first web application from scratch.\n\nTimestamps:\n0:00 - Introduction\n1:30 - Setup & Installation\n5:45 - Building the UI\n12:20 - Testing & Deployment\n\nSubscribe for weekly tutorials!",
        tags: ["web development", "coding tutorial", "beginner programming", "javascript", "software engineering"]
      },
      {
        title: "Episode 2: Mastering CSS Flexbox & Grid",
        description: "Learn everything you need to know about modern CSS layouts with Flexbox and CSS Grid.\n\nTopics covered:\n- Flexbox axis alignment\n- Grid templates & responsive layouts\n- Common layout patterns\n\nDon't forget to like and subscribe!",
        tags: ["css", "web design", "flexbox", "css grid", "frontend tutorial"]
      },
      {
        title: "Episode 3: Deploying Full-Stack Apps to the Cloud",
        description: "Step-by-step guide to deploying your frontend and backend to production environments with CI/CD.\n\nCheck the links below for the configuration files and deployment scripts.",
        tags: ["devops", "cloud deployment", "docker", "hosting", "tutorial"]
      }
    ],
    null,
    2
  )
};

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus(`Downloaded ${filename}`, 'ok');
}

function parseCSV(text) {
  const cleanText = text.trim();
  if (!cleanText) return null;

  // Detect delimiter: tab, semicolon, or comma
  const firstLine = cleanText.split(/\r?\n/)[0] || '';
  let delimiter = ',';
  if (firstLine.includes('\t')) delimiter = '\t';
  else if ((firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length) delimiter = ';';

  const rows = [];
  let currentRow = [];
  let currentField = '';
  let insideQuote = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (char === '"') {
      if (insideQuote && nextChar === '"') {
        currentField += '"';
        i++; // skip escaped quote
      } else {
        insideQuote = !insideQuote;
      }
    } else if (char === delimiter && !insideQuote) {
      currentRow.push(currentField);
      currentField = '';
    } else if ((char === '\r' || char === '\n') && !insideQuote) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      currentRow.push(currentField);
      currentField = '';
      if (currentRow.some((cell) => cell.trim() !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some((cell) => cell.trim() !== '')) {
      rows.push(currentRow);
    }
  }

  if (rows.length === 0) return null;

  const headerRow = rows[0];
  const findCol = (keywords) => {
    for (const kw of keywords) {
      const idx = headerRow.findIndex((h) => {
        const clean = h.toLowerCase().replace(/[^a-z0-9]/g, '');
        return clean === kw || clean.includes(kw);
      });
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const titleIdx = findCol(['videotitle', 'title', 'name', 'headline']);
  const descIdx = findCol(['videodescription', 'description', 'desc', 'details', 'body']);
  const tagsIdx = findCol(['videotags', 'tags', 'tag', 'keywords', 'hashtags']);
  const epIdx = findCol(['episode', 'ep', 'number', 'no', 'row']);
  const fileIdx = findCol(['filename', 'file', 'videofilename']);

  let startRow = 1;
  let finalTitleIdx = titleIdx;
  let finalDescIdx = descIdx;
  let finalTagsIdx = tagsIdx;

  // Fallback if no matching header found, but at least 2 columns exist
  if (titleIdx === -1 && descIdx === -1) {
    if (headerRow.length >= 2) {
      finalTitleIdx = 0;
      finalDescIdx = 1;
      finalTagsIdx = headerRow.length >= 3 ? 2 : -1;
      startRow = 0;
    } else {
      return null;
    }
  }

  const result = [];
  for (let r = startRow; r < rows.length; r++) {
    const row = rows[r];
    const title = finalTitleIdx !== -1 && row[finalTitleIdx] ? row[finalTitleIdx].trim() : '';
    const description = finalDescIdx !== -1 && row[finalDescIdx] ? row[finalDescIdx].trim() : '';
    let rawTags = finalTagsIdx !== -1 && row[finalTagsIdx] ? row[finalTagsIdx].trim() : '';
    const episode = epIdx !== -1 && row[epIdx] ? row[epIdx].trim() : null;
    const filename = fileIdx !== -1 && row[fileIdx] ? row[fileIdx].trim() : null;

    let tags = [];
    if (rawTags.startsWith('[') && rawTags.endsWith(']')) {
      try {
        const parsed = JSON.parse(rawTags);
        if (Array.isArray(parsed)) tags = parsed.map((t) => String(t).trim()).filter(Boolean);
      } catch (e) {}
    }
    if (!tags.length && rawTags) {
      tags = rawTags.split(/[,;\n]/).map((t) => t.trim().replace(/^#/, '')).filter(Boolean);
    }

    if (title || description || tags.length) {
      result.push({
        title,
        description,
        tags,
        ...(episode ? { episode } : {}),
        ...(filename ? { filename } : {})
      });
    }
  }

  return result.length ? result : null;
}

function parseBlocks(text) {
  text = text.trim();
  if (!text) return [];

  // 1. JSON support
  if (text.startsWith('[') || text.startsWith('{')) {
    try {
      let data = JSON.parse(text);
      let arr = Array.isArray(data) ? data : (data.videos || data.data || data.items || [data]);
      if (Array.isArray(arr) && arr.length > 0 && typeof arr[0] === 'object') {
        const parsed = arr.map((v) => ({
          ...v,
          title: String(v.title || v.name || v.headline || '').trim(),
          description: String(v.description || v.desc || v.details || '').trim(),
          tags: Array.isArray(v.tags)
            ? v.tags.map((t) => String(t).trim()).filter(Boolean)
            : String(v.tags || v.keywords || '').split(/[,;]/).map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
          episode: v.episode !== undefined ? v.episode : (v.ep !== undefined ? v.ep : (v.number !== undefined ? v.number : null)),
          filename: v.filename ? String(v.filename).trim() : (v.file ? String(v.file).trim() : null),
        })).filter((v) => v.title || v.description || v.tags.length);
        if (parsed.length) return parsed;
      }
    } catch (e) { /* fall through */ }
  }

  // 2. CSV / TSV support (if not matching block format)
  const isBlockFormat = /^\s*(title|description|desc|tags?)\s*[:：]/im.test(text);
  if (!isBlockFormat) {
    const csvResult = parseCSV(text);
    if (csvResult && csvResult.length) {
      return csvResult;
    }
  }

  // 3. Block format separated by ---
  return text
    .split(/^\s*-{3,}\s*$/m)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((block) => {
      const v = { title: '', description: '', tags: [] };
      let current = null;
      for (const line of block.split(/\r?\n/)) {
        const m = line.match(/^\s*(title|description|desc|tags?|episode|ep|filename|file)\s*[:：]\s*(.*)$/i);
        if (m) {
          const key = m[1].toLowerCase();
          current = key.startsWith('desc')
            ? 'description'
            : key.startsWith('tag')
            ? 'tags'
            : key.startsWith('ep')
            ? 'episode'
            : key.startsWith('file')
            ? 'filename'
            : 'title';
          if (current === 'tags') v.tags = [m[2]];
          else if (current === 'episode' || current === 'filename') v[current] = m[2].trim();
          else v[current] = m[2];
        } else if (current === 'description') {
          v.description += '\n' + line;
        } else if (current === 'tags') {
          v.tags.push(line);
        } else if (current === 'title') {
          v.title += ' ' + line.trim();
        }
      }
      v.title = v.title.trim();
      v.description = v.description.trim();
      v.tags = v.tags.join(',').split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean);
      return v;
    })
    .filter((v) => v.title || v.description || v.tags.length);
}

function formatBlocks(items) {
  return items.map((v) => {
    const lines = [`TITLE: ${v.title}`, `DESCRIPTION: ${v.description}`];
    if (v.tags && v.tags.length) {
      lines.push(`TAGS: ${v.tags.join(', ')}`);
    }
    return lines.join('\n');
  }).join('\n\n---\n\n');
}

function setStatus(msg, cls) {
  const el = $('status');
  el.textContent = msg;
  el.className = cls || '';
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function render() {
  const countEl = $('count');
  countEl.textContent = videos.length ? `${videos.length} video${videos.length > 1 ? 's' : ''}` : '';
  countEl.style.display = videos.length ? 'inline-flex' : 'none';

  const prevBtn = $('prev');
  const nextBtn = $('next');
  const submitBtn = $('submit');
  const select = $('video-select');

  if (!videos.length) {
    if (select) {
      select.innerHTML = '<option value="-1">No videos loaded</option>';
      select.disabled = true;
    }
    $('preview').innerHTML = `
      <div class="preview-empty">
        No videos loaded yet.<br>
        Paste metadata or click <strong>Import</strong> above.<br>
        <div style="margin-top: 8px; font-size: 11px; color: var(--text-muted);">
          Download template: 
          <a href="#" id="empty-dl-csv" style="color: var(--text-secondary); text-decoration: underline;">.csv</a> &bull; 
          <a href="#" id="empty-dl-txt" style="color: var(--text-secondary); text-decoration: underline;">.txt</a> &bull; 
          <a href="#" id="empty-dl-json" style="color: var(--text-secondary); text-decoration: underline;">.json</a>
        </div>
      </div>
    `;
    if (prevBtn) prevBtn.disabled = true;
    if (nextBtn) nextBtn.disabled = true;
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  index = Math.max(0, Math.min(index, videos.length - 1));
  const v = videos[index];

  // Update select dropdown options
  if (select) {
    select.disabled = false;
    select.innerHTML = '';
    videos.forEach((item, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      const titleShort = item.title ? (item.title.length > 32 ? item.title.slice(0, 32) + '...' : item.title) : 'Untitled Video';
      opt.textContent = `${i + 1}. ${titleShort}`;
      if (i === index) opt.selected = true;
      select.appendChild(opt);
    });
    select.value = String(index);
  }

  if (prevBtn) prevBtn.disabled = index === 0;
  if (nextBtn) nextBtn.disabled = index >= videos.length - 1;
  if (submitBtn) submitBtn.disabled = false;

  const titleLen = v.title.length;
  const descLen = v.description.length;
  const tagsStr = v.tags.join(', ');
  const tagsLen = tagsStr.length;

  const tagChips = v.tags.length
    ? `<div class="tags-list">${v.tags.map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}</div>`
    : `<div class="preview-value" style="color: var(--text-muted); font-style: italic;">No tags</div>`;

  $('preview').innerHTML = `
    <div class="preview-section">
      <div class="preview-header">
        <span class="preview-label">Title</span>
        <span class="preview-counter">${titleLen}/100</span>
      </div>
      <div class="preview-value preview-title">${escapeHtml(v.title) || '<span style="color:var(--text-muted);font-style:italic">No title</span>'}</div>
    </div>
    <div class="preview-section">
      <div class="preview-header">
        <span class="preview-label">Description</span>
        <span class="preview-counter">${descLen}/5000</span>
      </div>
      <div class="preview-value preview-desc">${escapeHtml(v.description) || '<span style="color:var(--text-muted);font-style:italic">No description</span>'}</div>
    </div>
    <div class="preview-section">
      <div class="preview-header">
        <span class="preview-label">Tags</span>
        <span class="preview-counter">${tagsLen}/500</span>
      </div>
      ${tagChips}
    </div>
  `;
}

function persist() {
  chrome.storage.local.set({
    raw: $('raw').value,
    videos,
    index,
    auto: $('auto').checked,
    autoPublic: $('auto-public').checked,
    showFloatingWidget: $('show-widget').checked
  });
}

async function handleFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    if (!text.trim()) {
      return setStatus('The selected file is empty.', 'err');
    }

    let parsed = null;
    const isCsvOrTsv = /\.csv$/i.test(file.name) || /\.tsv$/i.test(file.name);
    if (isCsvOrTsv) {
      parsed = parseCSV(text);
    }
    if (!parsed || !parsed.length) {
      parsed = parseBlocks(text);
    }

    if (!parsed || !parsed.length) {
      return setStatus(`No video metadata found in "${file.name}". Check format.`, 'err');
    }

    videos = parsed;
    index = 0;

    // Show clean editable block format in textarea for CSV/TSV/JSON
    if (isCsvOrTsv || text.trim().startsWith('[') || text.trim().startsWith('{')) {
      $('raw').value = formatBlocks(videos);
    } else {
      $('raw').value = text;
    }

    persist();
    render();
    setStatus(`Imported and saved ${videos.length} video(s) from "${file.name}".`, 'ok');
  } catch (err) {
    setStatus('Error reading file: ' + (err && err.message ? err.message : String(err)), 'err');
  }
}

// Video dropdown selection change
$('video-select').onchange = (e) => {
  const newIdx = parseInt(e.target.value, 10);
  if (!isNaN(newIdx) && newIdx >= 0 && newIdx < videos.length) {
    index = newIdx;
    render();
    persist();
  }
};

// Template download menu toggle & click-outside
const templateBtn = $('template-btn');
const templateMenu = $('template-menu');
if (templateBtn && templateMenu) {
  templateBtn.onclick = (e) => {
    e.stopPropagation();
    templateMenu.classList.toggle('show');
  };
  document.addEventListener('click', (e) => {
    if (!templateMenu.contains(e.target) && e.target !== templateBtn) {
      templateMenu.classList.remove('show');
    }
  });
}

// Download template handlers
function setupTemplateTriggers() {
  const triggerMap = [
    { ids: ['menu-dl-csv', 'details-dl-csv'], fn: () => downloadFile('youtube_template.csv', TEMPLATES.csv, 'text/csv;charset=utf-8') },
    { ids: ['menu-dl-txt', 'details-dl-txt'], fn: () => downloadFile('youtube_template.txt', TEMPLATES.txt, 'text/plain;charset=utf-8') },
    { ids: ['menu-dl-json', 'details-dl-json'], fn: () => downloadFile('youtube_template.json', TEMPLATES.json, 'application/json;charset=utf-8') },
  ];

  triggerMap.forEach(({ ids, fn }) => {
    ids.forEach((id) => {
      const el = $(id);
      if (el) {
        el.onclick = (e) => {
          e.preventDefault();
          if (templateMenu) templateMenu.classList.remove('show');
          fn();
        };
      }
    });
  });

  // Event delegation for dynamically rendered empty state links
  $('preview').addEventListener('click', (e) => {
    if (e.target && e.target.id === 'empty-dl-csv') {
      e.preventDefault();
      downloadFile('youtube_template.csv', TEMPLATES.csv, 'text/csv;charset=utf-8');
    } else if (e.target && e.target.id === 'empty-dl-txt') {
      e.preventDefault();
      downloadFile('youtube_template.txt', TEMPLATES.txt, 'text/plain;charset=utf-8');
    } else if (e.target && e.target.id === 'empty-dl-json') {
      e.preventDefault();
      downloadFile('youtube_template.json', TEMPLATES.json, 'application/json;charset=utf-8');
    }
  });
}
setupTemplateTriggers();

// File import triggers
$('import-btn').onclick = () => $('file-input').click();

$('file-input').onchange = (e) => {
  const file = e.target.files && e.target.files[0];
  if (file) handleFile(file);
  $('file-input').value = '';
};

// Drag and drop onto textarea
const rawBox = $('raw');
['dragenter', 'dragover'].forEach((ev) => {
  rawBox.addEventListener(ev, (e) => {
    e.preventDefault();
    e.stopPropagation();
    rawBox.classList.add('drag-over');
  });
});
['dragleave', 'drop'].forEach((ev) => {
  rawBox.addEventListener(ev, (e) => {
    e.preventDefault();
    e.stopPropagation();
    rawBox.classList.remove('drag-over');
  });
});
rawBox.addEventListener('drop', (e) => {
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) handleFile(file);
});

$('save').onclick = () => {
  videos = parseBlocks($('raw').value);
  index = 0;
  persist();
  render();
  setStatus(videos.length ? `Saved ${videos.length} video(s).` : 'Nothing found. Check the format.', videos.length ? 'ok' : 'err');
};

$('export-btn').onclick = () => {
  if (!videos.length) return setStatus('No data to export.', 'err');
  const content = $('raw').value.trim() || formatBlocks(videos);
  downloadFile('youtube_metadata.txt', content, 'text/plain;charset=utf-8');
};

$('clear').onclick = () => {
  $('raw').value = '';
  videos = [];
  index = 0;
  persist();
  render();
  setStatus('Data cleared.');
};

$('prev').onclick = () => {
  if (index > 0) {
    index--;
    render();
    persist();
  }
};

$('next').onclick = () => {
  if (index < videos.length - 1) {
    index++;
    render();
    persist();
  }
};

$('auto').onchange = () => persist();
$('auto-public').onchange = () => persist();

// Primary Submit: Fill details (+ auto Next 3x, Public, Publish, Close if enabled)
$('submit').onclick = async () => {
  if (!videos.length) return setStatus('Save or import your data first.', 'err');
  const v = videos[index];
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https:\/\/studio\.youtube\.com\//.test(tab.url || '')) {
    return setStatus('Open the YouTube Studio upload/edit page first.', 'err');
  }
  const doAutoPublic = $('auto-public').checked;
  setStatus(doAutoPublic ? 'Filling, advancing to Public, publishing & closing...' : 'Filling YouTube Studio...');
  try {
    const res = await chrome.tabs.sendMessage(tab.id, {
      type: 'fill',
      data: v,
      autoPublic: doAutoPublic
    });
    if (res && res.ok) {
      setStatus('✓ ' + res.report, 'ok');
      if ($('auto').checked && index < videos.length - 1) {
        index++;
        render();
        persist();
      }
    } else {
      setStatus((res && res.error) || 'Could not complete fill in Studio.', 'err');
    }
  } catch (e) {
    setStatus('Reload the YouTube Studio tab (F5) and try again.', 'err');
  }
};

// Standalone Next 3x, Public, Publish, Close button
$('btn-next-public').onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https:\/\/studio\.youtube\.com\//.test(tab.url || '')) {
    return setStatus('Open the YouTube Studio upload page first.', 'err');
  }
  setStatus('Progressing wizard: Next 3x → Public → Publish → Close...');
  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'advanceToPublic' });
    if (res && res.ok) {
      setStatus('✓ ' + res.report, 'ok');
      if ($('auto').checked && index < videos.length - 1) {
        index++;
        render();
        persist();
      }
    } else {
      setStatus((res && res.error) || res.report || 'Failed to complete publish flow.', 'err');
    }
  } catch (e) {
    setStatus('Reload the YouTube Studio tab (F5) and try again.', 'err');
  }
};

// Auto-Draft Processor buttons
$('btn-auto-drafts').addEventListener('click', () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || !tabs[0]) return setStatus('No active YouTube tab found.', 'err');

    $('btn-auto-drafts').style.display = 'none';
    $('btn-stop-drafts').style.display = 'inline-flex';
    setStatus('Running Auto-Draft Processor on YouTube Studio...', '');

    chrome.tabs.sendMessage(tabs[0].id, { type: 'startDraftProcessor' }, (res) => {
      $('btn-auto-drafts').style.display = 'flex';
      $('btn-stop-drafts').style.display = 'none';
      if (chrome.runtime.lastError) {
        setStatus('Reload the YouTube Studio tab (F5) and try again.', 'err');
      } else if (res && !res.ok) {
        setStatus(res.error || 'Draft processor ended.', 'err');
      } else if (res && res.ok) {
        setStatus(`✓ Finished processing ${res.count || 0} draft video(s)!`, 'ok');
      }
    });
  });
});

$('btn-stop-drafts').addEventListener('click', () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs && tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, { type: 'stopDraftProcessor' }, () => {
        if (chrome.runtime.lastError) {}
      });
    }
    $('btn-auto-drafts').style.display = 'flex';
    $('btn-stop-drafts').style.display = 'none';
    setStatus('Draft processor stopped.', '');
  });
});

// Scan draft status on active tab when popup opens
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  if (tabs && tabs[0]) {
    chrome.tabs.sendMessage(tabs[0].id, { type: 'scanDrafts' }, (res) => {
      if (chrome.runtime.lastError) return;
      if (res && res.ok) {
        const badge = $('popup-draft-badge');
        if (badge) {
          if (res.total === 0) {
            badge.textContent = '0 drafts on page';
            badge.className = 'draft-badge';
          } else {
            badge.textContent = `${res.matched}/${res.total} matched`;
            badge.className = 'draft-badge' + (res.matched > 0 ? ' active' : '');
          }
        }
      }
    });
  }
});

// Toggle in-page floating tool
$('show-widget').addEventListener('change', () => {
  const show = $('show-widget').checked;
  chrome.storage.local.set({ showFloatingWidget: show });
  setStatus(show ? 'In-page tool shown on YouTube.' : 'In-page tool closed / hidden.', '');
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs && tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, { type: 'setWidgetVisibility', visible: show }, () => {
        if (chrome.runtime.lastError) {}
      });
    }
  });
});

// Sync when storage is updated externally (e.g. from the in-page YouTube widget)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    let shouldRender = false;
    if (changes.index && typeof changes.index.newValue === 'number') {
      index = changes.index.newValue;
      shouldRender = true;
    }
    if (changes.videos && Array.isArray(changes.videos.newValue)) {
      videos = changes.videos.newValue;
      shouldRender = true;
    }
    if (changes.auto && typeof changes.auto.newValue === 'boolean') {
      $('auto').checked = changes.auto.newValue;
    }
    if (changes.autoPublic && typeof changes.autoPublic.newValue === 'boolean') {
      $('auto-public').checked = changes.autoPublic.newValue;
    }
    if (changes.showFloatingWidget && typeof changes.showFloatingWidget.newValue === 'boolean') {
      $('show-widget').checked = changes.showFloatingWidget.newValue;
    }
    if (shouldRender) render();
  }
});

chrome.storage.local.get(['raw', 'videos', 'index', 'auto', 'autoPublic', 'showFloatingWidget'], (s) => {
  if (typeof s.auto === 'boolean') {
    $('auto').checked = s.auto;
  }
  if (typeof s.autoPublic === 'boolean') {
    $('auto-public').checked = s.autoPublic;
  }
  if (typeof s.showFloatingWidget === 'boolean') {
    $('show-widget').checked = s.showFloatingWidget;
  } else {
    $('show-widget').checked = true;
  }
  if (Array.isArray(s.videos) && s.videos.length > 0) {
    videos = s.videos;
    if (s.raw) $('raw').value = s.raw;
    index = s.index || 0;
  } else if (s.raw) {
    $('raw').value = s.raw;
    videos = parseBlocks(s.raw);
    index = s.index || 0;
  }
  render();
});
