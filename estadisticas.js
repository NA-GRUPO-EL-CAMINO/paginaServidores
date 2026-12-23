const token = sessionStorage.getItem('tokenAplicacion');
const botonCerrarSesion = document.getElementById('cerrar-sesion');
const formularioEstadisticas = document.getElementById('form-estadisticas');
const campoFechaInicio = document.getElementById('fecha-inicio');
const campoFechaFin = document.getElementById('fecha-fin');
const selectorMetrica = document.getElementById('metrica-estadistica');
const selectorGrafico = document.getElementById('tipo-grafico');
const botonEstadisticas = document.getElementById('boton-estadisticas');
const textoBotonEstadisticas = document.getElementById('texto-boton-estadisticas');
const mensajeEstadisticas = document.getElementById('mensaje-estadisticas');
const resultadosEstadisticas = document.getElementById('resultados-estadisticas');
const contenedorGrafico = document.getElementById('contenedor-grafico');
const mensajeGrafico = document.getElementById('mensaje-grafico');
const filasEstadisticas = document.getElementById('filas-estadisticas');
const filasAnalisis = document.getElementById('filas-analisis');
const encabezadoMetrica = document.getElementById('encabezado-metrica');
const tituloGrafico = document.getElementById('titulo-grafico');
const rangoGrafico = document.getElementById('rango-grafico');
const etiquetaMetricaActiva = document.getElementById('metrica-activa');
const muestraMetricaActiva = document.querySelector('.muestra-metrica');
let diasEstadisticas = null;
let solicitudEnCurso = false;
let recargarAlTerminar = false;

const METRICAS = {
  asistentes: {
    nombre: 'Asistentes',
    concepto: 'la cantidad de asistentes',
    ejemploMedia: 'si asistieron 4, 6 y 8 personas',
    ejemploValores: [4, 6, 8],
    ejemploModaValores: [4, 6, 6, 8],
    ejemploModaValor: 6,
    unidadPromedio: 'personas',
    prefijoEjemplo: '',
    variacion: 'Muestra si la cantidad de asistentes fue parecida cada día o si cambió mucho entre reuniones.',
    totalId: 'total-asistentes',
    color: '#1f3d85',
    colorFondo: '#edf2ff'
  },
  recienLlegados: {
    nombre: 'Recién llegados',
    concepto: 'la cantidad de recién llegados',
    ejemploMedia: 'si llegaron 4, 6 y 8 personas nuevas',
    ejemploValores: [4, 6, 8],
    ejemploModaValores: [4, 6, 6, 8],
    ejemploModaValor: 6,
    unidadPromedio: 'personas nuevas',
    prefijoEjemplo: '',
    variacion: 'Muestra si la cantidad de recién llegados fue parecida cada día o si cambió mucho entre reuniones.',
    totalId: 'total-recien-llegados',
    color: '#16a995',
    colorFondo: '#e8f7f3'
  },
  septima: {
    nombre: 'Séptima',
    concepto: 'el monto de la Séptima',
    ejemploMedia: 'si se recibieron $4, $6 y $8',
    ejemploValores: [4, 6, 8],
    ejemploModaValores: [4, 6, 6, 8],
    ejemploModaValor: 6,
    unidadPromedio: '',
    prefijoEjemplo: '$',
    variacion: 'Muestra si el monto de la Séptima fue parecido cada día o si cambió mucho entre reuniones.',
    totalId: 'total-septima',
    color: '#e8a23b',
    colorFondo: '#fff4df'
  },
  aniversarios: {
    nombre: 'Aniversarios',
    concepto: 'la cantidad de aniversarios',
    ejemploMedia: 'si hubo 1, 2 y 3 aniversarios',
    ejemploValores: [1, 2, 3],
    ejemploModaValores: [1, 2, 2, 3],
    ejemploModaValor: 2,
    unidadPromedio: 'aniversarios',
    prefijoEjemplo: '',
    variacion: 'Muestra si la cantidad de aniversarios fue parecida cada día o si cambió mucho entre reuniones.',
    totalId: 'total-aniversarios',
    color: '#8a6bb6',
    colorFondo: '#f1ebf8'
  }
};

const COLORES_GRAFICO = [
  '#1f3d85',
  '#16a995',
  '#e8a23b',
  '#6c78c8',
  '#da7277',
  '#4b9fc2',
  '#8a6bb6',
  '#75a85b',
  '#a4afbd'
];

