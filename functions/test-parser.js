/**
 * Skrypt testowy do weryfikacji spójności parsowania Booksy.
 * Uruchamia Claude 5 razy na tym samym zdjęciu i porównuje wyniki.
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const Anthropic = require('@anthropic-ai/sdk');
const fs = require('fs');
const path = require('path');

// Oczekiwany wynik (benchmark)
const EXPECTED_RESULT = {
  firstName: "Sara",
  lastName: "Kaminska",
  phone: "534 407 414",
  start: "2026-01-09T20:00:00+01:00",
  end: "2026-01-09T21:00:00+01:00",
  menuItemName: "Tradycyjny masaż tajski",
  therapist: "Kara",
  price: 180,
  voucherAmount: 0,
  status: "confirmed"
};

async function runTest() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('Brak ANTHROPIC_API_KEY w .env');
    process.exit(1);
  }

  const anthropic = new Anthropic({ apiKey });

  // Załaduj prompt
  const promptPath = path.join(__dirname, 'prompts/booksy-parser-new.txt');
  let promptTemplate = fs.readFileSync(promptPath, 'utf8');

  // Podstaw aktualną datę
  const currentDate = new Date().toLocaleDateString('pl-PL', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Europe/Warsaw'
  });
  const prompt = promptTemplate.replace('{{CURRENT_DATE}}', currentDate);

  // Załaduj zdjęcie
  const imagePath = 'C:\\Users\\jd707\\Downloads\\Telegram Desktop\\photo_2026-01-14_18-18-37.jpg';
  const imageBuffer = fs.readFileSync(imagePath);
  const imageBase64 = imageBuffer.toString('base64');

  console.log('='.repeat(70));
  console.log('TEST PARSERA BOOKSY - 5 prób');
  console.log('='.repeat(70));
  console.log(`Data kontekstowa: ${currentDate}`);
  console.log(`Zdjęcie: ${imagePath}`);
  console.log('='.repeat(70));

  const results = [];
  let hasError = false;

  for (let i = 1; i <= 5; i++) {
    console.log(`\n--- Próba ${i}/5 ---`);

    try {
      const message = await anthropic.messages.create({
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

      if (!response.success) {
        console.log(`❌ Claude zwrócił błąd: ${response.message}`);
        results.push({ attempt: i, success: false, error: response.message });
        hasError = true;
        continue; // kontynuuj do następnej próby
      }

      const data = response.data;
      console.log(`✓ Sparsowano: ${data.firstName} ${data.lastName}, ${data.menuItemName}`);

      // Porównaj z oczekiwanym wynikiem
      const differences = compareResults(data, EXPECTED_RESULT);

      if (differences.length > 0) {
        console.log(`⚠️  Różnice względem oczekiwanego wyniku:`);
        differences.forEach(d => console.log(`   - ${d.field}: otrzymano "${d.got}", oczekiwano "${d.expected}"`));
        results.push({ attempt: i, success: true, data, differences });
        hasError = true;
        // kontynuuj mimo różnic
      } else {
        console.log(`✓ Wynik zgodny z oczekiwaniami`);
        results.push({ attempt: i, success: true, data, differences: [] });
      }

    } catch (error) {
      console.log(`❌ Błąd: ${error.message}`);
      results.push({ attempt: i, success: false, error: error.message });
      hasError = true;
      // kontynuuj mimo błędu
    }
  }

  // Podsumowanie
  console.log('\n' + '='.repeat(70));
  console.log('PODSUMOWANIE');
  console.log('='.repeat(70));

  const successful = results.filter(r => r.success && r.differences.length === 0).length;
  const withDifferences = results.filter(r => r.success && r.differences.length > 0).length;
  const failed = results.filter(r => !r.success).length;

  console.log(`Prób wykonanych: ${results.length}/5`);
  console.log(`Sukces (zgodne): ${successful}`);
  console.log(`Sukces (różnice): ${withDifferences}`);
  console.log(`Błędy: ${failed}`);

  if (hasError) {
    console.log('\n⚠️  Test zatrzymany z powodu błędu lub niezgodności.');
  } else {
    console.log('\n✓ Wszystkie 5 prób zakończone sukcesem z identycznymi wynikami!');
  }

  // Wyświetl ostatni poprawny wynik
  const lastSuccess = results.filter(r => r.success).pop();
  if (lastSuccess) {
    console.log('\nOstatni sparsowany wynik:');
    console.log(JSON.stringify(lastSuccess.data, null, 2));
  }
}

function compareResults(got, expected) {
  const differences = [];

  for (const key of Object.keys(expected)) {
    if (JSON.stringify(got[key]) !== JSON.stringify(expected[key])) {
      differences.push({
        field: key,
        got: got[key],
        expected: expected[key]
      });
    }
  }

  return differences;
}

runTest().catch(console.error);
