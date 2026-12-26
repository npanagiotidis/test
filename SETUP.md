# AD&D 2e Native 1.19.0 | Foundry VTT 14

[Installation and recovery](#installation-and-recovery) · [Οδηγός στα ελληνικά](#greek)

## Installation and recovery

### Moving from 1.0.7

The system ID remains **adnd2e-native**. Version 1.0.8 displays existing memorized spells in numbered slots. Reload all clients. After Long Rest choose spells under Magic and drag their icons to the hotbar. Finish preparation to enable casting. Update in place after making a backup. Leave existing packs in place.

After the update, compare an existing character's level, XP, equipment and prepared spells with the backup. On a test character, open Magic as GM and choose Long Rest · This character. Confirm that only this character is listed. Cancel to leave preparation unchanged.

### First install

1. Open Foundry Setup, then Game Systems and Install System. Paste the following manifest URL and install the system.

   https://github.com/npanagiotidis/test/releases/latest/download/system.json

2. Create a test world using AD&D 2nd Edition Native. Enter as active GM and let the initial imports finish. Each world has its own packs.
3. Press Shift+P and open Compendium Health. Compare the matched entries with the table below. Restart the world and check again. If setup is still pending, let it finish before attempting recovery.

| World pack | System entries | Default player access |
| --- | ---: | --- |
| Monsters | 1,390 | GM only |
| Spells | 713 | Observer |
| Equipment | 137 | Observer |
| Magic Items | 466 | GM only |
| Encyclopedia Magica | 6,436 | GM only |

The Monsters pack groups 842 General AD&D, 254 Forgotten Realms and 294 Ravenloft profiles by setting and initial letter. A category icon indicates that the profile has no individual portrait. Check the original entry and GM review notes before play.

### Upgrade a world

1. Close the world. Make a full backup and retain the previous system version. Rehearse on an isolated copy with the same world ID. Confirm that the backup opens before updating.
2. On the test copy, open Shift+P > Release Checks as active GM and save a baseline if available. Use localhost or HTTPS. Keep the same browser profile, GM account, host, port and world ID. This local comparison cannot restore data.
3. Return to Setup and update the system in Game Systems. For installations pointing to a retired local manifest, use the public manifest above. Check the installed version, reopen the copy as GM and reload the client with Ctrl+F5.
4. Before play, compare with the baseline and review differences. Download the report in the same window. Check Compendium Health separately. Record the results of both multiplayer sessions and keep the reports private.

### Update monster artwork

In an existing world, use Shift+P > Compendium Health > Review missing monster icons > Review. Confirm the counts before applying. Only the exact generic silhouette on eligible entries in the Monsters pack is replaced. Portrait and prototype token paths are checked independently. The 252 profiles use 186 thematic icons supplied by Foundry 14. These are shared symbols.

Custom image paths, duplicate catalog IDs, imported world actors and tokens on scenes are skipped. A locked pack must be unlocked manually by the GM. Restore its previous lock setting afterwards. If interrupted, scan again to pick up remaining entries. Scan legacy world icons is a separate action.

### Recover missing entries or roll back

- To restore missing system entries, choose the affected pack in Compendium Health. Read the count and confirm. Existing entries stay in place. Restored documents receive new IDs and regenerated magic items can differ. This cannot repair old links or restore edits to deleted documents.
- If the system reports an unrelated pack or a name conflict, review it first. Avoid deleting or renaming an entire pack just to clear a warning.
- For unexpected losses, close the world and preserve a separate copy of the current data. Restore the matching world backup and previous system version on an isolated installation. Open as GM, check actors, XP, inventory, effects and links, then return the verified copy to service.

### Final release rehearsal

Use Shift+P > Release Checks > check installation > Save and run as active GM. Save a report before closing. Record failures separately for the fresh and upgraded worlds. Verify GM and player visibility, concurrent End Turn requests, a defeated target during a queued attack, reconnect and a scene change. Run both multiplayer sessions before marking the live checks complete.

### Default shortcuts

| Key | Action | Access |
| --- | --- | --- |
| P | Party | GM |
| Shift+P | GM Screen, Compendium Health and Release Checks | GM |
| Shift+B | Battle Tracker | Players and GM |
| Shift+C | Manage selected token conditions | GM |

<a id="greek"></a>

## Γρήγορος οδηγός στα ελληνικά

**Νέα εγκατάσταση.** Στο Foundry 14 άνοιξε Game Systems → Install System και βάλε το URL του manifest που θα βρεις στην αρχή αυτού του οδηγού. Δημιούργησε δοκιμαστικό world και μπες ως GM. Περίμενε να ολοκληρωθεί η εισαγωγή των τεσσάρων packs. Με Shift+P → Compendium Health έλεγξε τις εγγραφές στον παραπάνω πίνακα.

**Αναβάθμιση.** Κράτησε πλήρες backup του world και την προηγούμενη έκδοση του συστήματος. Δοκίμασε την αναβάθμιση σε απομονωμένο αντίγραφο. Αν υπάρχει το Release Checks, αποθήκευσε baseline πριν από την αναβάθμιση. Για τη σύγκριση χρησιμοποίησε το ίδιο προφίλ browser, GM, world ID, διεύθυνση και θύρα. Το baseline δεν επαναφέρει δεδομένα.

**Εικόνες τεράτων.** Μετά το Update System και Ctrl+F5, άνοιξε ως ενεργός GM το Shift+P → Compendium Health → Review missing monster icons → Review. Έλεγξε πόσα πορτρέτα και prototype tokens θα αλλάξουν πριν επιβεβαιώσεις. Η ενημέρωση αφορά μόνο το pack Monsters. Οι δικές σου εικόνες, οι ήδη εισαγμένοι actors και τα tokens στις σκηνές διατηρούνται. Αν το pack ήταν κλειδωμένο, κλείδωσέ το ξανά μετά την ενημέρωση.

**Ανάκτηση.** Αν λείπουν εγγραφές, διάλεξε το αντίστοιχο pack και έλεγξε το πλήθος πριν την επαναφορά. Τα νέα έγγραφα παίρνουν νέα IDs. Αν χρειάζεσαι παλιούς συνδέσμους ή αλλαγές σε διαγραμμένα έγγραφα, κλείσε το world, φύλαξε αντίγραφο της τρέχουσας κατάστασης και επανάφερε το backup μαζί με την αντίστοιχη έκδοση του συστήματος σε ξεχωριστή εγκατάσταση. Έλεγξε πρώτα χαρακτήρες, XP, αντικείμενα και effects.

**Έλεγχος εγκατάστασης.** Ως ενεργός GM πάτησε Shift+P → Release Checks → check installation → Save and run. Κατέβασε την αναφορά πριν κλείσεις το παράθυρο. Έλεγξε χωριστά τις δύο συνεδρίες με παίκτες.

**Πλήκτρα.** Με P ανοίγει το Party, με Shift+P το GM Screen, με Shift+B το Battle Tracker και με Shift+C η διαχείριση καταστάσεων του επιλεγμένου token. Οι παίκτες έχουν πρόσβαση στο Shift+B.

**Ταξίδι της ομάδας.** Άνοιξε έναν χάρτη ταξιδιού και πάτησε Party travel (εικονίδιο δρόμου) στα εργαλεία των tokens. Ο χάρτης καλύπτεται. Σύρε το token Party στην αρχή της διαδρομής, πάτησε ξανά Party travel και μετά Start here. Οι παίκτες βλέπουν μόνο όσα πέρασε το token.

**Μπάρα ικανοτήτων.** Επίλεξε το token του χαρακτήρα σου και εμφανίζεται μια μπάρα με εικονίδια. Πάνω είναι οι ικανότητες της κλάσης και κάτω τα χαρακτηριστικά. Πέρασε τον κέρσορα από ένα εικονίδιο για να δεις το όνομα και την πιθανότητα, και κάνε κλικ για τη ζαριά.
