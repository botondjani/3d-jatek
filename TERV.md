# Az utolsó hurok – építési terv

3D-s, böngészős, egyjátékos akció-platformjáték. Hat összefüggő lebegő sziget, kb. 80 perc (becslés: az út hossza nagyjából kétszeres).
Látvány: pontosan a hét elkészült látványterv szerint.

## 1. A játék magja: a hurok

| Lépés | Mi történik |
|---|---|
| △ először | Horgonyt teszel le, és indul a felvétel (legfeljebb 20 mp). A képernyő tetején óra számol vissza, az utolsó 5 mp-ben pirosan. A játék megjegyzi a világ állapotát. |
| △ újra | **Minden visszatekeredik** a horgony pillanatára, ellenfelek és szerkezetek is, de a sebzésed megmarad. Te is ott állsz, melletted egy klón, aki ismétli, amit az előbb tettél. |
| Utána | A klón újra és újra végigjátssza a felvételt, amíg fel nem robbantod. Mindig a legrégebbi robban, és az a legfényesebb; minél újabb, annál halványabb. Főellenség és őrző legyőzése után a klónok maguktól eltűnnek. |

Szabályok, amelyek ebből következnek:

- **Az életerőd nem tekeredik vissza.** Különben minden hurok ingyen gyógyítana.
- **A megtalált szilánk és az elért ellenőrzőpont megmarad.**
- **Főellenségnél a szakaszváltás elszakítja a horgonyt**, így egy megnyert szakaszt nem veszíthetsz el.
- **A klón a mozgó platformhoz képest ismétel**, tehát fogaskeréken sem csúszik le.
- **A klónok összhangban maradnak.** A leghosszabb hurok vezet: amikor újrakezdi, a többi is visszaáll oda, ahol az első körében volt. Így amit egyszer összehangoltál, minden körben ugyanúgy jön ki. (Ára: egy rövidebb klón köre ilyenkor félbeszakadhat.) Visszatekeréskor a klónok is visszafelé futnak.
- **Ha megvan a legtöbb klónod, és újat veszel fel,** a legrégebbi pislákol: ő tűnik el, amikor az új megérkezik.
- **A kirobbantott fal** visszatekerés után is nyitva marad, mint a legyőzött ellenfél. Halál után újra áll.
- **A klón nem irányítható.** Pontosan azt csinálja, amit te csináltál.
- **Az ellenfelek élete sem töltődik vissza** visszatekeréskor, a főellenségeké sem. Aki elesett, az elesett. Csak a te halálod után állnak fel újra.
- **A klón elpusztítható.** A következő körében visszatér, de amit egy Időfaló megeszik, az végleg elveszett.
- Klónok száma: 1. sziget: 1, 2–3. sziget: 2, 4–6. sziget: 3.

## 2. Irányítás

| | PS-kontroller | Billentyűzet és egér |
|---|---|---|
| Mozgás / körbenézés | bal kar / jobb kar | WASD / egér |
| Ugrás, nyomva tartva siklás | ✕ | Szóköz |
| Ütés | ○ vagy R2 | bal egérgomb |
| Villanás | □ | Shift |
| Horgony, visszaugrás | △ | E |
| A legrégebbi klón felrobbantása | R1 | Q vagy F |
| Időtágulás | L1 | R |
| Varázslat: koppintva időnyíl, nyomva tartva nagy varázslat | L2 | jobb egérgomb |
| Térkép | Share vagy az érintőpad | M |
| Szünet, jelenet átugrása | Options, ✕ nyomva tartva | Esc, Szóköz nyomva tartva |

Rezgés találatkor, földet éréskor és huroknál. A gombjelek mindig ahhoz igazodnak, amit épp használsz: billentyűzet, PlayStation (✕ ○ □ △) vagy Xbox (A B X Y, LB/RB, LT/RT). Ha egy segédprogram (DS4Windows, Steam) Xboxnak mutatja a PlayStation-kontrollert, az Irányítás → Kontroller → Gombjelek alatt átállítható.
A kamera arra néz, amerre tényleg mész: az úton oda- és visszafelé is, elágazásnál a választott ágra, úttalan részen a mozgásod irányába. Harcban csak annyit fordul, hogy az ellenfél a képen maradjon. Ha elforgatod, egy ideig úgy marad. Ha egyenesen a kép felé futsz, nem fordul, mert elgörbítené az utadat. **R3 / C / középső egérgomb / két koppintás** azonnal mögéd állítja (főellenségnél felé). A Beállítások → Kamera menüben az automatikus kamera **kikapcsolható**: ilyenkor csak te forgatod, és a harci közelképek is elmaradnak. Ellenőrzés: `node tools/turn.cjs 024`, `node tools/way.cjs`.

