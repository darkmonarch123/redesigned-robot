/**
 * Prodesign CAD - Export Module
 * PDF and PNG export functionality
 */

export class ExportManager {
    constructor(renderer, entityManager) {
        this.renderer = renderer;
        this.entityManager = entityManager;
    }

    async exportPDF(options = {}) {
        const paperSizes = {
            A4: { width: 297, height: 210 },
            A3: { width: 420, height: 297 },
            A2: { width: 594, height: 420 },
            A1: { width: 841, height: 594 },
            A0: { width: 1189, height: 841 }
        };

        const paper = options.paperSize || 'A4';
        const orientation = options.orientation || 'landscape';
        const size = paperSizes[paper];

        let pageWidth = size.width;
        let pageHeight = size.height;

        if (orientation === 'portrait') {
            [pageWidth, pageHeight] = [pageHeight, pageWidth];
        }

        const canvas = document.createElement('canvas');
        const scale = 4;
        canvas.width = pageWidth * scale;
        canvas.height = pageHeight * scale;

        const ctx = canvas.getContext('2d');
        ctx.scale(scale, scale);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, pageWidth, pageHeight);

        if (options.includeGrid) {
            this.drawGridOnContext(ctx, pageWidth, pageHeight);
        }

        this.drawEntitiesOnContext(ctx);

        if (options.margins) {
            this.drawMargins(ctx, pageWidth, pageHeight, options.margins);
        }

        this.drawTitleBlock(ctx, pageWidth, pageHeight, options.projectName, options.scale);

