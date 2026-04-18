# CLAUDE.md zasady kardynalne

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.




# PRD - Dowódca: Gra Strategiczna

## 1. Opis projektu

**Dowódca** to turowa gra strategiczna wojskowa dla dwóch graczy (gracz vs komputer lub gracz vs gracz). Rozgrywka odbywa się na planszy 10x8 pól, gdzie gracze dowodzą armiami składającymi się z różnych typów jednostek wojskowych. Celem jest zniszczenie wszystkich jednostek przeciwnika lub strategiczne wyeliminowanie jego jednostki łączności.

---

## 2. Tech Stack

### Frontend

| Technologia | Wersja | Zastosowanie |
|-------------|--------|--------------|
| **Astro** | 5.x | Framework SSG, routing, strony statyczne |
| **React** | 19.x | Interaktywne komponenty (islands) |
| **TypeScript** | 5.x | Typowanie statyczne |
| **Tailwind CSS** | 4.x | Stylowanie utility-first |
| **Shadcn/ui** | latest | Komponenty UI (Radix + Tailwind) |
| **Zustand** | 5.x | Zarządzanie stanem gry (localStorage persist) |
| **Zod** | 3.x | Walidacja schematów stanu gry |

### Infrastruktura

| Technologia | Zastosowanie |
|-------------|--------------|
| **Vercel** | Hosting statyczny, deployment |
| **GitHub Actions** | CI/CD pipeline |

### Testowanie

| Technologia | Zastosowanie |
|-------------|--------------|
| **Vitest** | Unit testy logiki gry |
| **Testing Library** | Testy komponentów React |
| **Playwright** | Testy E2E |

### Quality Assurance

| Technologia | Zastosowanie |
|-------------|--------------|
| **ESLint** | Linting (flat config) |
| **Prettier** | Formatowanie kodu |

---

## 3. Mechanika gry

### 3.1 Struktura tury

Każda tura składa się z dwóch faz:

1. **Faza ruchu**
   - Gracz rzuca kostką (1-6 oczek)
   - Wynik rzutu = liczba punktów ruchu
   - Gracz rozdziela punkty między jednostki zgodnie z ich charakterystyką

2. **Faza ataku**
   - Każda jednostka może zaatakować raz na turę
   - Atak udany przy wyniku kostki ≥ 4
   - Jednostki w dezorganizacji nie mogą atakować

### 3.2 System walki

| Warunek | Rezultat |
|---------|----------|
| Rzut ≥ 4 | Atak udany - jednostka otrzymuje trafienie |
| Rzut < 4 | Atak nieudany |
| Trafienie jednostki zdezorganizowanej | Zniszczenie jednostki |

### 3.3 Dezorganizacja

- Jednostka wchodzi w stan dezorganizacji po otrzymaniu określonej liczby trafień
- Jednostka zdezorganizowana:
  - Nie może atakować
  - Może wykonać tylko ruch wycofania (w kierunku własnej linii startu)
  - Wizualnie oznaczona kolorem szarym (przyciemnienie)
- Trafienie jednostki zdezorganizowanej = zniszczenie

#### Regeneracja po dezorganizacji
- Zdezorganizowana jednostka automatycznie odzyskuje sprawność po jednej pełnej turze przeciwnika
- Wyjątek: dezorganizacja permanentna (spowodowana zniszczeniem łączności) nie podlega regeneracji

#### Blokowanie ścieżki ruchu
- Jednostki pancerne i zmechanizowane (zasięg ruchu 2) nie mogą poruszać się przez pole zajęte przez:
  - własną jednostkę (dowolny stan)
  - wroga jednostkę **nie będącą** w dezorganizacji
- Przejście **przez** zdezorganizowaną jednostkę wroga jest dozwolone

### 3.4 Warunki zwycięstwa

1. Zniszczenie wszystkich jednostek przeciwnika

### 3.5 Łączność - specjalne zasady

#### Łączność w dezorganizacji:
- Gracz **traci kolejkę** na ruch i atak (co turę gdy łączność jest zdezorganizowana)

