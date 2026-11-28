# Project note · Benimle koş

<!-- TASLAK: Bu notu kendi cümlelerinle yeniden yaz. Hedef 270–330 kelime (kaynakça hariç).
     Okumaları açıp okumadan atıf yapma. "Test" bölümü senin gerçek gözleminle dolmalı. -->

## Vaat

Sitem ilk ekranda bir söz veriyor: "Benimle koş. Hızlı gidersen kısa anlatırım, yavaşlarsan daha fazlasını." Ziyaretçi bunu kaydırmaya başladığı an keşfediyor: alttaki pistte koşucu onun temposunda koşuyor ve tempo etiketi WALK, JOG ya da SPRINT olarak değişiyor. Koşucu olduğum ve dene-yanıl ile çalıştığım için vaadi tempo üzerine kurdum.

## Öncüller ve teori

**Reciprocity** ile **Temporality**'yi birleştirdim. Reciprocity sayfada: site kaydırma hızını okuyor, koşucu ve kısa bir cümleyle cevap veriyor. Temporality, yavaş tempoda geçen sürenin derin notları açmasında ve sitenin geri dönen ziyaretçiyi hatırlamasında. İkisi birbirine bağlı: sprint atan ziyaretçinin sayacı duruyor, yani cevap zamana bağlı.

Rafaeli ve Sudweeks (1997) etkileşimi, bir mesajın önceki mesajlara ne kadar bağlı olduğuyla tanımlıyor. Bu yüzden sitenin cevabı sadece şu anki hıza değil, ziyaretçinin o ana kadarki temposuna da bakıyor. Finiş mesajı bunu topluyor. Sınırı: site sadece kaydırmayı görüyor, ziyaretçinin gerçekten okuyup okumadığını bilemiyor.

Hallnäs ve Redström (2001) yavaş teknolojiyi, düşünmeye zaman bırakan tasarım olarak tarif ediyor. Derin notların yavaşlayınca açılması bu fikirden geliyor. Sınırı: acelesi olan ziyaretçiyi cezalandırmamak için "Tüm notları aç" düğmesi ekledim.

## Kütüphane ve kararlar

Interaction Atlas'ın animasyon kümesinden GSAP'ı seçtim. Koşucunun adım döngüsünü tek bir zaman çizelgesine koyup `timeScale` ile tempoya göre hızlandırabiliyorum. p5.js'i karşılaştırdım ama bütün sahneyi canvas'ta çizmem gerekecekti. Savunacağım karar: bütün eşikler `DESIGN` nesnesinde, böylece "tepkiyi yavaşlat" tek sayı demek.

## Testten öğrendiklerim

_TODO: Siteyi hiç görmemiş birine açıklama yapmadan kullandır. Ne yaptığını izle, seni şaşırtan bir şeyi ve buna göre neyi değiştirdiğini 2-3 cümleyle yaz._

---

## Kaynakça

- Hallnäs, L. & Redström, J. (2001). Slow Technology: Designing for Reflection. *Personal and Ubiquitous Computing*, 5(3), 201–212. https://doi.org/10.1007/PL00000019
- Rafaeli, S. & Sudweeks, F. (1997). Networked Interactivity. *Journal of Computer-Mediated Communication*, 2(4). https://doi.org/10.1111/j.1083-6101.1997.tb00201.x
