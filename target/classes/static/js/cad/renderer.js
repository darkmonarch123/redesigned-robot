/**
 * Prodesign CAD - Renderer Module
 * Handles canvas rendering for entities
 */

import { CADCanvas } from './canvas.js';

export class CADRenderer {
    constructor(canvasElement, entityManager, options = {}) {
        this.canvas = new CADCanvas(canvasElement, {
            fitParent: true,
            ...options
        });
        this.ctx = canvasElement.getContext('2d');
        this.entityManager = entityManager;
        this.layers = [];
        this.previewEntity = null;

        this.options = {
            selectionColor: '#047857',
            selectionLineWidth: 2,
            hitTolerance: 5,
            backgroundColor: options.backgroundColor || '#FFFFFF',
            gridColor: options.gridColor || 'rgba(0,0,0,0.08)',
            gridSpacing: options.gridSpacing || 10,
            gridVisible: options.gridVisible !== false
        };
    }

    render() {
        this.canvas.render((ctx) => {
            this.drawBackground(ctx);
            if (this.options.gridVisible) {
                this.drawGrid(ctx);
            }
            this.drawEntities(ctx);
            this.drawPreview(ctx);
            this.drawSelection(ctx);
        });
    }

    drawBackground(ctx) {
        ctx.fillStyle = this.options.backgroundColor;
        ctx.fillRect(
            -this.canvas.state.panX / this.canvas.state.zoom - ctx.canvas.width / this.canvas.state.zoom,
            -this.canvas.state.panY / this.canvas.state.zoom - ctx.canvas.height / this.canvas.state.zoom,
            ctx.canvas.width / this.canvas.state.zoom * 2 + this.canvas.state.panX / this.canvas.state.zoom,
            ctx.canvas.height / this.canvas.state.zoom * 2 + this.canvas.state.panY / this.canvas.state.zoom
        );
    }

    drawGrid(ctx) {
        const gridSpacing = this.options.gridSpacing;
        const zoom = this.canvas.state.zoom;
        const panX = this.canvas.state.panX;
        const panY = this.canvas.state.panY;

        let visibleGridSpacing = gridSpacing;
        if (gridSpacing * zoom < 10) {
            visibleGridSpacing = gridSpacing * Math.ceil(10 / (gridSpacing * zoom));
        }

        ctx.strokeStyle = this.options.gridColor;
        ctx.lineWidth = 0.5 / zoom;
        ctx.beginPath();

        const startX = Math.floor(-panX / visibleGridSpacing) * visibleGridSpacing;
        const startY = Math.floor(-panY / visibleGridSpacing) * visibleGridSpacing;

        for (let x = startX; x < startX + ctx.canvas.width / Math.max(zoom, 0.1); x += visibleGridSpacing) {
            ctx.moveTo(x, startY);
            ctx.lineTo(x, startY + ctx.canvas.height / Math.max(zoom, 0.1));
        }

        for (let y = startY; y < startY + ctx.canvas.height / Math.max(zoom, 0.1); y += visibleGridSpacing) {
            ctx.moveTo(startX, y);
            ctx.lineTo(startX + ctx.canvas.width / Math.max(zoom, 0.1), y);
        }

        ctx.stroke();
    }

    drawEntities(ctx) {
        const entities = this.entityManager.getAll();
        const visibleLayerIds = new Set(
            this.layers.filter(l => l.visible).map(l => l.id)
        );

        entities.forEach(entity => {
            if (!entity.layerId || visibleLayerIds.has(entity.layerId)) {
                this.drawEntity(ctx, entity);
            }
        });
    }

    drawEntity(ctx, entity, isPreview = false) {
        ctx.save();

        const alpha = isPreview ? 0.6 : 1;
        ctx.globalAlpha = alpha;

        switch (entity.type) {
            case 'line':
                this.drawLine(ctx, entity);
                break;
            case 'rectangle':
                this.drawRectangle(ctx, entity);
                break;
            case 'circle':
                this.drawCircle(ctx, entity);
                break;
            case 'arc':
                this.drawArc(ctx, entity);
                break;
            case 'polyline':
                this.drawPolyline(ctx, entity);
                break;
            case 'text':
                this.drawText(ctx, entity);
                break;
            case 'dimension':
                this.drawDimension(ctx, entity);
                break;
            case 'hatch':
                this.drawHatch(ctx, entity);
                break;
        }

        ctx.restore();
    }

