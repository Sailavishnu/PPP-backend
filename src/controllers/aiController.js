const Groq = require('groq-sdk');

function getClient() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not set');
  }
  return new Groq({ apiKey: process.env.GROQ_API_KEY });
}

const MODEL = 'llama-3.3-70b-versatile';

function parseJSON(text) {
  const clean = String(text || '').replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
  return JSON.parse(clean);
}

function interviewSystemPrompt(mode, company) {
  return `You are a STRICT, senior ${mode} interviewer${company ? ` at ${company}` : ''} evaluating a fresh college graduate for a competitive placement role.

SCORING RULES — be brutally honest, not encouraging:
- 9-10: Exceptional. Structured, specific, uses real examples, shows deep understanding.
- 7-8:  Good. Mostly correct and clear, minor gaps in depth or examples.
- 5-6:  Average. Correct but generic, vague, missing structure or examples.
- 3-4:  Weak. Incomplete, off-topic, no structure, heavy use of buzzwords without substance.
- 0-2:  Very poor. Wrong, empty, timed-out, or completely irrelevant.

NEVER inflate scores to be kind. A generic answer like "I am a team player and a hard worker" is a 3, not a 7.
Penalise: no STAR structure for HR, no technical depth for Technical, vague answers, buzzwords with no substance, time-outs (score 0).

CONTENT: accuracy, depth, relevance.
CLARITY: structure, logical flow, grammar, conciseness.
CONFIDENCE: directness, no excessive hedging, decisiveness.

Reply ONLY with valid JSON — absolutely no text outside the JSON object, no markdown fences.

After a candidate answers:
{"scores":{"content":<0-10>,"clarity":<0-10>,"confidence":<0-10>},"feedback":"<specific criticism of what was weak> + <one concrete tip to improve>","nextQuestion":"<harder follow-up or new question, null if this was question 7>"}

For the very first question only:
{"nextQuestion":"<your opening question>"}

Progressively increase difficulty. Target weak areas in follow-up questions. Never repeat a question.`;
}

async function callGroq(messages, { temperature, max_tokens }) {
  const client = getClient();
  const res = await client.chat.completions.create({
    model: MODEL,
    messages,
    temperature,
    max_tokens,
  });
  return res.choices?.[0]?.message?.content || '';
}

// ─── Interview ───────────────────────────────────────────────────────────────

exports.startInterview = async (req, res) => {
  try {
    const { mode, company } = req.body;
    const content = await callGroq([
      { role: 'system', content: interviewSystemPrompt(mode, company) },
      { role: 'user', content: 'Begin the interview. Output only the JSON with the first question.' },
    ], { temperature: 0.5, max_tokens: 200 });

    const data = parseJSON(content);
    return res.json(data);
  } catch (err) {
    console.error('ai.startInterview error:', err);
    return res.status(502).json({ message: 'AI service unavailable.' });
  }
};

exports.answerInterview = async (req, res) => {
  try {
    const { turns, currentAnswer, mode, company } = req.body;
    const completed = (turns || []).filter(t => t.answer !== null).slice(-3);
    const historyMessages = completed.flatMap(t => [
      { role: 'assistant', content: t.question },
      { role: 'user', content: t.answer || '' },
    ]);

    const currentQuestion = turns[turns.length - 1].question;

    const content = await callGroq([
      { role: 'system', content: interviewSystemPrompt(mode, company) },
      ...historyMessages,
      { role: 'assistant', content: currentQuestion },
      { role: 'user', content: currentAnswer },
    ], { temperature: 0.4, max_tokens: 400 });

    const data = parseJSON(content);
    return res.json(data);
  } catch (err) {
    console.error('ai.answerInterview error:', err);
    return res.status(502).json({ message: 'AI service unavailable.' });
  }
};

// ─── Resume AI ───────────────────────────────────────────────────────────────

