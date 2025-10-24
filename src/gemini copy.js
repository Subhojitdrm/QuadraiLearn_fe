// src/gemini.js
// Frontend-only Gemini client with:
// - Robust JSON extraction for outlines (preserves real chapter titles)
// - Rate limiting (fits your 10 RPM / 250k TPM / 250 RPD)
// - Micro-content chapter generation (fast) with paging
// - Configurable chapter count (12–30)

const GEMINI_URL = import.meta.env.VITE_GEMINI_URL
const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
const OPENROUTER_KEY = import.meta.env.VITE_OPENROUTER_API_KEY

/* ========================= Rate limit & retry ========================= */
const MAX_RPM = 9;                                  // stay below 10 RPM
const MIN_GAP_MS = Math.ceil(60000 / MAX_RPM);      // inter-call gap
const MAX_CONCURRENCY = 1;                          // serialize calls
const MAX_RETRIES = 4;
const BASE_BACKOFF_MS = 1200;

let inFlight = 0
const q = []
let lastCallAt = 0

function sleep(ms){ return new Promise(r=>setTimeout(r, ms)) }

async function schedule(fn){
  return new Promise((resolve, reject) => {
    q.push({ fn, resolve, reject })
    runQueue()
  })
}

async function runQueue(){
  if (inFlight >= MAX_CONCURRENCY) return
  const job = q.shift()
  if (!job) return
  inFlight++
  try {
    const since = Date.now() - lastCallAt
    if (since < MIN_GAP_MS) await sleep(MIN_GAP_MS - since)
    const out = await job.fn()
    lastCallAt = Date.now()
    job.resolve(out)
  } catch (e) {
    job.reject(e)
  } finally {
    inFlight--
    if (q.length) runQueue()
  }
}

async function fetchWithRetry(url, options){
  let attempt = 0
  while (true){
    try{
      const res = await fetch(url, options)
      if (res.ok) return await res.json()
      const text = await res.text()
      if (res.status === 429 || res.status >= 500){
        const retryAfter = parseInt(res.headers.get('retry-after') || '0', 10)
        const backoff = retryAfter ? retryAfter*1000 : (BASE_BACKOFF_MS * Math.pow(2, attempt))
        if (attempt < MAX_RETRIES){
          attempt++
          await sleep(backoff)
          continue
        }
      }
      throw new Error(`Gemini ${res.status}: ${text}`)
    }catch(err){
      if (attempt < MAX_RETRIES){
        attempt++
        await sleep(BASE_BACKOFF_MS * Math.pow(2, attempt))
        continue
      }
      throw err
    }
  }
}