#### Zniszczenie łączności ("Bezwład"):
- **Permanentna dezorganizacja** wszystkich jednostek pancernych, zmechanizowanych i artylerii do końca gry
- **Utrata jednej kolejki** (ruchu i ataku)
- **Piechoty wcześniej zdezorganizowane** pozostają w tym stanie do końca gry

---

## 4. Jednostki wojskowe

### 4.1 Oznaczenia taktyczne (NATO APP-6)

| Jednostka | Symbol | Opis graficzny |
|-----------|--------|----------------|
| **Piechota** | ╳ | Dwie skrzyżowane linie |
| **Zmechanizowana** | ╳ w elipsie | Elipsa z dwoma skrzyżowanymi liniami |
| **Pancerna** | ⬭ | Elipsa/owal |
| **Artyleria** | ○ | Koło |
| **Łączność** | △̲ | Trójkąt z poziomą linią |

### 4.2 Charakterystyka jednostek

#### Piechota (Infantry)
| Parametr | Wartość |
|----------|---------|
| Zasięg ruchu | 1 pole |
| Koszt ruchu | 1 punkt |
| Zasięg ataku | 1 pole (przyległe) |
| Trafienia do dezorganizacji | 1 |
| Trafienia do zniszczenia | 2 |

#### Zmechanizowana (Mechanized)
| Parametr | Wartość |
|----------|---------|
| Zasięg ruchu | 2 pola |
| Koszt ruchu | 1 punkt |
| Zasięg ataku | 1 pole (przyległe) |
| Trafienia do dezorganizacji | 1 |
| Trafienia do zniszczenia | 2 |

#### Pancerna (Armored)
| Parametr | Wartość |
|----------|---------|
| Zasięg ruchu | 2 pola |
| Koszt ruchu | 1 punkt |
| Zasięg ataku | 1 pole (przyległe) |
| Trafienia do dezorganizacji | 2 |
| Trafienia do zniszczenia | 3 |

#### Artyleria (Artillery)
| Parametr | Wartość |
|----------|---------|
| Zasięg ruchu | 1 pole |
| Koszt ruchu | 1 punkt |
| Zasięg ataku | **2 pola** (również po przekątnej) |
| Trafienia do dezorganizacji | 1 |
| Trafienia do zniszczenia | 2 |

#### Łączność (Communication) ⚠️ KLUCZOWA JEDNOSTKA
| Parametr | Wartość |
|----------|---------|
| Zasięg ruchu | 1 pole |
| Koszt ruchu | 1 punkt |
| Zasięg ataku | 1 pole (przyległe) |
| Trafienia do dezorganizacji | 1 |
| Trafienia do zniszczenia | 2 |
| **Efekt zniszczenia ("Bezwład")** | Permanentna dezorganizacja pancernych, zmech. i artylerii + utrata kolejki |

---

## 5. Plansza i ustawienie początkowe

### 5.1 Wymiary planszy
- **Kolumny**: A-J (10 pól)
- **Wiersze**: 1-8 (8 pól)
- **Łącznie**: 80 pól

### 5.2 Pozycje startowe

#### Gracz 1 (Niebieski) - wiersze 1-2
| Pozycja | Jednostka |
|---------|-----------|
| B1, I1 | Pancerna |
| C1, D1, G1, H1 | Zmechanizowana |
| E1 | Artyleria |
| F1 | Łączność |
| B2-I2 | Piechota (8 jednostek) |

#### Gracz 2 (Czerwony) - wiersze 7-8
| Pozycja | Jednostka |
|---------|-----------|
| B8, I8 | Pancerna |
| C8, D8, G8, H8 | Zmechanizowana |
| E8 | Artyleria |
| F8 | Łączność |
| B7-I7 | Piechota (8 jednostek) |

### 5.3 Skład armii (każdy gracz)
- 8× Piechota
- 4× Zmechanizowana
- 2× Pancerna
- 1× Artyleria
- 1× Łączność
- **Razem**: 16 jednostek

---

## 6. Interfejs użytkownika

