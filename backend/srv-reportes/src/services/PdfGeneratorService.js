import PDFDocument from 'pdfkit';

/**
 * Formatea fecha y hora en zona horaria de Colombia (America/Bogota).
 * @param {Date} fecha
 * @returns {{ fechaArchivo: string, fechaHoraTexto: string }}
 */
export function formatearFechaColombia(fecha = new Date()) {
  const fechaArchivo = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(fecha);

  const fechaHoraTexto = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    dateStyle: 'long',
    timeStyle: 'short'
  }).format(fecha);

  return { fechaArchivo, fechaHoraTexto };
}

/**
 * Servicio generador de documentos PDF usando el paquete de npm `pdfkit`.
 * Trabaja 100% en memoria (Buffer), sin escribir archivos en disco.
 */
export class PdfGeneratorService {
  /**
   * Genera el Buffer del PDF de personal activo.
   * @param {{ personas: Array<object>, correoSolicitante: string, fechaHoraTexto: string }} datos
   * @returns {Promise<Buffer>}
   */
  generarPdfPersonas({ personas, correoSolicitante, fechaHoraTexto }) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          margins: { top: 45, bottom: 55, left: 45, right: 45 },
          bufferPages: true,
          info: {
            Title: 'Reporte de Personal Registrado',
            Author: 'Microservicio de Reportes - SENA'
          }
        });

        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err) => reject(err));

        const anchoUtil = doc.page.width - doc.page.margins.left - doc.page.margins.right;
        const limiteInferior = doc.page.height - doc.page.margins.bottom - 15;

        this.#dibujarEncabezado(doc, anchoUtil, {
          fechaHoraTexto,
          correoSolicitante,
          totalPersonas: personas.length
        });

        if (personas.length === 0) {
          doc.moveDown(1);
          doc
            .roundedRect(doc.page.margins.left, doc.y, anchoUtil, 54, 6)
            .fillAndStroke('#F3F4F6', '#D1D5DB');
          doc
            .fillColor('#374151')
            .font('Helvetica-Bold')
            .fontSize(12)
            .text('Sin registros de personal activo.', doc.page.margins.left + 16, doc.y + 18, {
              width: anchoUtil - 32,
              align: 'center'
            });
        } else {
          for (let i = 0; i < personas.length; i++) {
            this.#dibujarPersona(doc, personas[i], i + 1, anchoUtil, limiteInferior);
          }
        }

        // Paginación "Página X de Y" al pie de cada página
        const rango = doc.bufferedPageRange();
        const totalPaginas = rango.count;
        for (let i = 0; i < totalPaginas; i++) {
          doc.switchToPage(rango.start + i);
          const yPie = doc.page.height - 35;
          doc
            .moveTo(doc.page.margins.left, yPie - 8)
            .lineTo(doc.page.width - doc.page.margins.right, yPie - 8)
            .strokeColor('#E5E7EB')
            .lineWidth(0.7)
            .stroke();

          doc
            .fillColor('#6B7280')
            .font('Helvetica')
            .fontSize(9)
            .text(`Página ${i + 1} de ${totalPaginas}`, doc.page.margins.left, yPie, {
              width: anchoUtil,
              align: 'right',
              lineBreak: false
            });
        }

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }

  #asegurarEspacio(doc, altoRequerido, limiteInferior) {
    if (doc.y + altoRequerido > limiteInferior) {
      doc.addPage();
    }
  }

  #dibujarEncabezado(doc, anchoUtil, { fechaHoraTexto, correoSolicitante, totalPersonas }) {
    const x = doc.page.margins.left;
    const yInicio = doc.y;

    doc.roundedRect(x, yInicio, anchoUtil, 78, 6).fill('#1E3A8A');

    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(17)
      .text('Reporte de Personal Registrado', x + 16, yInicio + 14, { width: anchoUtil - 32 });

    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#DBEAFE')
      .text(`Generado: ${fechaHoraTexto}`, x + 16, yInicio + 38, { width: anchoUtil - 32 })
      .text(`Solicitado por: ${correoSolicitante || 'No disponible'}`, x + 16, yInicio + 51, {
        width: anchoUtil - 32
      });

    doc.y = yInicio + 88;

    doc
      .fillColor('#111827')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(`Total de personas activas: ${totalPersonas}`, x, doc.y);

    doc.moveDown(0.6);
  }

  #dibujarPersona(doc, persona, numeroOrden, anchoUtil, limiteInferior) {
    const x = doc.page.margins.left;
    const nombreCompleto = `${persona.nombre || ''} ${persona.apellido || ''}`.trim();
    const fechaNacimiento = persona.fecha_nacimiento || 'No registrada';
    const edad = persona.edad !== undefined && persona.edad !== null ? `${persona.edad} años` : 'N/D';
    const ciudad = persona.ciudad || 'No registrada';

    const telefonos = Array.isArray(persona.telefonos) ? persona.telefonos : [];
    const perfiles = Array.isArray(persona.perfiles) ? persona.perfiles : [];

    // Garantiza que la cabecera de la persona no quede huérfana al final de la página
    this.#asegurarEspacio(doc, 95, limiteInferior);

    const yEncabezado = doc.y;
    doc.roundedRect(x, yEncabezado, anchoUtil, 24, 4).fill('#EFF6FF');
    doc
      .fillColor('#1E40AF')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(`${numeroOrden}. ${nombreCompleto}`, x + 10, yEncabezado + 6, {
        width: anchoUtil - 20
      });

    doc.y = yEncabezado + 30;

    doc
      .fillColor('#374151')
      .font('Helvetica')
      .fontSize(9.5)
      .text(
        `Fecha de nacimiento: ${fechaNacimiento}   |   Edad: ${edad}   |   Ciudad: ${ciudad}`,
        x + 10,
        doc.y,
        { width: anchoUtil - 20 }
      );

    doc.moveDown(0.4);

    // Sección Teléfonos
    this.#asegurarEspacio(doc, 32, limiteInferior);
    doc.fillColor('#111827').font('Helvetica-Bold').fontSize(9.5).text('Teléfonos:', x + 10, doc.y);

    if (telefonos.length === 0) {
      doc.fillColor('#6B7280').font('Helvetica-Oblique').fontSize(9.5).text('Sin registros', x + 22, doc.y);
    } else {
      for (const tel of telefonos) {
        const estadoTel = Number(tel.activo) === 1 ? 'Activo' : 'Inactivo';
        const linea = `• ${tel.numero} (${tel.tipo}) — ${estadoTel}`;
        const alto = doc.heightOfString(linea, { width: anchoUtil - 30 });
        this.#asegurarEspacio(doc, alto + 4, limiteInferior);
        doc.fillColor('#374151').font('Helvetica').fontSize(9.5).text(linea, x + 22, doc.y, {
          width: anchoUtil - 30
        });
      }
    }

    doc.moveDown(0.3);

    // Sección Perfiles sociales
    this.#asegurarEspacio(doc, 32, limiteInferior);
    doc
      .fillColor('#111827')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('Perfiles sociales:', x + 10, doc.y);

    if (perfiles.length === 0) {
      doc.fillColor('#6B7280').font('Helvetica-Oblique').fontSize(9.5).text('Sin registros', x + 22, doc.y);
    } else {
      for (const perf of perfiles) {
        const red = perf.red_social || `Red #${perf.red_social_id}`;
        const linea = `• ${red}: ${perf.url_perfil}`;
        const alto = doc.heightOfString(linea, { width: anchoUtil - 30 });
        this.#asegurarEspacio(doc, alto + 4, limiteInferior);
        doc.fillColor('#374151').font('Helvetica').fontSize(9.5).text(linea, x + 22, doc.y, {
          width: anchoUtil - 30
        });
      }
    }

    doc.moveDown(0.5);
    doc
      .moveTo(x, doc.y)
      .lineTo(x + anchoUtil, doc.y)
      .strokeColor('#E5E7EB')
      .lineWidth(0.7)
      .stroke();
    doc.moveDown(0.7);
  }
}
