/**
 * Serwis do wykrywania potencjalnych duplikatów rezerwacji v2.
 * Odpowiedzialność: sprawdzanie czy rezerwacja o tym samym czasie i zabiegu już istnieje.
 */
const { COLLECTIONS } = require('../config/constants');

class DuplicateService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Sprawdza czy istnieje rezerwacja o tym samym czasie i zabiegu.
   * Zwraca warning (nie błąd) - użytkownik decyduje czy to duplikat.
   *
   * @param {Object} bookingData - Dane rezerwacji z Claude (start jako ISO string)
   */
  async findDuplicate(bookingData) {
    const { start, menuItemName } = bookingData;

    const bookingsRef = this.db.collection(COLLECTIONS.BOOKINGS);

    const snapshot = await bookingsRef
      .where('start', '==', start)
      .where('menuItemName', '==', menuItemName)
      .get();

    if (snapshot.empty) {
      return { isDuplicate: false };
    }

    const existing = snapshot.docs[0];
    const existingData = existing.data();

    return {
      isDuplicate: true,
      existingBooking: {
        id: existing.id,
        menuItemName: existingData.menuItemName,
        start: existingData.start,
        end: existingData.end
      }
    };
  }
}

module.exports = DuplicateService;