### 6.1 Ekran startowy
- Tytuł gry
- Wybór strony (Gracz Niebieski / Gracz Czerwony)
- Tryb gry: vs Komputer (domyślny)

### 6.2 Ekran gry
| Element | Opis |
|---------|------|
| **Plansza** | Siatka 10x8 z oznaczeniami pól |
| **Panel kontrolny** | Wskaźnik tury, wynik kostki, przyciski akcji |
| **Dziennik gry** | Historia ruchów i ataków |
| **Panel zasad** | Rozwijany panel z zasadami gry |

### 6.3 Wizualne oznaczenia stanu
| Stan | Wizualizacja |
|------|--------------|
| Wybrana jednostka | Żółta ramka + cień |
| Możliwy ruch | Zielone podświetlenie pola |
| Możliwy atak | Czerwone podświetlenie pola |
| Atakująca jednostka | Zielona ramka |
| Dezorganizacja | Przyciemnienie 50% |
| Licznik trafień | Czarne kółko z liczbą (prawy górny róg) |

---

## 7. AI przeciwnika

### 7.1 Strategia ruchu
| Typ jednostki | Zachowanie |
|---------------|------------|
| Łączność | Pozostaje na bezpiecznej pozycji (wiersz bazowy) |
| Artyleria | Utrzymuje dystans, wchodzi w zasięg ataku |
| Pozostałe | Zbliżają się do priorytetowych celów |

### 7.2 Priorytety celów (od najwyższego)
1. Jednostki zdezorganizowane (łatwe zniszczenie)
2. Łączność (efekt strategiczny)
3. Artyleria (zasięg ataku)
4. Pancerna
5. Zmechanizowana
6. Piechota

---

## 8. Struktura projektu

```
./
├── src/
│   ├── components/
│   │   ├── ui/                    # Shadcn/ui (button, card, etc.)
│   │   ├── game/
│   │   │   ├── Board.tsx          # Plansza gry
│   │   │   ├── Cell.tsx           # Pojedyncze pole
│   │   │   ├── Unit.tsx           # Jednostka wojskowa
│   │   │   ├── UnitSymbol.tsx     # Symbole SVG jednostek
│   │   │   ├── ControlPanel.tsx   # Panel kontrolny
│   │   │   ├── GameLog.tsx        # Dziennik gry
│   │   │   ├── RulesPanel.tsx     # Panel zasad
│   │   │   └── StartScreen.tsx    # Ekran startowy
│   │   └── hooks/
│   │       ├── useGameState.ts    # Hook stanu gry
│   │       ├── useAI.ts           # Hook logiki AI
│   │       └── useDice.ts         # Hook rzutu kostką
│   ├── pages/
│   │   └── index.astro            # Główna strona z grą
│   ├── layouts/
│   │   └── Layout.astro           # Layout bazowy
│   ├── lib/
│   │   ├── stores/
│   │   │   └── gameStore.ts       # Zustand store (z persist do localStorage)
│   │   ├── services/
│   │   │   ├── gameLogic.ts       # Logika gry
│   │   │   ├── aiService.ts       # Logika AI
│   │   │   └── moveCalculator.ts  # Kalkulacja ruchów
│   │   └── types.ts               # Typy TypeScript
│   ├── schemas/
│   │   └── game.schema.ts         # Zod schemas
│   └── styles/
│       └── global.css             # Style globalne
├── public/
│   └── favicon.svg
├── astro.config.mjs
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## 9. Model danych

### 9.1 Typy TypeScript

```typescript
// src/lib/types.ts

type UnitType = 'infantry' | 'mechanized' | 'armored' | 'artillery' | 'communication';

type Player = 1 | 2;

type GamePhase = 'move' | 'attack';

interface Position {
  column: string;  // A-J
  row: number;     // 1-8
}

interface Unit {
  id: string;
  type: UnitType;
  player: Player;
  position: Position;
  hits: number;
  isDisorganized: boolean;
  isPermanentlyDisorganized: boolean;
}