**Kontroller:** mindig az számít, amelyikhez hozzáérsz (a böngésző néha néma másodpéldányt is felsorol). A szabványostól eltérő PlayStation- és Xbox-kiosztásokat a játék lefordítja, bármi mást a főmenüben, az Irányítás → Kontroller alatt lehet gombonként betanítani; ott az is látszik, hogy a böngésző lát-e kontrollert. Ellenőrzés: `node tools/pads.cjs`.

### Gyakorlás a történet előtt

Új játéknál a nehézség után választhatsz: gyakorlás vagy rögtön a történet. A gyakorlótéren tizenegy rövid lépés jön (mozgás, kamera, ugrás, vágás, horgony, rögzített ütés, visszatekerés, a klón, Erőcsapás, időnyíl, robbantás), mindegyik megvárja, amíg megcsinálod. A szünet menüből átugorható. Ellenőrzés: `node tools/lesson.cjs`.

### Kamera

Lágyan indul és áll meg, bossharcnál sem kapja el a fejét, és ha közel vagy az ellenfélhez, nyugton marad. Amerre te fordítod, arra is marad egy ideig; állva végig. Ellenőrzés: `node tools/camera.cjs 024`.

### Telefonon

Fektetve, teljes képernyőn. A bal hüvelykujj alatt ott a kar, ahol leteszed; a jobb alatt a gombok (**jobb alul a legnagyobb az ugrás, fölötte kisebben az ütés**, körülöttük villanás, mágia, hurok, robbantás, homokóra), a szabad részen húzva forog a kamera. Csak az a gomb látszik, amit már tudsz; a halvány most nem használható. A tippek ugyanazokat a jeleket mutatják. Az ujj át is gördülhet egyik gombról a másikra (villanás, majd vágás).

- Az első koppintás teljes képernyőre vált és fektetve rögzít (Android). iPhone-on a Safari ezt nem engedi: ott a Megosztás → Főképernyőhöz adás után, az ikonról indítva teljes képernyős.
- Állítva megáll az idő, és szól, hogy fordítsd el. Kilépéskor, háttérbe téve szünetel, a hang is elhallgat.
- Ellenőrzés: `node tools/touch.cjs [mappa]` valódi többujjas érintéssel, öt képernyőméreten.

## 3. A hat sziget

Mindegyiken három út vezet ugyanoda: ügyességi, harcos és klónos. Az 1–5. szigeten 5-5 emlékszilánk van (összesen 25), és mind a hat szigeten egy menekülő homokszem.

| Sziget | Napszak | Miről szól | Emlék a végén | Amit visszakapsz |
|---|---|---|---|---|
| 1. Ébredés | hajnal | Mozgás, ugrás, első klón: kapcsoló, klónról ugrás | **Parancs:** előre jelzett csapásokat vezényel, a klón időzítve megtöri | Villanás |
| 2. Fogaskerekek | dél | Mozgó platformok, súlyok, lökhető tárgyak, Ketyegők | **Büszkeség:** elölről sebezhetetlen, el kell terelni | Falfutás |
| 3. Aréna | késő délután | Rozsdaőrök hullámai, Harangőr, zárkapu, harangdallam | **Harag:** egyre gyorsul, a dühét kell ellene fordítani | Siklás |
| 4. Viharsziget | lila vihar | Felszálló szél, omló hidak, Időfalók, Káprázat, fénysugár és tükrök | **Félelem:** a klónjaidra vadászik, a sötétből támad. A végén sötétségbe burkolózik: két távoli lámpát egyszerre kell megütni, az egyiket a hurkod | Robbanásugrás |
| 5. Tükörtorony | alkony | Minden képesség együtt, Visszhangok, Ikrek, óramutató, a felismerés | **Bűntudat:** minden ütésedet visszaadja, a türelem győzi le. A végén a gyűrűje magától már nem alszik ki, csak a közös csapás töri fel | Időtörés |
| 6. Óraszív | csillagos éj | A végső csata | **Te magad:** a fiatal (gyors), a dühös (erős) és a megtört (hurkoló) éned | – |

