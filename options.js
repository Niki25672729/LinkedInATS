const apiKeyInput = document.getElementById('apiKey');
const saveBtn = document.getElementById('save');
const status = document.getElementById('status');

chrome.storage.local.get('geminiApiKey', ({ geminiApiKey }) => {
  if (geminiApiKey) apiKeyInput.value = geminiApiKey;
});

saveBtn.addEventListener('click', () => {
  const key = apiKeyInput.value.trim();
  
  if (!key || key.length < 30) {
    status.textContent = '❌ Invalid Key format.';
    status.style.color = 'red';
    return;
  }

  chrome.storage.local.set({ geminiApiKey: key }, () => {
    status.textContent = '✓ Saved!';
    status.style.color = 'green';
    setTimeout(() => status.textContent = '', 2000);
  });
});
