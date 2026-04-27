/**
 * Serwis do obsługi klientów.
 * Odpowiedzialność: normalizacja telefonu, sprawdzanie istnienia klienta w bazie.
 */
const { COLLECTIONS } = require('../config/constants');

class CustomerService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Normalizuje numer telefonu - usuwa spacje, zachowuje +.
   * Przykład: "501 819 504" → "501819504"
   *           "+48 501 819 504" → "+48501819504"
   */
  normalizePhone(phone) {
    if (!phone) return null;
    return phone.replace(/\s/g, '');
  }

  /**
   * Sprawdza czy klient istnieje w bazie lub przygotowuje dane dla nowego.
   * NIE zapisuje do bazy - tylko przygotowuje dane.
   *
   * Zwraca:
   * - { customerId: null, isNew: false, customerData: null } - szybka rezerwacja
   * - { customerId: string, isNew: false, customerData: {...} } - istniejący klient
   * - { customerId: string, isNew: true, customerData: {...} } - nowy klient
   */
  async findOrPrepare(firstName, lastName, phone) {
    // Szybka rezerwacja - brak danych klienta
    if (!phone) {
      return {
        customerId: null,
        isNew: false,
        customerData: null
      };
    }

    // Normalizuj telefon jako ID
    const customerId = this.normalizePhone(phone);

    // Sprawdź czy klient istnieje
    const customerRef = this.db.collection(COLLECTIONS.CUSTOMERS).doc(customerId);
    const doc = await customerRef.get();

    if (doc.exists) {
      // Klient istnieje
      return {
        customerId,
        isNew: false,
        customerData: doc.data()
      };
    }

    // Nowy klient - przygotuj dane
    return {
      customerId,
      isNew: true,
      customerData: {
        firstName: firstName || null,
        lastName: lastName || null,
        createdAt: new Date().toISOString()
      }
    };
  }
}

module.exports = CustomerService;
