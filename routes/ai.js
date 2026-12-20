const express = require('express');
const { GoogleGenAI } = require('@google/genai');

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-4-neon';

function createDefaultClient() {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

/**
 * Builds an Express Router exposing Gemini AI endpoints backed by @google/genai.
 * @param {Object} config
 * @param {import('express').RequestHandler} config.authMiddleware
 * @param {Function} [config.getAiClient] Optional client factory for dependency injection in tests
 * @returns {import('express').Router}
 */
function createAiRouter({ authMiddleware, getAiClient = createDefaultClient }) {
  const router = express.Router();

  const ensureClient = (res) => {
    const client = getAiClient();
    if (!client) {
      res.status(503).json({
        message: 'Gemini API კლიენტი არ არის კონფიგურირებული (მიუთითეთ GEMINI_API_KEY .env ფაილში)',
        statusCode: 503
      });
      return null;
    }
    return client;
  };

  // POST /api/ai/generate-description (JWT protected)
  router.post('/generate-description', authMiddleware, async (req, res) => {
    const ai = ensureClient(res);
    if (!ai) return;

    try {
      const { title, type = 'project' } = req.body || {};
      if (!title || !String(title).trim()) {
        return res.status(400).json({
          message: 'სათაური (title) სავალდებულოა',
          statusCode: 400
        });
      }

      const trimmedTitle = String(title).trim();
      const targetLabel =
        type === 'skill'
          ? 'ტექნიკური უნარისთვის'
          : type === 'bio'
          ? 'დეველოპერის ბიოგრაფიისთვის'
          : 'პროექტისთვის';

      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: `დააგენერირე მოკლე, პროფესიონალური 1-2 წინადადებიანი აღწერა შემდეგი ${targetLabel} (იმავე ენაზე, რა ენაზეც სათაურია): "${trimmedTitle}"`
      });

      const description = response.text?.trim();
      if (!description) {
        return res.status(502).json({
          message: 'აღწერის გენერირება ვერ მოხერხდა',
          statusCode: 502
        });
      }

      return res.status(200).json({
        description,
        model: DEFAULT_MODEL
      });
    } catch (error) {
      return res.status(500).json({
        message: 'Gemini AI შეცდომა აღწერის გენერირებისას',
        error: error.message,
        statusCode: 500
      });
    }
  });

  // POST /api/ai/chat (JWT protected)
  router.post('/chat', authMiddleware, async (req, res) => {
    const ai = ensureClient(res);
    if (!ai) return;

    try {
      const { prompt } = req.body || {};
      if (!prompt || !String(prompt).trim()) {
        return res.status(400).json({
          message: 'შეტყობინება (prompt) სავალდებულოა',
          statusCode: 400
        });
      }

      const systemContext =
        'შენ ხარ ანდრია ციციშვილის პორტფოლიოს AI ასისტენტი. ანდრია მუშაობს C++20 (ალგორითმები), React 18, Axios, Express 5, MongoDB/Mongoose, JWT/bcrypt, Arduino/IoT და Void Linux/Sway გარემოში. უპასუხე მოკლედ, გასაგებად და იმავე ენაზე, რა ენაზეც კითხვაა დასმული.';

      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: `${systemContext}\n\nკითხვა: ${String(prompt).trim()}`
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({
          message: 'პასუხის გენერირება ვერ მოხერხდა',
          statusCode: 502
        });
      }

      return res.status(200).json({
        reply,
        model: DEFAULT_MODEL
      });
    } catch (error) {
      return res.status(500).json({
        message: 'Gemini AI შეცდომა პასუხის გენერირებისას',
        error: error.message,
        statusCode: 500
      });
    }
  });

  return router;
}

module.exports = {
  createAiRouter,
  DEFAULT_MODEL
};
