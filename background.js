chrome.runtime.onInstalled.addListener(() => {
  console.log("✅ LeetCode PDF Saver installed");
});

// listen for messages from popup.js
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "download") {
    console.log("📥 Trigger download request from popup");
    // you can inject code or handle logic here later
    sendResponse({status: "ok"});
  }
});
