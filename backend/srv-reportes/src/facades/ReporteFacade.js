import { GestionClient } from '../clients/GestionClient.js';
import { GestionClientTimingDecorator } from '../decorators/GestionClientTimingDecorator.js';
import { PdfGeneratorService, formatearFechaColombia } from '../services/PdfGeneratorService.js';

/**
 * Fachada de generación de reportes (patrón Facade).
 * Orquesta en un solo método `generarReporte()` la consulta HTTPS a srv-gestion,
 * el formateo de metadatos y la construcción del PDF en memoria con pdfkit.
 */
export class ReporteFacade {
  #gestionClient;
  #pdfGenerator;

  constructor(
    gestionClient = new GestionClientTimingDecorator(new GestionClient()),
    pdfGenerator = new PdfGeneratorService()
  ) {
    this.#gestionClient = gestionClient;
    this.#pdfGenerator = pdfGenerator;
  }

  /**
   * Genera el reporte PDF de personas activas reenviando el token del solicitante.
   * @param {{ authorizationHeader: string, correoSolicitante: string }} parametros
   * @returns {Promise<{ buffer: Buffer, filename: string, totalPersonas: number }>}
   */
  async generarReporte({ authorizationHeader, correoSolicitante }) {
    const personas = await this.#gestionClient.obtenerPersonasCompletas(authorizationHeader);
    const { fechaArchivo, fechaHoraTexto } = formatearFechaColombia(new Date());

    const buffer = await this.#pdfGenerator.generarPdfPersonas({
      personas,
      correoSolicitante,
      fechaHoraTexto
    });

    return {
      buffer,
      filename: `reporte_personas_${fechaArchivo}.pdf`,
      totalPersonas: personas.length
    };
  }
}
