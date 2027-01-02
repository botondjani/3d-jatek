# Bővítési terv: Az elvett órák

Állapot: **jóváhagyásra vár, még semmi nem épült meg belőle.**

**A cél:** a történet kétszer olyan hosszú legyen, de végig érdekes, és a játék bármelyik pontja pár másodperc alatt kipróbálható legyen.

## 1. Mekkora most, és mekkora lesz

| | Most (megszámolva) | Cél |
|---|---|---|
| Sziget | 6 | **12** |
| Főellenség | 6 | **12** |
| Őrző | 6 | **12** |
| Ellenőrzőpont | 35 | **legalább 70** |
| Út az ellenőrzőpontok mentén | 2559 m | **legalább 5100 m** |
| Ellenfél az utakon | 80 | **legalább 160** |
| Emlékszilánk | 25 | **55** |
| Külön játékmód | 1 (Gyakorlóhely) | **4** |

A kért duplázást már a történet egymaga hozza. A három új mód ezen felül van.

**A veszély:** ha a hossz nő, de új mechanika nincs, könnyen ismétlésnek érződik. Ezért minden új sziget egyetlen saját ötletre épül, a meglévő elemek új párosításából, és két egymást követő szigeten nem szerepelhet ugyanolyan feladvány.

## 2. Főmenü

1. **Folytatás:** csak akkor látszik, ha van mentés
2. **Új történet**
3. **Játékmódok:** Boss-sorozat, Végtelen aréna, Feladványterem, Gyakorlóhely
4. **Developer mód**
5. Gyűjtemény (köpenyek, jutalmak, „Az utad”), Beállítások

### Story mód

- Az új történet az elejéről indul. Ha van mentés, előbb rákérdez, mielőtt felülírja.
- **A Folytatás oda tesz vissza, ahol kiléptél**, nem csak az utolsó ellenőrzőponthoz. Megmarad a helyed, az életed, a varázserőd, a kinyitott kapuk és a legyőzött ellenfelek.
- Két kivétel: őrzőnél és főellenségnél a harc elejéről indulsz, a klónjaid pedig nem maradnak meg.
- Mentés kilépéskor, szünetben, a lap bezárásakor és ellenőrzőpontnál.
- Korábbi szigetre továbbra is vissza lehet menni a kihagyott szilánkokért. **Ez most átírja, hol tartasz a történetben; ezt is javítom.**
- A régi mentések megmaradnak. Aki már az utolsó szigeten járt, ott folytatja, és az új szigeteket onnan is eléri.

### Developer mód (mindenkinek látszik)

- **Bárhová:** sziget → pont (rajt, bármelyik ellenőrzőpont, feladvány, mellékpróba, őrző, főellenség). A térképen egy pontra koppintva is odaugrik.
- Bármelyik emlékjelenet és befejezés lejátszható.
- **Kapcsolók:** sebezhetetlenség, végtelen varázserő, képességek egyenként, klónok száma, nehézség, főellenség fázisa.
- Külön másolaton fut: a történet mentéséhez nem nyúl, és jutalmat sem ad.
- Belépéskor egy mondat figyelmeztet, hogy elárulja a történetet.

## 3. A történet új fele

**Miért nem mehet rögtön az Óraszívhez?** A Tükörtorony után eléri a nagy órát, de az nem indul el: a számlapjáról **hat óra hiányzik**. Ez az a hat nap, amit a visszatekeréseivel másoktól vett el. Hat emberhez megy el, és visszaadja, ami az övék. Az óra csak ezután indulhat el, és jön a mostani végső csata.

Így a második fél nem a bűntudat ismétlése, hanem a jóvátétel. A három befejezés és a titkos is megmarad.

| # | Sziget | Kinek a napja | Látvány | A sziget saját ötlete |
|---|---|---|---|---|
| 6 | **Hóváró** | a fiatal katonáé, aki helyette ment a frontra | havas falu, kék reggel, megállt hópelyhek | Harangdallam több szólamban: minden klón egy-egy hangot játszik |
| 7 | **Levelek háza** | a tanítóé, aki a leveleket írta | óriáskönyvek, lebegő papírok, mézszínű délután | Fénysugár, amelyet a klónok tükrei ütemre vezetnek tovább |
| 8 | **Megállt tenger** | a halászé, aki nem ért partra | megfagyott hullámfalak, zöld fény, hajóroncsok | Mérleg és felvillanó lapok egyszerre: súlyt kell időzíteni |
| 9 | **Lámpásvásár** | egy ismeretlen gyereké | éjszakai vásár, körhinta, papírlámpások | Óriáskerék és óramutató: a helyes pillanat több helyen egyszerre |
| 10 | **Üvegerdő** | a parancsnoké | vörös őszi erdő üveglevelekkel, köd | Menekülés, közben hátrahagyott klónok tartják nyitva az utat |
| 11 | **Otthon** | a családjáé | a saját háza, óriásira nőve, hajnal előtti fény | Négy szék: a három klónnak és neked négy különböző szerep jut |
| 12 | **Óraszív** | a sajátja | a mostani utolsó sziget | A mostani végső csata, átírt bevezetővel |

