<div align="center">

# Saber y hacer tecnológico

**Plataforma interactiva en tiempo real para talleres docentes de Formación Situada 2027 (Córdoba, Argentina)**

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?logo=nodedotjs&logoColor=white)
![Dependencias](https://img.shields.io/badge/dependencias-2-blue)
![Tiempo real](https://img.shields.io/badge/tiempo%20real-SSE-B6F23A)
![Deploy](https://img.shields.io/badge/deploy-Railway-0B0D0E?logo=railway&logoColor=white)
![Licencia](https://img.shields.io/badge/licencia-privada-lightgrey)

</div>

---

## Descripción

**Saber y hacer tecnológico** es una aplicación web para coordinar en vivo el taller del eje *“Saber y hacer tecnológico. Aprendizajes en el mundo digital: tecnologías en educación”*, de la Formación Docente Situada 2027 del Ministerio de Educación de la Provincia de Córdoba.

El coordinador proyecta la plataforma y los docentes participan desde su celular o su notebook escaneando un código QR. Las respuestas se suman en tiempo real a resultados y muros compartidos, sin registro de usuarios ni datos personales.

El recorrido del taller, de 120 minutos, se basa en:

- el **Marco de competencias pedagógico-digitales** (DGTE, Córdoba, 2026);
- la guía del taller **TecnoPresente en Línea**;
- la guía del taller **Automatización y robótica como estrategia didáctica**.

## Funcionalidades

| Módulo | Duración | Qué hacen los docentes | Qué se comparte en vivo |
| --- | --- | --- | --- |
| Apertura | 10 min | Autodiagnóstico en 4 ejes y juego “¿CON, SOBRE o ambas?” | Distribución de niveles de todos los participantes y votos por caso |
| Primer momento | 20 min | Síntesis sobre lo que ya hace la escuela, en 4 dimensiones | Muro de síntesis por grupo, con cada aporte firmado |
| Segundo momento | 25 min | Elección de recorrido de TecnoPresente y simulador de una barrera automática programable con modo depuración | Recorridos elegidos por cada grupo |
| Práctica con IA | 25 min | Armador de prompts en 5 partes, ejemplos de Física, Arte e Inclusión (Lengua y Matemática), lista de revisión | Muro de prompts para copiar y probar |
| Tercer momento | 30 min | Diseño de una propuesta interdisciplinaria | Muro de propuestas por grupo |
| Cierre | 10 min | Ticket de salida | Muro de tickets anónimos |
| IA para profes (opcional) | A demanda | Guía de cinco herramientas gratuitas y doce ejemplos para copiar, fuera y dentro del aula | — |

### Para el coordinador

- **Código QR automático** con la dirección pública, en pantalla y en `/qr.svg`.
- **“Llevar a todos acá”**: muestra un aviso en los dispositivos de los participantes para ir al módulo que se está proyectando.
- **Cronómetro por módulo** y navegación con las flechas ← → del teclado.
- **Contador de participantes conectados**.
- **Descarga de evidencias**: informe en PDF y planilla CSV con todos los aportes, más una opción para imprimir.
- **Reinicio de datos** para volver a usar la plataforma en otra institución.

### Para los participantes

- Ingreso con número de grupo (1 a 12) y nombre opcional.
- Interfaz pensada para celular, de estética oscura y futurista.
- Cada persona guarda **su propio aporte**: nadie sobrescribe lo que escribió otro integrante del grupo.
- Borradores guardados en el navegador para no perder lo escrito si se recarga la página.

## Arquitectura

```mermaid
flowchart LR
    P["Docentes<br/>celular o notebook"] -- "POST /api/*" --> S["Servidor Node.js<br/>server.js"]
    C["Coordinador<br/>/coordinador"] -- "POST /api/mod · /api/reset" --> S
    S -- "SSE /api/events" --> P
    S -- "SSE /api/events" --> C
    S <--> D[("estado.json<br/>volumen /data")]
```

- **Servidor:** Node.js nativo (`http`), sin framework. Dependencias: [`qrcode`](https://www.npmjs.com/package/qrcode) y [`pdfkit`](https://www.npmjs.com/package/pdfkit).
- **Tiempo real:** Server-Sent Events, con envíos agrupados cada 250 ms.
- **Persistencia:** un archivo JSON en `DATA_DIR`, escrito de forma diferida.
- **Cliente:** una sola página HTML con CSS y JavaScript propios, sin dependencias.

## Estructura del proyecto

```
taller-tecnologico/
├── public/
│   └── index.html      # Plataforma (participantes y coordinador)
├── informe.js          # Informe de evidencias en PDF
├── server.js           # API, tiempo real, QR y persistencia
├── package.json
├── package-lock.json
└── README.md
```

## Inicio rápido

**Requisitos:** Node.js 18 o superior.

```bash
git clone https://github.com/guillermocuenya/taller-tecnologico.git
cd taller-tecnologico
npm install
ADMIN_KEY=prueba npm start
```

Abrí `http://localhost:3000` como participante y `http://localhost:3000/coordinador` como coordinador (clave `prueba`).

> Para probar desde celulares en la misma red, usá la IP de tu computadora, por ejemplo `http://192.168.0.10:3000`.

## Despliegue en Railway

1. Subí el repositorio a GitHub.
2. En [Railway](https://railway.com), elegí **New Project → Deploy from GitHub repo**. Railway detecta Node.js y ejecuta `npm install` y `npm start`.
3. En **Variables**, configurá las variables de entorno de la tabla siguiente.
4. Agregá un **Volume** montado en `/data` para conservar los datos entre despliegues.
5. En **Settings → Networking**, elegí **Generate Domain**.
6. Abrí `https://<tu-dominio>/coordinador`, ingresá la clave y proyectá el QR.

<details>
<summary>Alternativa con Railway CLI</summary>

```bash
npm i -g @railway/cli
railway login
railway init
railway up
railway variables --set ADMIN_KEY=tu-clave --set DATA_DIR=/data
railway domain
```

</details>

### Variables de entorno

| Variable | Obligatoria | Valor por defecto | Descripción |
| --- | --- | --- | --- |
| `ADMIN_KEY` | Sí | `coordinador` | Clave del modo coordinador. Cambiala siempre en producción. |
| `DATA_DIR` | Recomendada | `./data` | Carpeta donde se guarda `estado.json`. En Railway, `/data` con un volumen. |
| `PORT` | No | `3000` | Railway la define automáticamente. |

## Rutas

| Ruta | Método | Uso |
| --- | --- | --- |
| `/` | GET | Plataforma para participantes |
| `/coordinador` | GET | Plataforma con panel del coordinador (pide clave) |
| `/qr.svg` | GET | QR de la dirección pública. Acepta `?u=<url>` para otra dirección |
| `/health` | GET | Chequeo de estado |
| `/api/state` | GET | Estado agregado actual |
| `/api/events` | GET | Flujo SSE con el estado en tiempo real |
| `/api/diag` | POST | Autodiagnóstico de un participante |
| `/api/game` | POST | Respuesta al juego CON/SOBRE |
| `/api/group` | POST | Aporte a síntesis o propuesta, o recorrido elegido por el grupo |
| `/api/prompt` | POST | Prompt compartido en el muro |
| `/api/ticket` | POST | Ticket de salida anónimo |
| `/api/mod` | POST | Módulo actual del coordinador (requiere clave) |
| `/api/export` | POST | Evidencias completas del taller (requiere clave) |
| `/api/informe` | POST | Informe de evidencias en PDF (requiere clave) |
| `/api/reset` | POST | Borra todos los datos del taller (requiere clave) |

## Privacidad y datos

- No hay registro ni contraseñas para participantes. Cada dispositivo usa un identificador aleatorio que **no se publica**.
- El nombre es opcional y solo aparece junto a los aportes y prompts compartidos. Los tickets de salida son anónimos.
- La plataforma recuerda en cada actividad de IA que **no se deben cargar nombres, diagnósticos ni datos personales de estudiantes**.
- Los textos tienen límites de longitud y se muestran siempre escapados.
- Sin volumen persistente, los datos se pierden en cada despliegue. Para empezar de cero: `/coordinador` → **Borrar datos del taller**.

## Créditos

Desarrollado por **Guillermo Cuenya** ([@guillermocuenya](https://github.com/guillermocuenya)) para las Jornadas Institucionales de febrero de 2027.

Contenidos basados en los materiales de [Formación Docente Situada 2027](https://www.igualdadycalidadcba.gov.ar/SIPEC-CBA/SIDPyTE/formacion-situada-2027.php) de la Secretaría de Innovación, Desarrollo Profesional y Tecnologías en Educación, Ministerio de Educación de la Provincia de Córdoba. Recursos: [TecnoPresente en Línea](https://hacemosescuela.cba.gov.ar/tecnopresenteenlinea) · [Proyectos del Kit de Robótica](https://tecnopresente.educacioncba.edu.ar/proyectos) · [Diseño curricular](https://curriculumcordoba.ar/).

Proyecto independiente, no oficial del Ministerio.