    drawLine(ctx, entity) {
        ctx.strokeStyle = entity.lineColor || '#047857';
        ctx.lineWidth = entity.lineWeight || 0.5;
        this.setLineStyle(ctx, entity.lineStyle);

        ctx.beginPath();
        ctx.moveTo(entity.x1, entity.y1);
        ctx.lineTo(entity.x2, entity.y2);
        ctx.stroke();
    }

    drawRectangle(ctx, entity) {
        ctx.strokeStyle = entity.lineColor || '#047857';
        ctx.lineWidth = entity.lineWeight || 0.5;
        this.setLineStyle(ctx, entity.lineStyle);

        ctx.save();

        if (entity.rotation) {
            const cx = entity.x + entity.width / 2;
            const cy = entity.y + entity.height / 2;
            ctx.translate(cx, cy);
            ctx.rotate(entity.rotation * Math.PI / 180);
            ctx.translate(-cx, -cy);
        }

        if (entity.fillColor) {
            ctx.fillStyle = entity.fillColor;
            ctx.globalAlpha = 1 - (entity.transparency || 0);
            ctx.fillRect(entity.x, entity.y, entity.width, entity.height);
            ctx.globalAlpha = 1;
        }

        ctx.strokeRect(entity.x, entity.y, entity.width, entity.height);

        ctx.restore();
    }

    drawCircle(ctx, entity) {
        ctx.strokeStyle = entity.lineColor || '#047857';
        ctx.lineWidth = entity.lineWeight || 0.5;
        this.setLineStyle(ctx, entity.lineStyle);

        ctx.beginPath();
        ctx.arc(entity.centerX, entity.centerY, Math.abs(entity.radius), 0, Math.PI * 2);

        if (entity.fillColor) {
            ctx.fillStyle = entity.fillColor;
            ctx.globalAlpha = 1 - (entity.transparency || 0);
            ctx.fill();
            ctx.globalAlpha = 1;
        }

        ctx.stroke();
    }

    drawArc(ctx, entity) {
        ctx.strokeStyle = entity.lineColor || '#047857';
        ctx.lineWidth = entity.lineWeight || 0.5;
        this.setLineStyle(ctx, entity.lineStyle);

        ctx.beginPath();
        ctx.arc(
            entity.centerX,
            entity.centerY,
            Math.abs(entity.radius),
            entity.startAngle || 0,
            entity.endAngle || Math.PI
        );
        ctx.stroke();
    }

    drawPolyline(ctx, entity) {
        if (!entity.points || entity.points.length < 2) return;

        ctx.strokeStyle = entity.lineColor || '#047857';
        ctx.lineWidth = entity.lineWeight || 0.5;
        this.setLineStyle(ctx, entity.lineStyle);

        ctx.beginPath();
        ctx.moveTo(entity.points[0][0], entity.points[0][1]);

        for (let i = 1; i < entity.points.length; i++) {
            ctx.lineTo(entity.points[i][0], entity.points[i][1]);
        }

        if (entity.closed) {
            ctx.closePath();
        }

        ctx.stroke();
    }

    drawText(ctx, entity) {
        ctx.fillStyle = entity.textColor || '#1A1A2E';
        ctx.font = `${entity.italic ? 'italic ' : ''}${entity.bold ? 'bold ' : ''}${entity.fontSize || 12}px ${entity.fontFamily || 'Inter'}`;

        ctx.save();

        ctx.translate(entity.x, entity.y);
        if (entity.rotation) {
            ctx.rotate(entity.rotation * Math.PI / 180);
        }

        ctx.fillText(entity.content || '', 0, 0);

        ctx.restore();
    }

    drawDimension(ctx, entity) {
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

        const extensionOffset = 8;
        const textPos = textOffset || 15;

        ctx.beginPath();

        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);

        ctx.moveTo(x1 + nx * extensionOffset, y1 + ny * extensionOffset);
        ctx.lineTo(x1 + nx * textPos, y1 + ny * textPos);

