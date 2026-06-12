pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('libs/pdfjs/pdf.worker.min.js');

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'PARSE_PDF') {
    (async () => {
      try {
        const binary = atob(message.pdfBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }

        const pdf = await pdfjsLib.getDocument({
          data: bytes,
          useWorkerFetch: false,
          isEvalSupported: false,
          disableRange: true,
          disableStream: true,
          disableAutoFetch: true,
        }).promise;

        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          fullText += textContent.items.map(s => s.str).join(' ') + '\n';
        }
        sendResponse({ text: fullText });
      } catch (err) {
        sendResponse({ error: err.message });
      }
    })();
    return true;
  }
});