const FILAS_ANALISIS = [
  { clave: 'media', nombre: 'Promedio (media)', descripcion: (metrica) => 'Es el promedio ' + complementoDe(metrica.concepto) + ' por reunión. Por ejemplo, ' + metrica.ejemploMedia + '; el cálculo es ' + crearFormulaEjemplo(metrica, metrica.ejemploValores, metrica.ejemploValores.length, calcularSumaEjemplo(metrica) / metrica.ejemploValores.length) + '.' },
  { clave: 'errorTipico', nombre: 'Error típico', descripcion: (metrica) => 'Ayuda a ver cuánto podría variar el promedio ' + complementoDe(metrica.concepto) + '. Si el número es pequeño, el promedio suele mantenerse parecido.' },
  { clave: 'mediana', nombre: 'Mediana', descripcion: (metrica) => 'Ordena de menor a mayor los valores ' + complementoDe(metrica.concepto) + '. La mediana es el que queda en medio. Ejemplo: ' + crearListaEjemplo(metrica, metrica.ejemploValores) + ' → ' + crearValorEjemplo(metrica, metrica.ejemploValores[Math.floor(metrica.ejemploValores.length / 2)]) + '.' },
  { clave: 'moda', nombre: 'Moda', descripcion: (metrica) => 'Es el valor ' + complementoDe(metrica.concepto) + ' que más se repitió. Ejemplo: ' + crearListaEjemplo(metrica, metrica.ejemploModaValores) + ' → ' + crearValorEjemplo(metrica, metrica.ejemploModaValor) + '.' },
  { clave: 'desviacionEstandar', nombre: 'Desviación estándar', descripcion: (metrica) => metrica.variacion },
  { clave: 'varianzaMuestra', nombre: 'Varianza de la muestra', descripcion: (metrica) => 'También mide cuánto cambiaron los resultados ' + complementoDe(metrica.concepto) + '. Un número pequeño significa que fueron más parecidos entre reuniones.' },
  { clave: 'curtosis', nombre: 'Curtosis', descripcion: (metrica) => 'Ayuda a notar si algún día el resultado registrado ' + complementoDe(metrica.concepto) + ' fue muy distinto al de los demás.' },
  { clave: 'asimetria', nombre: 'Coeficiente de asimetría', descripcion: (metrica) => 'Muestra si unos pocos días tuvieron valores registrados ' + complementoDe(metrica.concepto) + ' mucho mayores o menores que lo habitual.' },
  { clave: 'rango', nombre: 'Rango', descripcion: (metrica) => 'Es la diferencia entre el valor más alto y el más bajo ' + complementoDe(metrica.concepto) + '. Ejemplo: ' + crearValorEjemplo(metrica, Math.max.apply(null, metrica.ejemploValores)) + ' − ' + crearValorEjemplo(metrica, Math.min.apply(null, metrica.ejemploValores)) + ' = ' + crearValorEjemplo(metrica, Math.max.apply(null, metrica.ejemploValores) - Math.min.apply(null, metrica.ejemploValores)) + '.' },
  { clave: 'minimo', nombre: 'Mínimo', descripcion: (metrica) => 'Es el valor más pequeño ' + complementoDe(metrica.concepto) + ' registrado en el periodo. Ejemplo: entre ' + crearListaEjemplo(metrica, metrica.ejemploValores) + ', el mínimo es ' + crearValorEjemplo(metrica, Math.min.apply(null, metrica.ejemploValores)) + '.' },
  { clave: 'maximo', nombre: 'Máximo', descripcion: (metrica) => 'Es el valor más grande ' + complementoDe(metrica.concepto) + ' registrado en el periodo. Ejemplo: entre ' + crearListaEjemplo(metrica, metrica.ejemploValores) + ', el máximo es ' + crearValorEjemplo(metrica, Math.max.apply(null, metrica.ejemploValores)) + '.' },
  { clave: 'suma', nombre: 'Suma', descripcion: (metrica) => 'Es el total al juntar los valores ' + complementoDe(metrica.concepto) + '. Ejemplo: ' + crearFormulaEjemplo(metrica, metrica.ejemploValores, null, calcularSumaEjemplo(metrica)) + '.' },
  { clave: 'cuenta', nombre: 'Cuenta', descripcion: (metrica) => 'Es cuántos días distintos con acta aportan datos ' + complementoDe(metrica.concepto) + ' en las fechas elegidas.' },
  { clave: 'confianza95', nombre: 'Nivel de confianza (95,0%)', descripcion: (metrica) => 'Es un margen de “más o menos” alrededor del promedio ' + complementoDe(metrica.concepto) + '. Un margen pequeño indica que el promedio calculado es más preciso.' }
];

function complementoDe(texto) {
  return texto.indexOf('el ') === 0 ? 'del ' + texto.slice(3) : 'de ' + texto;
}

function crearValorEjemplo(metrica, valor) {
  return metrica.prefijoEjemplo + valor;
}

function calcularSumaEjemplo(metrica) {
  return metrica.ejemploValores.reduce((total, valor) => total + valor, 0);
}