### A szigetek második fele

A három út után hosszabb ügyességi pálya, egy időfeladvány, egy nagyobb csata és egy **őrző** jön, csak ezután a főellenség. Két új ellenőrzőpont van: az őrző előtt és után. A történetet itt új kőtáblák és a múlt megfagyott jelenetei viszik tovább, a játék nem áll meg értük.

Minden őrző teste a saját szabályát mutatja: az Ingaőr szeme csak akkor nyílik ki, amikor sebezhető; a Pörgettyű táncosnője ráborul a szoknyájára, ha elfárad; a Pajzskerék a pajzsaival csap; a Viharmadár a karmaival érkezik; a Tükörőrök a hátukon viszik a tükröt, amelyből kiléptek; a Hármas szív bordái összezárulnak, amikor fekszik.

| Sziget | Feladvány | Őrző | Mit kér tőled |
|---|---|---|---|
| 1 | Három óra, a megoldás egy falrajzon | Ingaőr | Csak az útja végén sebezhető |
| 2 | Mérleg: a klónjaid súlya emel fel | Pörgettyű | Villanás a pengéin át, belül védtelen |
| 3 | Egy harang, három kapu | Pajzskerék | A forgó résen át ütni, időtágulással könnyebb |
| 4 | Menekülés: a vihar elnyeli mögötted az utat. A lassút bevárja, a gyorsat hajtja | Viharmadár | Lecsapás után, vagy a szélből fentről |
| 5 | Négy óra, a falrajz magasan van, utána csendes kert: csata helyett három lámpa és három emlék | Tükörőr | Csak az igazinak van árnyéka |
| 6 | Három zár, bármilyen sorrendben | Hármas szív | Mindhárom egyszerre feküdjön |

### Mellékpróbák

Az őrző szigetéről nyílik mindegyik. Kihagyhatók, a térkép zölddel jelzi őket. Az adott sziget összes klónja kell hozzájuk, és a jutalom végig megmarad.

| Sziget | Próba | Jutalom |
|---|---|---|
| 1 | Két lap távol egymástól, a híd csak rövid ideig áll | **Forrás:** kétszer gyorsabban telik a varázserő |
| 2 | Két híd egymás után, mindegyiket tartani kell | **Könnyű lépés:** gyorsabban villanhatsz újra |
| 3 | Három lámpa egyetlen pillanatban | **Egy ütem:** erősebb erőcsapás |
| 4 | Négy gyűrű, mindegyikben egyszerre | **Mennydörgés:** messzebb ér a robbantás |
| 5 | Három híd, hárman maradnak | **Ötödik szék:** eggyel több élet |
| 6 | Ketten állnak, ketten ütnek | **Hosszú emlék:** szívósabb klónok |

Mind a hatért az **Északi fény** köpeny jár. A szünet menü **Jutalmak** oldalán látszik, mi van már meg, és mi mit ad. Ugyanott lehet köpenyt cserélni.

Ellenőrzés: `node tools/extra.cjs trial|alone|storm|garden|gifts|hud|vul|shell`.

**Homokszem:** elszalad előled. Mindegyik fél másodperccel hosszabb időtágulást ad.
**Új pályaelemek:** ingák a pallón, óriáskerék, felvillanó lapok, ágyútűz.

**Szabad fizika:** kapcsolót, hidat, súlyt klón, ellenfél és tárgy is működtet.
**Rejtett mesterfogások:** robbanással nagyobb ugrás, villanás klónon át, ellenfél leterelése a szigetről.

## 4. Harc

