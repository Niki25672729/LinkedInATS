(function () {
  let lastUrl = location.href;
  const scoreCache = {};

  function getJobId() {
    const match = location.href.match(/(\d{10,})/);
    return match ? match[1] : null;
  }

  function getButtonStyle() {
    if (location.href.includes('/search-results/')) {
      return {
        className: '',
        cssText: 'padding: 0 12px; height: 32px; background: #0a66c2; color: white; border: none; border-radius: 16px; cursor: pointer; font-weight: 600; font-size: 14px; display: inline-flex; align-items: center; visibility: visible; white-space: nowrap;'
      };
    }
    return {
      className: 'artdeco-button artdeco-button--3 artdeco-button--primary',
      cssText: 'margin-right: 8px; visibility: visible;'
    };
  }

  function findSaveButton() {
    const byAriaLabel = document.querySelector('[aria-label="Save the job"], [aria-label="Saved the job"], [aria-label="Unsave the job"]');
    if (byAriaLabel) return byAriaLabel;
    const byClass = document.querySelector('.jobs-save-button');
    if (byClass) return byClass;
    return null;
  }

  function findFlexRow(saveBtn) {
    let el = saveBtn.parentElement;
    for (let i = 0; i < 8; i++) {
      if (!el) break;
      const hasApply = el.querySelector(
        '#jobs-apply-button-id, [aria-label^="Apply to"], [aria-label^="Easy Apply to"], [aria-label="Apply on company website"]'
      );
      if (hasApply) return el;
      el = el.parentElement;
    }
    return saveBtn.closest('.display-flex') || saveBtn.parentElement?.parentElement;
  }

  function getJobDescription() {
    const byClass = document.querySelector('.jobs-description-content__text');
    if (byClass) return byClass.innerText;

    const candidates = [...document.querySelectorAll('[class*="description"], [class*="job-detail"]')];
    for (const el of candidates) {
      if (el.innerText && el.innerText.length > 200) return el.innerText;
    }

    const allDivs = [...document.querySelectorAll('div')];
    let longest = '';
    for (const div of allDivs) {
      if (div.children.length < 10 && div.innerText && div.innerText.length > longest.length) {
        longest = div.innerText;
      }
    }
    return longest || null;
  }

  function setButtonState(text, disabled) {
    const b = document.getElementById('ats-score-btn');
    if (!b) return;
    b.innerText = text;
    b.disabled = disabled;
    b.style.opacity = disabled ? '0.6' : '';
    b.style.pointerEvents = disabled ? 'none' : '';
  }

  function removeButton() {
    document.getElementById('ats-score-btn')?.remove();
    document.getElementById('ats-file-input')?.remove();
  }

  function injectButton() {
    if (document.getElementById('ats-score-btn')) return;

    const saveBtn = findSaveButton();
    if (!saveBtn) return;

    const flexRow = findFlexRow(saveBtn);
    if (!flexRow) return;

    const btn = document.createElement('button');
    btn.id = 'ats-score-btn';
    const { className, cssText } = getButtonStyle();
    btn.className = className;
    btn.style.cssText = cssText;

    const jobId = getJobId();
    btn.innerText = jobId && scoreCache[jobId] !== undefined ? `Score: ${scoreCache[jobId]}` : 'Get Score';

    const fileInput = document.createElement('input');
    fileInput.id = 'ats-file-input';
    fileInput.type = 'file';
    fileInput.accept = '.pdf';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);

    btn.addEventListener('click', () => {
      fileInput.value = '';
      fileInput.click();
    });

    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      setButtonState('Analyzing...', true);

      try {
        const jd = getJobDescription();
        const base64 = await fileToBase64(file);

        chrome.runtime.sendMessage({ type: "GET_SCORE", jd, pdfBase64: base64 }, (response) => {
          console.log('=== Response received ===', response);
          const id = getJobId();
          if (chrome.runtime.lastError) {
            alert('Extension error: ' + chrome.runtime.lastError.message);
            const displayText = id && scoreCache[id] !== undefined ? `Score: ${scoreCache[id]}` : 'Get Score';
            setButtonState(displayText, false);
          } else if (response.error) {
            alert(response.error);
            const displayText = id && scoreCache[id] !== undefined ? `Score: ${scoreCache[id]}` : 'Get Score';
            setButtonState(displayText, false);
          } else {
            scoreCache[id] = response.score;
            setButtonState(`Score: ${response.score}`, false);
          }
          fileInput.value = '';
        });
      } catch (err) {
        alert('Error: ' + err.message);
        const id = getJobId();
        const displayText = id && scoreCache[id] !== undefined ? `Score: ${scoreCache[id]}` : 'Get Score';
        setButtonState(displayText, false);
        fileInput.value = '';
      }
    });

    let saveBtnContainer = saveBtn;
    while (saveBtnContainer.parentElement !== flexRow) {
      saveBtnContainer = saveBtnContainer.parentElement;
    }

    flexRow.insertBefore(btn, saveBtnContainer);
    flexRow.insertBefore(fileInput, saveBtnContainer);
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  let retryTimer = null;
  function scheduleRetry() {
    if (retryTimer) clearTimeout(retryTimer);
    let attempts = 0;
    function attempt() {
      if (document.getElementById('ats-score-btn')) return;
      injectButton();
      attempts++;
      if (attempts < 20) retryTimer = setTimeout(attempt, 500);
    }
    attempt();
  }

  function onUrlChange() {
    const currentUrl = location.href;
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      removeButton();
      if (getJobId()) scheduleRetry();
    }
  }

  // Patch history API to catch SPA navigation
  const _pushState = history.pushState.bind(history);
  history.pushState = function (...args) {
    _pushState(...args);
    onUrlChange();
  };

  const _replaceState = history.replaceState.bind(history);
  history.replaceState = function (...args) {
    _replaceState(...args);
    onUrlChange();
  };

  window.addEventListener('popstate', onUrlChange);

  // MutationObserver only handles missing button, not URL changes
  const urlObserver = new MutationObserver(() => {
    if (!document.getElementById('ats-score-btn') && getJobId()) {
      injectButton();
    }
  });

  urlObserver.observe(document.body, { childList: true, subtree: true });

  if (getJobId()) scheduleRetry();
})();