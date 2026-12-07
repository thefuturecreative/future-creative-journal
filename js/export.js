/* ==========================================================================
   Export — the two-page PDF and the JSON record.
   Both are produced entirely in the student's browser. Nothing (text or
   image) is ever sent to an external service.

   PDF: the browser's own "Save as PDF" prints the two publication pages
   exactly as previewed. Text stays selectable, type and icons stay sharp,
   resource links stay clickable, and the suggested file name is
   FutureCreative_YYYY-MM_Domain.pdf.
   ========================================================================== */
window.FC = window.FC || {};

FC.exporter = (function () {
  var S = FC.state;

  function pdfFileName() { return S.fileStem() + '.pdf'; }
  function jsonFileName() { return S.fileStem() + '.json'; }

  /* Opens the print dialog with only the two pages; resolves when it closes. */
  function generatePdf() {
    return new Promise(function (resolve) {
      var oldTitle = document.title;
      var done = false;
      var finish = function () {
        if (done) return;
        done = true;
        document.title = oldTitle;
        document.body.classList.remove('is-printing');
        window.removeEventListener('afterprint', finish);
        resolve({ implemented: true, fileName: pdfFileName() });
      };
      /* Most browsers use the document title as the suggested PDF file name. */
      document.title = S.fileStem();
      document.body.classList.add('is-printing');
      window.addEventListener('afterprint', finish);
      /* Let the image and fonts settle before the print snapshot. */
      var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      var img = document.querySelector('#publication-2 img');
      var imgReady = img && !img.complete
        ? new Promise(function (r) { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); })
        : Promise.resolve();
      Promise.all([ready, imgReady]).then(function () {
        setTimeout(function () {
          window.print();
          /* Safari may not fire afterprint; print() blocks until the dialog closes. */
          setTimeout(finish, 500);
        }, 60);
      });
    });
  }

  /* Downloads the structured record. The image itself is not embedded. */
  function exportJson() {
    var record = S.toSubmission();
    var blob = new Blob([JSON.stringify(record, null, 2) + '\n'], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = jsonFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    return Promise.resolve({ implemented: true, fileName: jsonFileName(), record: record });
  }

  return { generatePdf: generatePdf, exportJson: exportJson, pdfFileName: pdfFileName, jsonFileName: jsonFileName };
})();
