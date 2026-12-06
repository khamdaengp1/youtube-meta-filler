# YouTube Metadata Filler

Import, edit, or paste metadata for multiple videos in a single file, select and fill each video, and automatically progress the YouTube upload wizard to **Public**, click **Publish**, and click **Close** with one click.

## Features
- **Full End-to-End Upload Automation**: Automatically clicks Next 3 times (Details → Video elements → Checks → Visibility), selects **Public**, clicks the **Publish** button, and clicks **Close** on the *"Video published"* dialog.
- **Multiple Videos in One File**: Load 2, 10, or 50+ videos at once using `.csv` (Excel/Google Sheets), `.txt`, or `.json`.
- **Select Video on YouTube Studio Directly**: A floating on-page widget appears right on `studio.youtube.com`, allowing you to choose which video to put from a dropdown and fill it without opening the extension popup each time.
- **In-Popup Video Selector Dropdown**: Browse, switch, and view any video in your file instantly by title.
- **In-Extension Template Downloads**: Download pre-formatted `.csv`, `.txt`, or `.json` template files with one click.
- **Live Metadata Preview**: Preview Title, Description, and Tag chips with character counters against YouTube limits (`100`, `5000`, `500`).
- **Auto-Advance**: Moves to the next video automatically upon filling so you can rapidly process batch uploads.
- **Two-Way Synchronization**: Switching a video on YouTube Studio or in the popup stays synchronized across both.

## Install (Chrome / Edge / Brave)
1. Open `chrome://extensions` and turn on **Developer mode** (top right toggle).
2. Click **Load unpacked** and select the `youtube-meta-filler` folder.
3. Pin the extension to your toolbar.

## Daily Use

### Method 1: Directly on YouTube Studio (Fastest)
1. In YouTube Studio (`https://studio.youtube.com`), upload or edit your videos.
2. A floating **YouTube Meta Filler** widget appears on your screen:
   - Select which video to put from the **Select Video** dropdown.
   - Keep **Auto-Publish** checked.
   - Click **Fill & Publish**:
     1. Fills Title, Description, and Tags on the Details step.
     2. Clicks **Next** 3 times through the upload wizard.
     3. Selects the **Public** visibility radio option.
     4. Clicks the **Publish** button (`#done-button`).
     5. Waits for the *"Video published"* dialog and clicks **Close** (`#close-button`).
   - You can also click the standalone **Publish & Close** button to run only the wizard completion sequence.

### Method 2: From the Extension Popup
1. Click the extension icon.
2. Click **Import** and select your metadata file (e.g., [template.csv](template.csv) or [template.txt](template.txt)).
3. Keep **Auto-Publish** checked.
4. Click **Fill & Publish**.
5. Or click the **Publish & Close** button to advance and publish at any time.

## Multi-Video File Formats

### 1. Spreadsheet / CSV (`.csv`, `.tsv`)
```csv
Title,Description,Tags
"Episode 1: How to Build Your First Web App","Description for video 1...","tag1, tag2, tag3"
"Episode 2: Mastering CSS Flexbox & Grid","Description for video 2...","tag4, tag5"
"Episode 3: Deploying Full-Stack Apps","Description for video 3...","tag6, tag7"
```

### 2. Text Format (`.txt`)
Separate each video with a line containing `---`:
```text
TITLE: Episode 1: How to Build Your First Web App
DESCRIPTION: Description for video 1...
TAGS: tag1, tag2, tag3
---
TITLE: Episode 2: Mastering CSS Flexbox & Grid
DESCRIPTION: Description for video 2...
TAGS: tag4, tag5
```

### 3. JSON (`.json`)
```json
[
  {
    "title": "Episode 1: How to Build Your First Web App",
    "description": "Description for video 1...",
    "tags": ["tag1", "tag2"]
  }
]
```

### In-Page Floating Tool
- **Minimize (`–`):** Collapses the floating card into a compact pill badge (`Meta Filler (N)`).
- **Close (`×`):** Available on both the card header and directly on the pill badge to dismiss the tool from your YouTube Studio screen.
- **Re-enable:** You can toggle the in-page tool back ON or OFF anytime using the **In-page tool** checkbox inside the extension popup.

### Auto-Detect & Publish Drafts
- **Direct Row Number Matching:** Extracts the number from the YouTube draft title (e.g. `"Short 15 Village Chief Shocked"` or `"15. ..."`) and directly matches it to **Row #15** (`15. ...`) in your loaded metadata list without requiring your metadata title to have "Episode 1" or "Short 15" in it.
- **Automated Edit & Wizard Completion:** Clicks "Edit draft", fills Title, Description, and Tags, clicks Next 3 times, sets visibility to Public, clicks Publish, waits for the confirmation dialog, and closes it.
- **Batch Processing in Ascending Order:** Automatically sorts and processes drafts from lowest row number to highest (e.g. 1 → 2 → 3 → 4 → 15...), with a 1-click "Stop" button.
- **Single-Click Auto-Match in Open Dialog:** If you already have a draft dialog open, clicking "Fill & Publish" automatically recognizes the draft title, selects the matching video from your file, and publishes it.

## Troubleshooting
YouTube Studio occasionally updates its internal DOM structure. Input selectors are located in [content.js](content.js).
Reload the Studio tab (F5) after updating or installing the extension.
