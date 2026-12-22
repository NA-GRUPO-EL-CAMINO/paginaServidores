const token = sessionStorage.getItem('tokenAplicacion');

if (!token) {
  window.location.replace('index.html');
}

const formulario = document.getElementById('acta-form');
const selectCoordinador = document.getElementById('coordinador');
const mensajeServidores = document.getElementById('servidores-mensaje');
const mensajeActa = document.getElementById('acta-mensaje');
const botonGuardar = document.getElementById('guardar-acta');
const radiosRecienLlegados = document.querySelectorAll('input[name="hayRecienLlegados"]');
const grupoRecienLlegados = document.getElementById('grupo-recien-llegados');
const cantidadRecienLlegados = document.getElementById('cantidad-recien-llegados');
const errorCantidadRecienLlegados = document.getElementById('error-cantidad-recien-llegados');
const camposNombres = document.getElementById('campos-nombres');
const radiosAniversarios = document.querySelectorAll('input[name="hayAniversarios"]');
const grupoAniversarios = document.getElementById('grupo-aniversarios');
const cantidadAniversarios = document.getElementById('cantidad-aniversarios');
const errorCantidadAniversarios = document.getElementById('error-cantidad-aniversarios');
const camposAniversarios = document.getElementById('campos-aniversarios');
const campoFecha = document.getElementById('fecha');
const fechaFormateada = document.getElementById('fecha-formateada');
const selectorFecha = campoFecha.closest('.selector-fecha');
const botonCerrarSesion = document.getElementById('cerrar-sesion');
const textoBotonGuardar = document.getElementById('guardar-texto');
let puedeGuardarActa = false;

const OPCIONES_LLAVEROS = [
  { value: 'Blanco: Bienvenida', label: '🤍 Blanco: Bienvenida' },
  { value: 'Naranja: 30 días', label: '🧡 Naranja: 30 días' },
  { value: 'Verde: 60 días', label: '💚 Verde: 60 días' },
  { value: 'Rojo: 90 días', label: '❤️ Rojo: 90 días' },
  { value: 'Azul: 6 meses', label: '💙 Azul: 6 meses' },
  { value: 'Amarillo: 9 meses', label: '💛 Amarillo: 9 meses' },
  { value: 'Fosforescente: 1 año', label: '💗 Fosforescente: 1 año' },
  { value: 'Gris: 18 meses', label: '🩶 Gris: 18 meses' },
  { value: 'Negro', label: '🖤 Negro' },
  { value: 'Moneda', label: '🪙 Moneda' }
];

botonCerrarSesion.addEventListener('click', cerrarSesion);
campoFecha.addEventListener('change', actualizarFechaFormateada);
actualizarFechaFormateada();

if (token) {
  radiosRecienLlegados.forEach((radio) => {
    radio.addEventListener('change', actualizarCamposRecienLlegados);
  });

  cantidadRecienLlegados.addEventListener('input', validarCantidadRecienLlegados);
  radiosAniversarios.forEach((radio) => {
    radio.addEventListener('change', actualizarCamposAniversarios);
  });
  cantidadAniversarios.addEventListener('input', validarCantidadAniversarios);
  formulario.addEventListener('submit', guardarActa);
  cargarServidores();
}

