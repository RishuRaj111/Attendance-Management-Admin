'use strict';

const fs = require('fs');
const path = require('path');

const escapePdfText = (text) =>
  String(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

const buildTextStream = (lines) => {
  const content = [];
  content.push('BT');
  content.push('/F1 14 Tf');
  content.push('50 770 Td');
  content.push('16 TL');

  lines.forEach((line, index) => {
    const fontSize = line.fontSize || 12;
    content.push(`/F1 ${fontSize} Tf`);
    content.push(`(${escapePdfText(line.text)}) Tj`);
    if (index !== lines.length - 1) {
      content.push('T*');
    }
  });

  content.push('ET');
  return content.join('\n');
};

const createSimplePdf = async ({ title, lines, outputPath }) => {
  const stream = buildTextStream([
    { text: title, fontSize: 16 },
    ...lines.map((line) => ({ text: line, fontSize: 11 })),
  ]);

  const objects = [];
  objects.push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj');
  objects.push('2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj');
  objects.push('3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj');
  objects.push('4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj');
  objects.push(`5 0 obj << /Length ${Buffer.byteLength(stream, 'utf8')} >> stream\n${stream}\nendstream endobj`);

  let pdf = '%PDF-1.4\n';
  const xref = [];
  let offset = Buffer.byteLength(pdf, 'utf8');

  for (const obj of objects) {
    xref.push(offset);
    pdf += `${obj}\n`;
    offset = Buffer.byteLength(pdf, 'utf8');
  }

  const xrefStart = offset;
  pdf += 'xref\n';
  pdf += `0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  xref.forEach((entry) => {
    pdf += `${String(entry).padStart(10, '0')} 00000 n \n`;
  });
  pdf += 'trailer << /Size 6 /Root 1 0 R >>\n';
  pdf += `startxref\n${xrefStart}\n%%EOF`;

  await fs.promises.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.promises.writeFile(outputPath, pdf);
  return outputPath;
};

module.exports = {
  createSimplePdf,
};
