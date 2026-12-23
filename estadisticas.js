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
const encabezadoMetrica = document.getElementById('encabezado-metrica');
const tituloGrafico = document.getElementById('titulo-grafico');
const rangoGrafico = document.getElementById('rango-grafico');
let diasEstadisticas = null;

const METRICAS = {
  asistentes: { nombre: 'Asistentes', totalId: 'total-asistentes' },
  recienLlegados: { nombre: 'Recién llegados', totalId: 'total-recien-llegados' },
  septima: { nombre: 'Séptima', totalId: 'total-septima' },
  aniversarios: { nombre: 'Aniversarios', totalId: 'total-aniversarios' }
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

if (!token) {
  window.location.replace('index.html');
} else {
  botonCerrarSesion.addEventListener('click', cerrarSesion);
  formularioEstadisticas.addEventListener('submit', cargarEstadisticas);
  selectorMetrica.addEventListener('change', renderizarResultados);
  selectorGrafico.addEventListener('change', renderizarResultados);
}

async function cargarEstadisticas(evento) {
  evento.preventDefault();
  mensajeEstadisticas.textContent = '';
  mensajeEstadisticas.classList.remove('exito');

  const fechaInicio = campoFechaInicio.value;
  const fechaFin = campoFechaFin.value;
  if (fechaInicio > fechaFin) {
    mensajeEstadisticas.textContent = 'La fecha de inicio no puede ser posterior a la fecha de fin.';
    campoFechaInicio.focus();
    return;
  }

  diasEstadisticas = null;
  resultadosEstadisticas.hidden = true;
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

    diasEstadisticas = respuesta.dias.map(validarDiaEstadistico);
    resultadosEstadisticas.hidden = false;
    rangoGrafico.textContent =
      formatearFecha(fechaInicio) + ' – ' + formatearFecha(fechaFin);
    actualizarTotales();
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
    botonEstadisticas.disabled = false;
    textoBotonEstadisticas.textContent = 'Mostrar estadísticas';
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

function renderizarResultados() {
  if (!diasEstadisticas) {
    return;
  }

  const metrica = selectorMetrica.value;
  const tipoGrafico = selectorGrafico.value;
  const nombreMetrica = METRICAS[metrica].nombre;
  tituloGrafico.textContent = nombreMetrica;
  encabezadoMetrica.textContent = nombreMetrica;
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
  series.forEach((dato) => {
    const fila = document.createElement('tr');
    const fecha = document.createElement('td');
    fecha.textContent = formatearFecha(dato.fecha);
    const valor = document.createElement('td');
    valor.textContent = formatearValor(metrica, dato.valor);
    fila.append(fecha, valor);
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
      barra.appendChild(crearSvgElemento('title', {}, formatearFecha(dato.fecha) + ': ' +
        formatearValor(metrica, dato.valor)));
      svg.appendChild(barra);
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
      punto.appendChild(crearSvgElemento('title', {}, formatearFecha(dato.fecha) + ': ' +
        formatearValor(metrica, dato.valor)));
      svg.appendChild(punto);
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
      fill: COLORES_GRAFICO[0]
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
        fill: COLORES_GRAFICO[indice % COLORES_GRAFICO.length],
        class: 'segmento-dona'
      });
      segmento.appendChild(crearSvgElemento('title', {}, dato.etiqueta + ': ' +
        formatearValor(metrica, dato.valor)));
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
    muestra.style.backgroundColor = COLORES_GRAFICO[indice % COLORES_GRAFICO.length];
    muestra.setAttribute('aria-hidden', 'true');
    const nombre = document.createElement('span');
    nombre.textContent = dato.etiqueta;
    const valor = document.createElement('strong');
    valor.textContent = formatearValor(metrica, dato.valor);
    elemento.append(muestra, nombre, valor);
    leyenda.appendChild(elemento);
  });
  distribucion.appendChild(leyenda);
  contenedorGrafico.appendChild(distribucion);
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