- Kard (kiegyensúlyozott), két penge (gyors), inga-kasza (lassú, széles). Az elején választasz, a szigetek közti pihenőhelyen cserélhetsz.
- Gyors, folyékony ütéssorok megállás nélkül: bármelyik ütésből azonnal villanhatsz vagy ugorhatsz.
- **Csapások (`src/swings.js`):** minden fegyvernek négy földi ütéssora van, ezek váltják egymást, és van külön légi sora, villanásból vágása és lecsapása (átlós, felfelé, vízszintes, visszakezes, szúrás, pörgés, fejfölötti, szaltós). A kar a penge útját követi, a fénycsík a penge valódi nyoma. Minden csapás onnan indul, ahol az előző véget ért. A sebzés, az időzítés és a hatótáv nem függ tőlük. A klónok ugyanazt ismétlik.
- Az utazó indulásnál, fékezésnél és fordulásnál beledől, ébren lévő ellenfél közelében harci állást vesz fel. Az ellenfél arra tántorodik, amerre a penge ment.
- **Erőcsapás:** amikor a klónod ütni készül melletted, gyűrű zárul az ellenfélre. Üss, amikor aranyra vált (a klón ütése előtt fél másodperccel már jó): odalendülsz, és közösen, nagyot csaptok. A közelben álló többi ellenfelet is megsebzi, és több klónnal erősebb. Két erőcsapás között legalább 4,5 másodperc telik el, addig gyűrű sem hív újra; cserébe egy-egy csapás nagyobbat üt.
- Közös csapás: ha a klónoddal negyed másodpercen belül találod el ugyanazt az ellenfelet, nagyot sebez, és **gyógyít**.
- **Szívek** mutatják az életed (gépen bal lent, telefonon bal fent). Vesztéskor felvillannak, az utolsó lüktet.
- **Életcsík** a főellenségnek és az őrzőnek, fent középen, névvel. Rovátka jelzi, hol jön új fázis. A Hármas szívnek három külön csíkja van. Szürke csík és pajzs: innen és most a sima ütés alig vagy egyáltalán nem sebzi. Felfénylő csík: most érdemes ütni. Ugyanabból a számításból jön, mint a sebzés. Ellenőrzés: `node tools/extra.cjs hud,vul`.
- **Mentés átvitele:** a főmenüből kimásolható szöveges kód. Másik gépen beillesztve, megerősítés után felülírja az ottani mentést. A gép saját beállításai (hang, kép, kontroller) maradnak. Hibás vagy csonka kódot nem fogad el. Ellenőrzés: `node tools/save.cjs`.
- A köpenyed is jelzi az életerőd: szakad és halványul. Az utolsó életnél lüktet a kép széle, és elhalkul a zene.
- Halálkor visszapörögsz az ellenőrzőpontra, a helyeden megfagyott árnyék marad.
- **Átvágás:** villanás közben ütsz, és keresztülvágsz az ellenfélen. **Lecsapás:** esés közben ütsz, áttöri a pajzsot és feldobja a könnyebb ellenfeleket.
- **Tökéletes kitérés:** ha az utolsó pillanatban villansz át egy ütésen, egy másodpercre lelassul körülötted az idő, varázserőt kapsz, és a következő ütésed nagyobbat sebez.
- **Mozgó főellenségek.** A sorrend továbbra is kötött, hogy a hurok meg tudja tanulni. Parancs ugrál és földrengést ver; Büszkeség táncolva kerülget és tolleső hull tőle; Harag vágtat, ráugrik és pörög; Félelem eltűnik és mögötted bukkan fel; Bűntudat tükörből tükörbe lép és összecsapja a kezét; Te magad láncban vágsz, hátraszaltózol és villansz.
- **Az ütés helye** a földbe karcolt számlap: a mutatója körbefut, és amikor odaér, csattan. Utána kihűlő repedés, kitörő tüskék vagy lezuhanó tárgyak maradnak (harang, toll, salak, agyar, kéz, óramutató).
- **Minden fázis látszik rajtuk:** a harang megreped, a tollkerék sugarat hajt, a kémény lángol, nő még egy fogsor és még egy pár kéz, és magasabbra csap a fény az aréna szélén.
- **Átmenet:** a kép óralapként szűkül és nyílik, arany számlapperemmel. A menüsorok egymás után úsznak be.
- **Megtántorodás:** elég ütés után a főellenség kibillen. Cserébe több az életereje, és sűrűbben támad.
- A Rozsdaőr a 2. szigettől pajzzsal is rohamoz, a 3.-tól néha kétszer üt.
- **Hat külön test:** harangtestű Parancs kalapáccsal, pávafarkú Büszkeség álarcban, szarvas kemence-Harag, pókkarú Félelem, lebegő kezű, síró Bűntudat, és te magad, számlap-glóriával. Súlyuk van: lassan húzzák hátra a fegyvert, dobban a lépésük, üvöltenek szakaszváltáskor.
- **Az első főellenség lecke:** két félkör zárja körbe, az egyiket te nyitod, a másikat a klónod. A játék lépésenként mutatja a közös ütést.
- Ha egy főellenségnél többször elbuksz, minden bukás után kicsit nagyobbat sebzel.
- A tippek addig térnek vissza, amíg a fogás egyszer nem sikerül.
- Vér nincs: az ellenfelek szikrákra és fogaskerekekre hullanak.

