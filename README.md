# LinkedIn ATS Scorer

A Chrome extension that scores your resume against LinkedIn job descriptions using Google's Gemini AI — right from the job listing page.

![LinkedIn ATS Scorer](https://img.shields.io/badge/Chrome-Extension-green) ![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue) ![License](https://img.shields.io/badge/License-GPL-yellow)

---

## Features

- **One-click scoring** — click "Get Score" next to the Apply button on any LinkedIn job listing
- **AI-powered analysis** — uses Gemini AI to evaluate your resume against the job description
- **Strict ATS criteria** — scores based on keyword match, role alignment, qualifications, grammar, language clarity, formatting, ATS compatibility, and contact information
- **Score caching** — scores are remembered as you browse between jobs in the same session
- **Works everywhere on LinkedIn** — job pages, search results, recommended jobs, and collections

---

## How It Works

1. You click **Get Score** next to the Apply button on a LinkedIn job
2. A file picker opens — select your resume PDF
3. The extension extracts text from your PDF locally (no upload to third-party servers)
4. The resume text and job description are sent to Gemini AI for scoring
5. A score from 0–100 appears on the button

---

## Scoring Criteria

The AI evaluates your resume on:

1. **Keyword match** — skills, tools, and technologies vs. the job description
2. **Role alignment** — does your experience match the role?
3. **Qualifications** — education, years of experience, certifications
4. **Grammar & spelling** — typos and unprofessional language are penalized
5. **Language & clarity** — vague or generic statements are penalized
6. **Formatting** — garbled or unparseable text is penalized
7. **ATS compatibility** — tables, graphics, and fancy formatting reduce score
8. **Contact information** — checks for phone number, email, and location

Most resumes score between 30–70. A score above 85 indicates an exceptional, highly tailored resume.

---

## Installation

### Manual Installation (Developer Mode)

1. Clone or download this repository
   ```bash
   git clone https://github.com/your-username/linkedin-ats-scorer.git
   cd linkedin-ats-scorer
   ```

2. Download pdf.js library files
   ```bash
   mkdir -p libs/pdfjs
   curl -o libs/pdfjs/pdf.min.js https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js
   curl -o libs/pdfjs/pdf.worker.min.js https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js
   ```

3. Open Chrome and go to `chrome://extensions`

4. Enable **Developer mode** (top right toggle)

5. Click **Load unpacked** and select the project folder

6. The extension icon will appear in your toolbar

---

## Setup

1. Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

2. Click the extension icon in your Chrome toolbar

3. Enter your API key and click **Save**

---

## Usage

1. Go to any LinkedIn job listing (search results, recommended jobs, or a job page)

2. Click the blue **Get Score** button next to the Apply button

3. Select your resume PDF when the file picker opens

4. Wait a few seconds while Gemini analyzes your resume

5. The button will show your score, e.g. **Score: 72**

6. Browse to other jobs — previous scores are remembered for the session

---

## Project Structure

```
linkedin-ats-scorer/
├── manifest.json         # Extension configuration
├── content.js            # Injects the Get Score button into LinkedIn pages
├── background.js         # Service worker — orchestrates PDF parsing and Gemini API calls
├── offscreen.html        # Hidden page for pdf.js DOM access
├── offscreen.js          # PDF text extraction using pdf.js
├── options.html          # Popup UI for API key entry
├── options.js            # Saves/loads API key from local storage
└── libs/
    └── pdfjs/
        ├── pdf.min.js         # pdf.js library (not included, see Installation)
        └── pdf.worker.min.js  # pdf.js worker (not included, see Installation)
```

---

## Privacy

- Your resume is processed **locally** in the extension — it is never uploaded to any server other than the Gemini API
- Your Gemini API key is stored in `chrome.storage.local` on your device only
- No analytics, tracking, or data collection of any kind

---

## Free Tier Limits

The extension uses the Gemini API free tier by default:

| Limit | Value |
|---|---|
| Requests per minute | 15 |
| Requests per day | 1,500 |
| Cost | Free |

If you hit the daily limit, wait until midnight Pacific Time for it to reset. For higher limits, set up billing in [Google AI Studio](https://aistudio.google.com).

---

## Requirements

- Google Chrome (Manifest V3 support)
- A free [Gemini API key](https://aistudio.google.com/apikey)

---

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

---

## License

[GPL-3.0](LICENSE)

This project is licensed under the GNU General Public License v3.0. Any derivative work must also be open source and distributed under the same license.
