const GEMINI_MODEL = 'gemini-2.5-flash-lite';

const GEMINI_PROMPT = (jd, resumeText) => `You are a strict ATS (Applicant Tracking System) evaluator.
Score the resume against the job description from 0 to 100 based on the following criteria:

1. Keyword match: Do the resume's skills, tools, and technologies match those in the job description?
2. Job title & role alignment: Does the candidate's experience align with the role?
3. Required qualifications: Does the resume meet the required education, years of experience, and certifications?
4. Grammar & spelling: Penalize typos, grammatical errors, and unprofessional language.
5. Language & clarity: Is the resume written in clear, professional language? Penalize vague or generic statements.
6. Formatting signals: Penalize if the resume appears to have parsing issues (garbled text, missing sections, etc).
7. ATS compatibility: Penalize fancy formatting, tables, or graphics that ATS systems struggle to parse.
8. Contact information: Check for presence of key personal info such as phone number, email address, and location. Penalize if any are missing, as ATS systems and recruiters rely on these to follow up.

Be strict and realistic. Most resumes should score between 30-70. Only an exceptional, highly tailored resume should score above 85.

Reply with JSON only, no markdown: { "score": <number>, "reason": "<2-3 sentence summary of strengths and weaknesses>" }

Job Description:
${jd}

Resume:
${resumeText}`;

async function ensureOffscreenDocument() {
  try {
    await chrome.offscreen.closeDocument();
  } catch (err) {
    // No document to close, ignore
  }
  await chrome.offscreen.createDocument({
    url: chrome.runtime.getURL('offscreen.html'),
    reasons: ['DOM_PARSER'],
    justification: 'Parse PDF using pdf.js which requires DOM'
  });
}

async function parsePdfFromBase64(base64) {
  await ensureOffscreenDocument();
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('PDF parsing timed out')), 30000);
    chrome.runtime.sendMessage({ type: 'PARSE_PDF', pdfBase64: base64 }, (response) => {
      clearTimeout(timeout);
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
      if (!response) return reject(new Error('No response from offscreen document'));
      if (response.error) return reject(new Error(response.error));
      resolve(response.text);
    });
  });
}

async function getScore(jd, resumeText) {
  const { geminiApiKey } = await chrome.storage.local.get('geminiApiKey');
  if (!geminiApiKey) return { error: 'No API key set. Click the extension icon to add your Gemini API key.' };

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'x-goog-api-key': geminiApiKey 
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: GEMINI_PROMPT(jd, resumeText) }] }]
    })
  });

  console.log('=== ATS Score Request ===');
  console.log('Job Description length:', jd.length);
  console.log('Resume Text length:', resumeText.length);
  console.log('JD preview:', jd.slice(0, 200));
  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    console.error('Gemini API Error: No content returned');
    return { error: 'The AI was unable to generate a score. Please check your API key and quota.' };
  }
  const clean = text.replace(/```json|```/g, '').trim();
  console.log('Raw Gemini text:', text);
  console.log('Cleaned text:', clean);
  const parsed = JSON.parse(clean);
  console.log('Parsed result:', parsed);
  return { score: parsed.score, reason: parsed.reason };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_SCORE') {
    (async () => {
      try {
        const resumeText = await parsePdfFromBase64(message.pdfBase64);
        const result = await getScore(message.jd, resumeText);
        sendResponse(result);
      } catch (err) {
        sendResponse({ error: err.message });
      }
    })();
    return true;
  }
});