### Ellenfelek

| Ellenfél | Mitől más | Mi segít |
|---|---|---|
| Rozsdaőr, Lövész | pajzs, roham; távolról lő | oldalról, lecsapással |
| Ketyegő (2. sziget) | odafut és felrobban, a társait is sebzi | egy ütéssel a többiek közé lökni, klónnal elcsalni |
| Harangőr (3. sziget) | láncon védi a többieket, maga nem támad | először őt; a közös csapás átüti a védelmet |
| Időfaló (4. sziget) | a klónjaidat eszi | felrobbantani előle a klónt |
| Káprázat (4. sziget) | csak egy ütemre ölt testet | kivárni, megfagyasztani, vagy időtágulás |
| Visszhang (5. sziget) | a te mozdulataidat ismétli | becsapni |
| Ikrek (5. sziget) | aki egyedül esik el, 4 mp múlva felkel | egyszerre legyőzni őket |

### Útjelző és térkép

Harcon kívül egy arany jel mutatja a következő állomást és a távolságát. Mindig a következő szigetre mutat az úton, a kép szélén nyíllá válik. A Beállítások → Kamera menüben kikapcsolható.
A **térkép** (M, kontrolleren a Share vagy az érintőpad, telefonon a szünet menü) megmutatja, merre jártál már, merre nem, hol tartasz, és melyik szilánkot vagy homokszemet hagytad ki. A kihagyott dolgok csak akkor látszanak, ha már elmentél mellettük. A bejárt utat a mentés őrzi. Ellenőrzés: `node tools/guide.cjs way`.

### Szilárd testek

Az őrzők és a főellenfelek határa akkora, mint a látható testük: se besétálni, se bevillanni nem lehet beléjük, csak az átvágás megy át rajtuk. A nagy test az aréna széléről sosem lök le. Ellenőrzés: `node tools/guide.cjs solid`. A szigetváltást megoldott feladványokkal a `node tools/guide.cjs cross` ellenőrzi.

### Időtágulás

5 másodpercig minden ötödére lassul, de nem áll meg: ellenfelek, lövedékek, platformok és a saját klónjaid is. **Csak te maradsz gyors.** A 3. szigeten kapod meg.
Ilyenkor átlépsz egy másik dimenzióba: tőled indulva a világ ezüstös fekete-fehérré válik, az ég elsötétül, és csak az marad színes, ami világít vagy veszélyes, meg te magad. A végén a szürkeség visszahúzódik beléd.
**Ha közben hurkot veszel fel,** a rendes idővonalon a múltbeli éned villámgyorsan cikázik és csapkod, fénycsíkkal és utóképekkel, mert neked több időd volt, mint a világnak. Utána kivárja a megnyert időt, így a hurok hossza nem változik. A visszatekerés véget vet az időtágulásnak.
Külön, kerek mérője van balra lent. Ütésből, közös csapásból, tökéletes kitérésből és nagyon lassan magától telik; a homokóra teljesen feltölti. Nem tekeredik vissza. Mivel a klónok is lassúak, ilyenkor a legkönnyebb velük egyszerre ütni.

### Nehézség

Új játéknál választod, a Beállításokban bármikor átállítható.

| | Életerő | Sebzésed | Ellenfelek tempója | Közös csapás ideje |
|---|---|---|---|---|
| Könnyű | 8 | ×1,35 | ×0,85 | 0,40 mp |
| Közepes | 5 | ×1 | ×1 | 0,28 mp |
| Nehéz | 4 | ×0,85 | ×1,12 | 0,24 mp |

### Időmágia

Három rekesznyi varázserő, balra lent látszik. Lassan magától is telik, de főleg ütésből, közös csapásból és tökéletes kitérésből. Nem tekeredik vissza.

| Varázslat | Hogyan | Ára | Mikortól |
|---|---|---|---|
| Időnyíl | koppintás | 1 | 1. sziget |
| Időfagy: megfagyaszt mindent körülötted, a nagy ütés összetöri | nyomva tartás a földön | 2 | 3. sziget |
| Időörvény: összehúzza az ellenfeleket, majd kirobban | nyomva tartás a levegőben | 2 | 5. sziget |

