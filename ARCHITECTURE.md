# Arxitektura

## Tətbiq

React, Vite və strict TypeScript ilə statik SPA. `src/App.tsx` HashRouter marşrutlarını, yığıla bilən masaüstü paneli, mobil alt naviqasiyanı və qlobal pleyer önbaxışını idarə edir. `src/pages/` öyrənmə və məşq ekranlarını saxlayır. `src/components/ui/` daxilində düymə, forma, səth, boş vəziyyət, progress və native dialog komponentləri var. Semantik rənglər və responsive qaydalar `src/index.css`-dədir.

Görünüş, oxu ölçüsü, gündəlik hədəf, audio sürəti və animasiya seçimi `src/preferences.ts` vasitəsilə LocalStorage-də saxlanılır. Sistem teması və azaldılmış animasiya brauzer seçimlərinə uyğunlaşır. Quiz, imtahan və flashcard nümunələri keçici React state istifadə edir və öyrənmə tarixçəsinə qoşulmur. Audio pleyerin deaktiv idarəetmələri gələcək HTML5 Audio inteqrasiyasının yerini göstərir.

## Məzmun

`src/content/models.ts` versiyalanmış JSON kataloqu üçün müqavilədir. Maddə və bənd nömrələri sətir kimi saxlanılır. Bənd ağacının hər səviyyəsi orijinal mətni və ayrıca izahı daşıya bilər. Rəsmi mətn, izah, HR nümunələri və tədris qeydləri ayrı sahələrdir. Quiz cavabları maddə nömrəsinə və bənd yoluna istinad edə bilər. Tarix sahələri üçün ISO 8601 formatı istifadə edilməlidir.

Statik JSON, MP3 və digər fayllar `public/` altında yerləşdirilə bilər. Kataloqdakı fayl yolları `audio/ders.mp3` kimi baza yoluna nisbi saxlanılır. İstehlakçı URL yaradarkən `import.meta.env.BASE_URL` prefiksindən istifadə edir. Rəsmi mənbələr tam HTTPS URL kimi saxlanılır.

Rəsmi mənbə importu `scripts/content.mjs` vasitəsilə işləyir. Bölmə və fəsil indeksi, fəsillər üzrə mətn, əlavələr və redaksiya qeydləri ayrı JSON fayllarıdır. Brauzer sənədin məhdud element ağacını React ilə render edir. Mənbənin keçidləri, cədvəlləri və üstündən xətt çəkilmiş fraqmentləri qorunur. Məzmun manifestində yoxlama tarixi, versiya və checksum-lar saxlanılır.

`src/content/legislation.tsx` ilkin proqramı `default-curriculum.json` faylından hesablayır. Fərdi seçimə keçildikdə aktiv maddələrin identifikatorları ayrıca versiyalanmış LocalStorage qeydində saxlanılır. Oxunmuş vəziyyət, əlfəcinlər və mövqe ayrıca oxu tarixçəsində qalır. Gələcək material seçiciləri aktiv maddə identifikatorunu və mənbə checksum-unu birlikdə yoxlayır.

## Lokal irəliləyiş və audio

`src/content/progress.ts` dinləmə mövqeyi, seçilmiş maddələr, quiz cəhdləri və təkrar cədvəli üçün məlumat modelidir. Gələcək mərhələdə artan tarixçə üçün IndexedDB istifadə edilə bilər. Tətbiq vəziyyəti paylaşıldıqda Zustand nəzərdən keçiriləcək.

Hər maddə orijinal mətn və müəllim izahı üçün ayrı audio dərslər daşıya bilər. HTML5 Audio pleyeri üçün əvvəlki və növbəti dərs, 10–15 saniyəlik keçid, sürət seçimi, mövqe bərpası və ardıcıl dinləmə nəzərdə tutulur. Media Session API dəstəyi olan cihazlarda kilid ekranı idarəetmələri həmin pleyerə qoşulacaq.

## PWA və dərc

Vite PWA manifest və Workbox service worker yaradır. Manifestin nisbi başlanğıc ünvanı və scope-u GitHub Pages layihə yolunda həll olunur. Workbox faylları məzmun reviziyaları ilə precache edir və köhnə cache-ləri təmizləyir. İstifadəçi yeni versiya bildirişindən yeniləməni işə sala bilər. MP3 precache qaydasına daxil deyil. Gələcəkdə seçilmiş audio dərslər ayrıca saxlanacaq.

Hash marşrutları serverə göndərilmir. Buna görə bölmə ünvanı yeniləndikdə GitHub Pages eyni tətbiq girişini qaytarır. GitHub Actions yoxlamalardan keçən quruluşu `dist/` qovluğundan dərc edir.
