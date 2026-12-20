const { GoogleGenerativeAI } = require('@google/generative-ai');

const MODEL_CANDIDATES = [
  'gemini-2.5-flash',
  'gemini-3.8-flash',
  'gemini-2.5-flash-lite',
  'gemini-flash-latest',
];

function isTransientError(err) {
  const msg = String(err?.message || '');
  return (
    err?.status === 503 ||
    err?.status === 429 ||
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('Service Unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded')
  );
}

// Function to generate feedback using Gemini
async function generateRepoFeedback(repoDetails, languages, tree) {
  // Filter out noisy data from the tree to save tokens
  const simplifiedTree = (tree || [])
    .filter((t) => !t.path.startsWith('node_modules/') && !t.path.startsWith('.git/'))
    .map((t) => t.path)
    .slice(0, 100); // limit to top 100 paths

  const prompt = `
You are an expert Senior Software Engineer and Open Source Maintainer.
Please review the following GitHub repository and provide 3-4 highly constructive, actionable points of feedback on how the developer can improve the repository. Focus on best practices (e.g., structure, CI/CD, documentation, testing, unused files).

Repository Details:
- Name: ${repoDetails.name}
- Description: ${repoDetails.description || 'No description provided'}
- Primary Language: ${repoDetails.language}
- Languages used (Bytes): ${JSON.stringify(languages)}
- Topics: ${JSON.stringify(repoDetails.topics || [])}

File Structure (Max 100 files):
${JSON.stringify(simplifiedTree, null, 2)}

Provide your response strictly in Markdown format. Keep it concise, actionable, and encouraging. Do not provide a long introduction or conclusion. Format as a bulleted list.
`;

  return generateWithFallback(prompt, 'Failed to generate repository feedback.');
}

async function generateWithFallback(prompt, fallbackErrorMsg) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  let lastError = null;
  for (let i = 0; i < MODEL_CANDIDATES.length; i++) {
    const modelName = MODEL_CANDIDATES[i];
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      if (text) return text;
    } catch (error) {
      lastError = error;
      console.error(`Gemini API Error (${modelName}):`, error.message);
      if (!isTransientError(error) && i === 0) {
        if (String(error?.message || '').includes('API key')) {
          throw new Error('Invalid GEMINI_API_KEY configured on the server.');
        }
      }
      if (i < MODEL_CANDIDATES.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
    }
  }

  if (isTransientError(lastError)) {
    throw new Error('Gemini AI models are experiencing temporary high demand (503). Please try again in a few seconds.');
  }
  throw lastError || new Error(fallbackErrorMsg);
}

/**
 * Generate progressive 3-level upsolving hints for a competitive programming / DSA problem.
 */
async function generateProblemHint({ platform, title, rating, verdict, tags = [], level = 1, notes = '' }) {
  const levelInstructions = {
    1: 'Level 1 (Nudge): Suggest the problem-solving paradigm or data structure family and what constraint or property to examine first. Do NOT reveal the recurrence, trick, or code.',
    2: 'Level 2 (Key Insight & Verdict Check): Explain the core invariant or key observation needed to solve it, and point out the most likely cause of the user’s verdict (e.g., overflow, edge case, O(N^2) bottleneck for TLE). Do NOT give full code.',
    3: 'Level 3 (Algorithm Blueprint): Provide a concise step-by-step algorithm blueprint, target time/space complexity, and 2-3 critical edge cases to verify before submitting. Keep pseudocode minimal.',
  };

  const prompt = `
You are an expert competitive programming coach helping a developer upsolve a problem they got stuck on.

Problem Context:
- Platform: ${platform || 'Unknown'}
- Title: ${title}
- Difficulty / Rating: ${rating || 'Unknown'}
- Last Verdict: ${verdict || 'Unsolved'}
- Known Tags: ${tags.length > 0 ? tags.join(', ') : 'Not provided'}
${notes ? `- Developer's own notes: ${notes}` : ''}

Task:
${levelInstructions[level] || levelInstructions[1]}

Respond strictly in concise Markdown (3-5 short bullet points max, no filler intro/outro).
`;

  return generateWithFallback(prompt, 'Failed to generate problem hint.');
}

module.exports = { generateRepoFeedback, generateProblemHint };
