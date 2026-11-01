# FOKUS Lernzentrum Website

Statische Website mit Kontaktformular (`kontakt.php`), gehostet bei STRATO.

- Die deutschen Seiten im Hauptordner sind die Quelle. Nach jeder Textänderung `python3 _i18n/build.py` ausführen: Das erzeugt `tr/`, `en/` und `sitemap.xml`.
- Veröffentlichen: alle Dateien per SFTP nach `/` im Webspace hochladen, außer `_i18n/`, `README.md` und `.git/`.
