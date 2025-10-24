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
const MAX_RPM = 9;                                  // stay below 10 RPM
const MIN_GAP_MS = Math.ceil(60000 / MAX_RPM);      // inter-call gap
const MAX_CONCURRENCY = 1;                          // serialize calls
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
 * @param {string} [opts.audience] // NEW
 * @param {string} [opts.department] // NEW
 * @param {string} [opts.govType] // NEW
 * @param {string} [opts.stateName] // NEW
 * @param {string} [opts.techGoal] // NEW
 * @param {string} [opts.videoDuration] // NEW
 * @param {string} [opts.aiProvider='Gemini'] 'Gemini' or 'OpenRouter'
 */
export async function generateOutline({ 
    topic, style, purpose = 'Study', level, language, 
    board, className, examName, 
    audience, department, govType, stateName, techGoal, videoDuration, // NEW PARAMETERS
    aiProvider = 'Gemini' 
}) {
    const lang = language ? `Language: ${language}\n` : ''

    // --- 1. CONTEXT INSTRUCTIONS BASED ON AUDIENCE & PURPOSE ---
    let contextInstructions = '';

    // A. ACADEMIC CONTEXT (School/College)
    if (audience === 'School Academic' || audience === 'College Academic') {
        contextInstructions += `Target Audience: ${audience}. `;
        contextInstructions += `Affiliation: ${board}${stateName ? ` (${stateName})` : ''}. `;
        contextInstructions += `Level/Class: ${className}. `;
        
        if (audience === 'College Academic' && department) {
            contextInstructions += `Course/Dept: ${department}. `;
        }
        
        if (purpose === 'Academic Project' || style === 'Academic Project Work') {
            contextInstructions += `Goal: Generate a formal project/thesis report structure. Focus on mandatory sections like Abstract, Methodology, Results, and References.`;
        } else if (purpose === 'Competitive Exam Prep' && topic.toUpperCase().includes('JEE')) {
            contextInstructions += `Goal: Prepare detailed study material specifically aligned with the JEE syllabus.`;
        }
    }
    
    // B. GOVT EXAM ASPIRANT CONTEXT
    else if (audience === 'Govt Exam Aspirant' || purpose === 'Govt Exam Prep') {
        contextInstructions += `Target Audience: Government Exam Aspirant. `;
        contextInstructions += `Target Level: ${govType} Government. `;
        contextInstructions += `Exam: ${examName}. `;
        if (govType === 'State' && stateName) {
            contextInstructions += `State Focus: ${stateName}. `;
        }
        contextInstructions += `Goal: Outline must prioritize historically important and frequently tested topics for this specific exam (${examName || 'Govt Exam'}), focusing on breadth and accuracy.`;
    }
    
    // C. TECH PROFESSIONAL CONTEXT
    else if (audience === 'Tech Professional') {
        contextInstructions += `Target Audience: Tech Professional. `;
        contextInstructions += `Goal: ${techGoal}. `;
        if (techGoal === 'Interview Preparation') {
            contextInstructions += `Focus heavily on conceptual depth, system design, and common interview questions related to the topic.`;
        } else if (techGoal === 'Skill Up/Certification') {
            contextInstructions += `Focus on practical applications, case studies, and areas frequently covered by certification exams.`;
        }
    }
    
    // D. CONTENT CREATOR CONTEXT
    else if (audience === 'Content Creator' || purpose === 'Video Script') {
        contextInstructions += `Target Audience: Content Creator. `;
        contextInstructions += `Output Format: Script/Video structure. `;
        contextInstructions += `Goal: Outline chapters as video segments. The length goal is ${videoDuration}. Ensure a hook, clear transitions, and a strong call-to-action structure.`;
    }
    
    // E. GENERAL/OTHER CONTEXT
    else {
        contextInstructions = `The outline should be a well-structured guide for a general reader or student learning this topic.`;
    }


    // --- 2. DYNAMIC INSTRUCTIONS BASED ON PURPOSE (Refined from previous) ---
    let purposeInstructions = '';
    
    switch (purpose) {
        case 'Study':
        default:
            purposeInstructions = `Build the knowledge from simple fundamentals to complex applications. Tailor the depth to the '${level}' level.`;
            break;
        case 'Teaching':
            purposeInstructions = `Structure for pedagogical flow: Fundamentals, Practical Exercises, Case Studies, and a final Chapter on Review/Assessment.`;
            break;
        case 'Interview Prep':
            purposeInstructions = `Prioritize core concepts and application-based chapters. Include a dedicated chapter for system design or behavioral questions.`;
            break;
        case 'Competitive Exam Prep':
            purposeInstructions = `Optimize for high-score retention. Focus on conceptual clarity, common pitfalls, and quick revision points.`;
            break;
        case 'Govt Exam Prep':
            purposeInstructions = `Prioritize facts, dates, key concepts, and historical/policy context relevant to central/state government exams.`;
            break;
        case 'Academic Project':
            purposeInstructions = `**CRITICAL:** Generate a formal project/thesis report structure (Abstract, Introduction, Methodology, etc.), overriding any "study book" structure.`;
            break;
        case 'Story':
            purposeInstructions = `Follow a narrative arc: Setup, Rising Action, Climax, Resolution. Chapters should be plot-driven.`;
            break;
        case 'Video Script':
             purposeInstructions = `Format the outline for video production segments, ensuring content is highly engaging and paced for quick consumption.`;
             break;
    }

    // --- 3. PROJECT WORK OVERRIDE (CRITICAL FOR INDIAN ACADEMIC FORMAT) ---
    let primaryGoal = `Generate a comprehensive, well-structured book outline based on the following user requirements. The number of chapters should be between 12 and 20, ensuring thorough coverage of the topic.`;
    let structureInstructions = `
1.  **Structure:** The outline must contain a root object with a "chapters" key, which is an array of chapter objects.
2.  **Chapters:** Each chapter object must have a "title" (string) and a "subsections" (array of strings).
3.  **Subsections:** Each chapter must contain between 3 and 6 concise, focused subsection titles.
4.  **Content Logic:** The progression must be logical.
    `;
    let jsonSchema = `{ "chapters": [ { "title": "string", "subsections": ["string", "..."] } ] }`;

    if (style === 'Academic Project Work' || purpose === 'Academic Project') {
        primaryGoal = `Generate a complete structure for an **Indian academic project report or thesis** based on the topic. The structure must include standard front matter, chapters, and back matter.`;
        
        structureInstructions = `
1.  **Structure:** The output must contain a root object with a "chapters" key, which is an array of project 'sections'.
2.  **Sections:** Each section object must have a "title" and a "subsections" for specific content points.
3.  **Front Matter:** Start with non-content sections like **"Certificate"**, **"Declaration"**, **"Acknowledgement"**, and **"Abstract"**.
4.  **Content Chapters:** The main content must follow a standard Indian report flow: **Introduction**, **Literature Survey/Review**, **System Design/Methodology**, **Implementation/Results**, and **Conclusion/Future Scope**.
5.  **Subsections:** Ensure 3-5 sub-sections are present for each main content chapter.
        `;

        purposeInstructions = `**CRITICAL:** The resulting structure must represent the **formal sections and sub-sections** of a complete academic project or research report for the specified level/class, following typical Indian university report formats. Ignore any contradictory "Study" or "General Knowledge" purpose instructions.`;
        
        // Explicit JSON schema to guide the model
        jsonSchema = `{
    "chapters": [
        { "title": "Certificate", "subsections": ["Supervisor/Guide Approval"] },
        { "title": "Declaration", "subsections": ["Student Declaration of Originality"] },
        { "title": "Acknowledgement", "subsections": ["Thanks to Supervisor and Department"] },
        { "title": "Abstract", "subsections": ["Project Overview", "Key Findings"] },
        { "title": "Chapter 1: Introduction", "subsections": ["Background & Motivation", "Problem Statement", "Project Objectives", "Report Organization"] },
        { "title": "Chapter 2: Literature Review", "subsections": ["Review of Related Work", "Identification of Gaps", "Theoretical Framework"] },
        { "title": "Chapter 3: Methodology and Design", "subsections": ["System Architecture", "Algorithms Used", "Experimental Setup"] },
        { "title": "Chapter 4: Implementation and Results", "subsections": ["Code Implementation Details", "Testing and Validation", "Performance Analysis"] },
        { "title": "Chapter 5: Conclusion and Future Scope", "subsections": ["Summary of Work", "Project Contributions", "Future Enhancement"] },
        { "title": "References", "subsections": ["Standard Citation Format (e.g., IEEE/APA)"] },
        { "title": "Appendix", "subsections": ["Source Code Listing", "Dataset Details"] }
    ]
}`;
    }
    // --- END PROJECT WORK OVERRIDE ---


    const prompt =
`You are an expert curriculum designer tasked with creating a detailed book outline. Your output must be ONLY a valid JSON object.

**Primary Goal:**
${primaryGoal}

**User Requirements:**
- **Topic:** ${topic}
- **Book Style:** ${style}
- **Audience Level:** ${level}
- **Primary Purpose:** ${purpose}
${lang ? `- **Language:** ${language}` : ''}

**Specific Contextual Prompts (Priority Over General Purpose):**
---
${contextInstructions}
---

**Detailed Instructions:**
${structureInstructions}
5.  **Purpose-Driven Content:**
    ${purposeInstructions}

**Output Format (Strict JSON):**
You must return ONLY a single, valid JSON object that adheres to this schema. Do not include any explanatory text, markdown formatting, or anything else outside of the JSON structure.

**JSON Schema Example:**
${jsonSchema}`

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
1.  **Overview**: A brief introduction to the subsection's main topic.
2.  **Component/Concept & Example**: Provide a clear definition, its use cases, and a concise code example in a markdown block.
3.  **Best Practices**: Conclude with actionable tips related to this subsection.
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
1.  ${lang}Adhere strictly to the overall book context provided above (Topic, Style, Level, Purpose, etc.).
2.  The content must be detailed, comprehensive, and focused *only* on the subsection: "${subsectionTitle}".
3.  The target length is approximately ${targetWords} words.
4.  Your output must be ONLY the markdown content for this subsection, starting with the heading "### ${subsectionTitle}". Do not include any other text or explanation.`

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