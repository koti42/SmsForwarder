## SMS Yönlendirici

Android için **React Native** ile geliştirilmiş, gelen SMS'leri belirlediğin kurallara göre başka numaralara otomatik yönlendiren bir mobil uygulama.

> Not: Uygulama şu an **Android** odağında geliştirilmiştir. iOS tarafında SMS okuma/yönlendirme kısıtları olduğu için aynı deneyim garanti edilmez.

---

## Özellikler

- **Otomatik SMS Yönlendirme**
  - Gelen SMS’ler, tanımladığın kurallara göre otomatik olarak başka numaralara iletilir.
  - Bir SMS aynı anda birden fazla numaraya yönlendirilebilir.

- **Esnek Kural Yönetimi**
  - Gönderen filtreleme (örn: `EDEVLET`, `BANKA`, vb.)
  - Anahtar kelime ile dahil etme (örn: `şifre`, `doğrulama`)
  - Anahtar kelime ile hariç tutma (örn: `kampanya`, `reklam`)
  - Kural aktif/pasif duruma alınabilir.

- **SMS’ten Gönderen Seçme**
  - Cihazdaki mevcut SMS’leri açıp, bir mesaj seçerek **gönderen bilgisini** otomatik doldurabilirsin.

- **Rehber Entegrasyonu**
  - `react-native-contacts` ile rehberdeki kişiler listelenir.
  - Bir veya birden fazla kişinin numarasını seçerek **hedef numara listesine** ekleyebilirsin.

- **Yönlendirme Geçmişi**
  - Hangi SMS’in, hangi kurala göre, hangi numaralara yönlendirildiğini görebilirsin.
  - Her kayıt için durum bilgisi: `success`, `failed`, `skipped`.

- **Hata Logları**
  - SMS okuma, yönlendirme, native modül/foreground servis vb. hatalar ayrı bir ekranda tutulur.
  - Debug sürecinde veya cihaz kaynaklı sıkıntıları anlamak için kullanılabilir.

- **Arka Planda Çalışma (Headless JS + Foreground Service)**
  - Uygulama kapalı olsa bile Android tarafında gelen SMS’ler işlenmeye devam eder.
  - Bazı marka/model telefonlarda (Xiaomi, Huawei, Samsung vb.) pil optimizasyonu ayarlarının düzenlenmesi gerekebilir.

---

## Ekranlar

> Aşağıdaki başlıkların altına kendi ekran görüntülerini ekleyebilirsin (örn. GitHub issue, Imgur linki, repo içi `/docs/screenshots` klasörü vb.).

- **Dashboard**
  - Yönlendirme servisini **aktif/pasif** etme
  - SMS izinlerinin durumunu görme (`RECEIVE_SMS`, `READ_SMS`, `SEND_SMS`)
  - Hızlı kısayollar:
    - Yeni kural oluşturma
    - Geçmişe gitme
    - Hata loglarını görüntüleme

- **Kural Formu (Yeni / Düzenleme)**
  - Kural adı
  - Gönderen filtre (manuel giriş veya SMS listesinden seçme)
  - Hedef numaralar (manuel giriş veya rehberden seçme)
  - Anahtar kelimeler / hariç tutulacak kelimeler
  - Kural aktif/pasif durumu

- **Geçmiş Ekranı**
  - Son yönlendirme loglarını listeleme
  - Gönderen, mesaj içeriği (kısaltılmış), hedef numaralar ve zaman bilgisi
  - Durum rozeti (`success`, `failed`, `skipped`)

- **Hata Logları Ekranı**
  - Kaydedilen tüm hata loglarını görme
  - Hata mesajı, kaynak (source) ve timestamp
  - Varsa stack trace’i kaydırılabilir bir alan içinde görüntüleme

---

## Mimari ve Teknik Detaylar

- **Dil & Teknolojiler**
  - React Native `0.82.1`
  - React `19.1.1`
  - TypeScript
  - AsyncStorage ile lokal veri saklama

- **Navigasyon**
  - `@react-navigation/native`
  - `@react-navigation/native-stack`

- **Permissions**
  - `react-native-permissions` ve `PermissionsAndroid` ile SMS + bildirim izinleri yönetimi

- **Rehber Entegrasyonu**
  - `react-native-contacts` ile rehber okuma ve kişiden numara seçme

- **State Yönetimi**
  - Global state için özel bir context: `ForwarderProvider`
  - Kurallar, loglar, hata logları, servis durumu ve izinler bu context üzerinden yönetiliyor.

