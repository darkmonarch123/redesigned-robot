/**
 * Prodesign CAD - Grid Module
 * Grid rendering and snapping utilities
 */

export class GridManager {
    constructor(renderer, options = {}) {
        this.renderer = renderer;
        this.options = {
            spacing: options.spacing || 10,
            visible: options.visible !== false,
            snapEnabled: options.snapEnabled !== false,
            gridColor: options.gridColor || 'rgba(0, 0, 0, 0.08)',
            majorGridEvery: options.majorGridEvery || 5,
            majorGridColor: options.majorGridColor || 'rgba(0, 0, 0, 0.15)',
            originColor: options.originColor || 'rgba(220, 38, 38, 0.5)'
        };
    }

    snapToGrid(value) {
        if (!this.options.snapEnabled) return value;
        return Math.round(value / this.options.spacing) * this.options.spacing;
    }

    snapPoint(x, y) {
        return {
            x: this.snapToGrid(x),
            y: this.snapToGrid(y)
        };
    }

    setSpacing(spacing) {
        this.options.spacing = Math.max(1, spacing);
        this.renderer.setGridSpacing(this.options.spacing);
    }

    setVisible(visible) {
        this.options.visible = visible;
        this.renderer.setGridVisibility(visible);
    }

    setSnapEnabled(enabled) {
        this.options.snapEnabled = enabled;
    }

    getClosestSnapPoint(x, y, entities) {
        if (this.options.snapEnabled) {
            return this.snapPoint(x, y);
        }

        let closestPoint = null;
        let closestDistance = Infinity;

        for (const point of this.getSnapPoints(x, y, entities)) {
            const dist = Math.sqrt((point.x - x) ** 2 + (point.y - y) ** 2);
            if (dist < closestDistance) {
                closestDistance = dist;
                closestPoint = point;
            }
        }

        return closestPoint || { x, y };
    }

    getSnapPoints(x, y, entities) {
        const points = [];
        const snapRadius = 20;

        points.push({
            x: this.snapToGrid(x),
            y: this.snapToGrid(y),
            type: 'grid'
        });

        if (entities) {
            entities.forEach(entity => {
                points.push(...this.getEntitySnapPoints(entity));
            });
        }

        return points.filter(p => {
            const dist = Math.sqrt((p.x - x) ** 2 + (p.y - y) ** 2);
            return dist < snapRadius;
        });
    }

    getEntitySnapPoints(entity) {
        const points = [];

        switch (entity.type) {
            case 'line':
                points.push(
                    { x: entity.x1, y: entity.y1, type: 'endpoint' },
                    { x: entity.x2, y: entity.y2, type: 'endpoint' },
                    { x: (entity.x1 + entity.x2) / 2, y: (entity.y1 + entity.y2) / 2, type: 'midpoint' }
                );
                break;

            case 'rectangle':
                points.push(
                    { x: entity.x, y: entity.y, type: 'corner' },
                    { x: entity.x + entity.width, y: entity.y, type: 'corner' },
                    { x: entity.x, y: entity.y + entity.height, type: 'corner' },
                    { x: entity.x + entity.width, y: entity.y + entity.height, type: 'corner' },
                    { x: entity.x + entity.width / 2, y: entity.y + entity.height / 2, type: 'center' }
                );
                break;

            case 'circle':
            case 'arc':
                points.push(
                    { x: entity.centerX, y: entity.centerY, type: 'center' },
                    { x: entity.centerX + entity.radius, y: entity.centerY, type: 'quadrant' },
                    { x: entity.centerX - entity.radius, y: entity.centerY, type: 'quadrant' },
                    { x: entity.centerX, y: entity.centerY + entity.radius, type: 'quadrant' },
                    { x: entity.centerX, y: entity.centerY - entity.radius, type: 'quadrant' }
                );
                break;

            case 'polyline':
                entity.points.forEach(p => {
                    points.push({ x: p[0], y: p[1], type: 'vertex' });
                });
                if (entity.closed && entity.points.length > 0) {
                    points.push({ x: entity.points[0][0], y: entity.points[0][1], type: 'close' });
                }
                break;
        }

        return points;
    }

    drawSnapIndicators(ctx, points, currentPoint) {
        const zoom = this.renderer.canvas.state.zoom;

        points.forEach(point => {
            if (Math.abs(point.x - currentPoint.x) < 1 && Math.abs(point.y - currentPoint.y) < 1) {
                ctx.strokeStyle = '#047857';
                ctx.lineWidth = 1.5 / zoom;

                const size = 8 / zoom;

                switch (point.type) {
                    case 'endpoint':
                    case 'corner':
                        ctx.beginPath();
                        ctx.moveTo(point.x - size, point.y - size);
                        ctx.lineTo(point.x + size, point.y - size);
                        ctx.lineTo(point.x + size, point.y + size);
                        ctx.lineTo(point.x - size, point.y + size);
                        ctx.closePath();
                        ctx.stroke();
                        break;

                    case 'midpoint':
                    case 'center':
                        ctx.beginPath();
                        ctx.moveTo(point.x, point.y - size);
                        ctx.lineTo(point.x + size, point.y);
                        ctx.lineTo(point.x, point.y + size);
                        ctx.lineTo(point.x - size, point.y);
                        ctx.closePath();
                        ctx.stroke();
                        break;

                    case 'grid':
                        ctx.beginPath();
                        ctx.arc(point.x, point.y, size * 0.4, 0, Math.PI * 2);
                        ctx.stroke();
                        break;

                    default:
                        ctx.beginPath();
                        ctx.arc(point.x, point.y, size * 0.5, 0, Math.PI * 2);
                        ctx.stroke();
                }
            }
        });
    }

    toJson() {
        return {
            spacing: this.options.spacing,
            visible: this.options.visible,
            snapEnabled: this.options.snapEnabled
        };
    }

    fromJson(data) {
        if (data.spacing) this.setSpacing(data.spacing);
        if (data.visible !== undefined) this.setVisible(data.visible);
        if (data.snapEnabled !== undefined) this.setSnapEnabled(data.snapEnabled);
    }
}