/* ========================= Core call ========================= */
async function callAI(text, provider = 'Gemini') {
  let url, options, responsePath;

  if (provider === 'OpenRouter') {
    url = OPENROUTER_URL;
    options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENROUTER_KEY}`
      },
      body: JSON.stringify({
        model: "alibaba/tongyi-deepresearch-30b-a3b:free", // From your example
        messages: [{ role: "user", content: text }]
      })
    };
    responsePath = data => data?.choices?.[0]?.message?.content || '';
  } else { // Default to Gemini
    url = `${GEMINI_URL}?key=${GEMINI_KEY}`;
    options = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text }]}],
        generationConfig: { thinkingConfig: { thinkingBudget: 1 } }
      })
    };
    responsePath = data => data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  return schedule(async () => {
    const data = await fetchWithRetry(
      url,
      options
    )
    return responsePath(data);
  })
}

/* ========================= Outline helpers ========================= */
function tryParseJSON(s) {
  try { return JSON.parse(s) } catch { return null }
}

// Extract the first plausible JSON object/array from any text
function extractJSONObject(text) {
  if (!text) return null
  // ```json ... ```
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) {
    const j = tryParseJSON(fence[1].trim())
    if (j) return j
  }
  // first balanced braces
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start !== -1 && end !== -1 && end > start) {
    const candidate = text.slice(start, end + 1)
    const j = tryParseJSON(candidate)
    if (j) return j
  }
  // array root
  const arrStart = text.indexOf('[')
  const arrEnd = text.lastIndexOf(']')
  if (arrStart !== -1 && arrEnd !== -1 && arrEnd > arrStart) {
    const arr = tryParseJSON(text.slice(arrStart, arrEnd + 1))
    if (Array.isArray(arr)) return { chapters: arr }
  }
  return null
}

// Normalize outline to { chapters: [{ title, subsections: [] }, ...] }
function normalizeOutline(raw, cap = 30) {
  const base = Array.isArray(raw) ? { chapters: raw } : (raw || {})
  const list = Array.isArray(base.chapters) ? base.chapters : []

  const mapped = list.map((c, i) => {
    const title =
      (c?.title ??
       c?.chapterTitle ??
       c?.name ??
       c?.heading ??
       c?.Chapter ??
       `Chapter ${i + 1}`) + ''
    let subs = c?.subsections ?? c?.sections ?? c?.subSections ?? []
    if (!Array.isArray(subs)) subs = []
    subs = subs.map(s =>
      typeof s === 'string' ? s :
      (s?.title ?? s?.name ?? s?.heading ?? 'Section')
    )
    return { title: title.trim() || `Chapter ${i + 1}`, subsections: subs.slice(0, 6) }
  })

  if (!mapped.length) {
    // fallback: still provide many chapters to populate UI
    return {
      chapters: Array.from({ length: Math.min(24, cap) }, (_, i) => ({
        title: `Chapter ${i + 1}`,
        subsections: ['Key ideas', 'Examples', 'Quick recap']
      }))
    }
  }
  return { chapters: mapped.slice(0, cap) }
}

/* ========================= Public API ========================= */
/**
 * Generate a comprehensive outline with many chapters.
 * @param {object} opts
 * @param {string} opts.topic
 * @param {string} opts.style
 * @param {string} opts.level
 * @param {string} [opts.language]
 * @param {string} [opts.board]
 * @param {string} [opts.className]
 * @param {string} [opts.examName]
 * @param {string} [opts.purpose='Study']
 * @param {string} [opts.aiProvider='Gemini'] 'Gemini' or 'OpenRouter'
 */
export async function generateOutline({ topic, style, purpose = 'Study', level, language, board, className, examName, aiProvider = 'Gemini' }) {
  const lang = language ? `Language: ${language}\n` : ''

  // --- Professional Prompt Generation ---
  let purposeInstructions = '';
  switch (purpose) {
    case 'Study':
    default:
      purposeInstructions = `The outline should be a comprehensive, well-structured guide for a student learning this topic from the specified level. It should build from simple to complex concepts.`;
      if (style === 'Technical') {
        purposeInstructions += ` The content should be detailed and precise, suitable for a technical audience such as engineers, scientists, doctors, or researchers.`;
      }
      break;
    case 'Teaching':
      purposeInstructions = `The outline should be structured for teaching. Include chapters on foundational concepts first, followed by practical applications. Add a concluding chapter with a summary and project ideas for students.`;
      break;
    case 'Interview Prep':
      purposeInstructions = `The outline must be hyper-focused on interview preparation. Prioritize chapters on core concepts, data structures, algorithms, and system design questions relevant to the topic. Include a dedicated chapter for "Behavioral Questions & STAR Method" and another for "Mock Interview Scenarios".`;
      break;
    case 'Exam Prep':
      purposeInstructions = `The outline must be optimized for preparing for the '${examName || 'relevant'} exam'. It should cover the most frequently tested topics for this exam. Conclude with a chapter titled "Final Review & Mock Exam" containing subsections like "Key Formulas and Definitions", "Common Pitfalls", and "Full-Length Practice Test Questions".`;
      break;
    case 'Story':
      purposeInstructions = `Create a narrative-driven outline. The chapters should follow a story arc: Introduction/Setup, Rising Action, Climax, Falling Action, and Resolution. Each subsection should advance the plot or develop characters.`;
      break;
    case 'Self Knowledge':
      purposeInstructions = `The outline should be for broad understanding and self-knowledge. It should cover the history, key figures, major theories, and modern implications of the topic in a well-rounded manner.`;
      break;
  }

  const prompt =
`You are an expert curriculum designer tasked with creating a detailed book outline. Your output must be ONLY a valid JSON object.

**Primary Goal:**
Generate a comprehensive, well-structured book outline based on the following user requirements. The number of chapters should be between 12 and 20, ensuring thorough coverage of the topic.

**User Requirements:**
- **Topic:** ${topic}
- **Book Style:** ${style}
- **Audience Level:** ${level}
- **Primary Purpose:** ${purpose}
${style === 'Academic' && board ? `- **Academic Board:** ${board}\n` : ''}
${style === 'Academic' && className ? `- **Academic Class:** ${className}\n` : ''}
${purpose === 'Exam Prep' && examName ? `- **Target Exam:** ${examName}\n` : ''}
${lang ? `- **Language:** ${language}` : ''}

**Detailed Instructions:**
1.  **Structure:** The outline must contain a root object with a "chapters" key, which is an array of chapter objects.
2.  **Chapters:** Each chapter object must have a "title" (string) and a "subsections" (array of strings).
3.  **Subsections:** Each chapter must contain between 3 and 6 concise, focused subsection titles.
4.  **Content Logic:** The chapter progression must be logical, starting with fundamentals and moving to more advanced topics, tailored to the specified 'Purpose'.
5.  **Purpose-Driven Content:**
    ${purposeInstructions}

**Output Format (Strict JSON):**
You must return ONLY a single, valid JSON object that adheres to this schema. Do not include any explanatory text, markdown formatting, or anything else outside of the JSON structure.

**JSON Schema:**
{
  "chapters": [
    { "title": "string", "subsections": ["string", "..."] }
  ]
}`

  // Store the generated prompt for future use during chapter creation
  localStorage.setItem('last_outline_prompt', prompt);

  const raw = await callAI(prompt, aiProvider)

  const obj = extractJSONObject(raw)
  if (obj) return normalizeOutline(obj, 30)

  try { return normalizeOutline(JSON.parse(raw), 30) }
  catch { return normalizeOutline(null, 30) }
}

/**
 * Generate content for a single subsection of a chapter.
 * @param {object} opts
 * @param {string} opts.topic
 * @param {string} opts.style
 * @param {string} opts.level
 * @param {string} [opts.language]
 * @param {object} opts.chapter The specific chapter object from the outline
 * @param {string} opts.subsectionTitle The title of the subsection to generate
 * @param {number} [opts.targetWords=250]
 * @param {string} [opts.purpose] The overall purpose of the book.
 * @param {string} [opts.aiProvider='Gemini']
 * @returns {Promise<string>}
 */
export async function generateSubsection({
  topic, style, level, language, chapter, subsectionTitle, purpose,
  targetWords = 750, aiProvider = 'Gemini',
}) {
  const lang = language ? `Write in ${language}.\n` : ''
  let styleInstructions = `Style: ${style}`;
  if (style === 'Technical Book') {
    styleInstructions = `
Use an easy-to-understand, layman-friendly tone with real-world examples.
For this specific subsection, follow this structure where applicable:
1.  **Overview**: A brief introduction to the subsection's main topic.
2.  **Component/Concept & Example**: Provide a clear definition, its use cases, and a concise code example in a markdown block.
3.  **Best Practices**: Conclude with actionable tips related to this subsection.
`
  }

  // Retrieve the full context from the original outline prompt
  const outlinePromptContext = localStorage.getItem('last_outline_prompt') || '';

  const prompt =
`You are an expert author writing a single, detailed subsection for a book.

**Overall Book Context (from original outline request):**
---
${outlinePromptContext}
---

**Your Current Task:**
You are now writing the content for a specific subsection within the chapter titled "${chapter.title}".

**Subsection to Write:**
### ${subsectionTitle}

**Instructions:**
1.  ${lang}Adhere strictly to the overall book context provided above (Topic, Style, Level, Purpose, etc.).
2.  The content must be detailed, comprehensive, and focused *only* on the subsection: "${subsectionTitle}".
3.  The target length is approximately ${targetWords} words.
4.  Your output must be ONLY the markdown content for this subsection, starting with the heading "### ${subsectionTitle}". Do not include any other text or explanation.`

  try {
    // First, try the default provider (Gemini)
    const chunk = (await callAI(prompt, aiProvider)).replace(/\*{3,}/g, '**');
    return chunk;
  } catch (error) {
    console.warn(`Primary AI provider (${aiProvider}) failed. Retrying with OpenRouter.`, error);
    // If it fails, fall back to OpenRouter
    const chunk = (await callAI(prompt, 'OpenRouter')).replace(/\*{3,}/g, '**');
    return chunk;
  }
}

/**
 * Generate a mock test for a given chapter content.
 * @param {object} opts
 * @param {string} opts.topic The topic for the test.
 * @param {string} [opts.language]
 * @param {string} [opts.purpose]
 * @param {string} opts.complexity The complexity of the questions (e.g., 'Easy', 'Medium', 'Hard').
 * @param {number} [opts.questionCount=5] The number of questions to generate.
 * @param {string} [opts.aiProvider='Gemini']
 * @returns {Promise<{testId: number, questions: Array<object>}>} An object with the test ID and an array of question objects.
 */
export async function generateMockTest({ topic, language, purpose, complexity = 'Medium', questionCount = 5, aiProvider = 'Gemini' }) {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Authentication required to generate a mock test.');
  }

  const payload = {
    topic,
    complexity,
    purpose,
    questionCount,
    language: language || 'English', // Default to English if not provided
  };

  const response = await fetch('https://quadrailearn.quadravise.com/api/tests/generate.php', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(result.message || 'Failed to generate the mock test.');
  }

  // The backend is expected to return a JSON string inside the 'questions' property,
  // which needs to be parsed.
  let questions = [];
  if (typeof result.questions === 'string') {
    try {
      questions = JSON.parse(result.questions);
    } catch (e) {
      console.error("Failed to parse questions JSON from API response:", e);
      throw new Error("Received malformed test data from the server.");
    }
  } else {
    // If it's already an object (array), use it directly.
    questions = result.questions || [];
  }

  return { testId: result.test?.id || result.testId, questions };
}

/**
 * Submits the results of a mock test.
 * @param {object} opts
 * @param {number} opts.testId The ID of the test being submitted.
 * @param {number} opts.durationSec The time taken in seconds.
 * @param {Array<{index: number, choiceIndex: number}>} opts.answers The user's answers.
 * @returns {Promise<object>} The submission result from the API.
 */
export async function submitMockTest({ testId, durationSec, answers }) {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Authentication required to submit a mock test.');
  }

  const payload = { testId, durationSec, answers };

  const response = await fetch('https://quadrailearn.quadravise.com/api/tests/submit.php', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(result.message || 'Failed to submit the test results.');
  }

  return result;
}

/**
 * Fetches the list of previously taken mock tests for the user.
 * @returns {Promise<Array<object>>} A promise that resolves to an array of test history objects.
 */
export async function listMockTests() {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Authentication required to view test history.');
  }

  const response = await fetch('https://quadrailearn.quadravise.com/api/tests/list.php', {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(result.message || 'Failed to fetch test history.');
  }

  return result.tests || [];
}

/**
 * Fetches the list of tests the user has already taken.
 * @returns {Promise<Array<object>>} A promise that resolves to an array of taken test objects.
 */
export async function listTakenMockTests() {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Authentication required to view test history.');
  }

  const response = await fetch('https://quadrailearn.quadravise.com/api/tests/taken.php', {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(result.message || 'Failed to fetch taken tests.');
  }

  // The /taken.php API has a different structure: { ok: true, items: [{ test: {...}, lastSubmission: {...} }] }
  if (result.items) {
    return result.items.map(item => ({
      ...item.test,
      score: item.lastSubmission?.scorePercent ?? 0,
      taken_at: item.lastSubmission?.created_at,
      lastSubmissionId: item.lastSubmission?.id,
    }));
  }

  return result.tests || [];
}

/**
 * Fetches the details of a single mock test.
 * @param {object} opts
 * @param {number} opts.testId The ID of the test to view.
 * @param {boolean} [opts.revealAnswers=false] Whether to include answers in the response.
 * @returns {Promise<object>} A promise that resolves to the test object.
 */
export async function viewMockTest({ testId, revealAnswers = false }) {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Authentication required to view a test.');
  }

  const url = new URL('https://quadrailearn.quadravise.com/api/tests/view.php');
  url.searchParams.append('id', testId);
  if (revealAnswers) {
    url.searchParams.append('revealAnswers', '1');
  }

  const response = await fetch(url.toString(), {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(result.message || 'Failed to fetch test details.');
  }

  return result.test || {};
}

/**
 * Fetches the questions for a specific mock test.
 * @param {object} opts
 * @param {number} opts.testId The ID of the test.
 * @returns {Promise<Array<object>>} A promise that resolves to an array of question objects.
 */
export async function getMockTestQuestions({ testId }) {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Authentication required to fetch test questions.');
  }

  const response = await fetch(`https://quadrailearn.quadravise.com/api/tests/questions.php?testId=${testId}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(result.message || 'Failed to fetch test questions.');
  }

  // The backend is expected to return a JSON string inside the 'questions' property,
  // which needs to be parsed.
  if (typeof result.questions === 'string') {
    try {
      return JSON.parse(result.questions);
    } catch (e) {
      throw new Error("Received malformed test data from the server.");
    }
  }

  return result.questions || [];
}

/**
 * Fetches the results of a specific test submission.
 * @param {object} opts
 * @param {number} opts.submissionId The ID of the submission to view.
 * @returns {Promise<object>} A promise that resolves to the submission result object.
 */
export async function getMockTestResult({ submissionId }) {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('Authentication required to view test results.');
  }

  const response = await fetch(`https://quadrailearn.quadravise.com/api/tests/result.php?submissionId=${submissionId}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const result = await response.json();
  if (!response.ok || !result.ok) {
    throw new Error(result.message || 'Failed to fetch test results.');
  }

  return result;
}