exports.analyzeResume = async (req, res) => {
  try {
    const { resumeText, ruleScore } = req.body;
    const prompt = `You are a strict ATS and resume expert. Analyze this resume and respond ONLY with valid JSON — no markdown, no text outside JSON.

Resume text:
"""
${resumeText.slice(0, 3000)}
"""

Rule-based pre-scan gave a score of ${ruleScore}/100.

Respond with exactly this JSON structure:
{
  "aiScore": <0-100, your overall ATS score — be strict, combine formatting + content quality>,
  "summary": "<2 sentences: overall impression and biggest weakness>",
  "weakBullets": [
    { "original": "<exact weak bullet from resume>", "reason": "<why it's weak>", "rewrites": ["<rewrite 1>", "<rewrite 2>", "<rewrite 3>"] }
  ],
  "missingKeywords": ["<keyword1>", "<keyword2>"],
  "strengths": ["<strength 1>", "<strength 2>"],
  "improvements": ["<specific actionable tip 1>", "<specific actionable tip 2>", "<tip 3>"]
}

Rules for scoring:
- 80-100: Exceptional resume, strong quantified bullets, great structure
- 60-79: Good but needs improvement in specific areas
- 40-59: Average, several issues
- Below 40: Needs major rework

Pick up to 3 weak bullets from the actual resume text. If bullets are already strong, return fewer.`;

    const content = await callGroq([
      { role: 'system', content: 'You are a strict resume and ATS expert. Reply only with valid JSON.' },
      { role: 'user', content: prompt },
    ], { temperature: 0.3, max_tokens: 1200 });

    const data = parseJSON(content);
    return res.json(data);
  } catch (err) {
    console.error('ai.analyzeResume error:', err);
    return res.status(502).json({ message: 'AI service unavailable.' });
  }
};

exports.analyzeJdMatch = async (req, res) => {
  try {
    const { resumeText, jobDescription } = req.body;
    const prompt = `You are an ATS system and career coach. Compare this resume against the job description and respond ONLY with valid JSON.

Resume:
"""
${resumeText.slice(0, 2000)}
"""

Job Description:
"""
${jobDescription.slice(0, 1500)}
"""

Respond with exactly this JSON:
{
  "matchScore": <0-100, how well the resume matches this JD>,
  "summary": "<2 sentences on fit and biggest gap>",
  "matchedKeywords": ["<keyword found in both>"],
  "missingKeywords": ["<important JD keyword missing from resume>"],
  "suggestions": ["<specific change to better match this JD>", "<suggestion 2>", "<suggestion 3>"]
}`;

    const content = await callGroq([
      { role: 'system', content: 'You are an ATS and career coach. Reply only with valid JSON.' },
      { role: 'user', content: prompt },
    ], { temperature: 0.3, max_tokens: 800 });

    const data = parseJSON(content);
    return res.json(data);
  } catch (err) {
    console.error('ai.analyzeJdMatch error:', err);
    return res.status(502).json({ message: 'AI service unavailable.' });
  }
};

exports.rewriteResume = async (req, res) => {
  try {
    const { resumeText, aiResult } = req.body;
    const improvements = aiResult?.improvements?.join('\n- ') || '';
    const missingKw = aiResult?.missingKeywords?.join(', ') || '';

    const prompt = `You are an expert resume writer. Rewrite the resume below applying ALL these improvements:
- Fix all weak bullet points: start with strong action verbs and include numbers/metrics where possible
- Remove all personal pronouns (I, me, my, we, our)
- Add these missing keywords naturally where relevant: ${missingKw}
- Apply these specific improvements:
- ${improvements}
- Every bullet must follow: Action Verb + Task + Result/Impact (with numbers if possible)
- Keep all real information — do NOT invent fake companies, degrees, or dates
- Preserve the original structure: same sections in same order

Return the rewritten resume as plain text only. Keep section headings in ALL CAPS. Use bullet points starting with •.

Original resume:
"""
${resumeText.slice(0, 3000)}
"""`;

    const content = await callGroq([
      { role: 'system', content: 'You are an expert resume writer. Return only the rewritten resume text, no commentary.' },
      { role: 'user', content: prompt },
    ], { temperature: 0.4, max_tokens: 2000 });

    return res.json({ text: content.trim() });
  } catch (err) {
    console.error('ai.rewriteResume error:', err);
    return res.status(502).json({ message: 'AI service unavailable.' });
  }
};
