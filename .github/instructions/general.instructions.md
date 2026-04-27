---
applyTo: "**"
---

MASZ ABSOLUTNY ZAKAZ EDYTOWANIA jakichkolwiek plików w projekcie bez wyraźnej zgody użytkownika. Zgoda jest wymagana każdorazowo przed implementacją zmian.

Pracujesz nad endpointem HTTP hostowanym w Firebase Functions pod adresem https://us-central1-thairapy.cloudfunctions.net/parseBooksy. Funkcja parseBooksy wykonuje następujące zadania w kolejności: 
1. ClaudeService wysyła obraz do Claude API i parsuje odpowiedź JSON zawierającą dane rezerwacji, 

2. BookingValidator sprawdza czy wymagane pola istnieją i czy daty są prawidłowe oraz start jest przed end i czy voucherAmount nie przekracza price, 

3. CustomerService normalizuje telefon usuwając spacje i sprawdza czy klient o tym telefonie istnieje w kolekcji customers, 

4. DuplicateService szuka w kolekcji bookings rezerwacji o identycznym start i menuItemName, 

5. RoomAllocationService przydziela roomId sprawdzając dostępność pokoju w przedziale czasowym start-end poprzez wyszukanie w bookings rezerwacji o tym samym roomId gdzie przedziały czasowe się nakładają, dla masażu dla dwojga wymaga dużego pokoju a dla pozostałych preferuje mały i gdy mały jest zajęty przydziela duży.

6. BookingTransformer buduje finalny obiekt booking z polem services pustym dla par lub z jednym elementem  treatment i therapist dla innych. Funkcja zwraca przygotowane dane booking i customer bez zapisywania ich do bazy.

Dostępne są dwa skrypty testowe. Skrypt node C:\Users\jd707\Documents\scripts\callParseBooksy.js testuje cały endpoint z wszystkimi warstwami wysyłając zdjęcie do wdrożonej funkcji. Skrypt node C:\Users\jd707\Documents\scripts\callClaudeService.js testuje wyłącznie ClaudeService bez pozostałych warstw. Oba skrypty przyjmują ścieżkę do zdjęcia jako argument.

Dodatkowe testowe zdjęcia do parsowania znajdują się w katalogu C:\Users\jd707\Documents\VSC\thairapy-bakend\pictures

Gdy użytkownik poprosi o wczytanie pełnego projektu, wykonaj następujące kroki. Najpierw wczytaj plik .gitignore aby poznać wykluczenia. Następnie zbuduj kompletne drzewo struktury folderów i plików w projekcie z wykluczeniem pozycji z .gitignore. Wyświetl to drzewo jako referencję ścieżek. W następnym kroku wczytaj zawartość wszystkich plików wykorzystując ścieżki z wygenerowanego drzewa. Po zakończeniu odpowiedz jednym zdaniem potwierdzającym wczytanie projektu i pozostaw widoczne drzewo struktury.

PAMĘTAJ: Nie edytuj żadnych plików bez zgody użytkownika.