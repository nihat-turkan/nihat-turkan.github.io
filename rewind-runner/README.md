# 04 · Rewind Runner (Geri Sar)

**PREMISE** Interaction happens in time.
**PROMISE** Design time as much as space.

Stadyumda engelli koşu. Takılırsan **R** ile son saniyeleri geri sarıp o andan tekrar dene.
Geri sarılan deneme **silinmez**: zıpladığın ve düştüğün yerler pistte iz olarak kalır ve zamanla solar.
Bölümün sorusu "What changes when an action leaves a trace?" — bu oyunda iz, bir sonraki denemede tahmin etmeni değiştirir.

| INPUT | RULE | STATE | OUTPUT |
|---|---|---|---|
| Space / ↑ / dokunma · R | zıplama `inputLag` sonra · `rewind(t − rewindLength)` | `history[]` · `events[]` · `traces[]` | koşucu · izler · zaman şeridi · ses |

## Teslim diyagramı: şimdi · saklanan geçmiş · ofset

```
            SAKLANAN GEÇMİŞ (history[], son 5 sn)
  −5 s ─────────────────────────────────────────── ŞİMDİ
  [███████████████████████|▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒]●
                          └── TEKRAR OFSETİ ───────┘
                              (rewindLength = 3 s)

  ŞİMDİKİ EYLEM : tuşa bas → (inputLag) → zıpla        ● koşucu, NOW imleci
  GERİ SARMA    : imleç ofset kadar geri gider, geçmiş tersten oynar
  İZ            : geri sarılan kısım silinmez → pistte düz (son) / kesikli (önceki) iz
```

Aynı diyagram oyunun altındaki zaman şeridinde canlı olarak görünüyor:
mavi = saklanan geçmiş, çizgili sarı = geri sarma ofseti, beyaz nokta = şimdi.

## Kurulum

Kütüphane yok, build yok. `index.html` dosyasını aç ya da GitHub Pages linkini kullan.
Ses için sayfaya bir kez tıkla veya bir tuşa bas.

## Kontroller

- **Space / ↑ / dokunma** zıpla · **R** geri sar · **P** duraklat · **Enter** başlat
- **Reset** bütün geçmişi ve izleri siler
- Sekme gizlenince oyun kendiliğinden duraklar (zaman ve geçmiş donar)

## Bölümün tasarım adımları

| Adım | Oyundaki karşılığı |
|---|---|
| Choose the timing | Zıplama tuşla hemen (ya da `inputLag` sonra), geri sarma zamana yayılarak gerçekleşir |
| Design the waiting | Geri sarmadan sonra "3-2-1-GO" sayımı: kontrolün ne zaman geri geldiği belli |
| Decide what is remembered | Son birkaç saniye saklanır; geri sarılan denemeler iz olarak kalır ve `traceFade` sürede solar |

## Remix görevleri

1. **Geçmişten iki an:** Son deneme düz limon yeşili, bir önceki kesikli beyaz çizgiyle.
2. **Solan iz:** İzler bir anda kaybolmaz, `traceFade` süresince yavaşça solar; en eski iz de kısa bir solmayla çıkar.
3. **Gelişi belli eden işaret:** Sonraki engele kalan saniye (mavi rozet) ve "YOU JUMPED HERE" işareti yaklaşınca parlar.

## DESIGN objesi (`script.js` en üstü)

- `runSpeed`, `jumpTime`, `jumpHeight` — hareket. Karşılaştırmalarda sabit tut.
- `inputLag` — şimdiki eylemin gecikmesi (ms). Tuş hemen kaydedilir (PRESS ışığı), zıplama sonra olur (JUMP ışığı).
- `rewindLength` — tekrar ofseti: kaç saniye geri sarılır.
- `rewindSpeed` — geri sarma oynatma hızı.
- `historyWindow` — saklanan ve şeritte görünen geçmiş.
- `readyMs` — geri sarmadan sonraki bekleme.
- `traceFade`, `keepTraces` — hafızanın süresi ve kaç denemenin gösterileceği.
- `showTraces`, `showArrivalCue`, `showTimeline`, `showPressCue`, `vhsEffect`, `sound` — sinyaller.
- `course`, `finish` — parkur. Her denemede aynı, böylece hareketler karşılaştırılabilir.

## Karşılaştırma (sınıf arkadaşıyla)

Her ön ayar yeni bir deneme başlatır: aynı parkur, geçmiş ve izler temizlenir.

**A · Hafıza:** `inputLag` = 0 sabit. **Rewind 1 s** ile **Rewind 3 s**.
Sor: "Geri sardıktan sonra engelin ne zaman geleceğini tahmin edebildin mi? İz nasıl yardım etti?"

**B · Gecikme:** `rewindLength` = 3 sabit. **Lag 0 ms** ile **Lag 250 ms**.
Sor: "Kontrol sende gibi hissettirdi mi? Tuşa ne zaman basman gerektiğini nasıl değiştirdin?"

Gözle: düşme sayısı, geri sarma sayısı, tuşa basma zamanının değişip değişmediği, tereddüt anları.
Sonucu önceden varsayma; katılımcının kendi söylediklerini not et.

## Manuel kontrol listesi

- [ ] Start → "3-2-1-GO" sayımı, sonra koşu başlıyor.
- [ ] Engele çarpınca koşucu düşüyor, engel devriliyor, "R = REWIND" çıkıyor.
- [ ] R → bant efekti, koşucu ve engel tersten oynuyor, şeritte imleç geri gidiyor.
- [ ] Geri sarma bitince sayım var; düştüğün yerde "FELL · TRY 1" izi kalıyor.
- [ ] İkinci geri sarmada eski iz kesikli oluyor; izler zamanla soluyor.
- [ ] Lag 250 ms'de PRESS ışığı hemen, JUMP ışığı geç yanıyor.
- [ ] P ile duraklatma; sekme değiştirince otomatik duraklama.
- [ ] Reset bütün izleri ve geçmişi siliyor.
- [ ] Bitişte konfeti ve deneme / geri sarma sayısı görünüyor.

Not: Arayüz metinleri İngilizce, kod yorumları ve bu notlar Türkçe.
