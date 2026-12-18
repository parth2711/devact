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
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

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
        // Non-transient config/auth failure (e.g. invalid API key) should fail fast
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
  throw lastError || new Error('Failed to generate repository feedback.');
}

module.exports = { generateRepoFeedback };
