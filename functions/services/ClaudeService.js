/**
 * Serwis do komunikacji z Claude API v2.
 * Odpowiedzialność: ładowanie promptu, wysyłanie obrazu, parsowanie odpowiedzi.
 */
const Anthropic = require('@anthropic-ai/sdk');
const fs = require('fs');
const path = require('path');

class ClaudeService {
  constructor(apiKey) {
    this.anthropic = new Anthropic({ apiKey });
    this.promptTemplate = this.loadPromptTemplate();
  }

  /**
   * Ładuje prompt z pliku tekstowego.
   */
  loadPromptTemplate() {
    const promptPath = path.join(__dirname, '../prompts/booksy-parser-v3.txt');
    return fs.readFileSync(promptPath, 'utf8');
  }

  /**
   * Generuje prompt z podstawioną datą.
   */
  buildPrompt(currentDate) {
    return this.promptTemplate.replace('{{CURRENT_DATE}}', currentDate);
  }

  /**
   * Parsuje screenshot Booksy i zwraca dane rezerwacji.
   */
  async parseBookingImage(imageBase64, currentDate) {
    const prompt = this.buildPrompt(currentDate);

    const message = await this.anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: 'image/jpeg',
              data: imageBase64
            }
          },
          {
            type: 'text',
            text: prompt
          }
        ]
      }]
    });

    const jsonText = message.content[0].text;
    const cleanJson = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    const response = JSON.parse(cleanJson);

    // Nowa struktura odpowiedzi: { success, message, data }
    // Jeśli Claude zwrócił błąd, rzuć wyjątek z opisem
    if (!response.success) {
      const error = new Error(response.message || 'Błąd parsowania obrazu');
      error.code = 'CLAUDE_PARSE_ERROR';
      error.claudeResponse = response;
      throw error;
    }

    return response.data;
  }
}

module.exports = ClaudeService;
