export default {
  nombre: 'Cuenta',
  esquema: 'authentication',
  tabla: 'cuenta',
  llavePrimaria: 'id',
  columnas: ['id', 'correo', 'nombre', 'password_hash', 'verificada', 'creado_en'],
  camposProtegidos: ['password_hash', 'password'],
  camposControlados: ['id', 'verificada', 'creado_en'],
  campos: {
    correo: {
      tipo: 'email',
      requerido: true,
      maxLength: 150,
      mensajeTipo: 'El correo electrónico debe tener un formato válido y sin espacios'
    },
    nombre: {
      tipo: 'string',
      requerido: true,
      maxLength: 100
    },
    password: {
      tipo: 'password',
      requerido: true,
      mensajeTipo: 'La contraseña debe tener mínimo 8 caracteres, con mayúscula, minúscula y número'
    },
    verificada: {
      tipo: 'boolean',
      soloLectura: true
    }
  },
  mensajesError: {
    validacion: 'Datos inválidos para la cuenta'
  }
};
