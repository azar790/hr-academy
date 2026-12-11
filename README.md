# HR Academy

Azərbaycan dilində Əmək Məcəlləsini öyrənmək üçün mobil uyğunluqlu tədris platforması. Phase 3 rəsmi Əmək Məcəlləsi bazasını və fərdi tədris proqramını təqdim edir.

[GitHub Pages](https://azar790.github.io/hr-academy/)

## İnterfeys

Masaüstündə yığıla bilən yan panel, mobil cihazlarda isə alt naviqasiya və Daha çox menyusu var. Açıq, tünd və sistem temaları, oxu ölçüsü, gündəlik hədəf, audio sürəti və animasiya seçimi cihazda saxlanılır.

Tənzimləmələrdən Tədris proqramını açaraq bütöv fəsilləri və ya ayrıca maddələri seçin. Audio pleyer hazırda önbaxışdır. Nümunə test, imtahan və flashcard sualları tətbiqin istifadəsi haqqındadır. Nümunə nəticələri öyrənmə statistikasına yazılmır.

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

## Hüquqi məzmunu yeniləmək

Rəsmi sənədi endirmək üçün bir dəfə `npx playwright install chromium` işlədin. `npm run content:import` rəsmi səhifənin brauzerdə yüklədiyi sənədi oxuyur. Artıq saxlanılmış rəsmi HTML ilə işləmək üçün `npm run content:import -- <source.html>` istifadə edilə bilər.

Import nəticəsi `.content-staging/` qovluğuna yazılır. `npm run content:diff` yeni, çıxarılmış və dəyişmiş maddələri bildirir. Mənbənin redaksiya qeydlərini və hüquqi qüvvə tarixlərini yoxlayıb təsdiqlənən JSON fayllarını `public/legislation/` altına köçürün. `npm run content:validate -- <source.html>` təsdiqlənmiş JSON fayllarını rəsmi HTML ilə blok-blok müqayisə edir. CI şəbəkədən asılı olmadan inventarı, checksum-ları və transkriptləri yoxlayır.

Tədris mətninin `sourceChecksum` dəyəri maddənin redaksiyasına bağlanır. Maddə dəyişdikdə köhnə izah gizlənir. `node scripts/prepare-study.mjs` yalnız tədris mətnləri yeni redaksiyaya qarşı yenidən nəzərdən keçirildikdən sonra çalışdırılmalıdır. Nəticəni yoxlayıb `study.json` faylını köçürün. Mətn transkriptləri ayrıca saxlanılır.

## Dərc etmə

GitHub-da **Settings → Pages → Build and deployment → Source** sahəsində **GitHub Actions** seçin. `main` branch-inə push edildikdə workflow lint, typecheck və build yoxlamalarından sonra `dist/` qovluğunu GitHub Pages-də dərc edir. Workflow Actions ekranından əl ilə də başladılır.

[Arxitektura](ARCHITECTURE.md) · [Yol xəritəsi](ROADMAP.md) · [Layihə qaydaları](AGENTS.md)