function crearListaEjemplo(metrica, valores) {
  return valores.map((valor) => crearValorEjemplo(metrica, valor)).join(', ');
}

function crearFormulaEjemplo(metrica, valores, divisor, resultado) {
  const formula = '(' + valores.map((valor) => crearValorEjemplo(metrica, valor)).join(' + ') + ')' +
    (divisor ? ' ÷ ' + divisor : '') + ' = ' + crearValorEjemplo(metrica, resultado);
  return formula + (metrica.unidadPromedio ? ' ' + metrica.unidadPromedio : '');
}

if (!token) {
  window.location.replace('index.html');
} else {
  botonCerrarSesion.addEventListener('click', cerrarSesion);
  formularioEstadisticas.addEventListener('submit', (evento) => {
    evento.preventDefault();
    cargarEstadisticas();
  });
  campoFechaInicio.addEventListener('change', actualizarPorCambioFecha);
  campoFechaFin.addEventListener('change', actualizarPorCambioFecha);
  selectorMetrica.addEventListener('change', () => {
    marcarMetricaSeleccionada(selectorMetrica.value);
    actualizarExplicaciones(selectorMetrica.value);
    renderizarResultados();
  });
  selectorGrafico.addEventListener('change', renderizarResultados);
}

function actualizarPorCambioFecha() {
  if (!campoFechaInicio.value || !campoFechaFin.value) {
    if (solicitudEnCurso) {
      recargarAlTerminar = true;
    }
    diasEstadisticas = null;
    resultadosEstadisticas.hidden = true;
    mensajeEstadisticas.textContent = 'Selecciona fecha de inicio y fecha de fin para actualizar los resultados.';
    mensajeEstadisticas.classList.remove('exito');
    return;
  }
  cargarEstadisticas();
}

async function cargarEstadisticas() {
  if (solicitudEnCurso) {
    recargarAlTerminar = true;
    return;
  }

  mensajeEstadisticas.textContent = '';
  mensajeEstadisticas.classList.remove('exito');

  const fechaInicio = campoFechaInicio.value;
  const fechaFin = campoFechaFin.value;
  diasEstadisticas = null;
  resultadosEstadisticas.hidden = true;
  if (!fechaInicio || !fechaFin) {
    mensajeEstadisticas.textContent = 'Selecciona fecha de inicio y fecha de fin.';
    return;
  }
  if (fechaInicio > fechaFin) {
    mensajeEstadisticas.textContent = 'La fecha de inicio no puede ser posterior a la fecha de fin.';
    campoFechaInicio.focus();
    return;
  }

  solicitudEnCurso = true;
  botonEstadisticas.disabled = true;
  textoBotonEstadisticas.textContent = 'Consultando…';
  try {
    const respuesta = await llamarAppsScript({
      accion: 'obtenerEstadisticas',
      token: token,
      fechaInicio: fechaInicio,
      fechaFin: fechaFin
    });

    if (!Array.isArray(respuesta.dias)) {
      throw new Error('El servidor devolvió datos incompletos para las estadísticas.');
    }
    if (campoFechaInicio.value !== fechaInicio || campoFechaFin.value !== fechaFin) {
      recargarAlTerminar = true;
      return;
    }

    diasEstadisticas = respuesta.dias.map(validarDiaEstadistico);
    resultadosEstadisticas.hidden = false;
    rangoGrafico.textContent =
      formatearFecha(fechaInicio) + ' – ' + formatearFecha(fechaFin);
    actualizarTotales();
    actualizarAnalisis();
    renderizarResultados();
    mensajeEstadisticas.textContent = diasEstadisticas.length
      ? 'Estadísticas actualizadas.'
      : 'No hay actas registradas dentro de ese periodo.';
    mensajeEstadisticas.classList.add('exito');
  } catch (error) {
    if (error.code === 'NO_AUTORIZADO') {
      sessionStorage.removeItem('tokenAplicacion');
      sessionStorage.removeItem('servidorAplicacion');
      window.location.replace('index.html');
      return;
    }
    mensajeEstadisticas.textContent = error.message || 'No se pudieron cargar las estadísticas.';
  } finally {
    solicitudEnCurso = false;
    botonEstadisticas.disabled = false;
    textoBotonEstadisticas.textContent = 'Mostrar estadísticas';
    if (recargarAlTerminar) {
      recargarAlTerminar = false;
      cargarEstadisticas();
    }
  }
}

function validarDiaEstadistico(dia) {
  if (!dia || typeof dia.fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dia.fecha)) {
    throw new Error('El servidor devolvió una fecha inválida en las estadísticas.');
  }
  Object.keys(METRICAS).forEach((metrica) => {
    if (typeof dia[metrica] !== 'number' ||
        !Number.isFinite(dia[metrica]) ||
        dia[metrica] < 0) {
      throw new Error('El servidor devolvió un valor inválido para ' + METRICAS[metrica].nombre + '.');
    }
  });
  return dia;
}

