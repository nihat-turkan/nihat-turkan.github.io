# Nihat Türkan · Benimle koş

NMED 3203 Interactive Media Applications, Ödev 2: kişisel web sitesi.

**Canlı site:** https://nihat-turkan.github.io/

## Etkileşim vaadi

> "Benimle koş. Gerçek bir yarı maratonumda yanımda ol. Hızlanırsan beni yakalarsın ama az görürsün; yavaşlarsan geride kalırsın ama sana daha fazlasını anlatırım."

Sayfa 21.1 km'lik bir parkur: hero 0 km, Finish bölümü 21.1 km. Ziyaretçi kaydırmaya başlayınca yarış başlar. Yanında **hayalet Nihat** koşar: 11 Ekim 2026'daki gerçek yarı maratonumun (1:47:14) Strava'dan alınan kilometre süreleriyle, 40 kat hızlandırılmış olarak. Spor saati yarış saatini, iki koşucunun km'sini ve aradaki farkı gösterir. Yavaş tempoda bir bölümde kalan ziyaretçiye o bölümün **derin notu** açılır, sprint atanın sayacı durur. Finişte ziyaretçinin süresi benim gerçek sürem ile karşılaştırılır.

## Öncüller (premises)

| Öncül | Sitede nerede | Kodda nerede (`assets/script.js`) |
|---|---|---|
| **02 · Reciprocity** | Site temponu fark eder. Koşucu, pist ve mesajlarla cevap verir. Hayaleti geçince ya da geride kalınca konuşur. | `readPace()`, `setPace()`, `updateRace()`, `announce()` |
| **04 · Temporality** | Gerçek bir yarışın zamanı (`DESIGN.RACE.splits`) sitenin zamanına dönüşür (`TIME_SCALE`). Yavaş geçen süre derin notları açar. Site bir sonraki ziyarette notları ve en iyi süreni hatırlar. | `ghostKmAt()`, `ghostTimeAt()`, `updateDeepNotes()`, `loadMemory()` |
| **Birlikte** | İkilem: hızlanırsan hayaleti geçersin ama sayaç durur, notlar kapalı kalır (`DWELL_RATE.sprint = 0`) | `updateRace()`, `updateDeepNotes()` |

Veri: Strava, 11 Ekim 2026 koşusu, sadece kilometre süreleri. Harita ve konum bilgisi kullanılmadı.

Bütün eşikler ve süreler `script.js` dosyasının en üstündeki `DESIGN` nesnesinde.

## Kütüphane

- **GSAP 3.13 + ScrollTrigger** (CDN): koşucunun eklemli adım döngüsü (`gsap.timeline` + keyframes), tempoya göre hızlanması (`timeScale`), başlığın harf harf açılışı, bölümlerin kaydırınca belirmesi (ScrollTrigger) ve finişte kopan şerit + konfeti.
- **Interaction Atlas kümesi:** Animasyon
- **Düşünüp seçmediğim kütüphane:** p5.js. Tüm sahneyi canvas'ta çizmem gerekecekti. Benim ihtiyacım sadece bir SVG koşucunun hızını değiştirmekti, bunun için GSAP'ın `timeScale` özelliği tek satırda yetiyor.

## Projeler

| Adres | Proje |
|---|---|
| [/late-signal/](https://nihat-turkan.github.io/late-signal/) | Late Signal · Ödev 1 (Feedback × Temporality) |
| [/rewind-runner/](https://nihat-turkan.github.io/rewind-runner/) | Rewind Runner · 04 Temporality |
| [/pace-track/](https://nihat-turkan.github.io/pace-track/) | Pace Track · 03 Feedback |
| [/pazarlik-tezgahi/](https://nihat-turkan.github.io/pazarlik-tezgahi/) | Pazarlık Tezgâhı · 02 Reciprocity (Eye Field remix) |

## Erişilebilirlik

- Kaydırmaya alternatif giriş olarak header'da **Yürü / Jog / Sprint** düğmeleri var.
- **Tüm notları aç** düğmesi bütün içeriği etkileşim olmadan açar. İletişim bilgileri her zaman görünür.
- Tempo hem yazıyla hem çubuk uzunluğuyla gösteriliyor, sadece renkle değil. Sprint durumu kesikli çizgiyle ayrılıyor.
- `prefers-reduced-motion` açıkken koşucu animasyonu ve yumuşak kaydırma kapanır.

## Süreç

Site haritası, wireframe'ler ve eskiz [process/](process/) klasöründe.

## Krediler

- [GSAP](https://gsap.com) (GreenSock, standart lisans)
- Yazı tipleri: Fraunces, DM Sans, IBM Plex Mono (SIL Open Font License, `assets/fonts/`) ve Anton (SIL OFL, Google Fonts)
- Pazarlık Tezgâhı, lab'ın Eye Field kaynak paketinden uyarlandı. Diğer projeler NMED 3203 lab deneylerinden yola çıktı.
- Hayalet Nihat fikri, NMED 3203 lab'ındaki Ghost Chase (04 · Temporality) oyunundan esinlendi. Kodu kullanılmadı, fikir yeniden yorumlandı.
- Yarış verisi: kendi Strava hesabım, 11 Ekim 2026 koşusu (sadece kilometre süreleri, konum bilgisi yok).

## Yapay zekâ notu

Claude'u (Anthropic) şunlar için kullandım: wireframe'leri çizmek, sitenin kodunu yazmak, Strava'daki koşumdan kilometre sürelerini çıkarmak ve README / proje notu taslakları. About bölümündeki bilgiler ve hayaletin km cümlelerindeki hisler (17. km'den sonra bacaklarımın ağırlaşması gibi) benim.

Reddettiğim / düzelttiğim örnek: Claude'un ilk yaptığı tasarım açık renkli, sade bir sayfaydı ve koşuyu sadece küçük bir pist şeridiyle gösteriyordu. Bunu yeterince etkileyici bulmadım ve koşu temasına daha uygun, animasyonlu bir site istedim. Sonra koşunun sadece görsel tema olarak kalmasını da istemedim, kendi gerçek yarışımın kullanılmasını istedim. Hayalet Nihat fikri buradan çıktı.
