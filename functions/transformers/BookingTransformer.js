/**
 * Transformer do konwersji danych z Claude na format Firestore.
 * Odpowiedzialność: budowanie finalnego obiektu booking z services, timestamps, etc.
 */
const { COUPLES_MASSAGE_NAME } = require('../config/constants');

class BookingTransformer {
  /**
   * Sprawdza czy nazwa usługi wskazuje na masaż dla par.
   */
  static isCouplesMassage(menuItemName) {
    return menuItemName === COUPLES_MASSAGE_NAME;
  }

  /**
   * Zwraca ISO string bez konwersji (pozostawia format z Claude).
   */
  static toTimestamp(isoString) {
    return isoString;
  }

  /**
   * Buduje tablicę services.
   * - Dla masażu dla dwojga → []
   * - Dla innych → [{ treatment, therapist }]
   */
  static buildServices(menuItemName, therapist) {
    if (this.isCouplesMassage(menuItemName)) {
      return [];
    }

    return [{
      treatment: menuItemName,
      therapist: therapist
    }];
  }

  /**
   * Transformuje dane z Claude + room allocation na format Firestore booking.
   *
   * @param {Object} claudeData - Dane z Claude: { start, end, menuItemName, therapist, price, voucherAmount, status }
   * @param {Object} roomAllocation - Dane o pokoju: { roomId, roomName, allocationReason }
   * @returns {Object} - Booking w formacie Firestore
   */
  static toFirestoreBooking(claudeData, roomAllocation) {
    const { start, end, menuItemName, therapist, price, voucherAmount, status } = claudeData;
    const { roomId } = roomAllocation;

    return {
      start: this.toTimestamp(start),
      end: this.toTimestamp(end),
      menuItemName,
      services: this.buildServices(menuItemName, therapist),
      price,
      voucherAmount: voucherAmount || 0,
      status: status || 'confirmed',
      roomId,
      createdAt: new Date().toISOString()
    };
  }
}

module.exports = BookingTransformer;
