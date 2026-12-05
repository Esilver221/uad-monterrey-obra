# UAD Monterrey N7–N9 · Avance de obra — Configurar el script de Google Drive

Página de campo para registrar el avance de **canalización** (metros medidos en campo,
accesorios y fotos), **equipamiento** (equipo colocado, metros de cable UTP y tendidos de
detección desde el SITE) y la **bitácora de obra** con firmas, en los niveles 7, 8 y 9.

```
PAGINA WEB/
├── index.html          la página (se genera con motor/html.js; no se edita a mano)
├── config.js           aquí va la URL del script (vacía = modo prueba)
├── LEEME.md            este archivo
├── MANUAL DE USO.md    cómo se usa en obra y en Administración
└── apps-script/
    └── Code.gs         el script de Google (clave uadmty7289)
```

Lo que se registre queda así en tu Google Drive (todo se crea solo):

```
Fotos UAD Monterrey N7-N9/
├── Registro de obra UAD Monterrey N7-N9     ← hoja de Google Sheets
│     · Canalización        una fila por avance (metros reportados, plano, accesorios)
│     · Equipamiento        una fila por equipo colocado o metros de cable
│     · Tendidos detección  una fila por tendido de hilos desde el SITE
│     · Bitácoras           folio, incidencias, quién reporta, firma del cliente
│     · Fotos               cada foto subida, con su enlace
│     · Datos (no editar)   pestaña oculta que la página usa para leer todo
├── Nivel 7/  Nivel 8/  Nivel 9/
│     ├── Canalización · Detección de humo/   N9-D09-sec-1733412345678-1.jpg
│     ├── Equipamiento · CCTV/  …
│     └── Equipamiento · Tendidos de detección/
└── Bitácoras/
      └── BIT-0001/   fotos y firmas de la bitácora
```

Es un proyecto **nuevo e independiente**: no toques los scripts de Narval, MTY-Sen ni N2;
siguen funcionando igual.

---

## Parte 1 — Crear el proyecto y pegar el código

1. Entra a <https://script.google.com> con la cuenta de Google donde quieres guardar las fotos.
2. Da clic en **Nuevo proyecto**.
3. Arriba a la izquierda, donde dice **Proyecto sin título**, ponle
   **UAD Monterrey Avance de obra** → **Cambiar nombre**.
4. Haz clic dentro del editor, selecciona todo (**Ctrl+A**) y bórralo (**Supr**).
5. Abre `apps-script/Code.gs` de esta carpeta con el **Bloc de notas**, selecciona todo
   (**Ctrl+A**), copia (**Ctrl+C**) y pégalo en el editor (**Ctrl+V**).
6. Revisa estas líneas (casi al inicio):
   - `const CLAVE = 'uadmty7289';`
   - `const NOMBRE_CARPETA = 'Fotos UAD Monterrey N7-N9';`
7. Guarda con **Ctrl+S**.

## Parte 2 — Dar permisos y crear la carpeta

1. Arriba, junto al botón **Ejecutar**, elige la función **prueba**.
2. Da clic en **Ejecutar**.
3. La primera vez Google pide permisos:
   **Revisar permisos → elige tu cuenta → Configuración avanzada →
   Ir a UAD Monterrey Avance de obra (no seguro) → Permitir**.
   (Dice «no seguro» solo porque el script es tuyo y Google no lo ha revisado.)
4. En el **Registro de ejecución** deben salir dos líneas:
   - `Carpeta lista: Fotos UAD Monterrey N7-N9 → https://drive.google.com/…`
   - `Hoja lista: Registro de obra UAD Monterrey N7-N9 → https://docs.google.com/…`
5. Revisa tu Google Drive: debe existir la carpeta con la hoja adentro y las pestañas
   *Canalización, Equipamiento, Tendidos detección, Bitácoras* y *Fotos*.

## Parte 3 — Publicar el script

1. **Implementar → Nueva implementación**.
2. Junto a **Seleccionar tipo**, engrane ⚙ → **Aplicación web**.
3. Llena así:
   - **Descripción:** `UAD Monterrey v1`
   - **Ejecutar como:** **Yo** (tu correo)
   - **Quién tiene acceso:** **Cualquier usuario**
4. **Implementar**. Si vuelve a pedir permisos, acéptalos igual que en la Parte 2.
5. Copia la **URL de la aplicación web**; termina en **`/exec`**:
   ```
   https://script.google.com/macros/s/AKfycb……………/exec
   ```

## Parte 4 — Probar el script (no avances sin esto)

Pega en el navegador la URL agregándole `?clave=uadmty7289`:

```
https://script.google.com/macros/s/AKfycb……………/exec?clave=uadmty7289
```

Debe salir:

