# Project note · Benimle koş

## Vaat

Sitem ilk ekranda şunu söylüyor: "Benimle koş. Gerçek bir yarı maratonumda yanımda ol." Sayfa 21.1 km'lik bir parkur. Ziyaretçi kaydırmaya başlayınca yarış başlıyor ve yanında hayalet Nihat koşuyor. Hayalet, 11 Ekim 2026'daki yarı maratonumun Strava'dan aldığım gerçek kilometre süreleriyle koşuyor. Hızlanan beni yakalıyor ama az görüyor, yavaşlayan geride kalıyor ama daha fazlasını öğreniyor. Zamanımın çoğunu koşu antrenmanlarıyla geçirdiğim için vaadi kendi yarışım üzerine kurdum.

## Öncüller ve teori

**Reciprocity** ve **Temporality**'yi birleştirdim. Reciprocity: site kaydırma hızını tempo olarak okuyor, ziyaretçi hayaleti geçince ya da geride kalınca cevap veriyor. Temporality: gerçek bir yarışın zamanı 40 kat hızlanıp sitenin zamanına dönüşüyor, yavaş geçen süre derin notları açıyor. İkisi birbirine bağlı: hızlanan hayaleti geçiyor ama notları göremiyor. Fikir lab'daki Ghost Chase oyunundan geliyor.

Rafaeli ve Sudweeks (1997) etkileşimi, bir cevabın önceki mesajlara ne kadar bağlı olduğuyla açıklıyor. Bu yüzden site sadece anlık hıza değil, ziyaretçinin o ana kadarki yarışına da bakıyor. Finiş mesajı bunu topluyor. Sınırı: site sadece kaydırmayı görüyor, gerçekten okunup okunmadığını bilemiyor.

Hallnäs ve Redström (2001) yavaş teknolojiyi düşünmeye zaman bırakan tasarım olarak tanımlıyor. Derin notların yavaşlayınca açılması buradan geliyor. Acele eden ziyaretçiyi cezalandırmamak için "Tüm notları aç" düğmesi ekledim.

## Kütüphane ve kararlar

Interaction Atlas'ın animasyon kümesinden GSAP'ı seçtim. İki koşucunun eklemli adımlarını tek zaman çizelgesinde tutup tempoya göre hızlandırabiliyorum. Bölümlerin kaydırınca belirmesini de aynı kütüphanenin ScrollTrigger eklentisiyle yaptım. p5.js'i düşündüm ama bütün sahneyi canvas'ta çizmem gerekecekti. Savunacağım karar: bütün sayılar `DESIGN` nesnesinde, böylece hayaleti yavaşlatmak tek bir sayı.

## Testten öğrendiklerim

Siteyi bir arkadaşıma açıklama yapmadan kullandırdım. İlk başta garip buldu ve "saçma" dedi, ilk ekranda ne yapacağını hemen anlamadı. Kaydırıp hayaletle yarışmaya başlayınca oyunun mantığını ve neden böyle bir şey yaptığımı anladı. Bu yüzden stadyumun ortasına, yarış başlayana kadar yanıp sönen bir "Kaydır, yarış başlasın" işareti ekledim. Böylece ziyaretçi ilk saniyede ne yapacağını görüyor.

---

## Kaynakça

- Hallnäs, L. & Redström, J. (2001). Slow Technology: Designing for Reflection. *Personal and Ubiquitous Computing*, 5(3), 201–212. https://doi.org/10.1007/PL00000019
- Rafaeli, S. & Sudweeks, F. (1997). Networked Interactivity. *Journal of Computer-Mediated Communication*, 2(4). https://doi.org/10.1111/j.1083-6101.1997.tb00201.x
