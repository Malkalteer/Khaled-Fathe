import type { Lang } from '../lib/i18n';

/** عنصر قائمة: [عنوان بخط عريض، النص] أو نص فقط */
type Item = string | [string, string];
export interface PrivacySection {
  title: string;
  items?: Item[];
  paragraphs?: string[];
}
export interface PrivacyContent {
  title: string;
  metaDescription: string;
  updated: string;
  /** {site} يُستبدل باسم النطاق */
  intro: [string, string];
  sections: PrivacySection[];
  contactTitle: string;
  email: string;
  whatsapp: string;
}

export const PRIVACY: Record<Lang, PrivacyContent> = {
  ar: {
    title: 'سياسة الخصوصية',
    metaDescription: 'كيف يجمع موقع KHF Designs بياناتك ويستخدمها ويحميها.',
    updated: 'آخر تحديث: 3 ديسمبر 2026',
    intro: ['توضح هذه السياسة كيف يجمع موقع', '({site})، التابع للمهندس خالد فتحي، بياناتك الشخصية ويستخدمها ويحميها عند استخدامك للموقع.'],
    sections: [
      {
        title: '1. البيانات التي نجمعها',
        items: [
          ['عند إنشاء حساب:', 'الاسم، البريد الإلكتروني، رقم الهاتف، وكلمة المرور (تُحفظ مشفّرة ولا يمكن لأحد قراءتها).'],
          ['عند تسجيل الدخول عبر Google:', 'نحصل من Google فقط على اسمك وبريدك الإلكتروني وصورة حسابك ومعرّف الحساب. لا نحصل على كلمة مرور Google ولا على أي بيانات أخرى من حسابك.'],
          ['عند التواصل معنا:', 'الاسم ورقم الهاتف والبريد (اختياري) ونص الرسالة وأي ملف تصميم ترفقه.'],
          ['عند استخدام الموقع:', 'تقييماتك للمنتجات، والمفضلة، وآراؤك المنشورة، ومحتوى السلة (يُحفظ في متصفحك فقط).'],
          ['بيانات تقنية:', 'عنوان IP لأغراض الحماية من محاولات الاختراق، وسجلات تقنية مؤقتة.'],
        ],
      },
      {
        title: '2. كيف نستخدم بياناتك',
        items: [
          'إنشاء حسابك وتسجيل دخولك والحفاظ على أمانه.',
          'الرد على رسائلك وطلباتك وتجهيز عروض الأسعار وتنفيذ الطلبات.',
          'عرض تقييمات المنتجات وآراء العملاء (يظهر اسمك مع رأيك بعد موافقة الإدارة).',
          'حماية الموقع من إساءة الاستخدام.',
        ],
        paragraphs: ['لا نبيع بياناتك ولا نؤجرها ولا نستخدمها للإعلانات.'],
      },
      {
        title: '3. ملفات تعريف الارتباط (Cookies)',
        paragraphs: ['نستخدم ملفات تعريف ارتباط ضرورية فقط لإبقائك مسجلاً للدخول (محمية ولا يمكن قراءتها من الصفحة). لا نستخدم ملفات تتبع أو إعلانات. كما نحفظ في متصفحك تفضيلاتك مثل الوضع الليلي واللغة ومحتوى السلة.'],
      },
      {
        title: '4. مشاركة البيانات',
        items: [
          ['واتساب:', 'عند ضغطك «إتمام الشراء عبر واتساب» أو «راسلنا على واتساب» تُفتح رسالة جاهزة في تطبيق واتساب، ولا تُرسل إلا عندما تضغط أنت إرسال.'],
          ['Google:', 'فقط للتحقق من هويتك عند اختيارك تسجيل الدخول عبر Google.'],
          ['المساعد الذكي:', 'الأسئلة التي تكتبها له تُرسل إلى خدمة Google Gemini لتوليد الرد.'],
          'قد نكشف البيانات إذا طلبتها جهة قانونية مختصة.',
        ],
      },
      {
        title: '5. أين تُحفظ بياناتك وكيف نحميها',
        paragraphs: ['تُحفظ البيانات والملفات على خوادمنا الخاصة، ويتم الاتصال دائماً عبر HTTPS مشفّر. ملفات التصميم التي ترسلها لا يطّلع عليها إلا فريق الإدارة.'],
      },
      {
        title: '6. حقوقك وحذف البيانات',
        paragraphs: ['يمكنك في أي وقت طلب الاطلاع على بياناتك أو تصحيحها أو حذف حسابك وكل بياناته، بمراسلتنا على البريد أو واتساب أدناه، وسننفّذ الطلب خلال 7 أيام. إذا سجّلت عبر Google يمكنك أيضاً إلغاء صلاحية الموقع من إعدادات حسابك في Google.'],
      },
      { title: '7. الأطفال', paragraphs: ['الموقع غير موجّه لمن هم دون 13 عاماً، ولا نجمع بياناتهم عن قصد.'] },
      { title: '8. التعديلات على هذه السياسة', paragraphs: ['قد نحدّث هذه السياسة، وسيظهر تاريخ آخر تحديث أعلى الصفحة.'] },
    ],
    contactTitle: '9. تواصل معنا',
    email: 'البريد:',
    whatsapp: 'واتساب:',
  },
  en: {
    title: 'Privacy Policy',
    metaDescription: 'How KHF Designs collects, uses and protects your data.',
    updated: 'Last updated: December 3, 2026',
    intro: ['This policy explains how', '({site}), owned by Eng. Khaled Fathy, collects, uses and protects your personal data when you use the website.'],
    sections: [
      {
        title: '1. Data we collect',
        items: [
          ['When you create an account:', 'your name, email address, phone number and password (stored encrypted; nobody can read it).'],
          ['When you sign in with Google:', 'we only receive your name, email address, profile picture and account ID from Google. We never receive your Google password or any other data from your account.'],
          ['When you contact us:', 'your name, phone number, email (optional), your message and any design file you attach.'],
          ['When you use the website:', 'your product ratings, favorites, published reviews and cart contents (stored in your browser only).'],
          ['Technical data:', 'your IP address for protection against attacks, and temporary technical logs.'],
        ],
      },
      {
        title: '2. How we use your data',
        items: [
          'To create your account, sign you in and keep it secure.',
          'To reply to your messages and requests, prepare quotes and fulfil orders.',
          'To display product ratings and customer reviews (your name appears with your review after admin approval).',
          'To protect the website from abuse.',
        ],
        paragraphs: ['We do not sell, rent or use your data for advertising.'],
      },
      {
        title: '3. Cookies',
        paragraphs: ['We only use strictly necessary cookies to keep you signed in (protected and not readable by the page). We do not use tracking or advertising cookies. Your browser also stores your preferences such as dark mode, language and cart contents.'],
      },
      {
        title: '4. Data sharing',
        items: [
          ['WhatsApp:', 'when you tap “Checkout via WhatsApp” or “Message us on WhatsApp”, a ready-made message opens in WhatsApp and is only sent when you press send yourself.'],
          ['Google:', 'only to verify your identity when you choose to sign in with Google.'],
          ['AI assistant:', 'the questions you type are sent to Google Gemini to generate the reply.'],
          'We may disclose data if required by a competent legal authority.',
        ],
      },
      {
        title: '5. Where your data is stored and how we protect it',
        paragraphs: ['Data and files are stored on our own servers, and connections are always encrypted with HTTPS. Design files you send are only accessible to the admin team.'],
      },
      {
        title: '6. Your rights and data deletion',
        paragraphs: ['You may at any time request access to your data, its correction or the deletion of your account and all its data by contacting us by email or WhatsApp below; we will process the request within 7 days. If you signed up with Google, you can also revoke the website’s access from your Google account settings.'],
      },
      { title: '7. Children', paragraphs: ['The website is not intended for children under 13, and we do not knowingly collect their data.'] },
      { title: '8. Changes to this policy', paragraphs: ['We may update this policy; the date of the last update appears at the top of the page.'] },
    ],
    contactTitle: '9. Contact us',
    email: 'Email:',
    whatsapp: 'WhatsApp:',
  },
  de: {
    title: 'Datenschutzerklärung',
    metaDescription: 'Wie KHF Designs Ihre Daten erhebt, verwendet und schützt.',
    updated: 'Zuletzt aktualisiert: 3. Dezember 2026',
    intro: ['Diese Erklärung beschreibt, wie', '({site}), betrieben von Ing. Khaled Fathy, Ihre personenbezogenen Daten bei der Nutzung der Website erhebt, verwendet und schützt.'],
    sections: [
      {
        title: '1. Welche Daten wir erheben',
        items: [
          ['Bei der Kontoerstellung:', 'Name, E-Mail-Adresse, Telefonnummer und Passwort (verschlüsselt gespeichert und für niemanden lesbar).'],
          ['Bei der Anmeldung mit Google:', 'Wir erhalten von Google nur Ihren Namen, Ihre E-Mail-Adresse, Ihr Profilbild und Ihre Konto-ID. Ihr Google-Passwort oder andere Kontodaten erhalten wir nie.'],
          ['Wenn Sie uns kontaktieren:', 'Name, Telefonnummer, E-Mail (optional), Ihre Nachricht und eine eventuell angehängte Designdatei.'],
          ['Bei der Nutzung der Website:', 'Ihre Produktbewertungen, Favoriten, veröffentlichten Rezensionen und der Warenkorb (nur in Ihrem Browser gespeichert).'],
          ['Technische Daten:', 'Ihre IP-Adresse zum Schutz vor Angriffen sowie vorübergehende technische Protokolle.'],
        ],
      },
      {
        title: '2. Wie wir Ihre Daten verwenden',
        items: [
          'Um Ihr Konto zu erstellen, Sie anzumelden und es zu schützen.',
          'Um Ihre Nachrichten und Anfragen zu beantworten, Angebote zu erstellen und Bestellungen auszuführen.',
          'Um Produktbewertungen und Kundenmeinungen anzuzeigen (Ihr Name erscheint nach Freigabe durch die Verwaltung).',
          'Um die Website vor Missbrauch zu schützen.',
        ],
        paragraphs: ['Wir verkaufen oder vermieten Ihre Daten nicht und nutzen sie nicht für Werbung.'],
      },
      {
        title: '3. Cookies',
        paragraphs: ['Wir verwenden nur technisch notwendige Cookies, um Sie angemeldet zu halten (geschützt und von der Seite nicht lesbar). Tracking- oder Werbe-Cookies setzen wir nicht ein. Ihr Browser speichert außerdem Einstellungen wie Dunkelmodus, Sprache und Warenkorb.'],
      },
      {
        title: '4. Weitergabe von Daten',
        items: [
          ['WhatsApp:', 'Wenn Sie auf „Über WhatsApp kaufen“ oder „Schreiben Sie uns auf WhatsApp“ tippen, öffnet sich eine vorbereitete Nachricht in WhatsApp, die erst gesendet wird, wenn Sie selbst auf Senden tippen.'],
          ['Google:', 'nur zur Bestätigung Ihrer Identität, wenn Sie die Anmeldung mit Google wählen.'],
          ['KI-Assistent:', 'Ihre Fragen werden zur Erstellung der Antwort an Google Gemini gesendet.'],
          'Wir können Daten offenlegen, wenn eine zuständige Behörde dies verlangt.',
        ],
      },
      {
        title: '5. Speicherort und Schutz Ihrer Daten',
        paragraphs: ['Daten und Dateien werden auf unseren eigenen Servern gespeichert; die Verbindung ist stets per HTTPS verschlüsselt. Ihre Designdateien sind nur für das Verwaltungsteam zugänglich.'],
      },
      {
        title: '6. Ihre Rechte und Löschung',
        paragraphs: ['Sie können jederzeit Auskunft, Berichtigung oder die Löschung Ihres Kontos und aller zugehörigen Daten verlangen, indem Sie uns per E-Mail oder WhatsApp (siehe unten) kontaktieren; wir bearbeiten die Anfrage innerhalb von 7 Tagen. Bei einer Anmeldung mit Google können Sie den Zugriff der Website auch in Ihren Google-Kontoeinstellungen widerrufen.'],
      },
      { title: '7. Kinder', paragraphs: ['Die Website richtet sich nicht an Kinder unter 13 Jahren; wir erheben wissentlich keine Daten von ihnen.'] },
      { title: '8. Änderungen dieser Erklärung', paragraphs: ['Wir können diese Erklärung aktualisieren; das Datum der letzten Aktualisierung steht oben auf der Seite.'] },
    ],
    contactTitle: '9. Kontakt',
    email: 'E-Mail:',
    whatsapp: 'WhatsApp:',
  },
  tr: {
    title: 'Gizlilik Politikası',
    metaDescription: 'KHF Designs verilerinizi nasıl toplar, kullanır ve korur.',
    updated: 'Son güncelleme: 3 Aralık 2026',
    intro: ['Bu politika,', '({site}) sitesinin (Müh. Khaled Fathy’ye aittir) siteyi kullandığınızda kişisel verilerinizi nasıl topladığını, kullandığını ve koruduğunu açıklar.'],
    sections: [
      {
        title: '1. Topladığımız veriler',
        items: [
          ['Hesap oluşturduğunuzda:', 'adınız, e-posta adresiniz, telefon numaranız ve şifreniz (şifrelenmiş olarak saklanır, kimse okuyamaz).'],
          ['Google ile giriş yaptığınızda:', 'Google’dan yalnızca adınızı, e-posta adresinizi, profil fotoğrafınızı ve hesap kimliğinizi alırız. Google şifrenizi veya hesabınızdaki başka verileri asla almayız.'],
          ['Bizimle iletişime geçtiğinizde:', 'adınız, telefon numaranız, e-postanız (isteğe bağlı), mesajınız ve eklediğiniz tasarım dosyası.'],
          ['Siteyi kullanırken:', 'ürün puanlarınız, favorileriniz, yayınlanan yorumlarınız ve sepetiniz (yalnızca tarayıcınızda saklanır).'],
          ['Teknik veriler:', 'saldırılara karşı koruma için IP adresiniz ve geçici teknik kayıtlar.'],
        ],
      },
      {
        title: '2. Verilerinizi nasıl kullanırız',
        items: [
          'Hesabınızı oluşturmak, giriş yapmanızı sağlamak ve güvenliğini korumak.',
          'Mesajlarınızı ve taleplerinizi yanıtlamak, fiyat teklifi hazırlamak ve siparişleri yerine getirmek.',
          'Ürün puanlarını ve müşteri yorumlarını göstermek (adınız, yönetim onayından sonra yorumunuzla birlikte görünür).',
          'Siteyi kötüye kullanıma karşı korumak.',
        ],
        paragraphs: ['Verilerinizi satmayız, kiralamayız ve reklam için kullanmayız.'],
      },
      {
        title: '3. Çerezler',
        paragraphs: ['Yalnızca oturumunuzu açık tutmak için zorunlu çerezler kullanırız (korumalıdır ve sayfa tarafından okunamaz). Takip veya reklam çerezi kullanmayız. Tarayıcınız ayrıca karanlık mod, dil ve sepet gibi tercihlerinizi saklar.'],
      },
      {
        title: '4. Veri paylaşımı',
        items: [
          ['WhatsApp:', '“WhatsApp ile satın al” veya “WhatsApp’tan yazın” düğmesine bastığınızda WhatsApp’ta hazır bir mesaj açılır ve yalnızca siz gönder’e bastığınızda gönderilir.'],
          ['Google:', 'yalnızca Google ile giriş yapmayı seçtiğinizde kimliğinizi doğrulamak için.'],
          ['Yapay zekâ asistanı:', 'yazdığınız sorular, yanıt oluşturmak için Google Gemini’ye gönderilir.'],
          'Yetkili bir yasal makam talep ederse verileri paylaşabiliriz.',
        ],
      },
      {
        title: '5. Verileriniz nerede saklanır ve nasıl korunur',
        paragraphs: ['Veriler ve dosyalar kendi sunucularımızda saklanır; bağlantı her zaman HTTPS ile şifrelenir. Gönderdiğiniz tasarım dosyalarına yalnızca yönetim ekibi erişebilir.'],
      },
      {
        title: '6. Haklarınız ve verilerin silinmesi',
        paragraphs: ['Aşağıdaki e-posta veya WhatsApp üzerinden bize yazarak dilediğiniz zaman verilerinize erişim, düzeltme ya da hesabınızın ve tüm verilerinin silinmesini talep edebilirsiniz; talebi 7 gün içinde yerine getiririz. Google ile kaydolduysanız sitenin erişimini Google hesap ayarlarınızdan da kaldırabilirsiniz.'],
      },
      { title: '7. Çocuklar', paragraphs: ['Site 13 yaşından küçükler için tasarlanmamıştır ve bilerek onların verilerini toplamayız.'] },
      { title: '8. Bu politikadaki değişiklikler', paragraphs: ['Bu politikayı güncelleyebiliriz; son güncelleme tarihi sayfanın üstünde görünür.'] },
    ],
    contactTitle: '9. Bize ulaşın',
    email: 'E-posta:',
    whatsapp: 'WhatsApp:',
  },
  pt: {
    title: 'Política de Privacidade',
    metaDescription: 'Como a KHF Designs coleta, usa e protege seus dados.',
    updated: 'Última atualização: 3 de dezembro de 2026',
    intro: ['Esta política explica como o site', '({site}), de propriedade do Eng. Khaled Fathy, coleta, usa e protege seus dados pessoais quando você usa o site.'],
    sections: [
      {
        title: '1. Dados que coletamos',
        items: [
          ['Ao criar uma conta:', 'seu nome, e-mail, número de telefone e senha (armazenada criptografada; ninguém pode lê-la).'],
          ['Ao entrar com o Google:', 'recebemos do Google apenas seu nome, e-mail, foto de perfil e ID da conta. Nunca recebemos sua senha do Google nem outros dados da sua conta.'],
          ['Ao entrar em contato conosco:', 'seu nome, telefone, e-mail (opcional), sua mensagem e o arquivo de design que você anexar.'],
          ['Ao usar o site:', 'suas avaliações de produtos, favoritos, comentários publicados e seu carrinho (salvo apenas no seu navegador).'],
          ['Dados técnicos:', 'seu endereço IP e registros técnicos temporários para proteção contra ataques.'],
        ],
      },
      {
        title: '2. Como usamos seus dados',
        items: [
          'Criar sua conta, permitir que você entre e mantê-la segura.',
          'Responder às suas mensagens e solicitações, preparar orçamentos e atender pedidos.',
          'Exibir avaliações de produtos e comentários de clientes (seu nome aparece com seu comentário após aprovação da administração).',
          'Proteger o site contra abusos.',
        ],
        paragraphs: ['Não vendemos, não alugamos e não usamos seus dados para publicidade.'],
      },
      {
        title: '3. Cookies',
        paragraphs: ['Usamos apenas cookies essenciais para manter você conectado (são protegidos e não podem ser lidos pela página). Não usamos cookies de rastreamento ou publicidade. Seu navegador também guarda suas preferências, como modo escuro, idioma e carrinho.'],
      },
      {
        title: '4. Compartilhamento de dados',
        items: [
          ['WhatsApp:', 'ao tocar em “Comprar pelo WhatsApp” ou “Fale conosco no WhatsApp”, uma mensagem pronta é aberta no WhatsApp e só é enviada quando você toca em enviar.'],
          ['Google:', 'apenas para verificar sua identidade se você escolher entrar com o Google.'],
          ['Assistente de IA:', 'as perguntas que você escreve são enviadas ao Google Gemini para gerar a resposta.'],
          'Podemos compartilhar dados se uma autoridade legal competente solicitar.',
        ],
      },
      {
        title: '5. Onde seus dados são armazenados e como são protegidos',
        paragraphs: ['Dados e arquivos são armazenados em nossos próprios servidores; a conexão é sempre criptografada com HTTPS. Apenas a equipe de administração pode acessar os arquivos de design enviados.'],
      },
      {
        title: '6. Seus direitos e exclusão de dados',
        paragraphs: ['Você pode solicitar a qualquer momento acesso, correção ou exclusão da sua conta e de todos os seus dados, escrevendo para nós por e-mail ou WhatsApp (abaixo); atendemos o pedido em até 7 dias. Se você se cadastrou com o Google, também pode remover o acesso do site nas configurações da sua conta Google.'],
      },
      { title: '7. Crianças', paragraphs: ['O site não se destina a menores de 13 anos e não coletamos dados deles intencionalmente.'] },
      { title: '8. Alterações nesta política', paragraphs: ['Podemos atualizar esta política; a data da última atualização aparece no topo da página.'] },
    ],
    contactTitle: '9. Fale conosco',
    email: 'E-mail:',
    whatsapp: 'WhatsApp:',
  },
};
