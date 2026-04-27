/**
 * Usuwa dzisiejsze rezerwacje dla klienta
 */
const admin = require('firebase-admin');

// Inicjalizacja Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

async function deleteTodayBookings(phone) {
  console.log('='.repeat(60));
  console.log(`Usuwanie dzisiejszych rezerwacji dla: ${phone}`);
  console.log('='.repeat(60));
  
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  today.setHours(0, 0, 0, 0);
  
  try {
    const phoneNormalized = phone.replace(/\s+/g, '');
    
    const bookingsSnapshot = await db.collection('bookings')
      .where('customerPhone', '==', phoneNormalized)
      .get();
    
    if (bookingsSnapshot.empty) {
      console.log('\nNie znaleziono rezerwacji.');
      return;
    }
    
    const toDelete = [];
    
    bookingsSnapshot.forEach(doc => {
      const data = doc.data();
      const createdAt = data.createdAt;
      
      if (createdAt) {
        const createdDate = new Date(createdAt);
        const createdDateOnly = new Date(createdDate);
        createdDateOnly.setHours(0, 0, 0, 0);
        
        if (createdDateOnly.getTime() === today.getTime()) {
          toDelete.push({
            id: doc.id,
            menuItemName: data.menuItemName,
            start: data.start
          });
        }
      }
    });
    
    console.log(`\nZnaleziono ${toDelete.length} rezerwacji do usunięcia z dnia ${todayStr}`);
    
    if (toDelete.length === 0) {
      console.log('Nic do usunięcia.');
      return;
    }
    
    console.log('\nUsuwam...');
    const batch = db.batch();
    let count = 0;
    
    for (const booking of toDelete) {
      const docRef = db.collection('bookings').doc(booking.id);
      batch.delete(docRef);
      count++;
      
      if (count % 50 === 0) {
        console.log(`Przygotowano ${count}/${toDelete.length}...`);
      }
    }
    
    await batch.commit();
    console.log(`\n✅ Usunięto ${toDelete.length} rezerwacji`);
    
  } catch (error) {
    console.error('Błąd:', error.message);
  }
}

const phone = process.argv[2];

if (!phone) {
  console.error('Podaj numer telefonu: node delete-today-bookings.js 662884004');
  process.exit(1);
}

deleteTodayBookings(phone)
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Błąd krytyczny:', err);
    process.exit(1);
  });
