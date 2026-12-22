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
const camposNombres = document.getElementById('campos-nombres');

if (token) {
  radiosRecienLlegados.forEach((radio) => {
    radio.addEventListener('change', actualizarCamposRecienLlegados);
  });

  cantidadRecienLlegados.addEventListener('input', crearCamposNombres);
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

    selectCoordinador.disabled = respuesta.servidores.length === 0;
    botonGuardar.disabled = respuesta.servidores.length === 0;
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
    camposNombres.replaceChildren();
    return;
  }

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
    etiqueta.textContent = 'Nombre ' + numero;

    const entrada = document.createElement('input');
    entrada.id = 'nombre' + numero;
    entrada.name = 'nombre' + numero;
    entrada.type = 'text';
    entrada.maxLength = 60;
    entrada.autocomplete = 'off';
    entrada.required = true;
    entrada.value = nombresExistentes[entrada.name] || '';

    campo.append(etiqueta, entrada);
    camposNombres.appendChild(campo);
  }
}

async function guardarActa(evento) {
  evento.preventDefault();
  mensajeActa.textContent = '';
  mensajeActa.classList.remove('exito');
  botonGuardar.disabled = true;
  botonGuardar.textContent = 'Guardando...';

  const datos = new FormData(formulario);
  const parametros = {
    accion: 'guardarActa',
    token: token,
    fecha: datos.get('fecha'),
    coordinador: datos.get('coordinador'),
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
  } catch (error) {
    manejarErrorApi(error);
    mensajeActa.textContent = error.message || 'No se pudo guardar el acta.';
  } finally {
    botonGuardar.disabled = false;
    botonGuardar.textContent = 'Guardar acta';
  }
}

function manejarErrorApi(error) {
  if (error.code === 'NO_AUTORIZADO') {
    sessionStorage.removeItem('tokenAplicacion');
    window.location.replace('index.html');
  }
}