function actualizarTotales() {
  Object.keys(METRICAS).forEach((metrica) => {
    const total = diasEstadisticas.reduce((suma, dia) => suma + dia[metrica], 0);
    document.getElementById(METRICAS[metrica].totalId).textContent =
      formatearValor(metrica, total);
  });
}

function actualizarAnalisis() {
  const analisisPorMetrica = {};
  Object.keys(METRICAS).forEach((metrica) => {
    analisisPorMetrica[metrica] = calcularAnalisisDescriptivo(
      diasEstadisticas.map((dia) => dia[metrica])
    );
  });

  filasAnalisis.replaceChildren();
  FILAS_ANALISIS.forEach((estadistica) => {
    const fila = document.createElement('tr');
    const encabezado = document.createElement('th');
    encabezado.scope = 'row';
    const metricaActiva = selectorMetrica.value;
    const nombre = document.createElement('span');
    nombre.className = 'nombre-estadistica';
    nombre.textContent = estadistica.nombre;
    const ayuda = document.createElement('div');
    ayuda.className = 'ayuda-estadistica';
    const idExplicacion = 'explicacion-' + estadistica.clave;
    const botonAyuda = document.createElement('button');
    botonAyuda.type = 'button';
    botonAyuda.className = 'boton-ayuda-estadistica';
    botonAyuda.textContent = '¿Qué significa?';
    botonAyuda.setAttribute('aria-expanded', 'false');
    botonAyuda.setAttribute('aria-controls', idExplicacion);
    const descripcion = document.createElement('p');
    descripcion.id = idExplicacion;
    descripcion.className = 'explicacion-estadistica';
    descripcion.hidden = true;
    descripcion.textContent = estadistica.descripcion(METRICAS[metricaActiva]);
    botonAyuda.addEventListener('click', () => {
      const abierta = botonAyuda.getAttribute('aria-expanded') === 'true';
      botonAyuda.setAttribute('aria-expanded', String(!abierta));
      descripcion.hidden = abierta;
    });
    ayuda.append(botonAyuda, descripcion);
    encabezado.append(nombre, ayuda);
    fila.appendChild(encabezado);

    Object.keys(METRICAS).forEach((metrica) => {
      const celda = document.createElement('td');
      celda.dataset.metrica = metrica;
      if (metrica === metricaActiva) {
        celda.classList.add('metrica-seleccionada-columna');
      }
      const valor = analisisPorMetrica[metrica][estadistica.clave];
      celda.textContent = valor == null
        ? '—'
        : formatearValorAnalisis(estadistica.clave, valor);
      fila.appendChild(celda);
    });
    filasAnalisis.appendChild(fila);
  });
  marcarMetricaSeleccionada(selectorMetrica.value);
}

function actualizarExplicaciones(metrica) {
  FILAS_ANALISIS.forEach((estadistica) => {
    const descripcion = document.getElementById('explicacion-' + estadistica.clave);
    if (descripcion) {
      descripcion.textContent = estadistica.descripcion(METRICAS[metrica]);
    }
  });
}

function calcularAnalisisDescriptivo(valores) {
  const cuenta = valores.length;
  const suma = valores.reduce((total, valor) => total + valor, 0);
  const media = cuenta ? suma / cuenta : null;
  const ordenados = valores.slice().sort((primero, segundo) => primero - segundo);
  const mediana = !cuenta
    ? null
    : cuenta % 2
      ? ordenados[(cuenta - 1) / 2]
      : (ordenados[cuenta / 2 - 1] + ordenados[cuenta / 2]) / 2;
  const frecuencias = new Map();
  valores.forEach((valor) => frecuencias.set(valor, (frecuencias.get(valor) || 0) + 1));
  let moda = null;
  let frecuenciaModa = 1;
  frecuencias.forEach((frecuencia, valor) => {
    if (frecuencia > frecuenciaModa ||
        (frecuencia === frecuenciaModa && moda !== null && valor < moda)) {
      moda = valor;
      frecuenciaModa = frecuencia;
    }
  });

  let varianzaMuestra = null;
  let desviacionEstandar = null;
  let errorTipico = null;
  let asimetria = null;
  let curtosis = null;
  let confianza95 = null;
  if (cuenta > 1) {
    const sumaCuadrados = valores.reduce((total, valor) => total + Math.pow(valor - media, 2), 0);
    varianzaMuestra = sumaCuadrados / (cuenta - 1);
    desviacionEstandar = Math.sqrt(varianzaMuestra);
    errorTipico = desviacionEstandar / Math.sqrt(cuenta);
    confianza95 = valorCriticoT(0.975, cuenta - 1) * errorTipico;

    if (cuenta > 2 && desviacionEstandar > 0) {
      const sumaCubosNormalizados = valores.reduce((total, valor) =>
        total + Math.pow((valor - media) / desviacionEstandar, 3), 0);
      asimetria = cuenta * sumaCubosNormalizados / ((cuenta - 1) * (cuenta - 2));
    }
    if (cuenta > 3 && varianzaMuestra > 0) {
      const sumaCuartasNormalizadas = valores.reduce((total, valor) =>
        total + Math.pow((valor - media) / desviacionEstandar, 4), 0);
      curtosis =
        cuenta * (cuenta + 1) * sumaCuartasNormalizadas /
          ((cuenta - 1) * (cuenta - 2) * (cuenta - 3)) -
        3 * Math.pow(cuenta - 1, 2) / ((cuenta - 2) * (cuenta - 3));
    }
  }

  return {
    media: media,
    errorTipico: errorTipico,
    mediana: mediana,
    moda: moda,
    desviacionEstandar: desviacionEstandar,
    varianzaMuestra: varianzaMuestra,
    curtosis: curtosis,
    asimetria: asimetria,
    rango: cuenta ? ordenados[cuenta - 1] - ordenados[0] : null,
    minimo: cuenta ? ordenados[0] : null,
    maximo: cuenta ? ordenados[cuenta - 1] : null,
    suma: suma,
    cuenta: cuenta,
    confianza95: confianza95
  };
}

