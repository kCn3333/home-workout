# Home Workout

[![CI](https://img.shields.io/github/actions/workflow/status/kCn3333/home-workout/build.yml?branch=main&style=flat-square&label=CI&logo=githubactions&logoColor=white&labelColor=131b26)](https://github.com/kCn3333/home-workout/actions/workflows/build.yml)
[![Java 27](https://img.shields.io/badge/Java-27-74c7ec?style=flat-square&logo=openjdk&logoColor=74c7ec&labelColor=131b26)](pom.xml)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.2-3ddc84?style=flat-square&logo=springboot&logoColor=3ddc84&labelColor=131b26)](pom.xml)
[![SQLite](https://img.shields.io/badge/SQLite-DB-74c7ec?style=flat-square&logo=sqlite&logoColor=74c7ec&labelColor=131b26)](src/main/resources/db/migration/)
[![JavaScript](https://img.shields.io/badge/JavaScript-UI-f59a45?style=flat-square&logo=javascript&logoColor=f59a45&labelColor=131b26)](src/main/resources/static/)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose-74c7ec?style=flat-square&logo=docker&logoColor=74c7ec&labelColor=131b26)](compose.yaml)

Home Workout to dziennik domowych treningów siłowych dla jednej osoby. Działa w przeglądarce na komputerze i telefonie.

## Funkcje

- Plany z rotacją zestawów A/B, kalendarzem i przypomnieniami ntfy.
- Biblioteka 30 ćwiczeń ze schematami ruchu oraz własne ćwiczenia.
- Pomiar czasu serii i przerw, zapis ciężaru i powtórzeń.
- Historia treningów, wykresy postępów, pomiary ciała i szacowanie spalonych kalorii.

## Uruchomienie

Wymagany jest Docker z Compose. Obraz aplikacji jest pobierany z GHCR.

1. Pobierz [compose.yaml](compose.yaml). Opcjonalnie zapisz [.env.example](.env.example) jako `.env` w tym samym katalogu.
2. Uruchom aplikację w katalogu z plikiem Compose.

   ```sh
   docker compose up -d
   ```

3. Otwórz [http://127.0.0.1:8085](http://127.0.0.1:8085) na hoście Dockera i zapisz pierwszy plan w zakładce **Plany**.

### Najważniejsze ustawienia

| Ustawienie | Znaczenie |
| --- | --- |
| `BIND_ADDRESS`, `PORT` | Domyślnie `127.0.0.1:8085`. Aby korzystać z telefonu, ustaw adres LAN hosta Dockera. |
| `NTFY_URL`, `NTFY_TOKEN` | Pełny adres tematu i opcjonalny token. Pusty adres wyłącza powiadomienia. |
| `workout-data:/data` | Wolumen z bazą SQLite. Zachowaj go przy aktualizacji. |

**Aplikacja nie wymaga logowania. Ogranicz dostęp do zaufanych urządzeń w sieci lokalnej.**

[Docker Compose](compose.yaml) · [Konfiguracja](.env.example) · [Licencja MIT](LICENSE)
