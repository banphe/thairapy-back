/**
 * Stałe konfiguracyjne dla Cloud Functions v2.
 * Używane przez serwisy backendowe.
 */

// Pokoje - ID z Firestore
const ROOMS = {
  SMALL: {
    id: 'lvB1qNXaCvHolapBglFT',
    name: 'Mały',
    allowsCouples: false
  },
  LARGE: {
    id: 'c64PIrPciFhzlIOP7bzI',
    name: 'Duży',
    allowsCouples: true
  }
};

// Nazwa masażu dla par (dokładna nazwa z menu)
const COUPLES_MASSAGE_NAME = 'Masaż dla dwojga';

// Kolekcje Firestore
const COLLECTIONS = {
  BOOKINGS: 'bookings',
  ROOMS: 'rooms',
  CUSTOMERS: 'customers'
};

// Dozwoleni terapeuci
const THERAPISTS = ['Daisy', 'Kara', 'Emma', 'Cream'];

// Dozwolone statusy rezerwacji
const VALID_STATUSES = ['confirmed', 'noshow'];

module.exports = {
  ROOMS,
  COUPLES_MASSAGE_NAME,
  COLLECTIONS,
  THERAPISTS,
  VALID_STATUSES
};
