# Guía Meta: publicar solo en TU Instagram y TU página de Facebook (gratis)

Haz esto una sola vez, con calma, en la computadora (el celular también sirve pero es más lento). Nunca pegues una llave en el chat: solo en el formulario seguro de Claude (paso 7).
Los nombres de los menús de Meta cambian seguido: si algo no se llama igual, busca el más parecido. Lo que no pude confirmar en la página oficial lo marco con (revisar).

## 1. Instagram como cuenta profesional
1. En Instagram: Perfil → menú ☰ → **Configuración y actividad** → **Tipo de cuenta y herramientas** → **Cambiar a cuenta profesional**.
2. Elige **Empresa** (o Creador) y una categoría. Hazlo para @estrato_sv y @chains_sv si quieres publicar en ambas (cada cuenta necesita su propia página; ver paso 8).

## 2. Vincular Instagram a tu página de Facebook
1. Si no tienes página de Facebook, créala (gratis): facebook.com/pages/create.
2. En la página: **Configuración** → **Cuentas vinculadas** (o "Instagram") → **Conectar cuenta** e inicia sesión en tu Instagram.
3. Comprueba en Instagram: Editar perfil → **Página** debe mostrar tu página.

## 3. Crear la app (gratis)
1. Entra a **developers.facebook.com** con tu Facebook → **Mis apps** → **Crear app**.
2. Elige el caso de uso que diga publicar contenido de Instagram / "Administrar mensajes y contenido en Instagram" y el tipo **Empresa** (Business) si lo pide. Ponle un nombre (ej. "Gerartwo") y tu correo.
3. La app se queda en modo **Desarrollo**. NO la pases a "Producción" ni pidas "Verificación de empresa": para tus propias cuentas no hace falta (revisar).

## 4. Permisos que necesita (con inicio de sesión de Facebook)
`instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `business_management`.
(Si la app te ofrece "Instagram Login" con `instagram_business_basic` / `instagram_business_content_publish`, no los mezcles: este sistema usa los de arriba.)
Como tú eres el administrador de la app y de la página, en modo Desarrollo puedes usarlos sin pedir revisión.

## 5. Sacar el token que no caduca
1. Abre **developers.facebook.com/tools/explorer** (Graph API Explorer).
2. Arriba a la derecha elige tu app. En **Usuario o Página** elige **Token de usuario**.
3. En **Permisos** añade los 6 del paso 4 → **Generate Access Token** → acepta en la ventana de Facebook y marca tu página y tu Instagram.
4. Ese token dura 1 hora. Cámbialo por uno largo (60 días): en **developers.facebook.com/tools/debug/accesstoken** pégalo y pulsa **Extender token de acceso**.
5. Con el token largo puesto en el Explorer, pide `me/accounts`. En la respuesta aparece tu página con su propio `access_token`: **ese es el token de página, y como viene de un token largo NO caduca** (en el depurador debe decir "Nunca caduca"). Es el único que usaremos para Facebook e Instagram.

## 6. Sacar los dos números
- **page_id:** en la misma respuesta de `me/accounts`, el campo `id` de tu página.
- **ig_user_id:** en el Explorer pide `TU_PAGE_ID?fields=instagram_business_account` y copia el `id` que sale dentro de `instagram_business_account`.
Estos números NO son secretos. Pásaselos a Claude para que los ponga en `config/sistema.yaml`:
```
meta: {ig_user_id: "…", page_id: "…", version: "v25.0"}
```

## 7. Guardar la llave de forma segura
Claude te abrirá un **formulario seguro** (nunca escribas la llave en el chat). Se guardan dos entradas con el MISMO token de página:
- Host `graph.facebook.com`, encabezado `Authorization`, prefijo `Bearer`.
- Host `rupload.facebook.com`, encabezado `Authorization`, prefijo `Bearer` (Meta documenta `OAuth` para este host; si el formulario no ofrece `OAuth`, usa `Bearer`: el sistema lo prueba solo. Si la subida da error 190/401, en Ajustes del entorno guarda esa entrada con el prefijo `OAuth`).
Además hay que permitir en la red del entorno los hosts `graph.facebook.com` y `rupload.facebook.com` (y descargar vídeos de claude.ai ya está permitido).

## 8. Si tienes dos cuentas (Chains SV y ESTRATO)
Cada una necesita su propia página de Facebook vinculada y su propio `page_id`/`ig_user_id`/token. Empieza con una sola y avísale a Claude cuando quieras la segunda.

## 9. Si la app pide revisión (App Review)
- Para tus propias cuentas, siendo administrador, normalmente NO la pide: sigue en modo Desarrollo y listo (revisar).
- Si algún permiso sale como "requiere acceso avanzado": no lo pidas. Pulsa **Roles** → comprueba que tú eres Administrador de la app y que la página y el Instagram son tuyos. Vuelve a generar el token (paso 5).
- Si aun así te obligan a revisión: es gratis, pero exige un video de demostración y una política de privacidad (puede ser una página simple). Avísale a Claude y lo preparamos juntos; mientras tanto el sistema te deja los vídeos listos y los subes a mano (docs/recetas/meta-business-suite.md).

## 10. Cosas que se hacen a mano
- La etiqueta "Información de IA" de Instagram y Facebook no se puede poner por la API: el sistema te deja un aviso en `paquetes/incidencias.md` con el enlace de cada publicación.
- "Reel de prueba" (trial): sí se puede publicar así por la API; graduarlo se hace a mano en la app.
- El token no caduca, pero Meta lo anula si cambias tu contraseña o quitas la app. Si el sistema te dice "falta la llave", repite desde el paso 5.

## 11. Qué publica solo y la prueba privada
- **Solo:** Instagram y Facebook de "Esto funciona así", únicamente curiosidades e historias aprobadas, a las 6:23 p. m. (hora de El Salvador): publica lo programado de 6:30 y 7:00 p. m. (ventana de -3 h a +75 min). Máximo 1 por red al día.
- **A mano:** TikTok, YouTube, los anuncios de ESTRATO y Chains (se saltan y quedan avisados en `paquetes/incidencias.md`) y la etiqueta "Información de IA".
- **Prueba privada:** `node scripts/publicar-meta.mjs --probar archivo.mp4` lee la cuenta, la página y el cupo, sube el vídeo a Instagram sin publicarlo (el contenedor caduca solo en 24 h) y a Facebook como borrador. El borrador de prueba se puede borrar en Meta Business Suite (Contenido → Borradores) o ignorar: solo lo ven los administradores.
