import { useState } from "react";
import { toast } from "sonner";
import { useAppState } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { AdPrivacyOptions } from "./AdPrivacyOptions";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "./ui/alert-dialog";

const labels = {
  tr: ["Gizlilik ve uygulama hakkında", "Yerel verileri sil", "Bu cihazdaki demo ilerlemesi temizlenecek, bu cihazdaki oturum kapatılacak. Sunucudaki hesabınız ve verileriniz silinmez.", "İptal", "Verileri sil", "Yerel veriler temizlendi", "AdMob reklamları cihaz bilgileri, IP adresi ve reklam etkileşimlerini işleyebilir.", "Hesap ve sunucu verilerinin silinmesini iste"],
  en: ["Privacy and about", "Clear local data", "Clears demo progress on this device and signs out here. Your server account and data are not deleted.", "Cancel", "Clear data", "Local data cleared", "AdMob may process device information, IP addresses and ad interactions.", "Request account and server data deletion"],
  de: ["Datenschutz und Info", "Lokale Daten löschen", "Löscht Vorschauen und Demo-Fortschritt auf diesem Gerät und meldet Sie hier ab. Serverkonto und Serverdaten bleiben erhalten.", "Abbrechen", "Daten löschen", "Lokale Daten gelöscht", "AdMob kann Geräteinformationen, IP-Adressen und Werbeinteraktionen verarbeiten.", "Löschung von Konto und Serverdaten anfordern"],
  fr: ["Confidentialité et informations", "Effacer les données locales", "Efface les aperçus et la progression sur cet appareil et déconnecte la session. Le compte et les données du serveur sont conservés.", "Annuler", "Effacer", "Données locales effacées", "AdMob peut traiter les informations de l'appareil, l'adresse IP et les interactions publicitaires.", "Demander la suppression du compte et des données du serveur"],
  es: ["Privacidad e información", "Borrar datos locales", "Borra las vistas previas y el progreso de este dispositivo y cierra la sesión. La cuenta y los datos del servidor no se eliminan.", "Cancelar", "Borrar datos", "Datos locales borrados", "AdMob puede tratar información del dispositivo, direcciones IP e interacciones con anuncios.", "Solicitar la eliminación de la cuenta y los datos del servidor"],
  pt: ["Privacidade e informações", "Apagar dados locais", "Apaga as prévias e o progresso neste dispositivo e encerra a sessão. A conta e os dados do servidor não são apagados.", "Cancelar", "Apagar dados", "Dados locais apagados", "O AdMob pode processar informações do aparelho, endereço IP e interações com anúncios.", "Solicitar a exclusão da conta e dos dados do servidor"],
  ar: ["الخصوصية والمعلومات", "حذف البيانات المحلية", "يحذف المعاينات والتقدم على هذا الجهاز ويسجل الخروج. لا يحذف الحساب أو البيانات على الخادم.", "إلغاء", "حذف البيانات", "تم حذف البيانات المحلية", "قد تعالج AdMob معلومات الجهاز وعنوان IP والتفاعل مع الإعلانات.", "طلب حذف الحساب وبيانات الخادم"],
  hi: ["गोपनीयता और जानकारी", "स्थानीय डेटा मिटाएं", "इस डिवाइस के पूर्वावलोकन और प्रगति हटाता है और साइन आउट करता है। सर्वर खाता और डेटा नहीं हटते।", "रद्द करें", "डेटा मिटाएं", "स्थानीय डेटा मिटाया गया", "AdMob डिवाइस की जानकारी, IP पता और विज्ञापन इंटरैक्शन प्रोसेस कर सकता है।", "खाता और सर्वर डेटा हटाने का अनुरोध करें"],
  it: ["Privacy e informazioni", "Cancella dati locali", "Cancella i progressi su questo dispositivo ed esce dall'account. L'account e i dati sul server non vengono eliminati.", "Annulla", "Cancella dati", "Dati locali cancellati", "AdMob può trattare informazioni sul dispositivo, indirizzo IP e interazioni con gli annunci.", "Richiedi l'eliminazione dell'account e dei dati sul server"],
  ru: ["Конфиденциальность и сведения", "Удалить локальные данные", "Удаляет прогресс на этом устройстве и выполняет выход. Аккаунт и данные на сервере не удаляются.", "Отмена", "Удалить данные", "Локальные данные удалены", "AdMob может обрабатывать данные об устройстве, IP-адрес и взаимодействия с рекламой.", "Запросить удаление аккаунта и данных на сервере"],
  zh: ["隐私与关于", "清除本地数据", "将清除本设备上的进度并退出登录。服务器上的账号和数据不会被删除。", "取消", "清除数据", "本地数据已清除", "AdMob 可能会处理设备信息、IP 地址和广告互动数据。", "申请删除账号和服务器数据"],
  ja: ["プライバシーとアプリについて", "端末のデータを消去", "この端末の記録を消去し、ログアウトします。サーバー上のアカウントとデータは削除されません。", "キャンセル", "データを消去", "端末のデータを消去しました", "AdMob は端末情報、IP アドレス、広告の操作情報を処理する場合があります。", "アカウントとサーバーデータの削除を依頼"],
  ko: ["개인정보 및 앱 정보", "기기 데이터 삭제", "이 기기의 시청 기록을 지우고 로그아웃합니다. 서버의 계정과 데이터는 삭제되지 않습니다.", "취소", "데이터 삭제", "기기 데이터가 삭제되었습니다", "AdMob은 기기 정보, IP 주소 및 광고 상호작용을 처리할 수 있습니다.", "계정 및 서버 데이터 삭제 요청"],
  id: ["Privasi dan tentang aplikasi", "Hapus data lokal", "Menghapus progres di perangkat ini dan mengeluarkan akun. Akun dan data di server tidak dihapus.", "Batal", "Hapus data", "Data lokal dihapus", "AdMob dapat memproses informasi perangkat, alamat IP, dan interaksi iklan.", "Minta penghapusan akun dan data server"],
  vi: ["Quyền riêng tư và giới thiệu", "Xóa dữ liệu trên máy", "Xóa tiến độ trên thiết bị này và đăng xuất. Tài khoản và dữ liệu trên máy chủ không bị xóa.", "Hủy", "Xóa dữ liệu", "Đã xóa dữ liệu trên máy", "AdMob có thể xử lý thông tin thiết bị, địa chỉ IP và tương tác quảng cáo.", "Yêu cầu xóa tài khoản và dữ liệu trên máy chủ"],
  bn: ["গোপনীয়তা ও অ্যাপ সম্পর্কে", "স্থানীয় ডেটা মুছুন", "এই ডিভাইসের অগ্রগতি মুছে সাইন আউট করবে। সার্ভারের অ্যাকাউন্ট ও ডেটা মুছবে না।", "বাতিল", "ডেটা মুছুন", "স্থানীয় ডেটা মুছে গেছে", "AdMob ডিভাইসের তথ্য, IP ঠিকানা ও বিজ্ঞাপনের ব্যবহার প্রক্রিয়া করতে পারে।", "অ্যাকাউন্ট ও সার্ভারের ডেটা মুছতে অনুরোধ করুন"],
  ur: ["رازداری اور ایپ کے بارے میں", "مقامی ڈیٹا صاف کریں", "اس ڈیوائس کی پیش رفت صاف ہو جائے گی اور سائن آؤٹ ہو جائے گا۔ سرور کا اکاؤنٹ اور ڈیٹا حذف نہیں ہوتا۔", "منسوخ کریں", "ڈیٹا صاف کریں", "مقامی ڈیٹا صاف ہو گیا", "AdMob ڈیوائس کی معلومات، IP پتہ اور اشتہارات سے تعامل پر کارروائی کر سکتا ہے۔", "اکاؤنٹ اور سرور ڈیٹا حذف کرنے کی درخواست کریں"],
  mr: ["गोपनीयता आणि अॅपविषयी", "स्थानिक डेटा हटवा", "या डिव्हाइसवरील प्रगती हटवते आणि साइन आउट करते. सर्व्हरवरील खाते आणि डेटा हटत नाही.", "रद्द करा", "डेटा हटवा", "स्थानिक डेटा हटवला", "AdMob डिव्हाइसची माहिती, IP पत्ता आणि जाहिरातींशी संवाद यांवर प्रक्रिया करू शकते.", "खाते आणि सर्व्हर डेटा हटवण्याची विनंती करा"],
  te: ["గోప్యత, యాప్ గురించి", "స్థానిక డేటా తొలగించండి", "ఈ పరికరంలోని పురోగతిని తొలగించి సైన్ అవుట్ చేస్తుంది. సర్వర్‌లోని ఖాతా, డేటా తొలగించబడవు.", "రద్దు చేయండి", "డేటా తొలగించండి", "స్థానిక డేటా తొలగించబడింది", "AdMob పరికర సమాచారం, IP చిరునామా, ప్రకటనల చర్యలను ప్రాసెస్ చేయవచ్చు.", "ఖాతా, సర్వర్ డేటా తొలగింపును అభ్యర్థించండి"],
  ta: ["தனியுரிமை மற்றும் செயலி பற்றி", "உள்ளூர் தரவை அழி", "இந்தச் சாதனத்தின் முன்னேற்றத்தை அழித்து வெளியேறும். சேவையகத்தில் உள்ள கணக்கும் தரவும் நீக்கப்படாது.", "ரத்து செய்", "தரவை அழி", "உள்ளூர் தரவு அழிக்கப்பட்டது", "AdMob சாதனத் தகவல், IP முகவரி, விளம்பரச் செயல்பாடுகளைச் செயலாக்கக்கூடும்.", "கணக்கு மற்றும் சேவையகத் தரவை நீக்கக் கோரு"],
};