Minden új sziget felépítése: három választható út, hosszabb ügyességi szakasz, feladvány, nagy csata, őrző, mellékpróba, főellenség, végül emlékjelenet.

### Új őrzők és főellenségek

| # | Őrző | Főellenség | Mit kér tőled a főellenség |
|---|---|---|---|
| 6 | **Jégóra:** csak fordulás közben nyílik ki | **Tagadás** | Visszacsinálja a sebeit, kivéve, ha a klónoddal egyszerre ütöd |
| 7 | **Könyvmoly:** lapokból épít falat, át kell vágni | **Szégyen** | Csak akkor bújik elő, ha nem nézel rá: a klónod ütjön, miközben te elfordulsz |
| 8 | **Harangmedúza:** csak felülről, lecsapással | **Gyász** | Két távoli fele egyszerre sebezhető |
| 9 | **Bábmester:** előbb a zsinórjait kell elvágni | **Kísértés** | Gyógyulást kínál; ha elfogadod, erősebb lesz |
| 10 | **Fejszés fa:** a saját csapásába ragad bele | **Magány** | Minél több klón áll körülötte, annál gyengébb |
| 11 | **Kakukkos óra:** minden ütésre más ajtaja nyílik | **Búcsú** | Nem támad, csak nem enged el: a klónjaidat kell egyenként felrobbantanod |

Mindegyiknek saját teste, hangja, zenéje és látható fázisai lesznek, a mostaniak szintjén.

## 4. A meglévő képességek fejlesztése

Egy új szigetenként, ugyanazokon a gombokon. Telefonon marad a négy gomb.

| # | Fejlesztés | Mit ad |
|---|---|---|
| 6 | **Láncoló időnyíl** | Két további ellenfélre átugrik |
| 7 | **Kettős villanás** | Kétszer egymás után |
| 8 | **Nehéz lecsapás** | Lökéshullám a földön |
| 9 | **Mélyfagy** | A széttört ellenfél a mellette állót is megfagyasztja |
| 10 | **Nagy örvény** | Messzebbről húz, nagyobbat robban |
| 11 | **Visszhangzó robbanás** | A klón robbanása kétszer szól |

A legtöbb klón továbbra is három. A hurok szabályai nem változnak.

## 5. Új játékmódok

- **Boss-sorozat:** az összes legyőzött őrző és főellenség egymás után, kevés gyógyulással, időméréssel. Halálnál vége, a legjobb eredmény megmarad.
- **Végtelen aréna:** egyre nehezebb hullámok. Minden harmadik után három erősítésből választasz egyet. Hat helyszín váltakozik.
- **Feladványterem:** 18 rövid logikai pálya harc nélkül, három nehézségben, megadott számú hurokkal. Csillag jár, ha kevesebbel oldod meg. Mindegyik megoldását automata játékos bizonyítja, ezért lehetetlen pálya nem kerülhet be.

A módok a történetben elért pontig nyílnak meg, hogy ne lőjék le előre a bossokat.

## 6. Építési sorrend

1. **Alapok:** a hat szigetre rögzített kód átírása tizenkettőre, a régi mentések átvitele, Story és Developer mód, pontos folytatás. Ez jön először, mert a Developer móddal a többi is gyorsabban ellenőrizhető.
2. **6–8. sziget** őrzőkkel, főellenségekkel, fejlesztésekkel.
3. **9–11. sziget** ugyanígy.
4. **Történet:** kőtáblák, hat emlékjelenet, a 12. sziget átírt bevezetője, zene és hangok, magyar és angol szöveg.
5. **Játékmódok.**
6. **Mérés (turbo):** hossz, akadozás, memória.
7. **Kinézet (stílus skill):** a menük és az új szigetek egységes, nem sablonos képe.
8. **Ellenőrzés (bíráló skill):** független bíráló, a talált hibák javítása, újramérés.

Az éles oldalra csak a 8. lépés után kerül ki. Addig a mostani játék változatlanul játszható.

## 7. Akkor van kész, ha

- az 1. pont minden célszáma teljesül, megszámolva;
- automata játékos az elejétől a végéig végigviszi a 12 szigetet mindhárom fegyverrel;
- minden új sziget mindhárom útja bejárható, és sehol nem lehet beragadni;
- kilépés és folytatás minden sziget legalább öt pontján ugyanoda tesz vissza;
- a Developer mód minden pontra eljut, és a történet mentése közben bájtra azonos marad;
- a régi mentések hibátlanul betöltődnek;
- telefonos méretben az új szigetek sem kérnek több videomemóriát a mostani legnehezebbnél (20,2 MB), és nem rajzolnak lassabban;
- mind a 18 feladvány megoldható;
- mindkét nyelven minden szöveg elfér, hibaüzenet nincs.

## 8. Amit előre tudni érdemes

- **A játékidőt nem tudom megmérni**, csak a tartalmat. A kb. 80 perces mostani hossz is becslés. Az igazi számot „Az utad” oldal adja meg, ha valaki végigjátssza.
- **A letöltés nagyobb lesz** a mostani 1,38 MB-nál. A memória viszont nem nő, mert egyszerre csak a mostani és a következő sziget van betöltve.
- **A titkos befejezéshez 55 szilánk kell majd** 25 helyett. Aki már látta, annak megmarad.