async function cargarServidores() {
  try {
    const respuesta = await llamarAppsScript({
      accion: 'listarServidores',
      token: token
    });

    selectCoordinador.innerHTML = '';
    const opcionInicial = document.createElement('option');
    opcionInicial.value = '';
    opcionInicial.textContent = '-- Selecciona un coordinador --';
    selectCoordinador.appendChild(opcionInicial);

    respuesta.servidores.forEach((servidor) => {
      const opcion = document.createElement('option');
      opcion.value = servidor;
      opcion.textContent = servidor;
      selectCoordinador.appendChild(opcion);
    });

    if (respuesta.rol === 'servidor') {
      if (!respuesta.servidor || respuesta.servidores.indexOf(respuesta.servidor) === -1) {
        throw new Error('No se pudo identificar al servidor de esta sesión.');
      }
      selectCoordinador.value = respuesta.servidor;
      selectCoordinador.disabled = true;
      puedeGuardarActa = true;
      botonGuardar.disabled = false;
      mensajeServidores.textContent = 'El acta se guardará con tu nombre de servidor.';
    } else if (respuesta.rol === 'consulta') {
      selectCoordinador.disabled = respuesta.servidores.length === 0;
      botonGuardar.disabled = true;
      mensajeServidores.textContent = 'Acceso de consulta: puedes ver el formulario, pero no enviar ni guardar actas.';
      mensajeServidores.classList.add('info');
    } else {
      throw new Error('El servidor devolvió un rol no reconocido.');
    }

    if (respuesta.servidores.length === 0) {
      mensajeServidores.textContent = 'No hay servidores con nombre en la columna A.';
    }
  } catch (error) {
    manejarErrorApi(error);
    mensajeServidores.textContent = error.message || 'No se pudieron cargar los servidores.';
  }
}

function actualizarCamposRecienLlegados() {
  const seleccionado = document.querySelector('input[name="hayRecienLlegados"]:checked');
  const hayRecienLlegados = seleccionado && seleccionado.value === 'si';
  grupoRecienLlegados.hidden = !hayRecienLlegados;
  cantidadRecienLlegados.required = Boolean(hayRecienLlegados);

  if (!hayRecienLlegados) {
    cantidadRecienLlegados.value = '';
    cantidadRecienLlegados.setCustomValidity('');
    errorCantidadRecienLlegados.textContent = '';
    camposNombres.replaceChildren();
    return;
  }

  validarCantidadRecienLlegados();
}

function validarCantidadRecienLlegados() {
  const cantidad = Number(cantidadRecienLlegados.value);
  const valorIngresado = cantidadRecienLlegados.value !== '';
  const cantidadInvalida =
    cantidadRecienLlegados.validity.badInput ||
    (valorIngresado && (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 5));

  if (cantidadInvalida) {
    cantidadRecienLlegados.value = '';
    cantidadRecienLlegados.setCustomValidity('Ingresa un número entero entre 1 y 5.');
    errorCantidadRecienLlegados.textContent = 'Ese valor no es válido. Ingresa un número entero entre 1 y 5.';
    camposNombres.replaceChildren();
    return;
  }

  cantidadRecienLlegados.setCustomValidity('');
  errorCantidadRecienLlegados.textContent = '';
  crearCamposNombres();
}

function crearCamposNombres() {
  const cantidad = Number(cantidadRecienLlegados.value);
  const nombresExistentes = {};
  camposNombres.querySelectorAll('input').forEach((entrada) => {
    nombresExistentes[entrada.name] = entrada.value;
  });
  camposNombres.replaceChildren();

  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 5) {
    return;
  }

  for (let numero = 1; numero <= cantidad; numero++) {
    const campo = document.createElement('div');
    campo.className = 'campo';

    const etiqueta = document.createElement('label');
    etiqueta.htmlFor = 'nombre' + numero;
    etiqueta.textContent = 'Recién llegado ' + numero;
    const indicadorObligatorio = document.createElement('span');
    indicadorObligatorio.textContent = ' *';
    etiqueta.appendChild(indicadorObligatorio);

    const entrada = document.createElement('input');
    entrada.id = 'nombre' + numero;
    entrada.name = 'nombre' + numero;
    entrada.type = 'text';
    entrada.maxLength = 60;
    entrada.autocomplete = 'off';
    entrada.required = true;
    entrada.value = nombresExistentes[entrada.name] || '';
    entrada.addEventListener('input', () => entrada.setCustomValidity(''));

    campo.append(etiqueta, entrada);
    camposNombres.appendChild(campo);
  }
}