        return this.canvasToPDFBlob(canvas, paper, orientation);
    }

    drawGridOnContext(ctx, width, height) {
        const spacing = this.renderer.options.gridSpacing;

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.lineWidth = 0.1;

        ctx.beginPath();

        for (let x = 0; x <= width; x += spacing) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
        }

        for (let y = 0; y <= height; y += spacing) {
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
        }

        ctx.stroke();
    }

    drawEntitiesOnContext(ctx) {
        const entities = this.entityManager.getAll();
        entities.forEach(entity => {
            this.drawEntity(ctx, entity);
        });
    }

    drawEntity(ctx, entity) {
        ctx.save();

        switch (entity.type) {
            case 'line':
                ctx.strokeStyle = entity.lineColor || '#047857';
                ctx.lineWidth = entity.lineWeight || 0.5;
                ctx.beginPath();
                ctx.moveTo(entity.x1, entity.y1);
                ctx.lineTo(entity.x2, entity.y2);
                ctx.stroke();
                break;

            case 'rectangle':
                ctx.strokeStyle = entity.lineColor || '#047857';
                ctx.lineWidth = entity.lineWeight || 0.5;
                if (entity.fillColor) {
                    ctx.fillStyle = entity.fillColor;
                    ctx.fillRect(entity.x, entity.y, entity.width, entity.height);
                }
                ctx.strokeRect(entity.x, entity.y, entity.width, entity.height);
                break;

            case 'circle':
                ctx.strokeStyle = entity.lineColor || '#047857';
                ctx.lineWidth = entity.lineWeight || 0.5;
                ctx.beginPath();
                ctx.arc(entity.centerX, entity.centerY, entity.radius, 0, Math.PI * 2);
                if (entity.fillColor) {
                    ctx.fillStyle = entity.fillColor;
                    ctx.fill();
                }
                ctx.stroke();
                break;

            case 'arc':
                ctx.strokeStyle = entity.lineColor || '#047857';
                ctx.lineWidth = entity.lineWeight || 0.5;
                ctx.beginPath();
                ctx.arc(entity.centerX, entity.centerY, entity.radius,
                       entity.startAngle || 0, entity.endAngle || Math.PI);
                ctx.stroke();
                break;

            case 'text':
                ctx.fillStyle = entity.textColor || '#1A1A2E';
                ctx.font = `${entity.fontSize || 12}px ${entity.fontFamily || 'Inter'}`;
                ctx.fillText(entity.content || '', entity.x, entity.y);
                break;

            case 'dimension':
                this.drawDimensionEntity(ctx, entity);
                break;

            case 'polyline':
                if (entity.points && entity.points.length >= 2) {
                    ctx.strokeStyle = entity.lineColor || '#047857';
                    ctx.lineWidth = entity.lineWeight || 0.5;
                    ctx.beginPath();
                    ctx.moveTo(entity.points[0][0], entity.points[0][1]);
                    entity.points.slice(1).forEach(p => ctx.lineTo(p[0], p[1]));
                    if (entity.closed) ctx.closePath();
                    ctx.stroke();
                }
                break;

            case 'hatch':
                if (entity.boundary && entity.boundary.length >= 3) {
                    ctx.fillStyle = entity.fillColor || '#CCCCCC';
                    ctx.globalAlpha = 1 - (entity.transparency || 0.5);
                    ctx.beginPath();
                    ctx.moveTo(entity.boundary[0][0], entity.boundary[0][1]);
                    entity.boundary.slice(1).forEach(p => ctx.lineTo(p[0], p[1]));
                    ctx.closePath();
                    ctx.fill();
                    ctx.globalAlpha = 1;
                }
                break;
        }

        ctx.restore();
    }

    drawDimensionEntity(ctx, entity) {
        ctx.strokeStyle = entity.lineColor || '#10b981';
        ctx.lineWidth = entity.lineWeight || 0.25;
        ctx.fillStyle = entity.textColor || '#1A1A2E';
        ctx.font = `${entity.textSize || 10}px Inter`;

        const { x1, y1, x2, y2, textOffset } = entity;

        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;

        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.sqrt(dx * dx + dy * dy);
        const nx = -dy / len;
        const ny = dx / len;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        const extensionOffset = 8;
        const off = textOffset || 15;

        ctx.beginPath();
        ctx.moveTo(x1 + nx * extensionOffset, y1 + ny * extensionOffset);
        ctx.lineTo(x1 + nx * off, y1 + ny * off);
        ctx.moveTo(x2 + nx * extensionOffset, y2 + ny * extensionOffset);
        ctx.lineTo(x2 + nx * off, y2 + ny * off);
        ctx.stroke();

        const textStyle = Math.round(len) + ' mm';
        ctx.fillText(textStyle, midX + nx * off - 10, midY + ny * off + 4);
    }

    drawMargins(ctx, width, height, margins) {
        ctx.strokeStyle = '#CCCCCC';
        ctx.lineWidth = 0.5;
        ctx.setLineDash([2, 2]);

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.strokeRect(margins, margins, width - margins * 2, height - margins * 2);
        ctx.setLineDash([]);
    }

    drawTitleBlock(ctx, width, height, projectName, scale) {
        const blockWidth = 100;
        const blockHeight = 30;
        const margin = 10;

        ctx.strokeStyle = '#047857';
        ctx.lineWidth = 1;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(width - blockWidth - margin, height - blockHeight - margin, blockWidth, blockHeight);
        ctx.strokeRect(width - blockWidth - margin, height - blockHeight - margin, blockWidth, blockHeight);

        ctx.fillStyle = '#1A1A2E';
        ctx.font = '7px Inter';
        ctx.fillText('Designed with Prodesign', width - blockWidth - margin + 5, height - blockHeight - margin + 8);

        ctx.font = 'bold 8px Inter';
        ctx.fillText(projectName || 'Untitled', width - blockWidth - margin + 5, height - blockHeight - margin + 18);

        ctx.font = '7px JetBrains Mono';
        ctx.fillText(`Scale: ${scale || '1:100'}`, width - blockWidth - margin + 5, height - blockHeight - margin + 28);
    }

    canvasToPDFBlob(canvas, paperSize, orientation) {
        const dataURL = canvas.toDataURL('image/png', 1.0);

        const pageWidth = Math.round(canvas.width / 4);
        const pageHeight = Math.round(canvas.height / 4);

        return new Promise((resolve) => {
            const pdfContent = this.generatePDFContent(dataURL, paperSize, orientation, pageWidth, pageHeight);
            const blob = new Blob([pdfContent], { type: 'application/pdf' });
            resolve(blob);
        });
    }

    generatePDFContent(imageDataURL, paper, orientation, width, height) {
        const imageData = imageDataURL.split(',')[1];
        return `%PDF-1.4
1 0 obj
<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageData.length} >>
stream
${imageData}
endstream
endobj
2 0 obj
<< /Type /Page /Parent 3 0 R /Resources << /XObject << /Im0 1 0 R >> >> /MediaBox [0 0 ${width} ${height}] /Contents 4 0 R >>
endobj
3 0 obj
<< /Type /Pages /Kids [2 0 R] /Count 1 >>
endobj
4 0 obj
<< /Length 44 >>
stream
q ${width} 0 0 ${height} 0 0 cm /Im0 Do Q
endstream
endobj
5 0 obj
<< /Type /Catalog /Pages 3 0 R >>
endobj
xref
0 6
0000000000 65535 f
0000000009 00000 n
0000000158 00000 n
0000000316 00000 n
0000000375 00000 n
0000000467 00000 n
trailer
<< /Size 6 /Root 5 0 R >>
startxref
514
%%EOF`;
    }

    exportPNG(options = {}) {
        const canvas = document.createElement('canvas');
        const scale = options.scale || 2;
        const width = options.width || 1920;
        const height = options.height || 1080;

        canvas.width = width * scale;
        canvas.height = height * scale;

        const ctx = canvas.getContext('2d');
        ctx.scale(scale, scale);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);

        if (options.includeGrid) {
            this.drawGridOnContext(ctx, width, height);
        }

        this.drawEntitiesOnContext(ctx);

        return new Promise((resolve) => {
            canvas.toBlob(resolve, 'image/png', 1.0);
        });
    }

    downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    async exportToPNG(projectData) {
        const { blob, filename } = await this.exportPNG({
            width: projectData.width || 1920,
            height: projectData.height || 1080,
            includeGrid: projectData.includeGrid,
            scale: projectData.scale || 2
        });

        this.downloadBlob(blob, filename || 'export.png');
    }
}
