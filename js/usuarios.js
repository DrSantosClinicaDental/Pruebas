// Usuarios (odontólogos) que comparten la app en un dispositivo. Cada uno tiene su
// propia base de datos, perfil, PIN y folios: los expedientes no se mezclan.
export const USUARIOS = [
  {
    id: 'santos', nombre: 'Dr. Sebastián R. Santos S.', db: 'expediente-dental', folio: 'DS',
    logo: 'assets/logo-drsantos-negro.png',
    perfil: {
      clinica: 'Dr. Santos Clínica Dental', odontologo: 'C.D. Sebastián Roberto Santos Sánchez', titulo: 'Cirujano Dentista',
      institucion: 'Universidad Autónoma de Ciudad Juárez', cedula: '15499482', cedulaEsp: '', especialidad: '',
      domicilio: 'Av. Plutarco Elías Calles #315, Col. Colegio, C.P. 32340, Cd. Juárez, Chih.', telefono: '', correo: '', web: '',
      responsableSanitario: 'C.D. Sebastián Roberto Santos Sánchez', avisoFuncionamiento: '', logo: '',
    },
  },
  {
    id: 'sanchez', nombre: 'Dra. Martha I. Sánchez S.', db: 'expediente-dental-msanchez', folio: 'MS',
    logo: '', // sin logo: el encabezado lleva su nombre
    perfil: { // datos tomados de su recetario impreso
      clinica: '', odontologo: 'Dra. Martha Imelda Sánchez Sapién', titulo: 'Cirujano Dentista',
      institucion: 'Universidad Autónoma de Guadalajara (U.A.G.)', cedula: '1093598', cedulaEsp: '', especialidad: '',
      domicilio: 'Plutarco Elías Calles #315 Sur, Fracc. El Colegio, Cd. Juárez, Chih.', telefono: 'Consultorio 251-9940 · Cel. (656) 638-0579',
      correo: '', web: '', responsableSanitario: '', avisoFuncionamiento: '', logo: 'none',
    },
  },
];

export function usuarioActivo() {
  const id = sessionStorage.getItem('usuario') || localStorage.getItem('usuarioFijo');
  return USUARIOS.find(u => u.id === id) || null;
}
export function entrarComo(id, recordar) {
  sessionStorage.clear();
  sessionStorage.setItem('usuario', id);
  if (recordar) localStorage.setItem('usuarioFijo', id); else localStorage.removeItem('usuarioFijo');
  location.hash = '#/'; location.reload();
}
export function cambiarUsuario() {
  sessionStorage.clear(); localStorage.removeItem('usuarioFijo');
  location.hash = '#/'; location.reload();
}