export function LocalPrivacy() {
  const { clearLocal, user } = useAppState();
  const { lang } = useT();
  const [busy, setBusy] = useState(false);
  const l = labels[lang] ?? labels.en;
  return <section className="mx-5 mt-6 rounded-3xl bg-card p-5">
    <h2 className="text-sm font-bold">{l[0]}</h2>
    <p className="mt-3 text-xs text-muted-foreground">{l[6] ?? labels.en[6]}</p>
    <a className="mt-3 block text-xs text-primary underline" href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google Privacy</a>
    <AdPrivacyOptions />
    <AlertDialog>
      <AlertDialogTrigger className="mt-4 rounded-full bg-secondary px-4 py-2 text-sm">{l[1]}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{l[1]}</AlertDialogTitle>
        <AlertDialogDescription>{l[2]}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>{l[3]}</AlertDialogCancel>
          <AlertDialogAction disabled={busy} onClick={async () => {
            setBusy(true);
            try { await clearLocal(); toast.success(l[5]); }
            catch { toast.error(lang === "tr" ? "Veriler temizlenemedi. Yeniden deneyin." : "Could not clear data. Try again."); }
            finally { setBusy(false); }
          }}>{l[4]}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    {user && <a className="mt-4 block text-xs text-primary underline" href={`mailto:maliislerim@gmail.com?subject=${encodeURIComponent('AI Multiverse Cinema - hesap silme talebi')}&body=${encodeURIComponent('Hesabımın ve sunucudaki verilerimin silinmesini istiyorum. Hesap e-postası: ' + (user.email ?? ''))}`}>{l[7] ?? labels.en[7]}</a>}
  </section>;
}
