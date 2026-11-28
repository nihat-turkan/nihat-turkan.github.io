# Nihat Türkan · Benimle koş

NMED 3203 Interactive Media Applications, Ödev 2: kişisel web sitesi.

**Canlı site:** https://nihat-turkan.github.io/

## Etkileşim vaadi

> "Benimle koş: hızlı gidersen kısa anlatırım, yavaşlarsan daha fazlasını."

Site ziyaretçinin kaydırma hızını onun koşu temposu olarak okur (WALK / JOG / SPRINT). Alttaki pist şeridinde bir koşucu ziyaretçiyle aynı tempoda koşar. Yavaş tempoda bir bölümde kalan ziyaretçiye o bölümün **derin notu** açılır. Sprint atanın sayacı durur ve site "yavaşla ki anlatayım" der.

## Öncüller (premises)

| Öncül | Sitede nerede | Kodda nerede (`assets/script.js`) |
|---|---|---|
| **02 · Reciprocity** | Site temponu fark eder, koşucu ve mesajla cevap verir | `readPace()`, `setPace()`, `say()` |
| **04 · Temporality** | Yavaş geçen süre derin notları açar. Site bir sonraki ziyarette açılan notları hatırlar. | `updateDeepNotes()`, `loadMemory()`, `saveMemory()` |
| **Birlikte** | Cevap zamana bağlı: sprint atan ziyaretçinin sayacı durur (`DWELL_RATE.sprint = 0`) | `updateDeepNotes()` |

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

## Yapay zekâ notu

<!-- TODO: Kendi deneyiminle doldur. Rubrik, AI'ın ürettiği bir şeyi reddettiğin ya da düzelttiğin somut bir örnek istiyor. -->
Claude'u (Anthropic) wireframe'leri çizmek, sitenin ilk kod iskeletini kurmak ve README taslağı için kullandım. About bölümü ve derin notlar benim cümlelerim.
Reddettiğim/düzelttiğim bir örnek: _…_
