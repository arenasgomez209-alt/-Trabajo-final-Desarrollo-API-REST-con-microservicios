import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTemaMarea } from '../../../components/theme';
import BannerEstado from '../../../components/ui/BannerEstado';
import Boton from '../../../components/ui/Boton';
import EncabezadoModulo from '../../../components/ui/EncabezadoModulo';
import TarjetaMarea from '../../../components/ui/TarjetaMarea';
import { IconReportes, IconoMarea } from '../../../components/ui/icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { descargarReportePersonasPdf } from '../../services/reportesService';
import {
  guardarUltimoPdf,
  leerCachePersonas,
  leerUltimoPdf
} from '../../utils/cacheLocal';

export default function ReportesModule() {
  const { colors, radii, spacing, typography } = useTemaMarea();

  const [descargando, setDescargando] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [etapaTexto, setEtapaTexto] = useState('');
  const [avisoColdStart, setAvisoColdStart] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [totalPersonasCache, setTotalPersonasCache] = useState(null);
  const [ultimoPdf, setUltimoPdf] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    let activo = true;
    (async () => {
      const [pers, pdfPrevio] = await Promise.all([leerCachePersonas(), leerUltimoPdf()]);
      if (!activo) return;
      if (Array.isArray(pers)) setTotalPersonasCache(pers.length);
      if (pdfPrevio) setUltimoPdf(pdfPrevio);
    })();
    return () => {
      activo = false;
      clearTimeout(timerRef.current);
    };
  }, []);

  async function manejarDescarga() {
    setDescargando(true);
    setProgreso(0.1);
    setEtapaTexto('Conectando con el servicio de reportes...');
    setAviso(null);
    setAvisoColdStart(false);

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setAvisoColdStart(true);
      setEtapaTexto('Despertando el servidor, esto puede tardar hasta un minuto...');
    }, 4000);

    try {
      const resultado = await descargarReportePersonasPdf((p) => {
        setProgreso(Math.max(0.15, p));
        setEtapaTexto('Generando y descargando PDF...');
      });
      setProgreso(1);
      setEtapaTexto('¡Listo!');
      await guardarUltimoPdf(resultado);
      setUltimoPdf({
        nombreArchivo: resultado.nombreArchivo,
        uri: resultado.uri,
        fechaIso: new Date().toISOString()
      });
      setAviso({
        tipo: 'exito',
        texto: resultado.compartido
          ? `Reporte descargado: ${resultado.nombreArchivo}`
          : `Archivo guardado en el dispositivo (${resultado.nombreArchivo}).`
      });
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message });
      setProgreso(0);
      setEtapaTexto('');
    } finally {
      clearTimeout(timerRef.current);
      setAvisoColdStart(false);
      setDescargando(false);
    }
  }

  async function reabrirUltimoPdf() {
    if (!ultimoPdf?.uri || Platform.OS === 'web') return;
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(ultimoPdf.uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Reporte de Personas (PDF)',
          UTI: 'com.adobe.pdf'
        });
      }
    } catch {
      setAviso({
        tipo: 'aviso',
        texto: 'Ese archivo temporal ya no está disponible. Descarga uno nuevo arriba.'
      });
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
            <Text maxFontSizeMultiplier={1.45} style={[typography.tituloSeccion, { color: colors.texto }]}>
              Reporte general de personas
            </Text>
            <Text
              maxFontSizeMultiplier={1.55}
              style={[
                typography.cuerpo,
                { color: colors.textoSuave, marginTop: spacing.xs, marginBottom: spacing.sm }
              ]}
            >
              Descarga un documento PDF con el listado de personas activas, su edad calculada por
              el servidor, teléfonos y perfiles sociales registrados.
            </Text>

            {totalPersonasCache !== null ? (
              <View style={[styles.resumenFila, { gap: spacing.xs, marginBottom: spacing.md }]}>
                <IconoMarea nombre="people-outline" size={16} color={colors.reportes} />
                <Text maxFontSizeMultiplier={1.45} style={[typography.detalle, { color: colors.texto }]}>
                  Registros activos conocidos: {totalPersonasCache}
                </Text>
              </View>
            ) : null}

            {descargando || progreso > 0 ? (
              <View
                accessibilityLiveRegion="polite"
                style={{ marginBottom: spacing.md }}
              >
                <View style={[styles.progresoCabecera, { marginBottom: spacing.xs }]}>
                  <Text maxFontSizeMultiplier={1.45} style={[typography.detalle, { color: colors.textoSuave, flex: 1 }]}>
                    {etapaTexto || 'Procesando...'}
                  </Text>
                  <Text maxFontSizeMultiplier={1.45} style={[typography.detalle, { color: colors.texto }]}>
                    {porcentaje}%
                  </Text>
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
              accessibilityHint="Descarga el PDF actualizado desde el servidor de reportes"
            />
          </TarjetaMarea>

          {ultimoPdf ? (
            <TarjetaMarea modulo="primario">
              <Text maxFontSizeMultiplier={1.45} style={[typography.tituloSeccion, { color: colors.texto }]}>
                Último reporte generado
              </Text>
              <Text maxFontSizeMultiplier={1.5} style={[typography.subtitulo, { color: colors.textoSuave, marginTop: spacing.xs }]}>
                {ultimoPdf.nombreArchivo}
              </Text>
              {Platform.OS !== 'web' && ultimoPdf.uri ? (
                <Boton
                  titulo="Volver a abrir o compartir"
                  variante="suave"
                  icono="share-outline"
                  onPress={reabrirUltimoPdf}
                  style={{ marginTop: spacing.sm }}
                />
              ) : null}
            </TarjetaMarea>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  seguro: { flex: 1 },
  marco: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  resumenFila: { flexDirection: 'row', alignItems: 'center' },
  progresoCabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8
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