function valorCriticoT(probabilidad, gradosLibertad) {
  let inferior = 0;
  let superior = 1;
  while (distribucionT(superior, gradosLibertad) < probabilidad && superior < 1000000) {
    superior *= 2;
  }

  for (let iteracion = 0; iteracion < 80; iteracion++) {
    const medio = (inferior + superior) / 2;
    if (distribucionT(medio, gradosLibertad) < probabilidad) {
      inferior = medio;
    } else {
      superior = medio;
    }
  }
  return (inferior + superior) / 2;
}

function distribucionT(valor, gradosLibertad) {
  const x = gradosLibertad / (gradosLibertad + valor * valor);
  return 1 - 0.5 * betaRegularizada(x, gradosLibertad / 2, 0.5);
}

function betaRegularizada(x, a, b) {
  if (x <= 0) {
    return 0;
  }
  if (x >= 1) {
    return 1;
  }

  const factor = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) +
    a * Math.log(x) + b * Math.log1p(-x)
  );
  if (x < (a + 1) / (a + b + 2)) {
    return factor * fraccionContinuaBeta(x, a, b) / a;
  }
  return 1 - factor * fraccionContinuaBeta(1 - x, b, a) / b;
}

function fraccionContinuaBeta(x, a, b) {
  const maxIteraciones = 200;
  const tolerancia = 3e-14;
  const minimo = 1e-300;
  const suma = a + b;
  const aMasUno = a + 1;
  const aMenosUno = a - 1;
  let c = 1;
  let d = 1 - suma * x / aMasUno;
  if (Math.abs(d) < minimo) {
    d = minimo;
  }
  d = 1 / d;
  let resultado = d;

  for (let m = 1; m <= maxIteraciones; m++) {
    const dosM = 2 * m;
    let coeficiente = m * (b - m) * x / ((aMenosUno + dosM) * (a + dosM));
    d = 1 + coeficiente * d;
    if (Math.abs(d) < minimo) {
      d = minimo;
    }
    c = 1 + coeficiente / c;
    if (Math.abs(c) < minimo) {
      c = minimo;
    }
    d = 1 / d;
    resultado *= d * c;

    coeficiente = -(a + m) * (suma + m) * x / ((a + dosM) * (aMasUno + dosM));
    d = 1 + coeficiente * d;
    if (Math.abs(d) < minimo) {
      d = minimo;
    }
    c = 1 + coeficiente / c;
    if (Math.abs(c) < minimo) {
      c = minimo;
    }
    d = 1 / d;
    const cambio = d * c;
    resultado *= cambio;
    if (Math.abs(cambio - 1) < tolerancia) {
      break;
    }
  }
  return resultado;
}

function logGamma(valor) {
  const coeficientes = [
    676.5203681218851,
    -1259.1392167224028,
    771.3234287776531,
    -176.6150291621406,
    12.507343278686905,
    -0.13857109526572012,
    9.984369578019572e-6,
    1.5056327351493116e-7
  ];
  if (valor < 0.5) {
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * valor)) - logGamma(1 - valor);
  }
  const z = valor - 1;
  let suma = 0.9999999999998099;
  coeficientes.forEach((coeficiente, indice) => {
    suma += coeficiente / (z + indice + 1);
  });
  const t = z + coeficientes.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) +
    (z + 0.5) * Math.log(t) - t + Math.log(suma);
}