function actualizarCamposAniversarios() {
  const seleccionado = document.querySelector('input[name="hayAniversarios"]:checked');
  const hayAniversarios = seleccionado && seleccionado.value === 'si';
  grupoAniversarios.hidden = !hayAniversarios;
  cantidadAniversarios.required = Boolean(hayAniversarios);

  if (!hayAniversarios) {
    cantidadAniversarios.value = '';
    cantidadAniversarios.setCustomValidity('');
    errorCantidadAniversarios.textContent = '';
    camposAniversarios.replaceChildren();
    return;
  }

  validarCantidadAniversarios();
}

function validarCantidadAniversarios() {
  const cantidad = Number(cantidadAniversarios.value);
  const valorIngresado = cantidadAniversarios.value !== '';
  const cantidadInvalida =
    cantidadAniversarios.validity.badInput ||
    (valorIngresado && (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 5));

  if (cantidadInvalida) {
    cantidadAniversarios.value = '';
    cantidadAniversarios.setCustomValidity('Ingresa un número entero entre 1 y 5.');
    errorCantidadAniversarios.textContent = 'Ese valor no es válido. Ingresa un número entero entre 1 y 5.';
    camposAniversarios.replaceChildren();
    return;
  }

  cantidadAniversarios.setCustomValidity('');
  errorCantidadAniversarios.textContent = '';
  crearCamposAniversarios();
}

function crearCamposAniversarios() {
  const cantidad = Number(cantidadAniversarios.value);
  const valoresExistentes = {};
  camposAniversarios.querySelectorAll('input, select').forEach((entrada) => {
    valoresExistentes[entrada.name] = entrada.value;
  });
  camposAniversarios.replaceChildren();

  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 5) {
    return;
  }

  for (let numero = 1; numero <= cantidad; numero++) {
    const tarjeta = document.createElement('section');
    tarjeta.className = 'item-aniversario';

    const titulo = document.createElement('h3');
    titulo.textContent = 'Aniversario ' + numero;

    const campos = document.createElement('div');
    campos.className = 'campos-aniversario';

    const campoNombre = document.createElement('div');
    campoNombre.className = 'campo';
    const etiquetaNombre = document.createElement('label');
    etiquetaNombre.htmlFor = 'aniversario' + numero;
    etiquetaNombre.textContent = 'Nombre de la persona';
    agregarIndicadorObligatorio(etiquetaNombre);

    const entradaNombre = document.createElement('input');
    entradaNombre.id = 'aniversario' + numero;
    entradaNombre.name = 'aniversario' + numero;
    entradaNombre.type = 'text';
    entradaNombre.maxLength = 60;
    entradaNombre.autocomplete = 'off';
    entradaNombre.required = true;
    entradaNombre.value = valoresExistentes[entradaNombre.name] || '';
    entradaNombre.addEventListener('input', () => entradaNombre.setCustomValidity(''));
    campoNombre.append(etiquetaNombre, entradaNombre);

    const campoLlavero = document.createElement('div');
    campoLlavero.className = 'campo';
    const etiquetaLlavero = document.createElement('label');
    etiquetaLlavero.htmlFor = 'llavero' + numero;
    etiquetaLlavero.textContent = 'Llavero';
    agregarIndicadorObligatorio(etiquetaLlavero);

    const selectLlavero = document.createElement('select');
    selectLlavero.id = 'llavero' + numero;
    selectLlavero.name = 'llavero' + numero;
    selectLlavero.required = true;

    const opcionInicial = document.createElement('option');
    opcionInicial.value = '';
    opcionInicial.textContent = '-- Selecciona un llavero --';
    selectLlavero.appendChild(opcionInicial);
    OPCIONES_LLAVEROS.forEach((opcion) => {
      const elemento = document.createElement('option');
      elemento.value = opcion.value;
      elemento.textContent = opcion.label;
      selectLlavero.appendChild(elemento);
    });
    selectLlavero.value = valoresExistentes[selectLlavero.name] || '';
    campoLlavero.append(etiquetaLlavero, selectLlavero);

    const campoTiempo = document.createElement('div');
    campoTiempo.className = 'campo campo-tiempo-aniversario';
    campoTiempo.hidden = true;

    const etiquetaTiempo = document.createElement('label');
    etiquetaTiempo.htmlFor = 'tiempoAniversario' + numero;
    etiquetaTiempo.textContent = 'Tiempo de aniversario (años)';
    agregarIndicadorObligatorio(etiquetaTiempo);

    const entradaTiempo = document.createElement('input');
    entradaTiempo.id = 'tiempoAniversario' + numero;
    entradaTiempo.name = 'tiempoAniversario' + numero;
    entradaTiempo.type = 'number';
    entradaTiempo.min = '1';
    entradaTiempo.step = '1';
    entradaTiempo.placeholder = 'Ej. 2';
    entradaTiempo.value = valoresExistentes[entradaTiempo.name] || '';
    entradaTiempo.addEventListener('input', () => entradaTiempo.setCustomValidity(''));
    campoTiempo.append(etiquetaTiempo, entradaTiempo);

    const actualizarTiempo = () => {
      const requiereTiempo = selectLlavero.value === 'Negro' || selectLlavero.value === 'Moneda';
      campoTiempo.hidden = !requiereTiempo;
      entradaTiempo.required = requiereTiempo;
      if (!requiereTiempo) {
        entradaTiempo.value = '';
        entradaTiempo.setCustomValidity('');
      }
    };
    selectLlavero.addEventListener('change', actualizarTiempo);
    actualizarTiempo();

    campos.append(campoNombre, campoLlavero, campoTiempo);
    tarjeta.append(titulo, campos);
    camposAniversarios.appendChild(tarjeta);
  }
}

