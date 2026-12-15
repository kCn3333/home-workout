# Home Workout

Polski dziennik treningowy dla jednej osoby. Działa w przeglądarce, na monitorze i telefonie. Serwer przechowuje plany, pomiary, rozpoczętą sesję i wyniki w SQLite. Brak kont i logowania. Każdy, kto ma dostęp do serwera, może czytać i zmieniać dane. Używaj tylko w zaufanej sieci lokalnej.

## Uruchomienie

Zainstalowany Docker z Compose. Po pierwszej udanej publikacji obrazu pobierz [compose.yaml](https://github.com/kCn3333/home-workout/blob/main/compose.yaml) i opcjonalnie [.env.example](https://github.com/kCn3333/home-workout/blob/main/.env.example). W katalogu z compose.yaml wykonaj

```bash
docker compose pull
docker compose up -d
docker compose logs -f home-workout
```

Otwórz http://127.0.0.1:8085 na hoście. Dla telefonu lub reverse proxy na innym hoście ustaw w pliku `.env` zmienną `BIND_ADDRESS` na prywatny adres LAN hosta Dockera. Ogranicz dostęp do zaufanych urządzeń. Sam wybór adresu nasłuchu nie odcina innych routowanych sieci. Nie wystawiaj portu do Internetu. Zmiana konfiguracji wymaga ponownego `docker compose up -d`.

Obraz `ghcr.io/kcn3333/home-workout` ma tagi `latest` i pełny SHA commitu. Ustaw `IMAGE_TAG`, aby przypiąć wersję. Jeżeli pakiet GHCR jest prywatny, zaloguj się do ghcr.io kontem z dostępem do odczytu pakietu albo zbuduj obraz ze źródeł.

## Pierwszy trening

1. Otwórz **Plany**. Edytuj przygotowany szkic A/B albo ułóż nowy zestaw. Po prawej są ćwiczenia, po lewej liczba serii i próg zielonej strzałki. Zapis aktywuje wybrany plan.
2. Ustaw interwał lub zaznacz konkretne dni tygodnia, które mają pierwszeństwo. Daty są liczone według Europe/Warsaw. Na pulpicie można pominąć termin lub przenieść najbliższy. W dniu wolnym można też rozpocząć dodatkowy trening. Dopiero zakończenie sesji z wynikiem przesuwa rotację.
3. W **Statystykach** zapisz masę ciała przed zakończeniem sesji, jeśli chcesz oszacować kcal. Obwody są opcjonalne.
4. Wybierz na pulpicie wariant. Podaj masę jednej hantli. Dla ruchów jednostronnych podawaj liczbę powtórzeń na stronę. Dla planku wystarczy stoper. Po serii odpoczynek biegnie od razu. Kliknij ukończoną serię, aby skorygować wynik przed zamknięciem treningu.
5. Zielona strzałka pojawia się, gdy poprzednio osiągnięto próg we wszystkich wymaganych seriach przy tym samym ciężarze. Zmiana obciążenia jest ręczna. Schematy ruchu są uproszczone. Własne ćwiczenia mają zastępczą sylwetkę.

Przyjęte przybliżenie dla treningu siłowego wynosi 3,5 MET × masa w kg × czas w godzinach. Wartość aktywna odejmuje 1 MET. Zwykłe przerwy wliczają się do czasu sesji, ręczne pauzy są odejmowane. Wynik to szacunek dla całej sesji. Zmiany masy nie przeliczają starych treningów. Źródło [Compendium of Physical Activities, 02054](https://pacompendium.com/conditioning-exercise/).

## Powiadomienia i dane

Podaj w `.env` pełny adres tematu jako `NTFY_URL` oraz opcjonalny `NTFY_TOKEN`. Zaznacz ntfy przy planie i ustaw wyprzedzenie. Serwer sprawdza termin co 30 sekund. Gdy nie działa w minucie wysyłki, powiadomienie przepada. Token pozostaje po stronie serwera. Brak adresu wyłącza wysyłkę.

Trwały wolumen Compose `workout-data` jest zamontowany w `/data`. Przed aktualizacją zrób kopię. Poniższe polecenia zapisują ją w nowym katalogu, na chwilę zatrzymując aplikację.

```bash
backup_dir=$(mktemp -d ./workout-backup.XXXXXXXX)
docker compose stop home-workout
docker compose cp home-workout:/data/. "$backup_dir/"
docker compose start home-workout
```

Nie używaj `docker compose down -v`, jeśli chcesz zachować dane.

## Rozwój

Java 27, Spring Boot 4.2, JdbcClient, SQLite, Flyway, Thymeleaf i moduły JavaScript. Node służy wyłącznie do testów. W głównym katalogu projektu wykonaj

```bash
node --test tests/*.test.mjs
./mvnw verify
docker build -t ghcr.io/kcn3333/home-workout:local .
IMAGE_TAG=local docker compose up -d
```

Bez kontenera uruchom `./mvnw spring-boot:run`. Port 8080, lokalny plik workout.db. Wybierz zaufane środowisko lub ustaw `SERVER_ADDRESS=127.0.0.1`.

- `journal/` zapisuje plany i stan roboczy jako jeden dokument z numerem rewizji. Pomiary oraz zamknięte treningi trafiają do oddzielnych wierszy w tej samej transakcji. Konflikt w drugiej karcie zwraca HTTP 409.
- `notification/` obsługuje przypomnienia. Sekrety nie są częścią stanu klienta.
- `src/main/resources/static/` zawiera logikę sesji, kalendarza, katalog, schematy SVG i obliczenia. Zmiana definicji planu nie modyfikuje zapisanych sesji.
- `tests/browser.mjs` sprawdza w Chrome przepływ od pustej bazy po historię treningu. CI publikuje przetestowany obraz wyłącznie z main.

Kod projektu na licencji MIT. Skrypt mvnw pochodzi z [Apache Maven Wrapper 3.3.4](https://github.com/apache/maven-wrapper/tree/maven-wrapper-3.3.4) na licencji Apache 2.0 w .mvn/wrapper/LICENSE.