function formatearValorAnalisis(clave, valor) {
  const formato = new Intl.NumberFormat('es-MX', {
    maximumFractionDigits: clave === 'cuenta' ? 0 : 4
  }).format(valor);
  return clave === 'confianza95' ? '±' + formato : formato;
}

function renderizarResultados() {
  if (!diasEstadisticas) {
    return;
  }

  const metrica = selectorMetrica.value;
  const tipoGrafico = selectorGrafico.value;
  const nombreMetrica = METRICAS[metrica].nombre;
  marcarMetricaSeleccionada(metrica);
  tituloGrafico.textContent = nombreMetrica;
  encabezadoMetrica.textContent = 'Frecuencia de ' + nombreMetrica;
  contenedorGrafico.replaceChildren();
  mensajeGrafico.hidden = true;
  filasEstadisticas.replaceChildren();

  if (diasEstadisticas.length === 0) {
    mensajeGrafico.textContent = 'No hay datos para mostrar con las fechas seleccionadas.';
    mensajeGrafico.hidden = false;
    return;
  }

  const series = diasEstadisticas.map((dia) => ({
    fecha: dia.fecha,
    valor: dia[metrica]
  }));
  llenarTablaEstadisticas(series, metrica);

  if (tipoGrafico === 'dona') {
    renderizarDona(series, metrica, nombreMetrica);
  } else {
    renderizarGraficoCartesiano(series, metrica, nombreMetrica, tipoGrafico);
  }
}

function llenarTablaEstadisticas(series, metrica) {
  const total = series.reduce((suma, dato) => suma + dato.valor, 0);
  series.forEach((dato) => {
    const fila = document.createElement('tr');
    const fecha = document.createElement('td');
    fecha.textContent = formatearFecha(dato.fecha);
    const valor = document.createElement('td');
    valor.textContent = formatearValor(metrica, dato.valor);
    const porcentaje = document.createElement('td');
    porcentaje.textContent = formatearPorcentaje(dato.valor, total);
    fila.append(fecha, valor, porcentaje);
    filasEstadisticas.appendChild(fila);
  });
}

function renderizarGraficoCartesiano(series, metrica, nombreMetrica, tipoGrafico) {
  const ancho = 960;
  const alto = 370;
  const margen = { arriba: 24, derecha: 24, abajo: 68, izquierda: 76 };
  const anchoGrafico = ancho - margen.izquierda - margen.derecha;
  const altoGrafico = alto - margen.arriba - margen.abajo;
  const valorMaximo = Math.max(1, ...series.map((dato) => dato.valor));
  const total = series.reduce((suma, dato) => suma + dato.valor, 0);
  const svg = crearSvg(ancho, alto, nombreMetrica + ' por fecha');

  for (let indice = 0; indice <= 4; indice++) {
    const proporcion = indice / 4;
    const y = margen.arriba + altoGrafico * (1 - proporcion);
    const valor = valorMaximo * proporcion;
    svg.appendChild(crearSvgElemento('line', {
      x1: margen.izquierda,
      y1: y,
      x2: ancho - margen.derecha,
      y2: y,
      class: 'linea-cuadricula'
    }));
    svg.appendChild(crearTextoSvg(
      margen.izquierda - 10,
      y + 4,
      formatearValor(metrica, valor),
      'etiqueta-eje etiqueta-y'
    ));
  }

  const puntoX = (indice) => series.length === 1
    ? margen.izquierda + anchoGrafico / 2
    : margen.izquierda + (indice / (series.length - 1)) * anchoGrafico;
  const puntoY = (valor) => margen.arriba + altoGrafico * (1 - valor / valorMaximo);

  if (tipoGrafico === 'barras') {
    const espacio = anchoGrafico / series.length;
    const anchoBarra = Math.max(2, Math.min(42, espacio * 0.68));
    series.forEach((dato, indice) => {
      const altura = dato.valor / valorMaximo * altoGrafico;
      const barra = crearSvgElemento('rect', {
        x: puntoX(indice) - anchoBarra / 2,
        y: margen.arriba + altoGrafico - altura,
        width: anchoBarra,
        height: altura,
        rx: 4,
        class: 'barra-estadistica'
      });
      barra.appendChild(crearSvgElemento('title', {}, descripcionDatoGrafico(dato, metrica, total)));
      svg.appendChild(barra);
      if (series.length <= 12) {
        svg.appendChild(crearTextoSvg(
          puntoX(indice),
          Math.max(14, margen.arriba + altoGrafico - altura - 9),
          etiquetaDatoGrafico(dato, metrica, total),
          'etiqueta-valor-grafico'
        ));
      }
    });
  } else {
    const puntos = series.map((dato, indice) =>
      puntoX(indice) + ',' + puntoY(dato.valor)).join(' ');
    svg.appendChild(crearSvgElemento('polyline', {
      points: puntos,
      class: 'linea-estadistica'
    }));
    series.forEach((dato, indice) => {
      const punto = crearSvgElemento('circle', {
        cx: puntoX(indice),
        cy: puntoY(dato.valor),
        r: 5,
        class: 'punto-estadistica'
      });
      punto.appendChild(crearSvgElemento('title', {}, descripcionDatoGrafico(dato, metrica, total)));
      svg.appendChild(punto);
      if (series.length <= 12) {
        svg.appendChild(crearTextoSvg(
          puntoX(indice),
          Math.max(12, puntoY(dato.valor) - 12),
          etiquetaDatoGrafico(dato, metrica, total),
          'etiqueta-valor-grafico'
        ));
      }
    });
  }

  const intervaloEtiqueta = Math.max(1, Math.ceil(series.length / 12));
  series.forEach((dato, indice) => {
    if (indice % intervaloEtiqueta !== 0 && indice !== series.length - 1) {
      return;
    }
    svg.appendChild(crearTextoSvg(
      puntoX(indice),
      alto - 24,
      formatearFechaCorta(dato.fecha),
      'etiqueta-eje etiqueta-x'
    ));
  });

  contenedorGrafico.appendChild(svg);
}

