import { Tabs } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTemaMarea } from '../../components/theme';
import {
  IconPerfil,
  IconPersonas,
  IconRedes,
  IconReportes
} from '../../components/ui/icons';

const ANCHO_MAX_BARRA = 600;

export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTemaMarea();

  const bottomInset = Math.max(insets.bottom, 8);
  const paddingHorizontal = width > ANCHO_MAX_BARRA ? (width - ANCHO_MAX_BARRA) / 2 : 0;

  const renderLabel = (titulo, colorActivo) => {
    const TabLabel = ({ focused }) => (
      <Text
        numberOfLines={1}
        style={[
          styles.etiqueta,
          { color: focused ? colorActivo : colors.textoSuave },
          focused && styles.etiquetaActiva
        ]}
      >
        {titulo}
      </Text>
    );
    return TabLabel;
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          backgroundColor: colors.superficie,
          borderTopWidth: 1,
          borderTopColor: colors.borde,
          elevation: 0,
          shadowOpacity: 0,
          paddingTop: spacing.sm,
          paddingBottom: bottomInset,
          paddingHorizontal,
          height: 64 + bottomInset
        },
        tabBarItemStyle: {
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: 48
        }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Personas',
          tabBarLabel: renderLabel('Personas', colors.personas),
          tabBarIcon: ({ focused }) => (
            <IconPersonas
              size={24}
              activo={focused}
              color={focused ? colors.personas : colors.textoSuave}
            />
          )
        }}
      />

      <Tabs.Screen
        name="redes"
        options={{
          title: 'Redes',
          tabBarLabel: renderLabel('Redes', colors.redes),
          tabBarIcon: ({ focused }) => (
            <IconRedes
              size={24}
              activo={focused}
              color={focused ? colors.redes : colors.textoSuave}
            />
          )
        }}
      />

      <Tabs.Screen
        name="reportes"
        options={{
          title: 'Reportes',
          tabBarLabel: renderLabel('Reportes', colors.reportes),
          tabBarIcon: ({ focused }) => (
            <IconReportes
              size={24}
              activo={focused}
              color={focused ? colors.reportes : colors.textoSuave}
            />
          )
        }}
      />

      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarLabel: renderLabel('Perfil', colors.primario),
          tabBarIcon: ({ focused }) => (
            <IconPerfil
              size={24}
              activo={focused}
              color={focused ? colors.primario : colors.textoSuave}
            />
          )
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  etiqueta: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2
  },
  etiquetaActiva: {
    fontWeight: '700'
  }
});