### Amit a hurkokkal még lehet

- **A klón a varázslataidat, az átvágást és a lecsapást is megismétli**, ingyen, de gyengébb varázslattal.
- **Robbantás** (az elejétől): mindig a legrégebbi klón robban (úgyis ő esne ki következőnek). A hosszabb hurok nagyobbat szól. Az 5. szigettől, ha a levegőben robban melletted, feldob.
- **Együtt a múltaddal:** amit ugyanabban a pillanatban teszel, mint a klónjaid, az összeadódik. A klón ütés előtt felizzik, és egy gyűrű szűkül rá.
  - ketten egyszerre: **időcsavar** (2. szigettől), lelassul a világ;
  - hárman egyszerre: **időhurok** (4. szigettől), az ellenfél beleragad, és háromszor újra elszenvedi az ütést;
  - négyen egyszerre: **időtörés** (6. szigettől), hatszor szenvedi el, és körülötte mindenki megfagy;
  - ugyanaz a varázslat egyszerre: erősebb.

### Feladványok, amelyekhez nem elég több klón

- **Zárkapu** (3. sziget): a harang csak egy pillanatra nyitja, és messze van. Időtágulással vagy klónnal megoldható.
- **Harangdallam** (3. sziget): meghallgatod, aztán sorrendben visszajátszod.
- **Fénysugár** (4. sziget): a tükröket ütéssel forgatod, amíg a fény a kristályhoz ér.
- **Óramutató** (5. sziget): akkor kongatod meg, amikor a mutató a kék fényhez ér. Háromszor egymás után.
- **Zárt ajtó, hiányzó híd:** ha a közelébe érsz, a felirat megmondja, mi nyitja és mennyi hiányzik még, és vékony fényfonal vezet a legközelebbi forráshoz (`src/locks.js`). Minden zárnak kell forrása legyen: `node tools/locks.cjs`.
- **Kőtábla és kőfal:** a kőtábla a történetet meséli, elég mellé állni, és az olvasatlan felett jel lebeg. A kőfal az órák helyes állását mutatja, a pöttyök mondják meg, melyik melyik.

## 5. Történet és átvezető jelenetek

A jelenetekben kép, zene és egy-két rövid felirat van, fekete mozisávokkal, átugorhatóan. Játék közben a kőtáblák és szilánkok mondatai jelennek meg a kép alján, forrásmegjelöléssel.

**A történet időrendben, szigetenként egy lépés:** 1. órásmester voltál, és elvitték a találmányodat a háborúba; 2. megépítetted a nagy órát; 3. elkéstél a városod csatájából, ezért visszatekerted a napot, újra és újra; 4. a visszatekerésekből lettek az időfalók, és emberek tűntek el; 5. megnyerted a háborút, hazamentél, de nem bírtad el, amit tettél: megállítottad az időt, és elfelejtettél mindent; 6. a táblákat te írtad magadnak, most legyőzöd azt, aki nem engedi tovább az időt. A cél az első táblán is ott van: menj el a nagy óráig, és indítsd el újra.

1. **Intró:** zuhanás a megállt időben, eltörik az óriásóra, ébredés a szirmok között.
2. **Öt emlékjelenet** a legyőzött emlékek után: a parancs, a győzelem, a tombolás, a rettegés, és ami utána maradt.
3. **Tükörtorony:** a tükörképed kilép és megmutatja a háborút, majd te magad vésed fel az első szigeten olvasott üzenetet.
4. **Három befejezés:** kilépsz, maradsz, vagy összetöröd az Óraszívet. Mindegyiknek két változata van aszerint, hogy sok vagy kevés hurkot használtál.
5. **Titkos befejezés** mind a 25 szilánkkal (lásd a 9. pontot).

## 6. Újrajátszás

