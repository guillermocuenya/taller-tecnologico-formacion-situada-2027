# Taller "Saber y hacer tecnológico" — Formación Situada 2027

Plataforma interactiva del taller. Los docentes entran desde el celular o la notebook (con QR), eligen su grupo y participan en vivo: autodiagnóstico, juego CON/SOBRE, síntesis y propuestas por grupo, muro de prompts y tickets de salida. El coordinador proyecta la misma plataforma con un panel extra.

## Direcciones

| Dirección | Para quién |
| --- | --- |
| `https://TU-APP.up.railway.app/` | Docentes (la del QR) |
| `https://TU-APP.up.railway.app/coordinador` | Coordinador: pide la clave, muestra el QR, “Llevar a todos acá” y “Borrar datos del taller” |
| `https://TU-APP.up.railway.app/qr.svg` | El QR solo, para imprimir o pegar en una diapositiva |

## Subirlo a Railway (opción GitHub)

1. Creá un repositorio en GitHub y subí el contenido de esta carpeta (sin `node_modules` ni `data`).
2. En [railway.com](https://railway.com): **New Project → Deploy from GitHub repo** y elegí el repositorio. Railway detecta Node y ejecuta `npm install` y `npm start`.
3. En el servicio, pestaña **Variables**, agregá:
   - `ADMIN_KEY` = la clave del coordinador (por ejemplo, una palabra que solo vos sepas).
   - `DATA_DIR` = `/data` (solo si hacés el paso 4).
4. Recomendado: **Add Volume** montado en `/data`. Así lo que escriben los docentes no se pierde si el servicio se reinicia o se vuelve a desplegar.
5. Pestaña **Settings → Networking → Generate Domain**. Esa es la dirección pública.
6. Abrí `/coordinador`, ingresá la clave y proyectá el QR del inicio.

## Opción sin GitHub (Railway CLI)

```bash
npm i -g @railway/cli
railway login
cd taller-tecnologico
railway init
railway up
railway variables --set ADMIN_KEY=tu-clave
railway domain
```

## Probar en tu computadora

```bash
npm install
ADMIN_KEY=prueba npm start
# abrir http://localhost:3000 y http://localhost:3000/coordinador
```

## Datos

- Lo compartido se guarda en `DATA_DIR/estado.json`. Sin volumen, se borra en cada despliegue.
- No se piden datos personales: el nombre es opcional y solo aparece en el muro de prompts. Los tickets son anónimos.
- Para empezar de cero antes de otra jornada: `/coordinador` → “Borrar datos del taller”.
- Las síntesis y propuestas se agrupan por grupo, pero cada integrante tiene su propio aporte: nadie borra lo que escribió otro, y el muro muestra todas las respuestas con el nombre de quien las escribió.
