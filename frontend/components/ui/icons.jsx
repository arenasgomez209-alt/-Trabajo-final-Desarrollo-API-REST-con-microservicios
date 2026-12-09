import Ionicons from '@expo/vector-icons/Ionicons';
import { useTemaMarea } from '../theme';

export function IconPersonas({ color, size = 24, activo = false }) {
  const { colors } = useTemaMarea();
  return (
    <Ionicons
      name={activo ? 'people' : 'people-outline'}
      size={size}
      color={color || colors.personas}
    />
  );
}

export function IconTelefonos({ color, size = 22, activo = false }) {
  const { colors } = useTemaMarea();
  return (
    <Ionicons
      name={activo ? 'call' : 'call-outline'}
      size={size}
      color={color || colors.telefonos}
    />
  );
}

export function IconRedes({ color, size = 24, activo = false }) {
  const { colors } = useTemaMarea();
  return (
    <Ionicons
      name={activo ? 'share-social' : 'share-social-outline'}
      size={size}
      color={color || colors.redes}
    />
  );
}

export function IconReportes({ color, size = 24, activo = false }) {
  const { colors } = useTemaMarea();
  return (
    <Ionicons
      name={activo ? 'document-text' : 'document-text-outline'}
      size={size}
      color={color || colors.reportes}
    />
  );
}

export function IconPerfil({ color, size = 24, activo = false }) {
  const { colors } = useTemaMarea();
  return (
    <Ionicons
      name={activo ? 'person-circle' : 'person-circle-outline'}
      size={size}
      color={color || colors.primario}
    />
  );
}

export function IconoMarea({ nombre, color, size = 22 }) {
  const { colors } = useTemaMarea();
  return <Ionicons name={nombre} size={size} color={color || colors.texto} />;
}
