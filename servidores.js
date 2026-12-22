const token = sessionStorage.getItem('tokenAplicacion');
const botonCerrarSesion = document.getElementById('cerrar-sesion');
const listaServidores = document.getElementById('lista-servidores');
const encabezadoAcciones = document.getElementById('encabezado-acciones');
const contadorServidores = document.getElementById('contador-servidores');
const mensajePermisos = document.getElementById('mensaje-permisos');
const mensajeDirectorio = document.getElementById('mensaje-directorio');
const directorioVacio = document.getElementById('directorio-vacio');
const panelEdicion = document.getElementById('panel-edicion');
const formularioAgregar = document.getElementById('form-agregar-servidor');
const campoNombre = document.getElementById('nuevo-nombre');
const campoClave = document.getElementById('nueva-clave');
const campoServicio = document.getElementById('nuevo-servicio');
const botonAgregar = document.getElementById('boton-agregar-servidor');
const textoBotonAgregar = document.getElementById('texto-agregar-servidor');
const mensajeAgregar = document.getElementById('mensaje-agregar-servidor');
let puedeEditar = false;
let serviciosDisponibles = false;

if (!token) {
  window.location.replace('index.html');
} else {
  botonCerrarSesion.addEventListener('click', cerrarSesion);
  formularioAgregar.addEventListener('submit', agregarServidor);
  cargarDirectorio();
}

async function cargarDirectorio() {
  mensajeDirectorio.textContent = '';
  mensajeDirectorio.classList.remove('exito');
  try {
    const respuesta = await llamarAppsScript({
      accion: 'listarDirectorioServidores',
      token: token
    });

    if (!Array.isArray(respuesta.servidores) ||
        !Array.isArray(respuesta.servicios) ||
        typeof respuesta.puedeEditar !== 'boolean') {
      throw new Error('El servidor devolvió datos incompletos para el directorio.');
    }

    puedeEditar = respuesta.puedeEditar;
    panelEdicion.hidden = !puedeEditar;
    encabezadoAcciones.hidden = !puedeEditar;
    serviciosDisponibles = respuesta.servicios.length > 0;
    botonAgregar.disabled = !puedeEditar || !serviciosDisponibles;
    mensajePermisos.textContent = puedeEditar
      ? 'Tienes permiso para agregar o eliminar servidores.'
      : 'Vista de solo lectura. Solo Secretaria/o Principal puede editar este directorio.';

    llenarServicios(respuesta.servicios);
    if (puedeEditar && !serviciosDisponibles) {
      mensajeAgregar.textContent = 'No hay servicios disponibles en la hoja "servicios".';
    }
    mostrarServidores(respuesta.servidores);
    return true;
  } catch (error) {
    manejarErrorApi(error);
    puedeEditar = false;
    serviciosDisponibles = false;
    panelEdicion.hidden = true;
    encabezadoAcciones.hidden = true;
    mensajeDirectorio.textContent = error.message || 'No se pudo cargar el directorio.';
    return false;
  }
}

function llenarServicios(servicios) {
  campoServicio.replaceChildren();
  const opcionInicial = document.createElement('option');
  opcionInicial.value = '';
  opcionInicial.textContent = servicios.length
    ? '-- Selecciona un servicio --'
    : 'No hay servicios disponibles';
  campoServicio.appendChild(opcionInicial);
  campoServicio.disabled = servicios.length === 0;

  servicios.forEach((servicio) => {
    if (typeof servicio !== 'string' || !servicio.trim()) {
      throw new Error('La hoja "servicios" contiene una opción vacía o inválida.');
    }
    const opcion = document.createElement('option');
    opcion.value = servicio;
    opcion.textContent = servicio;
    campoServicio.appendChild(opcion);
  });
}

function mostrarServidores(servidores) {
  listaServidores.replaceChildren();
  contadorServidores.textContent =
    servidores.length + (servidores.length === 1 ? ' servidor' : ' servidores');
  directorioVacio.hidden = servidores.length > 0;

  servidores.forEach((servidor) => {
    if (!Number.isInteger(servidor.fila) ||
        typeof servidor.nombre !== 'string' ||
        typeof servidor.servicio !== 'string') {
      throw new Error('El servidor devolvió un registro inválido.');
    }

    const fila = document.createElement('tr');
    const celdaNombre = document.createElement('td');
    celdaNombre.textContent = servidor.nombre;
    const celdaServicio = document.createElement('td');
    celdaServicio.textContent = servidor.servicio || 'Sin servicio asignado';
    fila.append(celdaNombre, celdaServicio);

    if (puedeEditar) {
      const celdaAcciones = document.createElement('td');
      const botonEliminar = document.createElement('button');
      botonEliminar.type = 'button';
      botonEliminar.className = 'boton-eliminar-servidor';
      botonEliminar.textContent = 'Eliminar';
      botonEliminar.setAttribute('aria-label', 'Eliminar a ' + servidor.nombre);
      botonEliminar.addEventListener('click', () => eliminarServidor(servidor));
      celdaAcciones.appendChild(botonEliminar);
      fila.appendChild(celdaAcciones);
    }

    listaServidores.appendChild(fila);
  });
}

async function agregarServidor(evento) {
  evento.preventDefault();
  mensajeAgregar.textContent = '';
  mensajeAgregar.classList.remove('exito');

  if (!puedeEditar) {
    mensajeAgregar.textContent = 'Tu sesión no tiene permiso para agregar servidores.';
    return;
  }
  if (!serviciosDisponibles) {
    mensajeAgregar.textContent = 'No hay servicios disponibles para asignar.';
    return;
  }

  botonAgregar.disabled = true;
  textoBotonAgregar.textContent = 'Agregando...';
  try {
    await llamarAppsScript({
      accion: 'agregarServidor',
      token: token,
      nombre: campoNombre.value.trim(),
      clave: campoClave.value,
      servicio: campoServicio.value
    });

    formularioAgregar.reset();
    const actualizado = await cargarDirectorio();
    mensajeAgregar.textContent = actualizado
      ? 'Servidor agregado correctamente.'
      : 'Servidor agregado, pero no se pudo actualizar el directorio. Recarga la página.';
    mensajeAgregar.classList.toggle('exito', actualizado);
  } catch (error) {
    manejarErrorApi(error);
    mensajeAgregar.textContent = error.message || 'No se pudo agregar el servidor.';
  } finally {
    botonAgregar.disabled = !puedeEditar || !serviciosDisponibles;
    textoBotonAgregar.textContent = 'Agregar servidor';
  }
}

async function eliminarServidor(servidor) {
  if (!puedeEditar) {
    mensajeDirectorio.textContent = 'Tu sesión no tiene permiso para eliminar servidores.';
    return;
  }

  const confirmado = window.confirm('¿Eliminar a ' + servidor.nombre + ' de la lista de servidores?');
  if (!confirmado) {
    return;
  }

  mensajeDirectorio.textContent = '';
  mensajeDirectorio.classList.remove('exito');
  try {
    await llamarAppsScript({
      accion: 'eliminarServidor',
      token: token,
      fila: servidor.fila,
      nombre: servidor.nombre,
      servicio: servidor.servicio
    });
    const actualizado = await cargarDirectorio();
    if (actualizado) {
      mensajeDirectorio.textContent = 'Servidor eliminado correctamente.';
      mensajeDirectorio.classList.add('exito');
    }
  } catch (error) {
    manejarErrorApi(error);
    mensajeDirectorio.textContent = error.message || 'No se pudo eliminar el servidor.';
  }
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
