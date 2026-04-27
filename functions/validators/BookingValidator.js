/**
 * Walidator danych rezerwacji z Claude v2.
 * Odpowiedzialność: sprawdzanie poprawności dat i cen.
 * Claude waliduje statusy, terapeutów i usługi.
 */

class BookingValidator {
  /**
   * Waliduje dane rezerwacji sparsowane przez Claude.
   * Zwraca obiekt z success: true lub listą błędów.
   */
  static validate(data) {
    const errors = [];

    // Wymagane pola
    if (!data.start) {
      errors.push('Brak daty rozpoczęcia (start)');
    }
    if (!data.end) {
      errors.push('Brak daty zakończenia (end)');
    }
    if (!data.menuItemName) {
      errors.push('Brak nazwy usługi (menuItemName)');
    }
    if (typeof data.price !== 'number' || data.price <= 0) {
      errors.push('Nieprawidłowa cena (price)');
    }

    // Walidacja dat
    if (data.start && data.end) {
      const startDate = new Date(data.start);
      const endDate = new Date(data.end);

      if (isNaN(startDate.getTime())) {
        errors.push('Nieprawidłowy format daty rozpoczęcia');
      }
      if (isNaN(endDate.getTime())) {
        errors.push('Nieprawidłowy format daty zakończenia');
      }
      if (startDate >= endDate) {
        errors.push('Data rozpoczęcia musi być przed datą zakończenia');
      }
    }

    // Walidacja voucherAmount
    if (data.voucherAmount !== undefined) {
      if (typeof data.voucherAmount !== 'number' || data.voucherAmount < 0) {
        errors.push('Nieprawidłowa wartość vouchera');
      }
      if (data.voucherAmount > data.price) {
        errors.push('Wartość vouchera nie może być większa niż cena');
      }
    }

    if (errors.length > 0) {
      return {
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Dane rezerwacji są nieprawidłowe',
        validationErrors: errors
      };
    }

    return { success: true };
  }
}

module.exports = BookingValidator;
