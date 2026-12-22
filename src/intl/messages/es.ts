import { author, employer, jobTitle } from '@/constants/site';

/**
 * SDD-L08/L09: the three catalogues used to live in one 300-line module that every page imported.
 * Splitting them per locale is the seam L09-T9 needs to load only the active one, and it is what
 * makes the survey copy (SDD-L08-T7) tractable — that alone is ~60 strings per language.
 */

const es = {
    'blog.categories': 'Temas',
    'blog.tags': 'Etiquetas',
    'blog.readtime': '{readTime, plural, one {# minuto de tiempo de lectura} other {# minutos de tiempo de lectura}}',
    'blog.breadcrumb': 'Notas',
    language: 'Español',
    'home.seo.title': `${author} | ${jobTitle} · Next.js y React`,
    'home.seo.description': `${author}, arquitecto de software en ${employer.name}. React, Next.js y TypeScript para banca y retail. Testing, seguridad y rendimiento web.`,
    'home.breadcrumb': 'Código',
    'settings.seo.title':
        'Configuración de preferencias de idioma, tema y región personalizada para una aplicación web',
    'settings.seo.description':
        'Pagina web de configuración de preferencias de usuario para su experiencia en la web, permite cambiar el idioma, el tema y la región',
    'settings.title': 'Preferencias del sistema',
    'settings.desc': `${jobTitle} · Next.js y React`,
    'settings.lang': 'Idioma y Región',
    'settings.langAlt': 'Icono de Idioma y Región',
    'settings.lang.preferred': 'Idiomas preferidos:',
    'settings.lang.description':
        'Las preferencias de Idioma y Región controlan el idioma que ves en los menús y diálogos, y los formatos de fecha, horas y monedas',
    'settings.search': 'Buscar',
    'settings.avatar': 'Imagen de avatar',
    'settings.breadcrumb': 'Preferencias del sistema',
    'comments.seo.title': 'Comentarios de la aplicación web',
    'comments.seo.description':
        'Página web de comentarios de la aplicación web, permite a los usuarios dejar comentarios sobre el contenido de la página',
    'comments.breadcrumb': 'Terminal',
    'legal.title': 'Documentos legales',
    'legal.breadcrumb': 'Legales',
    'legal.cookies-policy': 'Política de Cookies',
    'legal.legal-notice': 'Aviso Legal',
    'legal.privacy-policy': 'Política de Privacidad',
    'consent.title': 'Cookies',
    'search.label': 'Buscar',
    'blog.toggleCategories': 'Mostrar categorías y etiquetas',
    'blog.togglePosts': 'Mostrar entradas de esta categoría',
    'nav.social': 'Redes sociales',
    'nav.applications': 'Aplicaciones',
    'nav.taxonomy': 'Categorías y etiquetas',
    'nav.posts': 'Entradas de esta categoría',
    'nav.legal': 'Documentos legales',
    'controls.close': 'Cerrar ventana',
    'controls.minimise': 'Minimizar ventana',
    'controls.maximise': 'Maximizar ventana',
    'consent.message':
        'Este sitio querría usar cookies analíticas para medir cómo se lee. Solo se activan si las aceptas. Más detalle en la',
    'consent.accept': 'Aceptar',
    'consent.reject': 'Rechazar',
    'legal.search-placeholder': 'Buscar en legales',
    'clock.label': 'Fecha y hora',
    'weather.tooltip': 'Haz clic encima para obtener actualizaciones del tiempo y las noticias',
    'countdown.caption': 'Fecha importante',
    'starCounter.label': 'Dale una estrella a este repositorio en GitHub',
    'starCounter.tooltip': '¡Venga, dame una estrella!',
    'starCounter.error': 'Error al obtener el número de estrellas',
    'starCounter.loading': 'Cargando... estrellas',
    'githubStars.open': 'Estado del repositorio',
    'githubStars.repo': 'xabierlameiro/the-last-dance',
    'githubStars.tagline': 'El código de esta web. Hecho a la vista de todos.',
    'githubStars.stars': 'estrellas',
    'githubStars.forks': 'forks',
    'githubStars.watchers': 'siguiendo',
    'githubStars.issues': 'issues',
    'githubStars.updated': 'Último commit {when}',
    'githubStars.cta': 'Dar una estrella',
    'starPrompt.title': 'the-last-dance',
    'starPrompt.message': '¿Te ha servido de algo? Una estrella ayuda a que otros lo encuentren.',
    'starPrompt.accept': 'Dar estrella',
    'starPrompt.dismiss': 'Ahora no',
    'starPrompt.close': 'Descartar',
    'viewCounter.error': 'Error al obtener el número de visitas',
    'viewCounter.loading': 'Cargando... visitas',
    'viewCounter.tooltipAll': 'Número total de visitas a la web desde Google analytics',
    'viewCounter.tooltipPage': 'Número de visitas a la página desde Google analytics',
    'viewCounter.users.error': 'Error al obtener el número de usuarios',
    'viewCounter.users.loading': 'Cargando... usuarios',
    'viewCounter.users.tooltip': 'Número de usuarios desde Google analytics',
    'cryptoPrice.error': 'Error al obtener el precio de los Ripple coins',
    'cryptoPrice.loading': 'Cargando... precio',
    'cryptoPrice.tooltip': 'Precio de la moneda Ripple hoy, porcentaje {todayPercentage}',
    'heating.error': 'Error al obtener la temperatura',
    'heating.loading': 'Cargando... temperatura',
    'heating.tooltip': 'Temperatura fuera {outsideTemp}º y dentro {zoneMeasuredTemp}º de mi casa',
    'indexedCounter.error': 'Error al obtener el número de páginas indexadas',
    'indexedCounter.loading': 'Cargando... páginas indexadas',
    'indexedCounter.tooltip': '{num, plural, one {# página indexada en Google} other {# páginas indexadas en Google}}',
    'news.error': 'Error al obtener las noticias',
    'news.empty': 'No hay noticias recientes',
    'news.loading': 'Cargando... noticias',
    'weather.error': 'Error al obtener el tiempo',
    'weather.loading': 'Cargando... tiempo',
    'weather.precipitation': 'Precipitación {precipitation}',
    'weather.humidity': 'Humedad {humidity}',
    'weather.windSpeed': 'Viento {windSpeed}',
    'countdown.years': 'años',
    'countdown.months': 'meses',
    'countdown.days': 'días',
    'countdown.hours': 'horas',
    'countdown.minutes': 'minutos',
    'countdown.seconds': 'segundos',
    'settings.dark': 'Tema (Oscuro)',
    'settings.light': 'Tema (Claro)',
    'deploymentstatus.tooltip':
        'Estado : {status} El usuario {username} ha desplegado en el entorno de {environment} a fecha {createdAt}',
    'rendermanager.error': 'Ha ocurrido un error, estamos trabajando en ello',
    'rendermanager.error.status':
        'El servicio ha respondido con un error. Puede que funcione si lo intentas en un momento',
    'rendermanager.error.shape': 'El servicio ha respondido algo inesperado, así que este dato no se muestra',
    'rendermanager.loading': 'Obteniendo los datos...',
    'error.404.title': 'Página no encontrada',
    'error.404.message': 'Esta dirección no lleva a ninguna parte. Puede que se haya renombrado o eliminado.',
    'error.500.title': 'Error del servidor',
    'error.500.message': 'Algo ha fallado por mi parte al cargar esta página. No es cosa tuya.',
    'error.boundary.title': 'Algo ha ido mal',
    'error.boundary.message': 'Esta parte de la página no se ha podido mostrar. Recargar suele arreglarlo.',
    'error.home': 'Ir a la página de inicio',
    'dock.home': 'Inicio',
    'dock.blog': 'Notas',
    'dock.terminal': 'Terminal',
    'dock.legal': 'Documentos legales',
    'dock.settings': 'Preferencias del sistema',
    'dock.legal.short': 'Legal',
    'dock.settings.short': 'Ajustes',
    'dock.nextLeak': 'next-leak',
    'dock.nextCoverage': 'next-coverage',
    'dock.dotenvCodegen': 'dotenv-codegen',
    'dock.tools': 'Tools',
    /*
     * /next-leak. Copy only: route names, figures, retainer chains, issue rows and the verdict words
     * are CLI output and live untranslated in constants/nextLeak.ts.
     */
    'nextLeak.breadcrumb': 'next-leak',
    'nextLeak.seo.title': 'next-leak: ¿tiene tu app de Next.js una fuga de memoria?',
    'nextLeak.seo.description':
        'Un CLI que mide las fugas de memoria de Next.js ruta a ruta: un veredicto a partir del heap tras un GC forzado y el objeto que lo retiene.',
    'nextLeak.pitch':
        'Averigua si tu app de Next.js tiene de verdad una fuga de memoria: cuánta, en qué ruta y de quién es la culpa.',
    'nextLeak.copy': 'Copiar',
    'nextLeak.copied': 'Copiado',
    'nextLeak.copyLabel': 'Copiar el comando {command}',
    'nextLeak.sections': 'Secciones',
    'nextLeak.nav.overview': 'Resumen',
    'nextLeak.nav.run': 'Ejemplo real',
    'nextLeak.nav.build': 'Modo build',
    'nextLeak.nav.bisect': 'Bisect',
    'nextLeak.nav.verified': 'Verificado',
    'nextLeak.nav.apps': 'Apps reales',
    'nextLeak.nav.limits': 'Límites',
    'nextLeak.nav.links': 'Enlaces',
    'nextLeak.overview.title': 'Qué responde',
    'nextLeak.overview.answer1':
        'No tienes una fuga: el pico es transitorio y se vacía en reposo. Es el caso más común.',
    'nextLeak.overview.answer2': 'Algo se está llenando, no fugando: una caché acotada camino de su techo.',
    'nextLeak.overview.answer3':
        'La fuga está en tu código o en una dependencia, con el fichero fuente cuando es posible.',
    'nextLeak.overview.answer4': 'Parece del propio framework, con un borrador de issue listo para abrir.',
    'nextLeak.overview.start': 'Empezar',
    'nextLeak.overview.startText':
        'Compila tu app con <code>output: "standalone"</code> y ejecuta esto desde su directorio:',
    'nextLeak.overview.dev': '¿Lo ves en desarrollo? La misma medición corre sobre <code>next dev</code>, sin build:',
    'nextLeak.overview.how': 'Cómo mide',
    'nextLeak.overview.howText': 'Cada ruta se mide en un proceso nuevo:',
    'nextLeak.overview.shape':
        'El veredicto sale de la forma de la curva tras el GC forzado, no de dónde está el heap: 40 MB y 400 MB no dicen nada por sí solos.',
    'nextLeak.overview.verdicts': 'Veredictos',
    'nextLeak.verdict.stable':
        'Ningún crecimiento que esta ejecución pudiera detectar. No prueba que no haya fuga: el veredicto prefiere perder una fuga a inventarla.',
    'nextLeak.verdict.leak':
        'El heap retenido sigue creciendo en cada ciclo. Nombra al culpable cuando los source maps lo resuelven.',
    'nextLeak.verdict.saturating':
        'Cada ciclo creció, pero menos que el anterior: un almacén acotado que se queda sin claves nuevas.',
    'nextLeak.verdict.pressure':
        'No retiene nada, pero cada ciclo llega al mismo techo bajo carga: lo que dimensiona un contenedor, no una fuga.',
    'nextLeak.verdict.inconclusive': 'La evidencia no decide. La ruta se vuelve a medir con el doble de ciclos.',
    'nextLeak.verdict.failed':
        'La ruta dio errores bajo carga: más de un 1% de respuestas que no son 2xx detiene la medición.',
    'nextLeak.overview.falsePositives':
        'En unas {routes} rutas sanas de apps en producción (PPR, MDX, Auth.js, Sentry, i18n) no marcó ninguna como fuga. En su conjunto de calibración, 5 de 12 cachés que aún se llenaban salieron como fuga en ejecuciones cortas.',
    'nextLeak.table.route': 'Ruta',
    'nextLeak.table.verdict': 'Veredicto',
    'nextLeak.table.slope': 'Pendiente',
    'nextLeak.table.heap': 'Heap',
    'nextLeak.table.retainer': 'Retenedor',
    'nextLeak.run.detail': '{route} — reproducción de {issue}, corregido en Next {version}',
    'nextLeak.run.chart': 'Heap tras GC forzado, por ciclo',
    'nextLeak.run.cycle': 'ciclo {n} · {mb} MB',
    'nextLeak.run.cycles': 'Heap por ciclo',
    'nextLeak.run.stableRetainer': 'Las rutas estables no se comparan salvo con <code>--diff-all</code>.',
    'nextLeak.run.leakAside':
        'Una ruta sana devuelve entre el 20 y el 30% de lo que crece. Esta no devuelve nada: esa es la forma de escalera.',
    'nextLeak.run.stableAside':
        'El primer ciclo es calentamiento y queda fuera del veredicto. Después, la curva es plana.',
    'nextLeak.status':
        '{routes, plural, one {# ruta} other {# rutas}} · {leaks, plural, one {# fuga} other {# fugas}} · heap tras GC forzado, por ciclo',
    'nextLeak.checked': 'Documentación revisada el {date}',
    'nextLeak.build.title': 'Medir el build, no el servidor',
    'nextLeak.build.text':
        'Un sitio grande puede quedarse sin heap mientras prerenderiza, antes de que exista un servidor que medir. Este comando ejecuta tu build sin modificarlo y muestrea la memoria residente de cada worker de generación estática. No necesita un build previo ni salida standalone.',
    'nextLeak.build.evidence': 'En la reproducción de {issue}, {pages, number} páginas prerenderizadas:',
    'nextLeak.build.leaking':
        'Sin heap tras {first, number} y {second, number} de {pages, number} páginas, en dos ejecuciones.',
    'nextLeak.build.healthy': 'Termina con {perPage} por página.',
    'nextLeak.build.fixed': 'Corregido en {version} con el mismo arreglo que {issue}. Aún sin volver a medir aquí.',
    'nextLeak.build.parent':
        'El proceso principal del build se informa, no se juzga. En esa reproducción bajó de {from} a {to} mientras los workers subían, así que sumarlos anularía el hallazgo.',
    'nextLeak.build.attribute':
        '<code>--attribute</code> además nombra qué retiene el worker. Es opcional y lento: el worker escribe todo su heap en disco.',
    'nextLeak.bisect.title': 'Qué versión lo rompió',
    'nextLeak.bisect.text':
        'Dale una versión que no fuga y otra que sí. Instala, compila y mide cada release intermedia en su propia copia de la app, y parte el rango por la mitad hasta que queda una versión. Cuando la respuesta en estables cruza una versión menor, sigue por las canaries de entre medias.',
    'nextLeak.bisect.evidence': 'Con la reproducción de {issue}:',
    'nextLeak.bisect.stableRow': 'Releases estables',
    'nextLeak.bisect.canaryRow': '{count, number} canaries',
    'nextLeak.bisect.commits': '{commits} commits entre medias',
    'nextLeak.bisect.cause':
        'Uno de esos 16 es {link}. Revertirlo en el build de 16.3.0 para la fuga. <post>El bisect completo, paso a paso</post>.',
    'nextLeak.bisect.modes':
        '<code>--build</code> hace bisect del pico de memoria del build en vez de una ruta, <code>--dev</code> mide la ruta sobre <code>next dev</code>, y <code>--node-range</code> mantiene el build y busca entre releases de Node.js.',
    'nextLeak.verified.title': 'Verificado con issues reales de Next.js',
    'nextLeak.verified.checked': 'Estado de las issues revisado el {date}.',
    'nextLeak.verified.issue': 'Issue',
    'nextLeak.verified.what': 'Qué es',
    'nextLeak.verified.measured': 'Medido',
    'nextLeak.verified.state': 'Estado',
    'nextLeak.state.fixed': 'corregida en {version}',
    'nextLeak.state.closed': 'cerrada',
    'nextLeak.state.open': 'abierta',
    'nextLeak.state.fixProposed': 'arreglo propuesto en {link}',
    'nextLeak.verified.proof':
        'En {issue} encontró la fuga, {found} en {cycles} ciclos. Con el workaround del hilo aplicado ({workaround}), misma app y mismos parámetros: {after}, plano.',
    'nextLeak.verified.kept':
        'Las corregidas siguen en la lista a propósito: muestran que las mediciones coincidieron con lo que resultaron ser los arreglos.',
    'nextLeak.verified.full': 'La tabla completa está en la documentación del proyecto',
    'nextLeak.apps.title': 'Diez apps reales con el presupuesto de {minutes} minutos',
    'nextLeak.apps.text':
        'Una ejecución con <code>--quick</code> o <code>--ci</code> que no nombra rutas deja de empezar rutas nuevas a los {minutes} minutos. Primero van las rutas que se renderizan en cada petición, después una página estática de cada tipo y luego el resto de estáticas. Una ruta que no cupo sale como no elegida, con el motivo, y no tiene veredicto. <code>--budget</code> cambia el límite y <code>--all</code> mide todas las rutas.',
    'nextLeak.apps.method':
        'Cada app se compiló tal como se publica y se ejecutó una vez con <code>--ci</code>: sin fichero de configuración, 4 núcleos, entre el {from} y el {to}.',
    'nextLeak.apps.app': 'App',
    'nextLeak.apps.routes': 'Rutas',
    'nextLeak.apps.measured': 'Medidas',
    'nextLeak.apps.notSelected': 'No elegidas',
    'nextLeak.apps.skipped': 'Omitidas',
    'nextLeak.apps.failed': 'Fallidas',
    'nextLeak.apps.time': 'Tiempo',
    'nextLeak.apps.verdicts': 'Veredictos',
    'nextLeak.apps.none':
        'lobe-chat y ai-chatbot no midieron nada: ninguna ruta respondió 2xx sin el entorno y los servicios que esas apps necesitan, y la ejecución lo dijo y acabó en segundos.',
    'nextLeak.apps.full': 'El informe de cada ejecución está en el repositorio',
    'nextLeak.limits.title': 'Alcance y límites',
    'nextLeak.limits.supported':
        'El comando por defecto necesita App Router, <code>output: "standalone"</code>, Node 22 o posterior, y Linux o macOS. Los builds con Pages Router se aceptan; los builds sin standalone y Windows se rechazan con un mensaje claro.',
    'nextLeak.limits.stable':
        '<code>stable</code> no prueba que no haya fuga. Ejecuta antes <code>--self-check</code>: planta una fuga de 8 KB por petición y demuestra que el arnés la ve donde lo estás ejecutando.',
    'nextLeak.limits.heapCap':
        'Cada proceso medido corre con un límite de heap de 512 MB, para que una fuga llegue al techo en minutos. Las apps con más memoria de trabajo necesitan <code>--max-old-space</code>.',
    'nextLeak.limits.duration':
        'Una app de 60 rutas con los valores por defecto tarda horas. Acota con <code>--routes</code> mientras iteras, o usa <code>--quick</code> o <code>--ci</code>, que paran a los 30 minutos.',
    'nextLeak.limits.attribution':
        'Nombrar el fichero requiere un build de Turbopack con source maps de servidor, lo normal desde Next 15. En builds de webpack los hallazgos quedan sin atribuir; la medición no depende de ello.',
    'nextLeak.limits.flip':
        'Las rutas al límite pueden alternar entre <code>stable</code> y <code>leak</code> de una ejecución a otra. Más ciclos lo resuelven.',
    'nextLeak.limits.environment':
        'La app se ejecuta con su entorno real: las rutas que llaman a servicios externos los llamarán bajo carga.',
    'nextLeak.links.repository': 'Código fuente, README e issues',
    'nextLeak.links.npm': 'El paquete en npm',
    'nextLeak.links.npmx': 'Tamaño de instalación, dependencias y descargas',
    'nextLeak.links.post': 'El artículo que explica el método',
    'nextLeak.links.sibling': 'Otra herramienta: ¿qué APIs de Next.js usa tu app?',
    'nextLeak.links.report': '¿Un veredicto incorrecto? Abre una issue',
    'nextCoverage.breadcrumb': 'next-coverage',
    'nextCoverage.seo.title': 'next-coverage: qué APIs de Next.js usa tu app',
    'nextCoverage.seo.description':
        'Un CLI que lee un proyecto con App Router de Next.js y dice qué APIs del framework usa, cuáles le aplicarían y cuáles no ha podido juzgar.',
    'nextCoverage.pitch':
        'Mira qué APIs de Next.js usa tu proyecto, cuáles le aplicarían y por qué las demás se quedan fuera.',
    'nextCoverage.copy': 'Copiar',
    'nextCoverage.copied': 'Copiado',
    'nextCoverage.copyLabel': 'Copiar el comando {command}',
    'nextCoverage.sections': 'Secciones',
    'nextCoverage.nav.overview': 'Resumen',
    'nextCoverage.nav.run': 'Corrida de ejemplo',
    'nextCoverage.nav.buckets': 'Los cuatro grupos',
    'nextCoverage.nav.presets': 'Modos',
    'nextCoverage.nav.limits': 'Alcance y límites',
    'nextCoverage.nav.links': 'Enlaces',
    'nextCoverage.bucket.used': 'Se usa',
    'nextCoverage.bucket.used.what': 'la API está en el proyecto',
    'nextCoverage.bucket.wouldApply': 'Aplicaría',
    'nextCoverage.bucket.wouldApply.what': 'las condiciones están en el código y la API no',
    'nextCoverage.bucket.notApplicable': 'No aplica',
    'nextCoverage.bucket.notApplicable.what': 'descartada, con el motivo impreso',
    'nextCoverage.bucket.notEvaluated': 'Sin evaluar',
    'nextCoverage.bucket.notEvaluated.what': 'sin juicio, desglosado por qué',
    'nextCoverage.overview.lead':
        'Lee un proyecto con App Router y reparte en cuatro grupos todas las APIs del framework que conoce. No hay nota ni porcentaje: <code>29 de 151</code> no es una calificación, y los cuatro recuentos son la respuesta.',
    'nextCoverage.overview.note':
        '<code>Aplicaría</code> es una oportunidad, no un defecto. Esta herramienta nunca dice que tu código esté mal.',
    'nextCoverage.overview.reads':
        'Lee ficheros fuente. No construye tu app, no la ejecuta y no envía nada a ninguna parte. Si encuentra un build de producción, también lo lee y contrasta los dos.',
    'nextCoverage.run.meta': '{seconds} s · {entries, number} entradas examinadas',
    'nextCoverage.run.lead':
        'Ejecutado contra {project} en {commit}, sobre Next.js {version}. Todo lo de abajo está copiado de esa corrida.',
    'nextCoverage.run.findings': '{count, plural, one {El hallazgo} other {Los # hallazgos}}',
    'nextCoverage.run.andMore': 'y {count, number} más',
    'nextCoverage.run.docs': 'Documentación de Next.js para esta API',
    'nextCoverage.run.checkTitle': 'Comprobado a mano',
    'nextCoverage.run.checkMeaning':
        'Cambia el producto destacado y la portada se actualiza al instante, mientras el listado puede seguir sirviendo el anterior hasta que caduque el perfil <code>minutes</code>.',
    'nextCoverage.run.checkFair':
        'Con <code>cacheLife("minutes")</code> puede ser perfectamente deliberado. La herramienta lo reporta como una observación y esta página también.',
    'nextCoverage.run.weight': 'Peso en cliente',
    'nextCoverage.run.modules': '{count, plural, one {# módulo} other {# módulos}}',
    'nextCoverage.run.weightMore': 'Y {count, number} rutas más, todas más ligeras que estas.',
    'nextCoverage.buckets.opportunity':
        'Solo un grupo te pide algo. <code>Aplicaría</code> significa que las condiciones que la API necesita ya están en el código y la API no: merece un vistazo, nunca es un bug. El rojo de la paleta se reserva para una contradicción de verdad, y esta corrida no tiene ninguna.',
    'nextCoverage.buckets.silence': 'Lo que se niega a juzgar',
    'nextCoverage.buckets.silenceLead':
        'El número interesante es el más grande: {count, number} entradas que no evaluó, desglosadas en vez de tragadas.',
    'nextCoverage.buckets.silenceNote':
        'Abstenerse quiere decir que la evidencia no daba para responder ni una cosa ni la otra. Una herramienta que nunca se abstiene está adivinando.',
    'nextCoverage.presets.default':
        'La corrida por defecto imprime lo que puede argumentar: aquí {count, plural, one {# hallazgo} other {# hallazgos}}. Se ejecuta sin flags.',
    'nextCoverage.presets.strict':
        '<code>--strict</code> baja el listón y añade las sugerencias opcionales: {count, number} hallazgos sobre el mismo proyecto, en el mismo segundo.',
    'nextCoverage.presets.withheld':
        '{count, number} sugerencias opcionales retenidas por defecto, y el informe lo dice en cada corrida en vez de esconderlas. <code>--findings</code> imprime la lista; <code>--json</code> da el informe entero.',
    'nextCoverage.presets.constraints': '{count, number} restricciones documentadas comprobadas, ninguna contradicha.',
    'nextCoverage.presets.same':
        'Los dos modos leen exactamente los mismos ficheros. <code>--strict</code> cambia lo que se reporta, nunca lo que se analiza.',
    'nextCoverage.limits.reads': 'Lee ficheros. No construye, no ejecuta, no instala y no envía nada.',
    'nextCoverage.limits.requirements': '{requirements}. Los proyectos con Pages Router quedan fuera.',
    'nextCoverage.limits.build':
        'El contraste con el build y el peso en cliente necesitan un build de producción en <code>.next</code>. Sin él lo dice, en vez de adivinar.',
    'nextCoverage.limits.version':
        'Va por la versión {version}. En <code>0.x</code> la salida del CLI y la forma del JSON pueden cambiar entre menores, así que la corrida de esta página lleva su versión y su fecha.',
    'nextCoverage.limits.notLinter':
        'No es un linter. No dice nada sobre si tu código es correcto, solo sobre qué parte del framework estás usando.',
    'nextCoverage.links.repository': 'Código fuente, README e issues',
    'nextCoverage.links.npm': 'El paquete en npm',
    'nextCoverage.links.npmx': 'Tamaño de instalación, dependencias y descargas',
    'nextCoverage.links.sibling': 'Otra herramienta: ¿tu app tiene fugas de memoria?',
    'nextCoverage.links.report': '¿No estás de acuerdo con un grupo? Abre una issue',
    'nextCoverage.status':
        '{used, number} de {evaluated, number} APIs evaluadas en uso · {findings, plural, one {# hallazgo} other {# hallazgos}}',
    'nextCoverage.checked': 'Ejecutado con la {version} el {date}',
    'dotenvCodegen.seo.title': 'dotenv-codegen: tipos y validación desde tu .env.example',
    'dotenvCodegen.seo.description':
        'Un CLI que convierte .env.example en tipos de TypeScript, esquemas de Zod o un fichero de t3-env, y comprueba que a cada entorno no le falte nada.',
    'dotenvCodegen.pitch': 'Convierte tu .env.example en tipos y esquemas, y comprueba cada entorno contra él.',
    'dotenvCodegen.copy': 'Copiar',
    'dotenvCodegen.copied': 'Copiado',
    'dotenvCodegen.copyLabel': 'Copiar el comando {command}',
    'dotenvCodegen.sections': 'Secciones',
    'dotenvCodegen.nav.overview': 'Resumen',
    'dotenvCodegen.nav.run': 'Corrida de ejemplo',
    'dotenvCodegen.nav.check': 'Comprobación',
    'dotenvCodegen.nav.annotations': 'Anotaciones',
    'dotenvCodegen.nav.limits': 'Alcance y límites',
    'dotenvCodegen.nav.links': 'Enlaces',
    'dotenvCodegen.table.name': 'Nombre',
    'dotenvCodegen.table.type': 'Tipo',
    'dotenvCodegen.table.required': 'Obligatoria',
    'dotenvCodegen.table.where': 'Dónde',
    'dotenvCodegen.table.limits': 'Límites',
    'dotenvCodegen.table.level': 'Nivel',
    'dotenvCodegen.table.variable': 'Variable',
    'dotenvCodegen.table.line': 'En .env',
    'dotenvCodegen.table.message': 'Mensaje',
    'dotenvCodegen.required.yes': 'Sí',
    'dotenvCodegen.required.no': 'No',
    'dotenvCodegen.where.server': 'Servidor',
    'dotenvCodegen.where.browser': 'Navegador',
    'dotenvCodegen.overview.lead':
        'Todo lo que hay en <code>process.env</code> es un string que puede no estar. Esta herramienta lee el fichero donde ya apuntas tus variables y escribe el código que dice qué es cada una.',
    'dotenvCodegen.overview.generate':
        'Escribe tipos de TypeScript, esquemas de Zod, un fichero de t3-env o uno de declaración.',
    'dotenvCodegen.overview.check': 'Valida un entorno y falla si una variable falta o está mal.',
    'dotenvCodegen.overview.diff': 'Compara varios entornos, como staging y producción.',
    'dotenvCodegen.overview.contract':
        'Los tres leen el mismo contrato: <code>env.contract.mjs</code> si lo tienes, o tu <code>.env.example</code>.',
    'dotenvCodegen.run.source': 'En .env.example',
    'dotenvCodegen.run.output': 'Lo que escribe para {variable}',
    'dotenvCodegen.check.lead':
        'Las mismas variables, contra un <code>.env</code> con {count, plural, one {# problema} other {# problemas}}.',
    'dotenvCodegen.check.values':
        'El informe nombra cada variable y nunca imprime su valor. Las líneas del fichero están aquí para que veas qué estaba mal.',
    'dotenvCodegen.check.exit':
        'Sale con <code>1</code>, así que CI se para ahí. Sale con <code>2</code> cuando no puede ejecutarse, por ejemplo porque falta un fichero.',
    'dotenvCodegen.annotations.lead':
        'Un comentario encima de una variable dice lo que su valor de ejemplo no puede decir.',
    'dotenvCodegen.annotations.required': 'Si puede faltar o no.',
    'dotenvCodegen.annotations.type': 'El tipo, cuando el ejemplo no basta.',
    'dotenvCodegen.annotations.enum': 'Los únicos valores permitidos.',
    'dotenvCodegen.annotations.range': 'El rango de un número.',
    'dotenvCodegen.annotations.secret': 'Ningún informe incluye su valor.',
    'dotenvCodegen.annotations.description': 'Texto para las ayudas de tu editor.',
    'dotenvCodegen.annotations.fileTitle': 'O un fichero propio',
    'dotenvCodegen.annotations.file':
        'Cuando los comentarios no bastan, escribe <code>env.contract.mjs</code>. Los tres comandos lo usan en lugar del ejemplo.',
    'dotenvCodegen.limits.providers': 'No se conecta a tu proveedor de hosting ni cambia tus variables.',
    'dotenvCodegen.limits.dependencies':
        'No instala dependencias. Formatea la salida con Prettier solo si tu proyecto ya lo tiene.',
    'dotenvCodegen.limits.types':
        'Los tipos por sí solos no comprueban nada con la app en marcha. Para eso, usa la salida de Zod o de t3-env, o ejecuta <code>check</code> antes de desplegar.',
    'dotenvCodegen.limits.requirements': '{requirements}.',
    'dotenvCodegen.limits.version':
        'Va por la versión {version}. En <code>0.x</code> las opciones pueden cambiar entre menores, así que la corrida de esta página lleva su versión y su fecha.',
    'dotenvCodegen.links.repository': 'Código fuente, documentación e issues',
    'dotenvCodegen.links.npm': 'El paquete en npm',
    'dotenvCodegen.links.npmx': 'Tamaño de instalación, dependencias y descargas',
    'dotenvCodegen.links.sibling': 'Otra herramienta: ¿tu .env tiene lo que tu app necesita?',
    'dotenvCodegen.links.report': '¿Algo que hace mal? Abre una issue',
    'dotenvCodegen.status':
        '{variables, plural, one {# variable} other {# variables}} · {files, plural, one {# fichero escrito} other {# ficheros escritos}}',
    'dotenvCodegen.checked': 'Ejecutado con la {version} el {date}',
    'countdown.label': 'Tiempo restante hasta el {date}',
};

export default es;
