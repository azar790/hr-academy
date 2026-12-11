# HR Academy

Azərbaycan dilində Əmək Məcəlləsini öyrənmək üçün mobil uyğunluqlu tədris platforması. Phase 2 oxu, dinləmə və məşq interfeyslərini təqdim edir.

[GitHub Pages](https://azar790.github.io/hr-academy/)

## İnterfeys

Masaüstündə yığıla bilən yan panel, mobil cihazlarda isə alt naviqasiya və Daha çox menyusu var. Açıq, tünd və sistem temaları, oxu ölçüsü, gündəlik hədəf, audio sürəti və animasiya seçimi cihazda saxlanılır.

Oxu və audio ekranları məzmun əlavə olunana qədər önbaxış göstərir. Nümunə test, imtahan və flashcard sualları tətbiqin istifadəsi haqqındadır. Nümunə nəticələri öyrənmə statistikasına yazılmır.

## Lokal işə salma

Node.js 24 və npm tələb olunur.

```sh
npm ci
npm run dev
```

Vite terminalda lokal ünvanı göstərir. Standart ünvan `http://localhost:5173/hr-academy/`-dir.

## Yoxlamalar

```sh
npm run lint
npm run typecheck
npm run build
npm run preview
```

PWA və offline davranışı yoxlamaq üçün preview ünvanını açın. Service worker aktivləşdikdən sonra internet bağlantısını kəsib səhifəni yeniləyin. HTTPS və ya localhost service worker üçün tələb olunur.

## Dərc etmə

GitHub-da **Settings → Pages → Build and deployment → Source** sahəsində **GitHub Actions** seçin. `main` branch-inə push edildikdə workflow lint, typecheck və build yoxlamalarından sonra `dist/` qovluğunu GitHub Pages-də dərc edir. Workflow Actions ekranından əl ilə də başladılır.

[Arxitektura](ARCHITECTURE.md) · [Yol xəritəsi](ROADMAP.md) · [Layihə qaydaları](AGENTS.md)