interface GameState {
  currentPlayer: Player;
  phase: GamePhase;
  movePoints: number;
  units: Unit[];
  movedUnits: string[];
  attackedUnits: string[];
  communicationLost: Record<Player, boolean>;
  gameLog: LogEntry[];
}

interface UnitDefinition {
  moveRange: number;
  moveCost: number;
  attackRange: number;
  hitsToDisorganize: number;
  hitsToDestroy: number;
  displayName: string;
}
```

### 9.2 Persystencja stanu (localStorage)

```typescript
// Zustand persist middleware
import { persist } from 'zustand/middleware';

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      // stan gry...
    }),
    {
      name: 'dowodca-game-storage',
      partialize: (state) => ({
        // zapisuj tylko istotne dane
        units: state.units,
        currentPlayer: state.currentPlayer,
        phase: state.phase,
      }),
    }
  )
);
```

**Klucze localStorage:**
| Klucz | Zawartość |
|-------|-----------|
| `dowodca-game-storage` | Aktualny stan gry (JSON) |
| `dowodca-settings` | Ustawienia użytkownika (głośność, motyw) |

---

## 10. Wymagania funkcjonalne

### 10.1 MVP (Minimum Viable Product)

| ID | Funkcjonalność | Priorytet |
|----|----------------|-----------|
| F1 | Renderowanie planszy 10x8 | Krytyczny |
| F2 | Wyświetlanie jednostek z symbolami | Krytyczny |
| F3 | Faza ruchu z rzutem kostką | Krytyczny |
| F4 | Faza ataku z rzutem kostką | Krytyczny |
| F5 | System trafień i dezorganizacji | Krytyczny |
| F6 | AI przeciwnika (podstawowy) | Krytyczny |
| F7 | Warunki zwycięstwa | Krytyczny |
| F8 | Dziennik gry | Wysoki |
| F9 | Panel zasad | Średni |

### 10.2 Rozszerzenia (Post-MVP)

| ID | Funkcjonalność | Priorytet |
|----|----------------|-----------|
| F10 | Zapis/wczytanie gry (localStorage) | Wysoki |
| F11 | Animacje ruchów i ataków | Średni |
| F12 | Dźwięki | Niski |
| F13 | Tryb tutorial | Niski |
| F14 | Tryb hotseat (2 gracze na 1 urządzeniu) | Niski |

---

## 11. Wymagania niefunkcjonalne

| Kategoria | Wymaganie |
|-----------|-----------|
| **Responsywność** | Obsługa desktop (min. 1024px) |
| **Wydajność** | Renderowanie planszy < 100ms |
| **Dostępność** | Kontrast kolorów WCAG AA |
| **Kompatybilność** | Chrome, Firefox, Safari, Edge (ostatnie 2 wersje) |
| **SEO** | Meta tagi, Open Graph |

---

## 12. Instalacja projektu

```bash
# 1. Utwórz projekt Astro
npm create astro@latest dowodca -- --template basics

# 2. Dodaj integracje
npx astro add react

# 3. Dodaj Tailwind 4
npm install tailwindcss @tailwindcss/vite

# 4. Dodaj Shadcn/ui
npx shadcn@latest init
npx shadcn@latest add button card dialog

# 5. Dodaj state management i walidację
npm install zustand zod

# 6. Dodaj narzędzia deweloperskie
npm install -D vitest @testing-library/react @playwright/test eslint prettier
```

### Konfiguracja Astro

```javascript
// astro.config.mjs
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  output: 'static',
  integrations: [react()],
  vite: {
    plugins: [tailwind()],
  },
});
```

### Skrypty package.json

```json
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "format": "prettier --write .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test"
  }
}
```

---

## 13. Odniesienia

- Istniejący prototyp: `Dowódca25.html`
- Oznaczenia jednostek: `oznaczenia.pdf`
- Zasady gry: `zasady.pdf`
- Wzorzec technologiczny: `technologia.pdf`

---

## Historia zmian

| Wersja | Data | Autor | Opis |
|--------|------|-------|------|
| 1.0 | 2026-01-17 | - | Inicjalna wersja PRD |
