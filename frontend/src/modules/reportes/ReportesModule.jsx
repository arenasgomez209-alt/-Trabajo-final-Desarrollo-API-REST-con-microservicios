import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTemaMarea } from '../../../components/theme';
import BannerEstado from '../../../components/ui/BannerEstado';
import Boton from '../../../components/ui/Boton';
import EncabezadoModulo from '../../../components/ui/EncabezadoModulo';
import TarjetaMarea from '../../../components/ui/TarjetaMarea';
import { IconReportes } from '../../../components/ui/icons';
import { descargarReportePersonasPdf } from '../../services/reportesService';

export default function ReportesModule() {
  const { colors, radii, spacing, typography } = useTemaMarea();

  const [descargando, setDescargando] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [avisoColdStart, setAvisoColdStart] = useState(false);
  const [aviso, setAviso] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  async function manejarDescarga() {
    setDescargando(true);
    setProgreso(0.08);
    setAviso(null);
    setAvisoColdStart(false);

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setAvisoColdStart(true), 4000);

    try {
      const resultado = await descargarReportePersonasPdf((p) => {
        setProgreso(Math.max(0.1, p));
      });
      setProgreso(1);
      setAviso({
        tipo: 'exito',
        texto: resultado.compartido
          ? `Reporte descargado: ${resultado.nombreArchivo}`
          : `Archivo guardado en el dispositivo (${resultado.nombreArchivo}).`
      });
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message });
      setProgreso(0);
    } finally {
      clearTimeout(timerRef.current);
      setAvisoColdStart(false);
      setDescargando(false);
    }
  }

  const porcentaje = Math.round(progreso * 100);

  return (
    <SafeAreaView style={[styles.seguro, { backgroundColor: colors.fondo }]} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xl }}>
        <View style={styles.marco}>
          <EncabezadoModulo
            icono={<IconReportes size={24} activo />}
            titulo="Reportes PDF"
            subtitulo="Generación en vivo desde el microservicio de reportes"
            colorAcento={colors.reportes}
          />

          {avisoColdStart ? (
            <BannerEstado
              tipo="aviso"
              mensaje="Despertando el servidor, esto puede tardar hasta un minuto..."
            />
          ) : null}

          {aviso ? (
            <BannerEstado
              tipo={aviso.tipo}
              mensaje={aviso.texto}
              accionTexto={aviso.tipo === 'error' ? 'Reintentar' : undefined}
              onAccion={aviso.tipo === 'error' ? manejarDescarga : undefined}
              onCerrar={() => setAviso(null)}
            />
          ) : null}

          <TarjetaMarea modulo="reportes">
            <Text style={[typography.tituloSeccion, { color: colors.texto }]}>
              Reporte general de personas
            </Text>
            <Text
              style={[
                typography.cuerpo,
                { color: colors.textoSuave, marginTop: spacing.xs, marginBottom: spacing.md }
              ]}
            >
              Descarga un documento PDF con el listado de personas activas, su edad calculada por
              el servidor, teléfonos y perfiles sociales registrados.
            </Text>

            {descargando || progreso > 0 ? (
              <View style={{ marginBottom: spacing.md }}>
                <View style={[styles.progresoCabecera, { marginBottom: spacing.xs }]}>
                  <Text style={[typography.detalle, { color: colors.textoSuave }]}>
                    {descargando ? 'Generando y descargando PDF...' : 'Descarga completada'}
                  </Text>
                  <Text style={[typography.detalle, { color: colors.texto }]}>{porcentaje}%</Text>
                </View>
                <View
                  style={[
                    styles.barraFondo,
                    {
                      backgroundColor: colors.superficieAlta,
                      borderRadius: radii.sm
                    }
                  ]}
                >
                  <View
                    style={[
                      styles.barraRelleno,
                      {
                        width: `${porcentaje}%`,
                        backgroundColor: colors.reportes,
                        borderRadius: radii.sm
                      }
                    ]}
                  />
                </View>
              </View>
            ) : null}

            <Boton
              titulo="Descargar reporte PDF"
              variante="reportes"
              icono="download-outline"
              onPress={manejarDescarga}
              cargando={descargando}
            />
          </TarjetaMarea>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  seguro: { flex: 1 },
  marco: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  progresoCabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  barraFondo: {
    height: 10,
    width: '100%',
    overflow: 'hidden'
  },
  barraRelleno: {
    height: '100%'
  }
});
