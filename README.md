# X Thread Reader (Chrome Extension)

A minimal, powerful Chrome Extension that extracts and formats threads from X (formerly Twitter) into a clean reading view.

## Features

*   **Clean Reading**: Removes ads, sidebars, and distractions.
*   **One-Click PDF**: Downloads the thread as a clean, styled PDF with one click.
*   **Smart Parsing**:
    *   Auto-scrolls to capture long threads.
    *   **Strict Filtering**: Only captures tweets from the original author.
    *   **No Noise**: Automatically ignores replies to other people (side conversations).
    *   **Auto-Stop**: Detects when the thread ends and comments begin.
*   **Copy to Clipboard**: Copies the pure text content to your clipboard.

## Installation

1.  Clone or download this repository.
2.  Open Chrome and navigate to `chrome://extensions/`.
3.  Enable **Developer mode** (top right toggle).
4.  Click **Load unpacked**.
5.  Select this folder.

## Usage

1.  Navigate to any thread on [x.com](https://x.com).
2.  Click the extension icon.
3.  Click **Read Thread**.
4.  Wait for the extraction to finish (it will auto-scroll).
5.  Use the **Copy** or **PDF Download** buttons in the header.

## Libraries

*   `html2pdf.js`: For client-side PDF generation.