- **Native Modül**
  - `src/native/SmsForwarderModule.ts` üzerinden Android native modüle erişim:
    - `sendSms(phoneNumber, message)`
    - `getAllSms()`
    - `startForegroundService()`
    - `stopForegroundService()`

- **Headless İşlem**
  - `src/services/headless.ts` dosyası, Android tarafında arka planda tetiklenen SMS event’lerini işliyor.
  - `processSmsPayload` fonksiyonunu çağırarak kuralları çalıştırıyor.

---

## Otomatik Yönlendirme Akışı

1. **Gelen SMS**  
   - Android native katmanda SMS yakalanır ve headless task’e bir payload gönderilir:
     - `sender`, `body`, `timestamp`.

2. **Headless Task (`headless.ts`)**
   - Payload’ı `processSmsPayload` fonksiyonuna iletir.

3. **Servis Durumu & Kurallar (`forwarder.ts`)**
   - Önce servis aktif mi kontrol edilir (`loadServiceState`).
   - AsyncStorage’dan kayıtlı kurallar (`loadRules`) ve servis durumu çekilir.

4. **Kural Eşleşmesi (`matchRule`)**
   - Kural aktif mi?
   - Gönderen filtresi eşleşiyor mu? (boş ise herkese açık)
   - Anahtar kelimelerden en az biri mesaj gövdesinde geçiyor mu?
   - Hariç tutulacak kelimelerden biri mesajda var mı? (varsa kural devre dışı kalır)

5. **SMS Gönderimi (`sendNativeSms`)**
   - Eşleşen her kural için `rule.forwardTo` listesindeki numaralara SMS gönderilir.
   - Başarılı/başarısız durumlar için log ve hata logları güncellenir.

6. **Geçmiş & Hata Logları**
   - Başarılı ya da başarısız her işlem `logs` ve/veya `errorLogs` listesine eklenir.
   - Uygulama içindeki `HistoryScreen` ve `ErrorLogsScreen` üzerinden görüntülenebilir.

---

## Kurulum ve Çalıştırma

### Ön Koşullar

- Node.js **20+**
- Java / Android SDK (Android derlemesi için)
- Android cihaz veya emülatör

### Bağımlılıkların Kurulumu

```bash
npm install
```

### Android’de Çalıştırma (Geliştirme)

```bash
npm run android
```

### Metro Bundler

Çoğu durumda `npm run android` komutu Metro’yu otomatik başlatır. Gerekirse manuel de çalıştırabilirsin:

```bash
npm start
```

### Release APK Oluşturma

```bash
cd android
./gradlew assembleRelease
```

Oluşan APK yolu:

```text
android/app/build/outputs/apk/release/app-release.apk
```

---

## İzinler

Android’de aşağıdaki izinler kullanılır:

- `RECEIVE_SMS`
- `READ_SMS`
- `SEND_SMS`
- Android 13+ için: `POST_NOTIFICATIONS` (bildirim izni)

Uygulama içinden:

- Dashboard ekranındaki **"SMS İzinlerini Kontrol Et"** butonu ile gerekli izin talebi yapılır.
- Tüm izinler verilmeden yönlendirme servisini aktif etmemek önerilir.

---

## Kullanım Senaryoları

- Banka / e-Devlet gibi kurumlardan gelen tek kullanımlık şifreleri başka bir telefona yönlendirme
- OTP (One Time Password) mesajlarını uzaktaki bir hatta iletme
- İkinci bir hatta gelen önemli mesajları ana hattına taşıma

> Uyarı: SMS yönlendirme, operatör sözleşmeleri ve KVKK gibi regülasyonlara tabi olabilir. Gerçek kullanımda yasal sorumluluk kullanıcıya aittir.

---

## Geliştirici Notları

- Kurallar ve loglar maksimum sayıda tutulur:
  - Loglar: son **200** kayıt
  - Hata logları: son **100** kayıt
- Kurallar ve loglar AsyncStorage üzerinde saklandığı için:
  - Uygulama silindiğinde tüm veriler kaybolur.
  - Cihazlar arası otomatik senkron yoktur (ayrı bir backend ile genişletilebilir).

---

## Katkıda Bulunma / Geliştirmeye Devam

- Yeni kural tipleri (regex destekli gönderen filtreleme, farklı aksiyonlar vb.)
- SMS yerine HTTP webhook’a yönlendirme seçeneği
- Filtreleme/arama ile daha gelişmiş geçmiş ekranı

Pull request, issue veya öneriler için proje deposu üzerinden iletişime geçilebilir.