function renderizarDona(series, metrica, nombreMetrica) {
  const datosPositivos = series
    .filter((dato) => dato.valor > 0)
    .sort((primero, segundo) => segundo.valor - primero.valor);
  if (datosPositivos.length === 0) {
    mensajeGrafico.textContent = 'No hay valores mayores que cero para mostrar en un gráfico de dona.';
    mensajeGrafico.hidden = false;
    return;
  }

  const principales = datosPositivos.slice(0, 8).map((dato) => ({
    etiqueta: formatearFecha(dato.fecha),
    valor: dato.valor
  }));
  if (datosPositivos.length > 8) {
    principales.push({
      etiqueta: 'Otros días (' + (datosPositivos.length - 8) + ')',
      valor: datosPositivos.slice(8).reduce((suma, dato) => suma + dato.valor, 0)
    });
  }

  const total = principales.reduce((suma, dato) => suma + dato.valor, 0);
  const colores = [METRICAS[metrica].color].concat(
    COLORES_GRAFICO.filter((color) => color !== METRICAS[metrica].color)
  );
  const svg = crearSvg(360, 360, 'Distribución de ' + nombreMetrica + ' por fecha');
  const centro = 180;
  const radioExterior = 138;
  const radioInterior = 78;
  let anguloActual = -90;

  if (principales.length === 1) {
    svg.appendChild(crearSvgElemento('circle', {
      cx: centro,
      cy: centro,
      r: radioExterior,
      class: 'segmento-dona',
      fill: colores[0]
    }));
    svg.appendChild(crearSvgElemento('circle', {
      cx: centro,
      cy: centro,
      r: radioInterior,
      fill: '#fff'
    }));
  } else {
    principales.forEach((dato, indice) => {
      const anguloSiguiente = anguloActual + dato.valor / total * 360;
      const segmento = crearSvgElemento('path', {
        d: crearRutaDona(centro, radioExterior, radioInterior, anguloActual, anguloSiguiente),
        fill: colores[indice % colores.length],
        class: 'segmento-dona'
      });
      segmento.appendChild(crearSvgElemento('title', {}, dato.etiqueta + ' — ' +
        formatearValor(metrica, dato.valor) + ' (' + formatearPorcentaje(dato.valor, total) + ')'));
      svg.appendChild(segmento);
      anguloActual = anguloSiguiente;
    });
  }

  const centroTexto = crearTextoSvg(centro, centro - 2, formatearValor(metrica, total), 'total-dona');
  centroTexto.setAttribute('dominant-baseline', 'middle');
  svg.appendChild(centroTexto);

  const distribucion = document.createElement('div');
  distribucion.className = 'distribucion-dona';
  distribucion.appendChild(svg);
  const leyenda = document.createElement('ul');
  leyenda.className = 'leyenda-dona';
  principales.forEach((dato, indice) => {
    const elemento = document.createElement('li');
    const muestra = document.createElement('span');
    muestra.className = 'muestra-dona';
    muestra.style.backgroundColor = colores[indice % colores.length];
    muestra.setAttribute('aria-hidden', 'true');
    const nombre = document.createElement('span');
    nombre.textContent = dato.etiqueta;
    const valores = document.createElement('span');
    valores.className = 'valores-leyenda-dona';
    const frecuencia = document.createElement('strong');
    frecuencia.textContent = formatearValor(metrica, dato.valor);
    const porcentaje = document.createElement('small');
    porcentaje.textContent = formatearPorcentaje(dato.valor, total);
    valores.append(frecuencia, porcentaje);
    elemento.append(muestra, nombre, valores);
    leyenda.appendChild(elemento);
  });
  distribucion.appendChild(leyenda);
  contenedorGrafico.appendChild(distribucion);
}

