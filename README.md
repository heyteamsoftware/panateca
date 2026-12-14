# Panateca · CIFP Tony Gallardo

Web de **Panateca**, la cafetería-panadería educativa del CIFP Tony Gallardo, diseñada, construida y atendida por su alumnado.

Publicada en <https://cifptonygallardo.sargo-kanyu.ts.net/Panateca/>.

## Contenido

- `web/`: la web tal cual se sirve, en HTML, CSS y JS sin compilar.
  - `assets/lib/`: three.js 0.170 y OrbitControls, servidos en local.
  - `assets/js/plano3d.js`: el plano 3D interactivo de la cafetería, una reconstrucción aproximada a partir de la planta y los renders del proyecto.
  - `api/`: el contador público (`count.php`), la estadística anónima con consentimiento (`hit.php`) y el panel (`stats.php?k=…`).
  - `api/data/`: los datos que genera el servidor. No van al repo.

Los textos, la paleta y las tipografías siguen el manual de marca del proyecto. Las tipografías son Montserrat y Cormorant Garamond, servidas en local.

## Publicar en TGSERVER

```sh
tar -czf panateca.tgz -C web --exclude='./api/data/*' .
scp panateca.tgz saturno@cifptonygallardo:/home/saturno/
ssh saturno@cifptonygallardo
# en el servidor (copia de seguridad previa en /home/saturno/migracion/):
sudo tar -xzf panateca.tgz -C /var/www/html/Panateca
sudo chown -R www-data:www-data /var/www/html/Panateca
sudo find /var/www/html/Panateca -type d -exec chmod 2775 {} +
sudo find /var/www/html/Panateca -type f -exec chmod 664 {} +
sudo chmod 2770 /var/www/html/Panateca/api/data
```

La clave del panel de estadísticas está solo en el servidor, en `api/data/token.txt`.
