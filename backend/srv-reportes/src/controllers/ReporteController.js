import { ReporteFacade } from '../facades/ReporteFacade.js';

/**
 * Controlador de reportes PDF. Sin lógica SQL ni de formateo; delega en ReporteFacade.
 */
export class ReporteController {
  #reporteFacade;

  constructor(reporteFacade = new ReporteFacade()) {
    this.#reporteFacade = reporteFacade;
    this.descargarReportePersonas = this.descargarReportePersonas.bind(this);
  }

  async descargarReportePersonas(req, res, next) {
    try {
      const { buffer, filename } = await this.#reporteFacade.generarReporte({
        authorizationHeader: req.headers.authorization,
        correoSolicitante: req.usuario?.correo
      });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length);
      return res.status(200).send(buffer);
    } catch (err) {
      return next(err);
    }
  }
}