function marcarMetricaSeleccionada(metrica) {
  const seleccion = METRICAS[metrica];
  const tablaAnalisis = filasAnalisis.closest('table');
  etiquetaMetricaActiva.textContent = METRICAS[metrica].nombre;
  muestraMetricaActiva.style.backgroundColor = seleccion.color;
  contenedorGrafico.style.setProperty('--color-metrica', seleccion.color);
  tablaAnalisis.style.setProperty('--color-metrica', seleccion.color);
  tablaAnalisis.style.setProperty('--color-metrica-fondo', seleccion.colorFondo);
  tablaAnalisis.querySelectorAll('[data-metrica]').forEach((elemento) => {
    elemento.classList.toggle('metrica-seleccionada-columna', elemento.dataset.metrica === metrica);
  });
}

function etiquetaDatoGrafico(dato, metrica, total) {
  return formatearValor(metrica, dato.valor) + ' · ' + formatearPorcentaje(dato.valor, total);
}

function descripcionDatoGrafico(dato, metrica, total) {
  return formatearFecha(dato.fecha) + ' — Frecuencia: ' +
    formatearValor(metrica, dato.valor) + ' — Porcentaje: ' + formatearPorcentaje(dato.valor, total);
}

function formatearPorcentaje(valor, total) {
  return new Intl.NumberFormat('es-MX', {
    style: 'percent',
    maximumFractionDigits: 1
  }).format(total > 0 ? valor / total : 0);
}

function crearRutaDona(centro, radioExterior, radioInterior, anguloInicio, anguloFin) {
  const puntoPolar = (radio, angulo) => {
    const radianes = angulo * Math.PI / 180;
    return {
      x: centro + radio * Math.cos(radianes),
      y: centro + radio * Math.sin(radianes)
    };
  };
  const inicioExterior = puntoPolar(radioExterior, anguloInicio);
  const finExterior = puntoPolar(radioExterior, anguloFin);
  const inicioInterior = puntoPolar(radioInterior, anguloInicio);
  const finInterior = puntoPolar(radioInterior, anguloFin);
  const arcoGrande = anguloFin - anguloInicio > 180 ? 1 : 0;
  return [
    'M', inicioExterior.x, inicioExterior.y,
    'A', radioExterior, radioExterior, 0, arcoGrande, 1, finExterior.x, finExterior.y,
    'L', finInterior.x, finInterior.y,
    'A', radioInterior, radioInterior, 0, arcoGrande, 0, inicioInterior.x, inicioInterior.y,
    'Z'
  ].join(' ');
}

function crearSvg(ancho, alto, descripcion) {
  const svg = crearSvgElemento('svg', {
    viewBox: '0 0 ' + ancho + ' ' + alto,
    role: 'img',
    'aria-label': descripcion,
    class: 'grafico-svg'
  });
  svg.appendChild(crearSvgElemento('title', {}, descripcion));
  return svg;
}

function crearSvgElemento(nombre, atributos, texto) {
  const elemento = document.createElementNS('http://www.w3.org/2000/svg', nombre);
  Object.keys(atributos).forEach((atributo) => elemento.setAttribute(atributo, atributos[atributo]));
  if (texto != null) {
    elemento.textContent = texto;
  }
  return elemento;
}

function crearTextoSvg(x, y, texto, clase) {
  const etiqueta = crearSvgElemento('text', { x: x, y: y, class: clase }, texto);
  return etiqueta;
}

function formatearValor(metrica, valor) {
  return new Intl.NumberFormat('es-MX', {
    maximumFractionDigits: metrica === 'septima' ? 2 : 0
  }).format(valor);
}

function formatearFecha(fechaISO) {
  const partes = fechaISO.split('-').map(Number);
  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(Date.UTC(partes[0], partes[1] - 1, partes[2])));
}

function formatearFechaCorta(fechaISO) {
  const partes = fechaISO.split('-');
  return partes[2] + '/' + partes[1];
}

async function cerrarSesion() {
  botonCerrarSesion.disabled = true;
  try {
    if (token) {
      await llamarAppsScript({ accion: 'cerrarSesion', token: token });
    }
  } catch (error) {
    console.error('No se pudo revocar la sesión en el servidor.', error);
    window.alert('La sesión se cerrará en este navegador, pero no se pudo confirmar el cierre en el servidor.');
  } finally {
    sessionStorage.removeItem('tokenAplicacion');
    sessionStorage.removeItem('servidorAplicacion');
    window.location.replace('index.html');
  }
}
