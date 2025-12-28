document.addEventListener('DOMContentLoaded', () => {
    const extractBtn = document.getElementById('extractBtn');
    const copyBtn = document.getElementById('copyBtn');
    const pdfBtn = document.getElementById('pdfBtn');
    const statusEl = document.getElementById('status');
    const contentEl = document.getElementById('content');

    let currentData = [];

    extractBtn.addEventListener('click', async () => {
        // Reset State
        statusEl.textContent = "Extracting...";
        contentEl.classList.add('hidden');
        contentEl.innerHTML = '';
        currentData = [];

        toggleButtons(false);

        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        if (!tab) {
            showStatus("Error: No active tab found.");
            toggleButtons(true);
            return;
        }
        if (!tab.url.includes("twitter.com") && !tab.url.includes("x.com")) {
            showStatus("Please go to a tweet on x.com first.");
            toggleButtons(true);
            return;
        }

        try {
            chrome.tabs.sendMessage(tab.id, { action: "extract_thread" }, (response) => {
                toggleButtons(true);

                if (chrome.runtime.lastError) {
                    console.error(chrome.runtime.lastError);
                    return showStatus("Error: Please refresh the X page and try again.");
                }

                if (response && response.status === "success") {
                    currentData = response.data;
                    displayThread(currentData);
                } else {
                    showStatus(response.message || "Failed to extract thread.");
                }
            });
        } catch (e) {
            showStatus("Error: " + e.message);
            toggleButtons(true);
        }
    });

    copyBtn.addEventListener('click', () => {
        if (currentData.length === 0) return showStatus("Nothing to copy.");

        const textToCopy = currentData.map(t => t.text).join('\n\n');

        navigator.clipboard.writeText(textToCopy).then(() => {
            showStatus("Copied to clipboard! ✅");
            setTimeout(() => showStatus(`Found ${currentData.length} tweets.`), 2000);
        }).catch(err => showStatus("Failed to copy."));
    });

    pdfBtn.addEventListener('click', () => {
        if (currentData.length === 0) return showStatus("Nothing to save.");

        showStatus("Generating PDF...");
        toggleButtons(false);

        // Create a temporary container for PDF generation
        // We style it to look like the document we want
        const element = document.createElement('div');
        element.innerHTML = currentData.map(t => `<div class="tweet-text">${t.text}</div>`).join('');

        // Inline styles for the generator
        element.style.fontFamily = '"Helvetica Neue", Helvetica, Arial, sans-serif';
        element.style.fontSize = '14px';
        element.style.lineHeight = '1.6';
        element.style.color = '#222';
        element.style.padding = '20px';
        // element.style.width = '600px'; 
        element.style.background = '#fff';

        // Internal CSS
        const style = document.createElement('style');
        style.innerHTML = `
        .tweet-text { 
            margin-bottom: 24px; 
            white-space: pre-wrap; 
            page-break-inside: avoid;
        }
    `;
        element.appendChild(style);

        // Generate filename from first tweet
        let filename = 'thread_export.pdf';
        if (currentData.length > 0 && currentData[0].text) {
            // Take first 6 words
            const words = currentData[0].text.split(/\s+/).slice(0, 6);
            // Join and sanitize
            const cleanName = words.join(' ').replace(/[^a-z0-9 ]/gi, '').trim();
            if (cleanName.length > 0) {
                filename = cleanName + '.pdf';
            }
        }

        const opt = {
            margin: 15, // mm
            filename: filename,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        // Use html2pdf (loaded globally from script tag in popup.html)
        // Check if loaded
        if (typeof html2pdf === 'undefined') {
            showStatus("Error: PDF library not loaded.");
            toggleButtons(true);
            return;
        }

        html2pdf().set(opt).from(element).save()
            .then(() => {
                showStatus("PDF Downloaded! ✅");
                toggleButtons(true);
            })
            .catch(err => {
                console.error(err);
                showStatus("Error generating PDF.");
                toggleButtons(true);
            });
    });

    function toggleButtons(enabled) {
        extractBtn.disabled = !enabled;
        copyBtn.disabled = !enabled;
        pdfBtn.disabled = !enabled;

        if (enabled) {
            extractBtn.textContent = "Read Thread";
            copyBtn.style.opacity = "1";
            pdfBtn.style.opacity = "1";
        } else {
            extractBtn.textContent = "Reading...";
            copyBtn.style.opacity = "0.5";
            pdfBtn.style.opacity = "0.5";
        }
    }

    function displayThread(data) {
        showStatus(`Found ${data.length} tweets.`);
        contentEl.classList.remove('hidden');

        if (data.length === 0) {
            contentEl.innerHTML = "<div class='tweet'>No text content found.</div>";
            return;
        }

        data.forEach(tweet => {
            const tweetEl = document.createElement('div');
            tweetEl.className = 'tweet';

            const authorEl = document.createElement('div');
            authorEl.className = 'tweet-author';
            authorEl.textContent = tweet.author;

            const textEl = document.createElement('div');
            textEl.textContent = tweet.text;

            tweetEl.appendChild(authorEl);
            tweetEl.appendChild(textEl);
            contentEl.appendChild(tweetEl);
        });
    }

    function showStatus(msg) {
        statusEl.textContent = msg;
    }
});