        ctx.moveTo(x2 + nx * extensionOffset, y2 + ny * extensionOffset);
        ctx.lineTo(x2 + nx * textPos, y2 + ny * textPos);

        ctx.stroke();

        const textStyle = Math.round(len) + ' mm';
        const textWidth = ctx.measureText(textStyle).width;

        ctx.save();
        ctx.translate(midX + nx * textPos, midY + ny * textPos);

        if (Math.abs(dx) < Math.abs(dy)) {
            ctx.rotate(dx < 0 ? -Math.PI / 2 : Math.PI / 2);
        } else {
            ctx.rotate(dy < 0 ? -Math.PI : 0);
        }

        ctx.fillText(textStyle, -textWidth / 2, 4);
        ctx.restore();
    }

    drawHatch(ctx, entity) {
        if (!entity.boundary || entity.boundary.length < 3) return;

        ctx.fillStyle = entity.fillColor || '#CCCCCC';
        ctx.globalAlpha = 1 - (entity.transparency || 0.5);

        ctx.beginPath();
        ctx.moveTo(entity.boundary[0][0], entity.boundary[0][1]);

        for (let i = 1; i < entity.boundary.length; i++) {
            ctx.lineTo(entity.boundary[i][0], entity.boundary[i][1]);
        }

        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    setLineStyle(ctx, style) {
        switch (style) {
            case 'dashed':
                ctx.setLineDash([8, 4]);
                break;
            case 'dotted':
                ctx.setLineDash([2, 4]);
                break;
            case 'dashdot':
                ctx.setLineDash([8, 4, 2, 4]);
                break;
            default:
                ctx.setLineDash([]);
        }
    }

    drawSelection(ctx) {
        const selected = this.entityManager.getSelected();
        if (selected.length === 0) return;

        ctx.strokeStyle = this.options.selectionColor;
        ctx.lineWidth = 1 / this.canvas.state.zoom;
        ctx.setLineDash([4 / this.canvas.state.zoom, 4 / this.canvas.state.zoom]);

        selected.forEach(entity => {
            const bounds = this.getEntityBounds(entity);
            if (bounds) {
                const padding = 2;
                ctx.strokeRect(
                    bounds.minX - padding,
                    bounds.minY - padding,
                    bounds.maxX - bounds.minX + padding * 2,
                    bounds.maxY - bounds.minY + padding * 2
                );
            }
        });

        ctx.setLineDash([]);
    }

    getEntityBounds(entity) {
        const pad = 5;
        switch (entity.type) {
            case 'line':
                return {
                    minX: Math.min(entity.x1, entity.x2) - pad,
                    minY: Math.min(entity.y1, entity.y2) - pad,
                    maxX: Math.max(entity.x1, entity.x2) + pad,
                    maxY: Math.max(entity.y1, entity.y2) + pad
                };
            case 'rectangle':
                return {
                    minX: entity.x - pad,
                    minY: entity.y - pad,
                    maxX: entity.x + entity.width + pad,
                    maxY: entity.y + entity.height + pad
                };
            case 'circle':
            case 'arc':
                return {
                    minX: entity.centerX - entity.radius - pad,
                    minY: entity.centerY - entity.radius - pad,
                    maxX: entity.centerX + entity.radius + pad,
                    maxY: entity.centerY + entity.radius + pad
                };
            case 'text':
                return {
                    minX: entity.x - pad,
                    minY: entity.y - pad,
                    maxX: entity.x + (entity.fontSize || 12) * 10 + pad,
                    maxY: entity.y + (entity.fontSize || 12) + pad
                };
            case 'polyline':
            case 'hatch':
                const points = entity.points || entity.boundary;
                if (!points || points.length === 0) return null;
                let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                points.forEach(p => {
                    minX = Math.min(minX, p[0]);
                    minY = Math.min(minY, p[1]);
                    maxX = Math.max(maxX, p[0]);
                    maxY = Math.max(maxY, p[1]);
                });
                return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
            case 'dimension':
                return {
                    minX: Math.min(entity.x1, entity.x2) - pad,
                    minY: Math.min(entity.y1, entity.y2) - pad,
                    maxX: Math.max(entity.x1, entity.x2) + pad,
                    maxY: Math.max(entity.y1, entity.y2) + pad
                };
            default:
                return null;
        }
    }

    // Preview drawing
    drawPreview(type, data) {
        this.previewEntity = { type, ...data };
        this.render();
    }

    drawPreviewLayer(ctx) {
        if (!this.previewEntity) return;

        ctx.save();
        ctx.strokeStyle = '#047857';
        ctx.fillStyle = 'rgba(4, 120, 87, 0.1)';
        ctx.lineWidth = 1 / this.canvas.state.zoom;
        ctx.setLineDash([4 / this.canvas.state.zoom, 4 / this.canvas.state.zoom]);
        ctx.globalAlpha = 0.7;

        switch (this.previewEntity.type) {
            case 'line':
                ctx.beginPath();
                ctx.moveTo(this.previewEntity.x1, this.previewEntity.y1);
                ctx.lineTo(this.previewEntity.x2, this.previewEntity.y2);
                ctx.stroke();
                break;

            case 'rectangle':
                ctx.strokeRect(
                    this.previewEntity.x,
                    this.previewEntity.y,
                    this.previewEntity.width,
                    this.previewEntity.height
                );
                ctx.fillRect(
                    this.previewEntity.x,
                    this.previewEntity.y,
                    this.previewEntity.width,
                    this.previewEntity.height
                );
                break;

            case 'circle':
                ctx.beginPath();
                ctx.arc(
                    this.previewEntity.centerX,
                    this.previewEntity.centerY,
                    this.previewEntity.radius,
                    0,
                    Math.PI * 2
                );
                ctx.stroke();
                ctx.fill();
                break;

            case 'arc':
                ctx.beginPath();
                ctx.arc(
                    this.previewEntity.centerX,
                    this.previewEntity.centerY,
                    this.previewEntity.radius,
                    this.previewEntity.startAngle,
                    this.previewEntity.endAngle
                );
                ctx.stroke();
                break;

            case 'polyline':
                if (this.previewEntity.points && this.previewEntity.points.length >= 2) {
                    ctx.beginPath();
                    ctx.moveTo(this.previewEntity.points[0][0], this.previewEntity.points[0][1]);
                    this.previewEntity.points.slice(1).forEach(p => {
                        ctx.lineTo(p[0], p[1]);
                    });
                    ctx.stroke();
                }
                break;

            case 'polygon':
                if (this.previewEntity.points && this.previewEntity.points.length >= 2) {
                    ctx.beginPath();
                    ctx.moveTo(this.previewEntity.points[0][0], this.previewEntity.points[0][1]);
                    this.previewEntity.points.slice(1).forEach(p => {
                        ctx.lineTo(p[0], p[1]);
                    });
                    ctx.closePath();
                    ctx.stroke();
                    ctx.fill();
                }
                break;

            case 'dimension':
                const d = this.previewEntity;
                ctx.beginPath();
                ctx.moveTo(d.x1, d.y1);
                ctx.lineTo(d.x2, d.y2);
                ctx.stroke();
                break;
        }

        ctx.restore();
        this.previewEntity = null;
    }

    drawSelectionBox(box) {
        this.canvas.render((ctx) => {
            this.drawEntities(ctx);
            this.drawSelection(ctx);
            this.drawPreview(ctx);

            ctx.fillStyle = 'rgba(4, 120, 87, 0.1)';
            ctx.strokeStyle = '#047857';
            ctx.lineWidth = 1 / this.canvas.state.zoom;
            ctx.setLineDash([4 / this.canvas.state.zoom, 4 / this.canvas.state.zoom]);

            const x = Math.min(box.x1, box.x2);
            const y = Math.min(box.y1, box.y2);
            const w = Math.abs(box.x2 - box.x1);
            const h = Math.abs(box.y2 - box.y1);

            ctx.fillRect(x, y, w, h);
            ctx.strokeRect(x, y, w, h);
        });
    }

    // Hit testing
    hitTest(worldX, worldY) {
        const zoom = this.canvas.state.zoom;
        const tolerance = this.options.hitTolerance / zoom;

        const entities = this.entityManager.getAll();
        const sortedByLayer = this.sortEntitiesByLayer(entities);

        for (let i = sortedByLayer.length - 1; i >= 0; i--) {
            const entity = sortedByLayer[i];

            if (this.isPointOnEntity(worldX, worldY, entity, tolerance)) {
                return entity;
            }
        }

        return null;
    }

    sortEntitiesByLayer(entities) {
        return entities.sort((a, b) => {
            const layerA = this.layers.find(l => l.id === a.layerId);
            const layerB = this.layers.find(l => l.id === b.layerId);
            const orderA = layerA ? layerA.ordering : 0;
            const orderB = layerB ? layerB.ordering : 0;
            return orderA - orderB;
        });
    }

    isPointOnEntity(x, y, entity, tolerance) {
        switch (entity.type) {
            case 'line':
                return this.pointNearLine(x, y, entity.x1, entity.y1, entity.x2, entity.y2, tolerance);

            case 'rectangle':
                return (x >= entity.x && x <= entity.x + entity.width &&
                        y >= entity.y && y <= entity.y + entity.height) ||
                       this.pointNearRectangleEdge(x, y, entity, tolerance);

            case 'circle':
                const dist = Math.sqrt((x - entity.centerX) ** 2 + (y - entity.centerY) ** 2);
                return Math.abs(dist - entity.radius) < tolerance;

            case 'arc':
                return this.pointNearArc(x, y, entity, tolerance);

            case 'text':
                return x >= entity.x && x <= entity.x + (entity.fontSize || 12) * 10 &&
                       y >= entity.y - (entity.fontSize || 12) && y <= entity.y;

            case 'polyline':
                return entity.points.some((p, i) => {
                    if (i === entity.points.length - 1 && !entity.closed) return false;
                    const next = entity.points[(i + 1) % entity.points.length];
                    return this.pointNearLine(x, y, p[0], p[1], next[0], next[1], tolerance);
                });

            case 'dimension':
                return this.pointNearLine(x, y, entity.x1, entity.y1, entity.x2, entity.y2, tolerance);

            case 'hatch':
                return this.pointInPolygon(x, y, entity.boundary);

            default:
                return false;
        }
    }

    pointNearLine(px, py, x1, y1, x2, y2, tolerance) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.sqrt(dx * dx + dy * dy);

        if (len === 0) {
            return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2) < tolerance;
        }

        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (len * len)));
        const nearX = x1 + t * dx;
        const nearY = y1 + t * dy;

        return Math.sqrt((px - nearX) ** 2 + (py - nearY) ** 2) < tolerance;
    }

    pointNearRectangleEdge(x, y, rect, tolerance) {
        return this.pointNearLine(x, y, rect.x, rect.y, rect.x + rect.width, rect.y, tolerance) ||
               this.pointNearLine(x, y, rect.x + rect.width, rect.y, rect.x + rect.width, rect.y + rect.height, tolerance) ||
               this.pointNearLine(x, y, rect.x + rect.width, rect.y + rect.height, rect.x, rect.y + rect.height, tolerance) ||
               this.pointNearLine(x, y, rect.x, rect.y + rect.height, rect.x, rect.y, tolerance);
    }

    pointNearArc(x, y, arc, tolerance) {
        const dist = Math.sqrt((x - arc.centerX) ** 2 + (y - arc.centerY) ** 2);
        if (Math.abs(dist - arc.radius) > tolerance) return false;

        const angle = Math.atan2(y - arc.centerY, x - arc.centerX);
        return angle >= arc.startAngle && angle <= arc.endAngle;
    }

    pointInPolygon(x, y, polygon) {
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const xi = polygon[i][0], yi = polygon[i][1];
            const xj = polygon[j][0], yj = polygon[j][1];

            if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
                inside = !inside;
            }
        }
        return inside;
    }

    getEntitiesInBox(minX, minY, maxX, maxY) {
        return this.entityManager.getAll().filter(entity => {
            const bounds = this.getEntityBounds(entity);
            if (!bounds) return false;

            return !(bounds.maxX < minX || bounds.minX > maxX ||
                     bounds.maxY < minY || bounds.minY > maxY);
        });
    }

    setLayers(layers) {
        this.layers = layers;
        this.render();
    }

    updateSelection() {
        this.render();
    }

    setGridVisibility(visible) {
        this.options.gridVisible = visible;
        this.render();
    }

    setGridSpacing(spacing) {
        this.options.gridSpacing = spacing;
        this.render();
    }
}
