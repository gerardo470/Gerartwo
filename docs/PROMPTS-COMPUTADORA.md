# Prompts para tu computadora (Claude de escritorio + Chrome)

Pega cada prompt en la app de escritorio de Claude, con **Claude en Chrome** activado y tus sesiones iniciadas. Hazlos en este orden. Ninguno necesita que escribas contraseñas en el chat: si el navegador pide iniciar sesión, la inicias tú.

---

## 1. Dar acceso al repositorio a las tareas programadas (5 min)

```
Usa Chrome. Ve a https://claude.ai/code y busca la sección de rutinas / tareas programadas (Routines).
Hay dos: "GERARTWO jefe diario" y "GERARTWO publicación Meta". Para cada una, ábrela, edítala y
añade el repositorio de GitHub gerardo470/Gerartwo (con permiso de escritura si lo pregunta),
sin cambiar el horario, el prompt, el modelo ni el entorno "gerartwo". Guarda.
Si no encuentras dónde añadir repositorios, NO cambies nada más: dime exactamente qué opciones ves
en la pantalla de edición de la rutina. Al final, borra en GitHub la rama vacía "prueba-push" del
repositorio gerardo470/Gerartwo (Code → Branches → icono de borrar), solo esa rama.
No toques nada más de mi cuenta.
```

Después, si quieres, pon el repositorio en **privado** (GitHub → Settings → Change visibility). Solo hazlo cuando el paso 1 haya funcionado: sin ese acceso, las tareas no podrían clonar un repositorio privado.

---

## 2. Conectar Instagram y Facebook a la API oficial de Meta (20 min)

```
Usa Chrome. Abre el archivo docs/GUIA-META.md del repositorio gerardo470/Gerartwo
(https://github.com/gerardo470/Gerartwo/blob/main/docs/GUIA-META.md) y sigue sus pasos conmigo:
- Comprueba que la cuenta de Instagram @esofuncionaasi sea profesional y esté vinculada a la página
  de Facebook "Esto funciona así".
- Crea la app de Meta (tipo Empresa, gratis) y consigue el token de página de larga duración,
  el ig_user_id y el page_id, como dice la guía.
- NO pegues el token en ningún chat. Guárdalo como secreto de red del entorno "gerartwo" en
  claude.ai (Ajustes del entorno en la nube → Network secrets / Secretos de red), creando dos entradas:
  host graph.facebook.com, encabezado Authorization, valor "Bearer <token>";
  host rupload.facebook.com, encabezado Authorization, valor "OAuth <token>".
- Dime solo el ig_user_id y el page_id (no son secretos) para ponerlos en config/sistema.yaml.
Si Meta pide verificación del negocio, revisión de la app o un pago, detente y avísame.
No publiques nada, no cambies configuraciones de mis cuentas más allá de lo que dice la guía.
```

Cuando termines, dime los dos números en la conversación de GERARTWO. Yo los pongo en la configuración, hago una publicación de prueba (privada o aprobada por ti) y enciendo la tarea "GERARTWO publicación Meta" (6:23 p. m.).

---

## 3. Preparar la laptop para la tarea local (fase 2: tendencias + YouTube/TikTok + vídeos largos)

```
En esta laptop Windows, prepara lo necesario para la tarea local de GERARTWO, siguiendo
docs/GUIA-LAPTOP.md del repositorio gerardo470/Gerartwo:
1. Instala (si faltan) Git, Node.js LTS y FFmpeg, y comprueba con `git --version`, `node -v` y `ffmpeg -version`.
2. Clona https://github.com/gerardo470/Gerartwo en Documentos\Gerartwo y ejecuta `npm install` dentro.
3. Configura Windows para que NO se suspenda con el cargador conectado (Configuración → Sistema → Energía).
4. Comprueba en Chrome que tengo sesión iniciada en TikTok, TikTok Studio, YouTube Studio e Instagram
   (solo mira; no inicies sesión por mí).
5. Crea en la app de Claude una tarea programada para martes y viernes a las 10:17 a. m., con la
   carpeta Documentos\Gerartwo conectada y el texto: "Sigue rutinas/laptop.md del repositorio conectado".
   Modelo Sonnet.
No publiques nada todavía. Al terminar, dime qué quedó listo y qué falta.
```
