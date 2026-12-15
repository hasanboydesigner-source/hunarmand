import PageHead from '../components/PageHead';

export default function TermsPage() {
  return (
    <div className="page-with-header legal-page">
      <PageHead title="Foydalanish shartlari" lead="2026-yil 23-maydan amal qiladi" />
      <div className="container legal-container">
        <div className="legal-body">
          
          <section className="legal-section">
            <h2> 1. Umumiy Qoidalar
            </h2>
            <p>
              E-Hunarmand platformasidan foydalanish orqali siz ushbu shartlarga to'liq rozi ekanligingizni bildirasiz. Platforma O'zbekiston Respublikasi qonunchiligi asosida faoliyat yuritadi va foydalanuvchilar o'rtasidagi oldi-sotdi jarayonlarini yengillashtirish uchun xizmat qiladi.
            </p>
          </section>

          <section className="legal-section">
            <h2> 2. Hunarmandlar va Xaridorlar majburiyatlari
            </h2>
            <p>
              <strong>Hunarmandlar:</strong> Platformaga faqat haqiqiy, sifatli va qonun bilan taqiqlanmagan o'z qo'l mehnati mahsulotlarini joylashtirishi shart. Mahsulot rasmlari va tavsiflari haqiqatga mos kelishi kerak.
              <br/><br/>
              <strong>Xaridorlar:</strong> Buyurtma berishda to'g'ri ma'lumotlarni ko'rsatishi va buyurtma tasdiqlangach to'lovni o'z vaqtida amalga oshirishi shart.
            </p>
          </section>

          <section className="legal-section">
            <h2> 3. Mahsulotni qaytarish va Bekor qilish
            </h2>
            <p>
              Xaridor sifatsiz yoxud rasmda ko'rsatilganidan farq qiluvchi mahsulotni olgan kundan boshlab 3 kun ichida qaytarish huquqiga ega. Individual (maxsus) buyurtma asosida yasalgan mahsulotlar uzrli sabab bo'lmasa, qaytarib olinmaydi.
            </p>
          </section>

          <section className="legal-section">
            <h2>
              4. Intellektual Mulk
            </h2>
            <p>
              Saytdagi barcha kontentlar (logotip, dizayn, matnlar) E-Hunarmand mulki hisoblanadi. Hunarmandlar tomonidan yuklangan rasmlar ularning shaxsiy mulki bo'lib, E-Hunarmand platformasi ularni reklama maqsadida foydalanish huquqiga ega.
            </p>
          </section>

        </div>
      </div>
    </div>
  );
}