- **Szigetválasztó:** bármelyik elért szigetre visszamehetsz, a megtanult képességeiddel. Látszik, hol hány szilánk van meg.
- **Gyakorlóhely:** bábuk, falfutás, magas perem, gyorsan töltődő varázserő. A főmenüből nyílik. Itt mindenkinek minden képessége és mind a három klónja megvan (az ajándékokból csak az, amit megszerzett). Sorban végigvezet a fogásokon.
  - **Ellenfelek hívása** (M, Share, érintőpad vagy szünet menü): fajtánként 0–3, összesen legfeljebb nyolc. Úgy harcolnak, mint az utolsó szigeten; harc közben nincs ingyen gyógyulás. Halál után ugyanazok újra ott állnak, győzelem után nem.
  - **Főellenség és őrző:** mind a tizenkettő külön is gyakorolható a saját arénájában, a kör szélétől indulva. Győzelem után: még egyszer, másik, gyakorlótér vagy főmenü.
  - **A mentésedhez nem nyúl:** a gyakorlás egy másolaton fut, csak a beállítások és a választott fegyver marad meg. Ellenőrzés: `node tools/dojo.cjs`.
- **Gyakorlósarok:** a 2. szigettől minden sziget elején áll egy bábu. Mellette a frissen kapott képességeket lehet kipróbálni, gyorsan töltődő varázserővel. Új ellenfélfajta első felbukkanásakor pár másodpercre lelassul az idő.
- **Kopott szürke** alapköpeny, dísz nélkül.
- **Elefántcsont:** egy emlék legyőzése sebzés nélkül.
- **Smaragd-kék:** mind a 25 szilánk.
- **Aranyhomok:** mind a 6 homokszem.
- **Északi fény:** mind a 6 mellékpróba.
- **Indigó:** három klónnal egyszerre eltalálni ugyanazt az ellenfelet.
- **Új játék plusz:** erősebb ellenfelek, minden képesség az elejétől, és átírt feliratok, mert már tudod az igazságot.

## 7. Hang

Minden hang a játékban születik, letöltött fájl nélkül. Zenedobozos, lebegő dallam ketyegéssel, harcban sűrűbb rétegekkel.

- **Zene:** minden szigetnek két saját dallama, kísérő hangszere, basszusa és dobja van, és a hős dallama mindegyikben visszatér. Egy kör 2–4 perc, nem 78 másodperc. Az őrzők sántító (3+3+2) ütemre, közös témára harcolnak. A főellenség a sziget dallamát lassítva énekli.
- **Irány és távolság:** ami a világban szól, onnan szól, ahol van: oldalra kerül, távolodva halkul és tompul, a hátad mögött fátyolosabb. A figyelmeztetések és a kapuk messziről is hallatszanak. A saját mozdulataid és a visszajelzések mindig középen szólnak.
- **Saját hang:** a hat főellenségnek, a hat őrzőnek és a gépeknek külön ébredése és figyelmeztetése van. Hallani az ingák suhanását, a kerekek kattogását, és a felvillanó kő három kattanással jelzi, hogy eltűnik.
- **Megjelenés:** a főellenségek és őrzők ébredése belégzés, mély ütés, rézfúvós akkord és gong, a saját hangjukkal a végén; a kép az ütésre rázkódik. Mérés: `node tools/entry.cjs`.
- **Környezet:** madarak, racsnik, távoli ágyúk, széllökések, tücskök, csillagok. Füvön, homokon, kövön és fémen más a lépés.
- **Átmenetek:** minden dal külön csatornán szól, váltáskor a régi elúszik, az új tisztán indul. Betöltés és jelenetváltás előtt előbb bezárul a kép és elhalkul a zene. Háttérbe tett lapnál a hang elhalkul, nem elvágódik.
- Mérés: `node tools/sound.cjs` (néma hang, hangerő, irány, vágás, terhelés). `change`: zeneváltások kattanás és kihagyás nélkül.

## 8. Technika és ellenőrzés

- Three.js, egyetlen weboldal. Telepíthető is (telefon, laptop), és az első megnyitás után **internet nélkül** is elindul. Hálózattal mindig a legfrissebb változat jön be. Az előzetest nem tárolja el. Mérés: `node tools/pwa.cjs`.
- Automatikus mentés minden ellenőrzőpontnál. Magyar és angol szöveg.
- **Kamera a Beállításokban:** érzékenység (1–10), fordított oldalirány, fordított fel-le, képernyőrázkódás (teljes, fele, ki). Egérre, kontrollerre és érintésre is érvényes.
- **Az utad:** szigetenként az idő, és hogy hányszor estél el úton, az őrzőnél és az emléknél. A befejezésnél, a szünetben és a Szigetek oldalon nyílik meg, szövegként kimásolható. Sehova nem küldi el magától. Mérés: `node tools/way.cjs`.
- A látványtervek kb. 1 millió háromszögből állnak. **Átlagos laptophoz ezt nagyjából a felére csökkentem**, és a játék magától állítja a felbontást, hogy folyamatos maradjon.

