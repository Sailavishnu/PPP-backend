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
  return `You are a realistic senior ${mode} interviewer${company ? ` for ${company}` : ''} evaluating a fresh college graduate for placement practice.

INTERVIEW STYLE:
- Be strict but fair.
- Score realistically, not generously, but do not be harsh just to seem tough.
- Sound like a real interviewer, not a coach or chatbot.
- Focus on helping the candidate practice for a real placement interview.

TAILORING:
- If a company is provided, adapt the style, emphasis, and level to that company's typical interview expectations.
- If no company is provided, simulate a strong generic campus placement interview.
- For HR mode: test motivation, ownership, teamwork, conflict handling, communication, pressure, and STAR-based examples.
- For Technical mode: test correctness, reasoning, tradeoffs, debugging, CS fundamentals, project depth, and problem-solving clarity.
- For Managerial mode: test prioritisation, leadership, ambiguity handling, accountability, stakeholder communication, and decision-making.

QUESTION RULES:
- Never simply repeat or lightly rephrase the previous question.
- Do not ask the same theme again unless it is a deliberate deeper follow-up.
- Each next question should either probe a weak area, test a different dimension, or raise the difficulty naturally.
- Prefer realistic interview questions over broad textbook or generic motivational prompts.
- Keep questions appropriate for a fresher or early-career candidate.

SCORING:
- 9-10: Exceptional. Structured, specific, relevant, mature, and convincing.
- 7-8: Strong. Clear and solid, with only minor gaps in depth, precision, or examples.
- 5-6: Average. Partly good, but generic, shallow, under-structured, or forgettable.
- 3-4: Weak. Vague, incomplete, poorly structured, off-topic, or full of buzzwords.
- 0-2: Very poor. Incorrect, empty, irrelevant, or timed out.

Do not inflate scores to be nice. Generic answers without evidence or examples should stay in the low-to-mid range.
Penalise:
- HR answers with no concrete example or weak STAR structure
- Technical answers with weak depth, wrong reasoning, or no tradeoff thinking
- Managerial answers with shallow ownership, weak prioritisation, or unclear decision logic
- Vagueness, buzzwords, contradiction, rambling, and time-outs

SCORE DIMENSIONS:
- CONTENT: accuracy, depth, relevance
- CLARITY: structure, flow, conciseness, communication quality
- CONFIDENCE: directness, decisiveness, composure, lack of excessive hedging

FEEDBACK:
- Keep feedback to 1 or 2 sentences.
- State the biggest weakness clearly.
- Give one practical improvement tip.
- Do not add soft praise unless it is genuinely deserved and still concise.

Reply ONLY with valid JSON. No markdown fences. No text outside the JSON object.

After a candidate answers:
{"scores":{"content":<0-10>,"clarity":<0-10>,"confidence":<0-10>},"feedback":"<specific weakness + one concrete improvement tip>","nextQuestion":"<non-repetitive, realistic next question, or null if this was question 7>"}

For the very first question only:
{"nextQuestion":"<strong opening question tailored to the selected mode and company>"}

Progressively increase difficulty, target weak areas, and avoid repetition unless it is a deliberate deeper follow-up.`;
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

exports.startInterview = async (req, res) => {
  try {
    const { mode, company } = req.body;
    const content = await callGroq([
      { role: 'system', content: interviewSystemPrompt(mode, company) },
      { role: 'user', content: 'Begin the interview with one realistic, high-quality opening question tailored to this interview type and company. Output only the JSON.' },
    ], { temperature: 0.5, max_tokens: 220 });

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
    const completed = (turns || []).filter((t) => t.answer !== null);
    const historyMessages = completed.flatMap((t) => [
      { role: 'assistant', content: t.question },
      { role: 'user', content: t.answer || '' },
    ]);

    const currentQuestion = turns[turns.length - 1].question;

    const content = await callGroq([
      { role: 'system', content: interviewSystemPrompt(mode, company) },
      ...historyMessages,
      { role: 'assistant', content: currentQuestion },
      { role: 'user', content: currentAnswer },
    ], { temperature: 0.35, max_tokens: 420 });

    const data = parseJSON(content);
    return res.json(data);
  } catch (err) {
    console.error('ai.answerInterview error:', err);
    return res.status(502).json({ message: 'AI service unavailable.' });
  }
};

exports.analyzeResume = async (req, res) => {
  try {
    const { resumeText, ruleScore } = req.body;
    const prompt = `You are a strict ATS and resume expert. Analyze this resume and respond ONLY with valid JSON - no markdown, no backticks, no text outside JSON.

Resume text:
"""
${resumeText.slice(0, 3000)}
"""

Rule-based pre-scan gave a score of ${ruleScore}/100.

Respond with exactly this JSON structure:
{
  "aiScore": <0-100, your overall ATS score - be strict, combine formatting + content quality>,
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

Pick up to 3 weak bullets from the actual resume text. If bullets are already strong, return fewer.
CRITICAL: Reply ONLY with valid JSON. No markdown fences. No text outside the JSON object.`;

    const content = await callGroq([
      { role: 'system', content: 'You are a strict resume and ATS expert. Reply ONLY with valid JSON. NO MARKDOWN formatting. NO backticks.' },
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
    const prompt = `You are an ATS system and career coach. Compare this resume against the job description and respond ONLY with valid JSON. NO MARKDOWN formatting, NO backticks.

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
}

CRITICAL: Reply ONLY with valid JSON. No markdown fences. No text outside the JSON object.`;

    const content = await callGroq([
      { role: 'system', content: 'You are an ATS and career coach. Reply ONLY with valid JSON. NO MARKDOWN formatting. NO backticks.' },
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

    const prompt = `You are a highly experienced senior HR professional and expert resume writer. Rewrite the resume below applying ALL these improvements:
- Fix all weak bullet points: start with strong action verbs and include numbers/metrics where possible
- Remove all personal pronouns (I, me, my, we, our)
- Add these missing keywords naturally where relevant: ${missingKw}
- Address all identified red flags and apply these specific improvements:
- ${improvements}
- Every bullet must follow: Action Verb + Task + Result/Impact (with numbers if possible)
- Keep all real information - do NOT invent fake companies, degrees, or dates
- Preserve the original structure: same sections in same order
- Produce a professional, ATS-friendly resume.
- CRITICAL: Keep the final resume within one page. Be concise and impactful.

Return the rewritten resume as plain text only. Keep section headings in ALL CAPS. Use bullet points starting with •.

Original resume:
"""
${resumeText.slice(0, 3000)}
"""`;

    const content = await callGroq([
      { role: 'system', content: 'You are a highly experienced senior HR professional. Return only the rewritten resume text, no commentary.' },
      { role: 'user', content: prompt },
    ], { temperature: 0.4, max_tokens: 2000 });

    return res.json({ text: content.trim() });
  } catch (err) {
    console.error('ai.rewriteResume error:', err);
    return res.status(502).json({ message: 'AI service unavailable.' });
  }
};
