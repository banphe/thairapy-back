/**
 * Cloud Functions dla projektu Thairapy v2.
 * Entry point - orkiestruje serwisy do parsowania rezerwacji z Booksy.
 */
const functions = require('firebase-functions');
const admin = require('firebase-admin');

const ClaudeService = require('./services/ClaudeService');
const CustomerService = require('./services/CustomerService');
const DuplicateService = require('./services/DuplicateService');
const RoomAllocationService = require('./services/RoomAllocationService');
const BookingValidator = require('./validators/BookingValidator');
const BookingTransformer = require('./transformers/BookingTransformer');

admin.initializeApp();

// API key z Firebase Functions config (ustawiany przez firebase functions:config:set)
const ANTHROPIC_API_KEY = functions.config().anthropic?.apikey || process.env.ANTHROPIC_API_KEY;

/**
 * parseBooksy - Refaktoryzowana wersja z separacją odpowiedzialności.
 * Parsuje screenshot z Booksy i zwraca dane booking + customer gotowe do zapisania przez frontend.
 */
exports.parseBooksy = functions.https.onRequest(async (req, res) => {
  // CORS
  res.set('Access-Control-Allow-Origin', '*');

  if (req.method === 'OPTIONS') {
    res.set('Access-Control-Allow-Methods', 'POST');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Max-Age', '3600');
    res.status(204).send('');
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  try {
    const { image } = req.body;

    // 1. PRZYJĘCIE OBRAZU
    if (!image) {
      res.status(400).json({ success: false, error: 'NO_IMAGE', message: 'Brak obrazu' });
      return;
    }

    // Inicjalizacja serwisów
    const db = admin.firestore();
    const claudeService = new ClaudeService(ANTHROPIC_API_KEY);
    const customerService = new CustomerService(db);
    const duplicateService = new DuplicateService(db);
    const roomService = new RoomAllocationService(db);

    // Pobierz aktualną datę dla Claude
    const currentDate = new Intl.DateTimeFormat('pl-PL', {
      timeZone: 'Europe/Warsaw',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }).format(new Date());

    // 2. PARSOWANIE PRZEZ CLAUDE
    const imageData = image.split(',')[1];
    const claudeData = await claudeService.parseBookingImage(imageData, currentDate);

    // 3. WALIDACJA PODSTAWOWA
    const validation = BookingValidator.validate(claudeData);
    if (!validation.success) {
      res.status(400).json(validation);
      return;
    }

    // 4. OBSŁUGA KLIENTA
    const { firstName, lastName, phone } = claudeData;
    const customerInfo = await customerService.findOrPrepare(firstName, lastName, phone);

    // 5. SPRAWDZENIE DUPLIKATÓW
    const duplicateCheck = await duplicateService.findDuplicate(claudeData);

    // 6. ALOKACJA POKOJU
    const roomAllocation = await roomService.allocateRoom(claudeData);
    if (!roomAllocation.success) {
      res.status(409).json(roomAllocation);
      return;
    }

    // 7. TRANSFORMACJA I ODPOWIEDŹ
    const booking = BookingTransformer.toFirestoreBooking(claudeData, roomAllocation);

    const response = {
      success: true,
      data: {
        booking,
        customer: {
          customerId: customerInfo.customerId,
          isNew: customerInfo.isNew,
          data: customerInfo.customerData
        }
      },
      warnings: []
    };

    // Dodaj warning jeśli potencjalny duplikat
    if (duplicateCheck.isDuplicate) {
      response.warnings.push({
        type: 'POTENTIAL_DUPLICATE',
        message: 'Podobna rezerwacja już istnieje (ten sam czas i zabieg)',
        existingBooking: duplicateCheck.existingBooking
      });
    }

    res.json(response);

  } catch (error) {
    console.error('Error in parseBooksy:', error);

    // Rozróżnij typy błędów
    if (error.code === 'CLAUDE_PARSE_ERROR') {
      res.status(400).json({
        success: false,
        error: 'CLAUDE_PARSE_ERROR',
        message: error.message
      });
    } else if (error.message?.includes('JSON')) {
      res.status(400).json({
        success: false,
        error: 'PARSE_ERROR',
        message: 'Nie udało się sparsować odpowiedzi z AI'
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'INTERNAL_ERROR',
        message: error.message
      });
    }
  }
});