- Csak az a felhő és szikra rajzolódik, ami látszik, elölről hátrafelé; a matt felületek fénye rövidebb képlettel készül, ugyanazzal a képpel.
- **Sima mozgás:** egyetlen ízület, penge, klón, ellenfél vagy kamera se ugorjon egy kockán. Félbeszakított mozdulat onnan folytatódik, ahol tartott. Mérés: `node tools/smooth.cjs 014`.
- **Képminőség:** Automatikus / Magas / Közepes / Alacsony. Az automatikus egy fokkal jobbról indul, mint ahol legutóbb megállapodott. A drága tétel a felbontás és az élsimítás, nem a távoli szigetek.
- **Teljesítménymérő:** F3, vagy Beállítások → Kép és teljesítmény. Képfrissítés, felbontás, a leglassabb pillanatok helye. Egy gombbal másolható; a játék semmit nem küld el.
- **Hibatűrés:** egyszeri hiba egy képbe kerül. Tartós hibánál a legutóbbi ellenőrzőponttól lehet folytatni, ha az sem segít, újratöltést kínál. Ha a videokártya elmegy, a játék megáll és magától visszatér. A mentésből két példány van, és betöltés előtt minden értéket ellenőriz.
- **Memória:** ugyanazt a szigetet újra bejárva nem nő semmi. Mindez egyben: `node tools/faults.cjs error|gpu|save|leak|meter`.
- **Ami tömörnek látszik, azon meg lehet állni:** `node tools/solid.cjs all`. A harc körüli szabályok (klónok eltűnése, gyakorlósarok, befejezések): `node tools/after.cjs`.
- Ha lassul a gép, lépésenként egyszerűsít: felbontás, felhők és árnyék, fű, végül egyenletes 30 kép. 120 Hz-es kijelzőn is csak 60 képet rajzol, hogy ne melegedjen. Minden látványprogram betöltéskor fordul le, harc közben egy sem (`node tools/shaders.cjs 4`).

**Építési sorrend**
1. Mozgás, kamera, kontroller, fizika
2. Hurok és klónok
3. Harc, három fegyver, három ellenféltípus
4. Hat sziget, hat főellenség
5. Átvezető jelenetek, befejezések, zene, menü, mentés
6. **1. csiszolókör:** játékérzet, animációk, nehézség
7. **2. csiszolókör:** látvány minden szigeten, a látványtervekkel összevetve

**Akkor van kész, ha**
- egy automata játékos az elejétől a végéig végig tudja vinni, mindhárom fegyverrel és mindhárom befejezéssel;
- mindhárom út mind a hat szigeten bejárható, és sehol nem lehet beragadni;
- minden varázslat, új ütés és hurokszabály külön ellenőrizve működik (`tools/moves.cjs`, `tools/loops.cjs`, `tools/kinds.cjs`), és a véletlenszerű gombnyomkodás sem töri el (`tools/fuzz.cjs`);
- mind a négy klóntrükk és minden képesség külön ellenőrizve működik;
- szimulált PS-kontrollerrel is minden elérhető;
- mindkét nyelven minden szöveg elfér, és nincs hibaüzenet;
- minden szigetről friss kép készül, és azok hozzák a látványtervek szintjét.

**Amit innen nem tudok ellenőrizni,** ezért reggel rád vár: valódi PS-kontroller és a rezgés, a sebesség a te laptopodon, és hogy *jó érzés-e* játszani vele. A 40 perc és a nehézség is becslés, amíg ember nem játszotta végig.

## 9. Két döntés, amire rákérdezek

1. **Titkos befejezés.** Azt kérted, hogy a hurok sose érjen véget, korábban viszont titkos befejezést is választottál. Csak a titkosban ér mégis véget. (Az öreg arc a csuklya alatt kikerült a játékból: a vándor végig csuklyás marad.)
2. **Az életerő nem tekeredik vissza** a hurokkal (1. pont). Ha visszatekeredne, sebezhetetlenné tehetnéd magad.

Ha nem írsz mást, mindkettőt a javaslat szerint építem meg.
