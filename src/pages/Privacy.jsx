import PageHead from '../components/PageHead';

export default function PrivacyPage() {
  return (
    <div className="page-with-header legal-page">
      <PageHead title="Maxfiylik siyosati" lead="Oxirgi yangilanish: 2026-yil 23-may" />
      <div className="container legal-container">
        <div className="legal-body">
          
          <section className="legal-section">
            <h2> 1. Ma'lumotlarni yig'ish
            </h2>
            <p>
              Biz sizning shaxsiy ma'lumotlaringizni, jumladan ismingiz, elektron pochta manzilingiz, telefon raqamingiz va manzilingizni faqat xizmatingizni yaxshilash maqsadida yig'amiz. Ushbu ma'lumotlar faqat sizning roziligingiz bilan olinadi va platformamizda ro'yxatdan o'tganingizda yoki xaridni amalga oshirganingizda so'raladi.
            </p>
          </section>

          <section className="legal-section">
            <h2> 2. Ma'lumotlar xavfsizligi
            </h2>
            <p>
              Sizning ma'lumotlaringiz E-Hunarmand platformasi tomonidan zamonaviy shifrlash texnologiyalari (SSL) yordamida himoyalangan. To'lov ma'lumotlari (karta raqamlari) bizning serverlarda saqlanmaydi va bevosita ishonchli to'lov tizimlari (Payme, Click) orqali qayta ishlanadi.
            </p>
          </section>

          <section className="legal-section">
            <h2> 3. Ma'lumotlarni uchinchi shaxslarga berish
            </h2>
            <p>
              Biz sizning shaxsiy ma'lumotlaringizni uchinchi shaxslarga sotmaymiz yoki ruxsatsiz bermaymiz. Biroq, buyurtmani yetkazib berish maqsadida ba'zi zarur ma'lumotlar (ism, manzil, telefon) logistika hamkorlarimiz va xarid qilingan hunarmandlarga taqdim etilishi mumkin.
            </p>
          </section>

          <section className="legal-section">
            <h2>
              4. Cookie fayllari
            </h2>
            <p>
              Platformamiz foydalanuvchi tajribasini yaxshilash maqsadida "Cookie" fayllaridan foydalanadi. Ular sizning tizimga kirganlik holatingizni eslab qolish va sayt tahlilini olib borish uchun ishlatiladi. Siz istalgan vaqtda brauzeringiz sozlamalari orqali cookie fayllarini o'chirib qo'yishingiz mumkin.
            </p>
          </section>

          <section className="legal-section">
            <h2>
              5. O'zgartirishlar
            </h2>
            <p>
              Ushbu Maxfiylik siyosati vaqti-vaqti bilan yangilanishi mumkin. Har qanday o'zgarishlar ushbu sahifada e'lon qilinadi va muhim o'zgarishlar haqida sizga elektron pochta orqali xabar beriladi.
            </p>
          </section>

        </div>
      </div>
    </div>
  );
}
