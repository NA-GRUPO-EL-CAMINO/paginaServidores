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
const campoFecha = document.getElementById('fecha');
const fechaFormateada = document.getElementById('fecha-formateada');
const selectorFecha = campoFecha.closest('.selector-fecha');
const botonCerrarSesion = document.getElementById('cerrar-sesion');
const textoBotonGuardar = document.getElementById('guardar-texto');
let puedeGuardarActa = false;

botonCerrarSesion.addEventListener('click', cerrarSesion);
campoFecha.addEventListener('change', actualizarFechaFormateada);
actualizarFechaFormateada();

if (token) {
  radiosRecienLlegados.forEach((radio) => {
    radio.addEventListener('change', actualizarCamposRecienLlegados);
  });

  cantidadRecienLlegados.addEventListener('input', validarCantidadRecienLlegados);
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
    septima: datos.get('septima')
  };

  for (let numero = 1; numero <= 5; numero++) {
    parametros['nombre' + numero] = datos.get('nombre' + numero) || '';
  }

  try {
    const respuesta = await llamarAppsScript(parametros);
    mensajeActa.textContent = 'Acta guardada correctamente. ID: ' + respuesta.id;
    mensajeActa.classList.add('exito');
    formulario.reset();
    actualizarCamposRecienLlegados();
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