```
{"ok":true,"registros":[],"fotos":{},"contadores":{"folio":0,"inc":0},"script":"UAD Monterrey Avance de obra"}
```

| Respuesta | Qué significa |
|---|---|
| `{"ok":true,…,"script":"UAD Monterrey Avance de obra"}` | Todo bien, sigue a la Parte 5. |
| `{"ok":false,"error":"clave",…}` | La clave del script no es `uadmty7289`: revisa la Parte 1 paso 6 y publica una versión nueva. |
| Página de Google pidiendo iniciar sesión | En la Parte 3 no quedó **Quién tiene acceso: Cualquier usuario**. |
| «No se encontró la función doGet» | El código no se guardó: repite la Parte 1 desde el paso 4. |

## Parte 5 — Conectar la página

Mándame (a Claude) la **URL que termina en `/exec`**. Yo la pego en `config.js` y la subo a
GitHub.

Si lo haces tú: abre `config.js` con el Bloc de notas, pega la URL entre las comillas de
`API_URL: ''`, guarda y súbelo al repositorio **Esilver221/uad-monterrey-obra**
(en GitHub: abre `config.js` → lápiz ✎ → pega → **Commit changes**).

Página publicada: <https://esilver221.github.io/uad-monterrey-obra/>

## Parte 6 — Prueba antes de mandarla a campo

1. Abre la página en una **pestaña privada** del celular. Ya no debe aparecer el aviso
   amarillo de «Modo prueba» y arriba debe decir **En Drive ✓**.
2. Registra un avance de una sección con sus 2 fotos → **Guardar**. Revisa que aparezca en
   la pestaña **Canalización** de la hoja y las fotos en `Nivel X / Canalización · …`.
3. Ábrela en otro teléfono: el avance debe verse ahí también (la barra de esa sección).
4. En **Administración** crea una bitácora de prueba: debe salir **BIT-0001**.
5. Para quitar los datos de prueba antes de arrancar:
   - borra las fotos de prueba en Drive y las filas en las pestañas (incluida la oculta
     **Datos (no editar)**: clic derecho en las pestañas → *Mostrar hoja*);
   - en el editor del script: **Configuración del proyecto ⚙ → Propiedades del script** y
     borra `FOLIO_N` e `INC_N` para que la primera bitácora real vuelva a ser BIT-0001;
   - en cada teléfono de prueba: borra los datos del sitio en el navegador (o usa pestaña privada).

---

## Cómo funciona la conexión

- Todo se guarda **primero en el teléfono** y se sube en cuanto hay señal (fotos y luego el
  registro). Arriba, el indicador dice **En Drive ✓**, **Subiendo…** o **N pendientes por
  subir**. Tocarlo fuerza el envío.
- Cada 2 minutos y al volver a abrir la página baja lo que registraron los demás teléfonos.
- Si un envío se repite por mala señal, el script lo guarda una sola vez.
- El **folio de bitácora** y el **número de incidencia** los asigna el script: son
  consecutivos aunque registren varios teléfonos. Para guardar una bitácora se necesita señal.
- Los registros no se corrigen ni se borran desde la página. La única excepción es la
  **firma del residente**, que puede agregarse una sola vez después.

## Si cambias el código después

Cada vez que edites `Code.gs` en script.google.com, la página sigue usando la versión
anterior hasta que publiques una nueva:
**Implementar → Gestionar implementaciones → lápiz (editar) → Versión: Nueva versión →
Implementar**. La URL **no cambia**.

## Actualizar la página (planos, rutas o funciones)

La página se genera desde `../motor`:

```
cd "ACTUALIZACION OBRA 04-12-2026/motor"
node html.js        (sube VERSION en html.js con cada entrega)
```

Eso reescribe `PAGINA WEB/index.html`; luego se sube a GitHub. `config.js` no se toca.

## Si algo no funciona

| Lo que ves | Qué hacer |
|---|---|
| «Modo prueba…» | `API_URL` está vacío en el `config.js` publicado en GitHub. |
| Indicador rojo «Sin conexión con Drive» con señal | Abre la URL de la Parte 4: si falla, revisa la implementación (Cualquier usuario, termina en `/exec`). |
| «la clave de config.js no coincide…» | `config.js` y `Code.gs` deben decir `uadmty7289`. Publica una versión nueva del script. |
| «N pendientes por subir» que no baja | Falta señal o el script no responde. Lo guardado sigue en el teléfono; se sube solo después. No borres los datos del navegador. |
| «Para asignar el folio se necesita conexión…» | La bitácora necesita señal para tomar su folio. Intenta de nuevo con señal. |
| Se ve la página vieja | Pestaña privada o espera 2 minutos a que GitHub termine de publicar. |
