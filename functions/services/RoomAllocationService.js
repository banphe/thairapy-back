/**
 * Serwis do przydzielania pokoi dla rezerwacji.
 * Odpowiedzialność: wybór pokoju na podstawie typu masażu i dostępności.
 */
const { ROOMS, COUPLES_MASSAGE_NAME, COLLECTIONS } = require('../config/constants');

class RoomAllocationService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Sprawdza czy nazwa usługi wskazuje na masaż dla par.
   */
  isCouplesMassage(menuItemName) {
    return menuItemName === COUPLES_MASSAGE_NAME;
  }

  /**
   * Pobiera rezerwacje kolidujące czasowo z danym slotem dla konkretnego pokoju.
   */
  async getConflictingBookings(roomId, start, end) {
    const bookingsRef = this.db.collection(COLLECTIONS.BOOKINGS);
    
    // Rezerwacja koliduje jeśli:
    // (existing.start < new.end) AND (existing.end > new.start)
    // Wymaga composite index: roomId + status
    const snapshot = await bookingsRef
      .where('roomId', '==', roomId)
      .where('status', '!=', 'cancelled')
      .get();

    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();

    return snapshot.docs.filter(doc => {
      const booking = doc.data();
      const bookingStart = new Date(booking.start).getTime();
      const bookingEnd = new Date(booking.end).getTime();
      
      return bookingStart < endTime && bookingEnd > startTime;
    }).map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  }

  /**
   * Przydziela pokój dla rezerwacji.
   * Zwraca obiekt z roomId, roomName i statusem lub błędem.
   */
  async allocateRoom(bookingData) {
    const { menuItemName, start, end } = bookingData;
    const isCouples = this.isCouplesMassage(menuItemName);

    // Masaż dla par - tylko duży pokój
    if (isCouples) {
      const conflicts = await this.getConflictingBookings(ROOMS.LARGE.id, start, end);
      
      if (conflicts.length > 0) {
        return {
          success: false,
          error: 'NO_ROOM_AVAILABLE',
          message: 'Duży pokój jest zajęty w tym terminie (wymagany dla masażu dla par)',
          conflicts: [{
            roomName: ROOMS.LARGE.name,
            conflictingBookings: conflicts.map(b => ({
              id: b.id,
              menuItemName: b.menuItemName,
              start: b.start,
              end: b.end
            }))
          }]
        };
      }

      return {
        success: true,
        roomId: ROOMS.LARGE.id,
        roomName: ROOMS.LARGE.name,
        allocationReason: 'couples_massage'
      };
    }

    // Standardowy masaż - najpierw mały pokój
    const smallConflicts = await this.getConflictingBookings(ROOMS.SMALL.id, start, end);
    
    if (smallConflicts.length === 0) {
      return {
        success: true,
        roomId: ROOMS.SMALL.id,
        roomName: ROOMS.SMALL.name,
        allocationReason: 'default'
      };
    }

    // Mały zajęty - sprawdź duży
    const largeConflicts = await this.getConflictingBookings(ROOMS.LARGE.id, start, end);
    
    if (largeConflicts.length === 0) {
      return {
        success: true,
        roomId: ROOMS.LARGE.id,
        roomName: ROOMS.LARGE.name,
        allocationReason: 'fallback_small_occupied'
      };
    }

    // Oba pokoje zajęte
    return {
      success: false,
      error: 'NO_ROOM_AVAILABLE',
      message: 'Oba pokoje są zajęte w tym terminie',
      conflicts: [
        {
          roomName: ROOMS.SMALL.name,
          conflictingBookings: smallConflicts.map(b => ({
            id: b.id,
            menuItemName: b.menuItemName,
            start: b.start,
            end: b.end
          }))
        },
        {
          roomName: ROOMS.LARGE.name,
          conflictingBookings: largeConflicts.map(b => ({
            id: b.id,
            menuItemName: b.menuItemName,
            start: b.start,
            end: b.end
          }))
        }
      ]
    };
  }
}

module.exports = RoomAllocationService;
