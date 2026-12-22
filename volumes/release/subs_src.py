# Russian and Uzbek lines for the 196 English cues (same order). Uzbek is typed with o' g' sh ch and converted to the 2026 letters.
RU_UZ = """У этого конуса, этого шара и этого странного кольца есть кое-что общее.|Bu konus, bu shar va bu g'alati halqaning umumiy bir jihati bor.
Объём каждого из них можно найти с помощью одной и той же идеи.|Ularning har birining hajmini bitta g'oya bilan topish mumkin.
Разрезать на слои и сложить эти слои.|Jismni qatlamlarga kesamiz va qatlamlarni qo'shamiz.
В этом видео мы построим эту идею с самого начала,|Bu videoda shu g'oyani eng boshidan quramiz,
без формул, которые нужно зубрить.|yodlash kerak bo'lgan formulalarsiz.
Начнём с площади треугольника,|Uchburchak yuzidan boshlaymiz
а закончим вращением вокруг любой горизонтальной прямой|va istalgan gorizontal chiziq atrofida aylantirish bilan tugatamiz,
и даже вокруг оси y.|hatto y o'qi atrofida ham.
Начнём с того, что вы уже знаете.|Sizga allaqachon tanish narsadan boshlaymiz.
Треугольник с основанием a и высотой h.|Asosi a, balandligi h bo'lgan uchburchak.
Его площадь — половина основания, умноженная на высоту.|Uning yuzi — asos bilan balandlik ko'paytmasining yarmi.
Теперь представим, что мы её забыли.|Endi bu formulani unutdik, deylik.
Вместо неё покроем треугольник тонкими прямоугольниками.|Buning o'rniga uchburchakni ingichka to'rtburchaklar bilan qoplaymiz.
Здесь их семь.|Bu yerda ular yettita.
Их общая площадь близка к нужной, но уголки торчат над прямой.|Ularning umumiy yuzi yaqin, lekin burchakchalari chiziqdan chiqib turibdi.
Поэтому берём больше прямоугольников, всё тоньше и тоньше.|Shuning uchun ko'proq va tobora ingichkaroq to'rtburchaklar olamiz.
Когда их число стремится к бесконечности, уголки исчезают,|Ularning soni cheksizlikka intilganda burchakchalar yo'qoladi
и сумма становится ровно ½ah.|va yig'indi aynan ½ah ga teng bo'ladi.
Вот и всё, что такое интеграл.|Integral degani aynan shu.
Сумма бесконечного числа бесконечно тонких полосок.|Cheksiz ko'p, cheksiz ingichka tasmalar yig'indisi.
Высота каждой полоски — f(x), а ширина — dx.|Har bir tasmaning balandligi f(x), eni esa dx.
Проверим, что это действительно работает.|Keling, bu rostdan ham ishlashini tekshiramiz.
Верхняя граница — прямая y = mx + b.|Yuqori chegara — y = mx + b to'g'ri chiziq.
Она выходит из начала координат, поэтому b = 0.|U koordinatalar boshidan chiqadi, demak b = 0.
Она проходит через точку (a, h).|U (a, h) nuqtadan o'tadi.
Значит, наклон m равен h/a, а f(x) = (h/a)·x.|Demak, m qiyalik h/a ga teng va f(x) = (h/a)·x.
Теперь интегрируем от нуля до a.|Endi noldan a gacha integrallaymiz.
Интеграл от x — это x²/2.|x ning integrali — x²/2.
Подставляем a, упрощаем и получаем ½ah.|a ni qo'yib, soddalashtirsak, ½ah chiqadi.
Бум! Тот же ответ, что и по формуле треугольника.|Bum! Uchburchak formulasi bilan bir xil javob.
Конечно, для треугольника интеграл был не нужен.|Albatta, uchburchak uchun integral kerak emas edi.
Но f(x) — не всегда прямая.|Lekin f(x) har doim ham to'g'ri chiziq emas.
Возьмём кривую y = x².|y = x² egri chiziqni olaylik.
Для площади под ней нет простой геометрической формулы.|Uning ostidagi yuza uchun oddiy geometrik formula yo'q.
Поэтому интегрируем.|Shuning uchun integrallaymiz.
Интеграл от x² — это x³/3.|x² ning integrali — x³/3.
От нуля до a получаем a³/3.|Noldan a gacha bu a³/3 ni beradi.
Теперь сравним это с прямоугольником вокруг.|Endi buni atrofidagi to'rtburchak bilan solishtiramiz.
Его ширина a, высота a², значит, площадь равна a³.|Uning eni a, bo'yi a², demak yuzi a³.
Делим одно на другое и получаем одну треть.|Birini ikkinchisiga bo'lsak, uchdan bir chiqadi.
Итак, площадь под этой параболой — всегда ровно треть прямоугольника,|Demak, bu parabola ostidagi yuza doim to'rtburchakning aynan uchdan biriga teng,
какое бы a вы ни выбрали.|qanday a tanlamang.
А что насчёт объёма?|Xo'sh, hajm-chi?
Представьте буханку хлеба.|Bir buxanka nonni olaylik.
Если нарезать её, каждый ломтик — это тонкая пластинка.|Uni to'g'rasangiz, har bir bo'lak — yupqa plastinka.
Посмотрим только на один из них.|Ulardan faqat bittasiga qarang.
У его среза есть площадь.|Kesimining ma'lum yuzi bor.
Назовём её A(x), потому что она меняется, пока мы идём вдоль буханки.|Uni A(x) deb ataymiz, chunki non bo'ylab siljisak, u o'zgarib boradi.
А толщина ломтика — dx.|Qalinligi esa dx.
Значит, объём одного ломтика примерно равен A(x)·dx.|Demak, bitta bo'lakning hajmi taxminan A(x)·dx.
Теперь сложим буханку и будем резать всё тоньше и тоньше.|Endi nonni yig'ib, tobora yupqaroq kesamiz.
Сумма всех ломтиков превращается в интеграл.|Barcha bo'laklar yig'indisi integralga aylanadi.
Объём — это интеграл от A(x) dx.|Hajm — A(x) dx ning integrali.
Видите закономерность?|Qonuniyatni ko'ryapsizmi?
Для площади мы складываем высоты, умноженные на dx.|Yuza uchun balandliklarni dx ga ko'paytirib qo'shamiz.
Для объёма — площади, умноженные на dx.|Hajm uchun esa yuzalarni dx ga ko'paytirib qo'shamiz.
Значит, найти объём — это на самом деле найти только одно:|Demak, hajmni topish aslida faqat bitta narsani anglatadi:
A(x), площадь одного слоя.|A(x) ni, ya'ni bitta qatlam yuzini topishni.
Теперь создадим тело вращением.|Endi aylantirib, jism hosil qilamiz.
Возьмём прямую и треугольник под ней.|To'g'ri chiziq va uning ostidagi uchburchakni olamiz.
Вращаем его вокруг оси x — и он описывает конус.|Uni x o'qi atrofida aylantirsak, konus hosil bo'ladi.
Каждое сечение этого конуса — круг,|Bu konusning har bir kesimi — doira,
а его радиус — это просто y, высота прямой.|radiusi esa shunchaki y, ya'ni chiziqning balandligi.
Значит, площадь одного сечения равна πy².|Demak, bitta kesimning yuzi πy².
Но нам нужно выразить y через x.|Lekin y ni x orqali ifodalashimiz kerak.
Посмотрим на конус сбоку.|Konusga yon tomondan qaraymiz.
Эти два треугольника подобны, поэтому x/h = y/r.|Bu ikki uchburchak o'xshash, shuning uchun x/h = y/r.
Значит, y = xr/h.|Demak, y = xr/h.
Теперь складываем все диски от нуля до h.|Endi noldan h gacha barcha disklarni qo'shamiz.
Объём равен π, умноженному на интеграл от y² dx.|Hajm π ko'paytirilgan y² dx integraliga teng.
Интегрируем x², подставляем h, и всё красиво сокращается.|x² ni integrallab, h ni qo'yamiz va hammasi chiroyli qisqaradi.
Получаем ⅓πr²h.|⅓πr²h ni olamiz.
Школьная формула конуса — и теперь вы знаете, откуда она берётся.|Maktabdagi konus formulasi — endi uning qayerdan kelganini bilasiz.
С шаром всё работает точно так же.|Shar bilan ham hammasi aynan shunday.
Берём окружность радиуса r и её верхнюю половину.|Radiusi r bo'lgan aylanani va uning yuqori yarmini olamiz.
Выберем на ней любую точку.|Undan istalgan nuqtani tanlang.
По теореме Пифагора x² + y² = r².|Pifagor teoremasiga ko'ra, x² + y² = r².
Значит, y² = r² − x².|Demak, y² = r² − x².
Теперь вращаем полуокружность вокруг оси x и получаем шар.|Endi yarim aylanani x o'qi atrofida aylantirib, shar olamiz.
Снова каждое сечение — круг радиуса y.|Yana har bir kesim — radiusi y bo'lgan doira.
Его площадь πy², то есть π(r² − x²).|Uning yuzi πy², ya'ni π(r² − x²).
Складываем слои от −r до r.|Qatlamlarni −r dan r gacha qo'shamiz.
Левая половина такая же, как правая,|Chap yarmi o'ng yarmi bilan bir xil,
поэтому можно взять от нуля до r и удвоить.|shuning uchun noldan r gacha olib, ikkiga ko'paytiramiz.
Интегрируем и получаем r²x − x³/3.|Integrallab, r²x − x³/3 ni olamiz.
При x = r получаем r³.|x = r bo'lganda r³ chiqadi.
r³ минус треть r³ — остаётся две трети r³.|r³ dan uning uchdan birini ayirsak, uchdan ikki r³ qoladi.
Умножаем на 2π — и вот она.|2π ga ko'paytiramiz — va mana u.
4/3 πr³. Бум!|4/3 πr³. Bum!
До сих пор наши тела были полностью заполнены.|Shu paytgacha jismlarimiz to'liq to'ldirilgan edi.
Но что, если внутри есть отверстие?|Lekin ichida teshik bo'lsa-chi?
Вот две кривые: y = x и y = x².|Mana ikkita chiziq: y = x va y = x².
Они встречаются в нуле и в единице.|Ular nolda va birda uchrashadi.
Возьмём только область между ними и повернём её вокруг оси x.|Faqat ular orasidagi sohani olib, x o'qi atrofida aylantiramiz.
Теперь сечение — уже не полный диск. Это кольцо.|Endi kesim to'liq disk emas. Bu halqa.
Его называют шайбой.|Uni shayba deb ataymiz.
Внешний радиус R задаёт верхняя кривая, x.|Tashqi radius R ni yuqori chiziq, x, beradi.
Внутренний радиус r задаёт нижняя кривая, x².|Ichki radius r ni pastki chiziq, x², beradi.
Значит, площадь кольца — это большой круг минус маленький круг.|Demak, halqa yuzi — katta doira minus kichik doira.
Складываем все кольца.|Barcha halqalarni qo'shamiz.
Объём — это внешнее тело минус отверстие.|Hajm — tashqi jism minus teshik.
y₁ — верхняя кривая на всём пути от нуля до единицы,|Noldan birgacha y₁ doim yuqoridagi chiziq,
поэтому интегрируем y₁² − y₂².|shuning uchun y₁² − y₂² ni integrallaymiz.
Это x² − x⁴.|Bu x² − x⁴.
Интегрируем и получаем одну треть минус одну пятую.|Integrallab, uchdan bir minus beshdan birni olamiz.
Выходит 2π/15.|Bu 2π/15 bo'ladi.
А если повернуть тело, можно заглянуть прямо в отверстие.|Jismni bursak, teshikning ichiga qarash mumkin.
Это работает для любых двух кривых.|Bu istalgan ikki chiziq uchun ishlaydi.
Верхнюю назовём f, а нижнюю — g.|Yuqorisini f, pastkisini g deb ataymiz.
Вращаем область между ними, от a до b.|Ular orasidagi sohani a dan b gacha aylantiramiz.
Внешний радиус — f.|Tashqi radius — f.
Внутренний радиус — g.|Ichki radius — g.
Значит, площадь каждой шайбы равна π(f² − g²).|Demak, har bir shaybaning yuzi π(f² − g²).
Складываем их все — и это формула шайб.|Hammasini qo'shsak, shayba formulasi chiqadi.
Объём равен π, умноженному на интеграл от f² − g².|Hajm π ko'paytirilgan f² − g² ning integraliga teng.
Большой круг минус маленький круг — для каждого слоя.|Har bir qatlam uchun: katta doira minus kichik doira.
Вот и весь её смысл.|Butun ma'nosi shu.
Осторожно: здесь часто ошибаются.|Ehtiyot bo'ling: bu yerda juda ko'p uchraydigan xato bor.
Чтобы найти площадь между двумя кривыми, вычитают высоты.|Ikki chiziq orasidagi yuza uchun balandliklarni ayirasiz.
f(x) минус g(x).|f(x) minus g(x).
Но когда эта полоска вращается, она не даёт полный круг.|Lekin bu tasma aylanganda to'liq doira hosil qilmaydi.
Она даёт кольцо.|U halqa hosil qiladi.
И площадь кольца равна πy₁² − πy₂².|Halqaning yuzi esa πy₁² − πy₂².
Это не π, умноженное на квадрат разности.|Bu π ko'paytirilgan ayirmaning kvadrati emas.
Сначала возведите каждый радиус в квадрат, а потом вычитайте.|Avval har bir radiusni kvadratga oshiring, keyin ayiring.
До сих пор мы всегда вращали вокруг оси x.|Shu paytgacha doim x o'qi atrofida aylantirdik.
Но что, если ось сдвинется?|Lekin o'q siljisa-chi?
Возьмём y = x² и повернём вокруг прямой y = −1.|y = x² ni olib, y = −1 to'g'ri chiziq atrofida aylantiramiz.
Сначала возьмём всю область: от кривой до самой этой прямой.|Avval butun sohani olamiz: egri chiziqdan to shu to'g'ri chiziqqacha.
Вращаем вокруг прямой и получаем такую форму трубы.|Uni shu chiziq atrofida aylantirsak, karnaysimon shakl chiqadi.
Чему же теперь равен радиус?|Xo'sh, endi radius nimaga teng?
Это расстояние от прямой до кривой.|Bu to'g'ri chiziqdan egri chiziqqacha bo'lgan masofa.
То есть x² плюс ещё единица под осью x.|Ya'ni x² va x o'qi ostidagi yana bir birlik.
Значит, R = x² + 1.|Demak, R = x² + 1.
Дальше всё как раньше.|Qolgani avvalgidek.
π, умноженное на интеграл от R².|π ko'paytirilgan R² ning integrali.
Раскрываем скобку, интегрируем почленно и подставляем единицу.|Qavsni ochamiz, har bir hadni integrallaymiz va birni qo'yamiz.
Ответ — 28π/15.|Javob — 28π/15.
Но, может быть, область кончается на оси x.|Lekin balki sohamiz x o'qida tugar.
Тогда вокруг прямой есть отверстие радиуса 1.|Unda chiziq atrofida radiusi 1 bo'lgan teshik bor.
Это отверстие — цилиндр, и его объём равен просто π.|Bu teshik — silindr, uning hajmi shunchaki π.
Вычитаем его, и остаётся 13π/15.|Uni ayirsak, 13π/15 qoladi.
Снова та же идея.|Yana o'sha g'oya.
Квадрат большого радиуса минус квадрат малого.|Katta radius kvadrati minus kichik radius kvadrati.
Теперь поднимем прямую до y = 1.|Endi chiziqni y = 1 gacha ko'taramiz.
На этот раз берём область между кривой и прямой,|Bu safar egri chiziq va to'g'ri chiziq orasidagi sohani olamiz,
то есть она лежит ниже оси вращения.|ya'ni u aylantirish chizig'idan pastda yotadi.
Вращаем и получаем купол.|Aylantirsak, gumbaz chiqadi.
Отверстия нет, потому что область касается прямой.|Teshik yo'q, chunki soha chiziqqa tegib turibdi.
Радиус — снова расстояние до прямой.|Radius — yana chiziqqacha bo'lgan masofa.
Прямая на высоте 1, а кривая — на высоте x².|To'g'ri chiziq 1 balandlikda, egri chiziq esa x² balandlikda.
Значит, R = 1 − x².|Demak, R = 1 − x².
Возводим в квадрат и интегрируем от нуля до единицы.|Kvadratga oshirib, noldan birgacha integrallaymiz.
Получаем единицу минус две трети плюс одну пятую.|Bir minus uchdan ikki plyus beshdan bir chiqadi.
Это 8π/15.|Bu 8π/15.
Заметьте, что изменилось, а что нет.|Nima o'zgardi, nima o'zgarmadi — e'tibor bering.
Метод тот же.|Usul o'sha-o'sha.
Изменился только радиус.|Faqat radius boshqa.
И вот одна идея, которая стоит за всем этим.|Mana bularning barchasi ortidagi yagona g'oya.
Радиус — это расстояние до оси вращения.|Radius — aylanish chizig'igacha bo'lgan masofa.
Назовём эту прямую y = k.|Bu chiziqni y = k deb ataymiz.
R — расстояние до дальнего края: f(x) − k.|R — uzoq chetgacha bo'lgan masofa: f(x) − k.
r — расстояние до ближнего края: g(x) − k.|r — yaqin chetgacha bo'lgan masofa: g(x) − k.
Вращаем область вокруг этой прямой.|Sohani shu chiziq atrofida aylantiramiz.
Каждое сечение — снова шайба с площадью|Har bir kesim yana shayba, uning yuzi
π(R² − r²).|π(R² − r²).
И это общая формула.|Mana bu — umumiy formula.
Если прямая выше области, просто поменяйте порядок вычитания,|Agar chiziq sohadan yuqorida bo'lsa, ayirish tartibini almashtiring,
потому что расстояние всегда положительно.|chunki masofa doim musbat.
Теперь смотрите, что будет, когда прямая движется.|Endi chiziq siljiganda nima bo'lishini kuzating.
Опускаем её — и оба радиуса растут.|Uni pastga siljitsak, ikkala radius ham o'sadi.
Поднимаем к области — и отверстие почти закрывается.|Yuqoriga, sohaga yaqinlashtirsak, teshik deyarli yopiladi.
А когда k равно нулю, прямая ложится на ось x,|k nolga teng bo'lganda esa chiziq x o'qiga tushadi
и мы возвращаемся к формуле шайб, с которой начали.|va biz boshlagan shayba formulasiga qaytamiz.
Всё это время она была частным случаем.|U boshidan beri xususiy hol edi.
И последний вопрос.|Oxirgi savol.
Что, если вращать вокруг оси y?|y o'qi atrofida aylantirsak-chi?
Вот снова y = x², до высоты 4.|Mana yana y = x², 4 balandlikkacha.
Новый метод не нужен. Просто поменяйте местами x и y.|Yangi usul kerak emas. Shunchaki x va y ni almashtiring.
Отражаем рисунок относительно диагонали,|Rasmni diagonalga nisbatan ag'daramiz
и ось y ложится туда, где раньше была ось x.|va y o'qi avval x o'qi turgan joyga yotadi.
Теперь кривая записывается как x = √y.|Endi egri chiziq x = √y ko'rinishida yoziladi.
А дальше — старый добрый метод дисков. Вращаем.|Bu yog'i — tanish disk usuli. Aylantiramiz.
Берём один слой.|Bitta qatlamni olamiz.
Его радиус √y, поэтому площадь — просто πy.|Uning radiusi √y, demak yuzi shunchaki πy.
Интегрируем от нуля до четырёх.|Noldan to'rtgacha integrallaymiz.
Это y²/2.|Bu y²/2.
При y = 4 получается 8.|y = 4 da bu 8 ga teng.
Значит, объём равен 8π.|Demak, hajm 8π ga teng.
Итак, соберём всё вместе.|Endi hammasini birlashtiramiz.
Объём — это сумма слоёв.|Hajm — qatlamlar yig'indisi.
Если сечение — полный диск, его площадь πR².|Agar kesim to'liq disk bo'lsa, uning yuzi πR².
Если есть отверстие, вычитаем πr².|Agar teshik bo'lsa, πr² ni ayiramiz.
А радиус — это всегда расстояние до прямой, вокруг которой вращаем.|Radius esa doim aylantirish chizig'igacha bo'lgan masofa.
Когда вы видите слои, ничего не нужно зубрить.|Qatlamlarni ko'ra olsangiz, hech narsani yodlash shart emas.
Спасибо за просмотр, и удачи на экзаменах!|Tomosha qilganingiz uchun rahmat, imtihonlarda omad!"""
