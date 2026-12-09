import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { obtenerTokenSeguro } from '../utils/almacenamiento';
import { URLS_SERVICIOS, construirErrorUsuario, reportesApi } from './httpClient';

function obtenerFechaHoyISO() {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function extraerNombreArchivo(contentDisposition, fallback) {
  if (!contentDisposition) return fallback;
  const match = String(contentDisposition).match(/filename="?([^"]+)"?/i);
  return match?.[1] || fallback;
}

/**
 * Descarga el reporte PDF de srv-reportes con progreso, lo guarda y abre la hoja nativa de compartir.
 */
export async function descargarReportePersonasPdf(onProgreso) {
  const nombrePorDefecto = `reporte_personas_${obtenerFechaHoyISO()}.pdf`;

  if (Platform.OS === 'web') {
    try {
      const resp = await reportesApi.get('/api/reportes/personas', {
        responseType: 'blob',
        onDownloadProgress: (evento) => {
          if (typeof onProgreso === 'function' && evento.total) {
            onProgreso(Math.min(1, evento.loaded / evento.total));
          }
        }
      });

      const nombreArchivo = extraerNombreArchivo(
        resp.headers?.['content-disposition'],
        nombrePorDefecto
      );
      const blob = new Blob([resp.data], { type: 'application/pdf' });
      const urlBlob = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = urlBlob;
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(urlBlob), 5000);

      if (typeof onProgreso === 'function') onProgreso(1);
      return { nombreArchivo, uri: urlBlob, compartido: true };
    } catch (error) {
      if (error?.status) throw error;
      throw construirErrorUsuario(error);
    }
  }

  const jwt = await obtenerTokenSeguro();
  if (!jwt) {
    throw new Error('Debes iniciar sesión para descargar el reporte PDF.');
  }

  if (!URLS_SERVICIOS.reportes) {
    throw new Error('Falta configurar la URL del servicio de reportes en .env.');
  }

  const endpoint = `${URLS_SERVICIOS.reportes}/api/reportes/personas`;
  const destino = new File(Paths.cache, nombrePorDefecto);

  try {
    const archivo = await File.downloadFileAsync(endpoint, destino, {
      headers: { Authorization: `Bearer ${jwt}` },
      idempotent: true,
      onProgress: (data) => {
        if (typeof onProgreso === 'function' && data.totalBytes > 0) {
          onProgreso(Math.min(1, data.bytesWritten / data.totalBytes));
        }
      }
    });

    if (typeof onProgreso === 'function') onProgreso(1);

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(archivo.uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Reporte de Personas (PDF)',
        UTI: 'com.adobe.pdf'
      });
      return { nombreArchivo: nombrePorDefecto, uri: archivo.uri, compartido: true };
    }

    if (await File.canPreview(archivo)) {
      await File.preview(archivo, { title: 'Reporte de Personas' });
      return { nombreArchivo: nombrePorDefecto, uri: archivo.uri, compartido: true };
    }

    return { nombreArchivo: nombrePorDefecto, uri: archivo.uri, compartido: false };
  } catch (error) {
    const msg = String(error?.message || '');
    if (msg.includes('401')) {
      throw new Error('Tu sesión venció. Inicia sesión nuevamente para descargar el reporte.');
    }
    if (msg.includes('502') || msg.includes('503')) {
      throw new Error('El servicio de reportes o gestión está despertando. Intenta de nuevo en unos segundos.');
    }
    throw new Error('No se pudo descargar el reporte PDF. Verifica tu conexión e intenta nuevamente.');
  }
}
