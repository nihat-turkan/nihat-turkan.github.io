# Süreç (process)

Bu klasör Ödev 2'nin süreç çıktılarını içerir: site haritası, wireframe'ler ve eskizler.
Her görselin altında ne gösterdiği ve hangi kararı taşıdığı yazıyor.

---

## Vaat

> **"Benimle koş: ne kadar hızlı gidersen o kadar az görürsün, yavaşlarsan sana daha fazlasını anlatırım."**

- **Reciprocity:** Site ziyaretçinin kaydırma hızını onun koşu temposu olarak okur ve cevap verir. Koşucu aynı tempoda koşar, metin ona göre konuşur.
- **Temporality:** Ziyaretçi bir bölümde yavaş tempoda ne kadar kalırsa o kadar fazlası açılır ("derin notlar").
- **Birlikte:** Cevap (reciprocity) zamana bağlıdır (temporality). Sprint yapan ziyaretçi bekleyemediği için derin notları açamaz. Site hızı fark eder ve "yavaşla, sana anlatayım" der.

Cümle testi:
*"Reciprocity sayesinde ziyaretçi temposunu sitenin anlayacağı bir dile çevirir, Temporality sayesinde site ne kadar kaldığına göre daha derin notlar açarak cevap verir. Bu da onlara benim acele etmeden, deneyerek çalıştığımı gösterir."*

---

## 1 · Site haritası

![Site haritası](01-site-haritasi.svg)

Tek sayfalık bir site, bir koşu parkuru gibi yukarıdan aşağıya akıyor: **Start (Hero) → About → Projects → Contact (Finish) → Footer**.
Header her zaman üstte duruyor. Menü her bölüme atlıyor, **tempo düğmeleri** (Yürü / Jog / Sprint) de kaydırmaya alternatif giriş sağlıyor.

## 2 · Wireframe: Hero (Start çizgisi)

![Hero wireframe](02-wireframe-hero.svg)

Ziyaretçi ilk saniyede vaadi görüyor ve kaydırarak ya da tempo düğmesine basarak koşucuyu hareket ettiriyor.
Tempo göstergesi, ziyaretçinin temposunu hem yazıyla (WALK / JOG / SPRINT) hem çubukla gösteriyor. Anlam sadece renkle verilmiyor.

## 3 · Wireframe: Projects

![Projects wireframe](03-wireframe-projeler.svg)

Her proje kartının ön yüzü her zaman görünüyor: başlık, tek satır, görsel, link.
Kartın altındaki **derin not** ("Bunu nasıl dene-yanıl ile yaptım") ancak ziyaretçi kartın önünde yavaş tempoda birkaç saniye kalırsa açılıyor.
Acele eden ziyaretçi bir ilerleme çizgisi ve "yavaşla" ipucunu görüyor. **"Tüm notları aç"** düğmesi içeriği etkileşim olmadan da erişilebilir yapıyor.

## 4 · Etkileşim akışı

| Ziyaretçi ne yapar | Site ne ölçer | Site ne yapar |
|---|---|---|
| Yavaş kaydırır ya da durur | hız `< WALK_MAX` | Koşucu yürür. Metin: "Acele yok, buradayım." Derin not sayacı ilerler. |
| Orta hızda kaydırır | `WALK_MAX` ile `JOG_MAX` arası | Koşucu jog yapar. Sayaç yavaş ilerler. |
| Hızlı kaydırır | hız `> JOG_MAX` | Koşucu sprint atar, enerjisi düşer. Sayaç durur. İpucu: "Çok hızlısın, yavaşla ki anlatayım." |
| Bir kartta `DWELL_SECONDS` kalır | kartın ekranda kalma süresi | Derin not açılır ve "+1 not" rozeti çıkar. |
| Contact'a (Finish) varır | ağırlıklı tempo, açılan not sayısı | Finiş mesajı ziyaretçinin nasıl koştuğuna göre değişir. İletişim bilgileri her zaman görünür. |

Tüm eşikler `script.js` dosyasının en üstündeki `DESIGN` nesnesinde duruyor, böylece canlı değişiklikte tek bir sayıyı değiştirmek yetiyor.

## 5 · Wireframe'den son hâle ne değişti?

- **Tema:** Açık kâğıt rengi yerine gece yarışı teması seçildi: koyu zemin, pist kırmızısı (tartan) ve neon sarı vurgu. Koşu temasını ilk saniyede hissettirmek için.
- **Hero:** Düz pist çizgisi yerine perspektifli bir stadyum geldi. Büyük koşucunun diz ve dirsek eklemleri var. Pist çizgileri, hız çizgileri ve sarı kayan şerit ziyaretçinin temposunda akıyor.
- **Spor saati:** Kaydırma hızı dakika/km'ye çevriliyor. Saatte tempo, pace, mesafe ve süre görünüyor.
- **Finish:** Finiş şeridi kopuyor ve bu ziyaretin "koşu özeti" çıkıyor: süre, mesafe, ortalama pace, açılan notlar ve tempo dağılımı.
- **Hayalet Nihat (en büyük değişiklik):** Koşu sadece görsel tema olarak kalıyordu. Vaadi gerçekten bana ait yapmak için 11 Ekim 2026'daki gerçek yarı maratonumun Strava split'lerini ekledim. Ziyaretçi artık bir hayalet olarak benimle yarışıyor. Fikir lab'daki Ghost Chase (Temporality) oyunundan geliyor.
- **Yarış bölümü:** 21 km'lik split grafiği ve bir yılda 2:21:41'den 1:47:14'e inen gelişim.
- **Aynı kalan:** İki öncül, derin not kuralı ve `DESIGN` sabitleri.

## 6 · Eskiz (kâğıt)

![Kâğıt eskiz: hero, spor saati ve pistte iki koşucu](04-eskiz.jpg)

Hayalet Nihat fikrinden sonra hero'nun kâğıt eskizi. Üstte menü (Start, About, Race, Projects), solda "Benimle koş" ve vaat cümlesi, sağda spor saati (saat, km, fark). Pistte iki çöp adam var: önde kesik çizgili "Nihat" (hayalet), arkada "Sen". En altta "Kaydırınca yarış başlar" notu.

Eskizden siteye geçerken değişenler: spor saati vaat cümlesinin yanına, sağ üste taşındı. Eskizdeki gibi hayalet bir arka şeritte koşuyor, böylece iki koşucu üst üste binmiyor. Sitede hayalet, aradaki süre farkı kadar önde ya da arkada duruyor. "Kaydırınca yarış başlar" notu, kullanıcı testinden sonra stadyumun ortasında yanıp sönen bir işarete dönüştü.
