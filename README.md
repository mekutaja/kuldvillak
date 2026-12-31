# Kuldvillak sõpradega

Telekas on mänguväli, telefonid on kiirusnupud.

## Mängimine
1. Ava mängu leht teleka või telekaga ühendatud arvuti brauseris.
2. Skaneerige telefonidega QR-kood ja kirjutage nimi.
3. Üks inimene võib valida „Olen mängujuht“: tema näeb vastuseid ja juhib mängu telefonist. Mängujuhita kirjutab kiirem vajutaja vastuse telefoni ja mäng kontrollib seda ise.

Kiiruse määrab iga telefoni enda mõõdetud reaktsiooniaeg, seega aeglasem internet ei sega. Liiga varane vajutus lukustab nupu üheks sekundiks.

## Küsimuste muutmine
- Kõigile ja jäädavalt: muuda siin GitHubis faili `kysimused.txt` (vormi selgitus on faili alguses).
- Ainult enda seadmes: ava mängu lehel „Muuda küsimusi“.

## Avalikuks tegemine
Settings → Pages → Deploy from a branch → `main`, `/ (root)` → Save.

## Tehniline
Serverit pole vaja. Telefonid ja telekas suhtlevad avalike tasuta MQTT-vahendajate kaudu (HiveMQ, EMQX, Mosquitto, Eclipse). Need on avalikud, seega kasutage hüüdnimesid.
