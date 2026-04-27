/**
 * Sprawdza rezerwacje klienta i ich daty utworzenia
 */
const admin = require('firebase-admin');

// Inicjalizacja Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

async function checkCustomerBookings(phone) {
  console.log('='.repeat(60));
  console.log(`Sprawdzanie rezerwacji dla telefonu: ${phone}`);
  console.log('='.repeat(60));
  
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  console.log(`Dzisiejsza data: ${todayStr}`);
  today.setHours(0, 0, 0, 0);
  const todayTimestamp = admin.firestore.Timestamp.fromDate(today);
  
  try {
    // Normalizacja telefonu - usuń spacje
    const phoneNormalized = phone.replace(/\s+/g, '');
    
    // Szukaj rezerwacji z tym telefonem
    const bookingsSnapshot = await db.collection('bookings')
      .where('customerPhone', '==', phoneNormalized)
      .get();
    
    if (bookingsSnapshot.empty) {
      console.log('\nNie znaleziono rezerwacji dla tego numeru.');
      return;
    }
    
    let todayCount = 0;
    let earlierCount = 0;
    let noCreatedAtCount = 0;
    let notTimestamp = 0;
    const todayBookings = [];
    const earlierBookings = [];
    
    bookingsSnapshot.forEach(doc => {
      const data = doc.data();
      const createdAt = data.createdAt;
      
      if (!createdAt) {
        noCreatedAtCount++;
        return;
      }
      
      // createdAt jest stringiem ISO
      const createdDate = new Date(createdAt);
      const createdDateOnly = new Date(createdDate);
      createdDateOnly.setHours(0, 0, 0, 0);
      
      const booking = {
        id: doc.id,
        createdAt: createdDate,
        start: data.start?.toDate ? data.start.toDate() : new Date(data.start),
        menuItemName: data.menuItemName,
        status: data.status
      };
      
      const isSameDay = createdDateOnly.getTime() === today.getTime();
      
      if (isSameDay) {
        todayCount++;
        todayBookings.push(booking);
      } else {
        earlierCount++;
        earlierBookings.push(booking);
      }
    });
    
    console.log(`\n📊 Podsumowanie:`);
    console.log(`Łącznie rezerwacji: ${bookingsSnapshot.size}`);
    console.log(`Utworzone dzisiaj (${todayStr}): ${todayCount}`);
    console.log(`Utworzone wcześniej: ${earlierCount}`);
    
    if (todayBookings.length > 0) {
      console.log(`\n✅ Rezerwacje z dzisiaj (${todayCount}):`);
      todayBookings.forEach(b => {
        console.log(`  - ${b.id}`);
        console.log(`    Utworzone: ${b.createdAt.toISOString()}`);
        console.log(`    Wizyta: ${b.start?.toISOString() || 'brak'}`);
        console.log(`    Usługa: ${b.menuItemName}`);
        console.log(`    Status: ${b.status}`);
      });
    }
    
    if (earlierBookings.length > 0) {
      console.log(`\n📅 Rezerwacje z wcześniejszych dni (${earlierCount}):`);
      earlierBookings.forEach(b => {
        console.log(`  - ${b.id}`);
        console.log(`    Utworzone: ${b.createdAt.toISOString()}`);
        console.log(`    Wizyta: ${b.start?.toISOString() || 'brak'}`);
        console.log(`    Usługa: ${b.menuItemName}`);
        console.log(`    Status: ${b.status}`);
      });
    }
    
  } catch (error) {
    console.error('Błąd:', error.message);
  }
}

// Pobierz numer telefonu z argumentu
const phone = process.argv[2];

if (!phone) {
  console.error('Podaj numer telefonu jako argument: node check-customer-bookings.js 662884004');
  process.exit(1);
}

checkCustomerBookings(phone)
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Błąd krytyczny:', err);
    process.exit(1);
  });
