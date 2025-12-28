chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "extract_thread") {
    scrollAndExtract(sendResponse);
    return true;
  }
});

async function scrollAndExtract(sendResponse) {
  try {
    const tweetsMap = new Map();

    // Config
    const MAX_TWEETS = 20;
    const SCROLL_DELAY = 1200;
    const MAX_CONSECUTIVE_NON_AUTHOR = 8;

    // 1. Identify Main Author
    const firstTweet = document.querySelector('[data-testid="tweet"]');
    if (!firstTweet) {
      sendResponse({ status: "error", message: "No tweets found. Please scroll to the top." });
      return;
    }
    const mainHandle = getHandle(firstTweet);
    console.log("Thread Author Target:", mainHandle);

    if (!mainHandle) {
      sendResponse({ status: "error", message: "Could not identify thread author." });
      return;
    }

    let ConsecutiveNonAuthorCount = 0;

    // Loop
    while (tweetsMap.size < MAX_TWEETS) {
      const { foundNew, consecutiveNonAuthor } = scrapeView(mainHandle, tweetsMap);

      ConsecutiveNonAuthorCount = consecutiveNonAuthor;

      if (ConsecutiveNonAuthorCount >= MAX_CONSECUTIVE_NON_AUTHOR) {
        break;
      }

      const previousY = window.scrollY;
      window.scrollBy(0, window.innerHeight * 0.8);
      await new Promise(r => setTimeout(r, SCROLL_DELAY));

      if (Math.abs(window.scrollY - previousY) < 10) {
        window.scrollBy(0, 300);
        await new Promise(r => setTimeout(r, 500));
        if (Math.abs(window.scrollY - previousY) < 10) break;
      }
    }

    const threadData = Array.from(tweetsMap.values());
    sendResponse({ status: "success", data: threadData });

  } catch (error) {
    console.error("X Reader Error:", error);
    sendResponse({ status: "error", message: error.message });
  }
}

function scrapeView(mainHandle, map) {
  const tweets = Array.from(document.querySelectorAll('[data-testid="tweet"]'));
  let foundNew = 0;
  let currentConsecutiveNonAuthor = 0;

  for (const t of tweets) {
    const handle = getHandle(t);

    if (handle === mainHandle) {
      currentConsecutiveNonAuthor = 0;

      // STRICT FILTER FOR "COMMENTS TO OTHERS"
      if (isSafeThreadTweet(t, mainHandle)) {
        if (extractTweet(t, handle, map)) {
          foundNew++;
        }
      }
    } else {
      currentConsecutiveNonAuthor++;
    }
  }

  return { foundNew, consecutiveNonAuthor: currentConsecutiveNonAuthor };
}

function isSafeThreadTweet(tweetNode, mainHandle) {
  // We want to KEEP:
  // 1. Tweets with NO "Replying to" (Start of thread)
  // 2. Tweets "Replying to @MainAuthor" ONLY (Thread continuation)

  // We want to DISCARD:
  // 1. Tweets "Replying to @Other"
  // 2. Tweets "Replying to @MainAuthor and @Other"

  // Find the "Replying to" container
  // It's usually a div with text "Replying to ..."
  // We iterate through all divs to find one that contains "Replying to"
  const allDivs = tweetNode.querySelectorAll('div[dir="ltr"]');
  let replyingToDiv = null;

  for (const div of allDivs) {
    if (div.innerText.includes("Replying to")) {
      replyingToDiv = div;
      break;
    }
  }

  // Case 1: No "Replying to" -> Keeps (likely top tweet)
  if (!replyingToDiv) return true;

  // Case 2: Has "Replying to" -> Analyze the handles
  // Collect all handles mentioned in this line
  const links = replyingToDiv.querySelectorAll('a');

  for (const link of links) {
    const href = link.getAttribute('href'); // e.g. /username
    if (!href) continue;

    const handle = "@" + href.replace('/', '');

    // If we find ANY handle that is NOT the main author, fail it.
    if (handle.toLowerCase() !== mainHandle.toLowerCase()) {
      return false; // It involves someone else
    }
  }

  // If we passed the check (all handles were MainAuthor), keep it.
  return true;
}

function extractTweet(node, handle, map) {
  const textNode = node.querySelector('[data-testid="tweetText"]');
  if (!textNode) return false;

  const timeLink = node.querySelector('a[href*="/status/"]');
  const tweetId = timeLink ? timeLink.getAttribute('href') : null;

  const userNode = node.querySelector('[data-testid="User-Name"]');
  const displayName = userNode ? userNode.innerText.split('\n')[0] : handle;

  const text = textNode.innerText;
  const key = tweetId || (handle + text.substring(0, 30));

  if (!map.has(key)) {
    map.set(key, { author: displayName, handle, text });
    return true;
  }
  return false;
}

function getHandle(tweetNode) {
  const userContainer = tweetNode.querySelector('[data-testid="User-Name"]');
  if (!userContainer) return null;
  const text = userContainer.innerText;
  const match = text.match(/@(\w+)/);
  return match ? match[0] : null;
}