function agregarIndicadorObligatorio(etiqueta) {
  const indicador = document.createElement('span');
  indicador.textContent = ' *';
  etiqueta.appendChild(indicador);
}

async function guardarActa(evento) {
  evento.preventDefault();
  if (!puedeGuardarActa) {
    mensajeActa.textContent = 'Tu tipo de acceso no permite guardar actas.';
    return;
  }

  const seleccionado = document.querySelector('input[name="hayRecienLlegados"]:checked');
  if (seleccionado && seleccionado.value === 'si') {
    const cantidad = Number(cantidadRecienLlegados.value);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 5) {
      cantidadRecienLlegados.value = '';
      cantidadRecienLlegados.setCustomValidity('Ingresa un número entero entre 1 y 5.');
      errorCantidadRecienLlegados.textContent = 'Ese valor no es válido. Ingresa un número entero entre 1 y 5.';
      cantidadRecienLlegados.reportValidity();
      camposNombres.replaceChildren();
      return;
    }

    const entradasNombre = camposNombres.querySelectorAll('input');
    for (const entrada of entradasNombre) {
      const nombre = entrada.value.trim();
      if (!nombre) {
        entrada.setCustomValidity('Escribe el nombre de la persona recién llegada.');
        entrada.reportValidity();
        return;
      }
      entrada.setCustomValidity('');
      entrada.value = nombre;
    }
  }

  const seleccionadoAniversarios = document.querySelector('input[name="hayAniversarios"]:checked');
  if (seleccionadoAniversarios && seleccionadoAniversarios.value === 'si') {
    const cantidad = Number(cantidadAniversarios.value);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 5) {
      cantidadAniversarios.value = '';
      cantidadAniversarios.setCustomValidity('Ingresa un número entero entre 1 y 5.');
      errorCantidadAniversarios.textContent = 'Ese valor no es válido. Ingresa un número entero entre 1 y 5.';
      cantidadAniversarios.reportValidity();
      camposAniversarios.replaceChildren();
      return;
    }

    for (let numero = 1; numero <= cantidad; numero++) {
      const nombre = document.getElementById('aniversario' + numero);
      const llavero = document.getElementById('llavero' + numero);
      const tiempo = document.getElementById('tiempoAniversario' + numero);
      const nombreLimpio = nombre.value.trim();

      if (!nombreLimpio) {
        nombre.setCustomValidity('Escribe el nombre de la persona que celebra el aniversario.');
        nombre.reportValidity();
        return;
      }
      nombre.setCustomValidity('');
      nombre.value = nombreLimpio;

      if (llavero.value === 'Negro' || llavero.value === 'Moneda') {
        const anios = Number(tiempo.value);
        if (!/^\d+$/.test(tiempo.value) || !Number.isSafeInteger(anios) || anios < 1) {
          tiempo.setCustomValidity('Ingresa los años del aniversario como un número entero mayor que cero.');
          tiempo.reportValidity();
          return;
        }
        tiempo.setCustomValidity('');
      }
    }
  }

  mensajeActa.textContent = '';
  mensajeActa.classList.remove('exito');
  botonGuardar.disabled = true;
  textoBotonGuardar.textContent = 'Guardando...';

  const datos = new FormData(formulario);
  const parametros = {
    accion: 'guardarActa',
    token: token,
    fecha: datos.get('fecha'),
    coordinador: selectCoordinador.value,
    asistentes: datos.get('asistentes'),
    hayRecienLlegados: datos.get('hayRecienLlegados'),
    cantidadRecienLlegados: datos.get('cantidadRecienLlegados') || '0',
    hayAniversarios: datos.get('hayAniversarios'),
    cantidadAniversarios: datos.get('cantidadAniversarios') || '0',
    septima: datos.get('septima')
  };

  for (let numero = 1; numero <= 5; numero++) {
    parametros['nombre' + numero] = datos.get('nombre' + numero) || '';
    parametros['aniversario' + numero] = datos.get('aniversario' + numero) || '';
    parametros['llavero' + numero] = datos.get('llavero' + numero) || '';
    parametros['tiempoAniversario' + numero] = datos.get('tiempoAniversario' + numero) || '';
  }

  try {
    const respuesta = await llamarAppsScript(parametros);
    mensajeActa.textContent = 'Acta guardada correctamente. ID: ' + respuesta.id;
    mensajeActa.classList.add('exito');
    const coordinadorGuardado = selectCoordinador.value;
    formulario.reset();
    selectCoordinador.value = coordinadorGuardado;
    actualizarCamposRecienLlegados();
    actualizarCamposAniversarios();
    actualizarFechaFormateada();
  } catch (error) {
    manejarErrorApi(error);
    mensajeActa.textContent = error.message || 'No se pudo guardar el acta.';
  } finally {
    botonGuardar.disabled = !puedeGuardarActa;
    textoBotonGuardar.textContent = 'Guardar acta';
  }
}

function actualizarFechaFormateada() {
  if (!campoFecha.value) {
    selectorFecha.classList.add('sin-fecha');
    fechaFormateada.textContent = 'Selecciona una fecha';
    return;
  }

  const partes = campoFecha.value.split('-').map(Number);
  const fecha = new Date(partes[0], partes[1] - 1, partes[2], 12);
  const dia = new Intl.DateTimeFormat('es-ES', { weekday: 'long' }).format(fecha);
  const mes = new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(fecha).toLocaleLowerCase('es-ES');
  const capitalizar = (texto) => texto.charAt(0).toLocaleUpperCase('es-ES') + texto.slice(1);

  selectorFecha.classList.remove('sin-fecha');
  fechaFormateada.textContent =
    capitalizar(dia) + ', ' + partes[2] + ' - ' + mes + ' - ' + partes[0];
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
    window.location.replace('index.html');
  }
}

function manejarErrorApi(error) {
  if (error.code === 'NO_AUTORIZADO') {
    sessionStorage.removeItem('tokenAplicacion');
    window.location.replace('index.html');
  }
}
