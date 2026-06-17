/**
 * Prodesign CAD - Tools Module
 * Drawing tools: select, line, rectangle, circle, arc, etc.
 */

export class ToolManager {
    constructor(entityManager, renderer) {
        this.entityManager = entityManager;
        this.renderer = renderer;
        this.activeTool = 'select';
        this.activeLayerId = null;

        this.currentAction = null;
        this.actionData = {};

        this.tools = {
            select: new SelectTool(this),
            pan: new PanTool(this),
            line: new LineTool(this),
            rectangle: new RectangleTool(this),
            circle: new CircleTool(this),
            arc: new ArcTool(this),
            dimension: new DimensionTool(this),
            text: new TextTool(this),
            polyline: new PolylineTool(this),
            hatch: new HatchTool(this),
            measure: new MeasureTool(this)
        };
    }

    setTool(toolName) {
        if (this.activeTool && this.tools[this.activeTool]) {
            this.tools[this.activeTool].deactivate();
        }

        this.activeTool = toolName;

        if (this.tools[toolName]) {
            this.tools[toolName].activate();
        }

        this.currentAction = null;
        this.actionData = {};
    }

    setActiveLayer(layerId) {
        this.activeLayerId = layerId;
    }

    // Event handlers
    handleMouseDown(worldX, worldY, event) {
        const tool = this.tools[this.activeTool];
        if (tool) {
            tool.handleMouseDown(worldX, worldY, event);
        }
    }

    handleMouseMove(worldX, worldY, event) {
        const tool = this.tools[this.activeTool];
        if (tool) {
            tool.handleMouseMove(worldX, worldY, event);
        }
    }

    handleMouseUp(worldX, worldY, event) {
        const tool = this.tools[this.activeTool];
        if (tool) {
            tool.handleMouseUp(worldX, worldY, event);
        }
    }

    handleKeyDown(event) {
        const tool = this.tools[this.activeTool];
        if (tool && tool.handleKeyDown) {
            tool.handleKeyDown(event);
        }
    }

    handleDoubleClick(worldX, worldY, event) {
        const tool = this.tools[this.activeTool];
        if (tool && tool.handleDoubleClick) {
            tool.handleDoubleClick(worldX, worldY, event);
        }
    }

    // Tool actions
    createEntity(type, props) {
        const entity = this.entityManager[`create${type.charAt(0).toUpperCase() + type.slice(1)}`](
            ...props.args,
            {
                layerId: this.activeLayerId,
                ...props.options
            }
        );
        this.entityManager.add(entity);
        this.renderer.render();
        return entity;
    }

    updateSelection() {
        this.renderer.updateSelection();
    }
}

// Base tool class
class BaseTool {
    constructor(manager) {
        this.manager = manager;
        this.entityManager = manager.entityManager;
        this.renderer = manager.renderer;
    }

    activate() {}
    deactivate() {}
    handleMouseDown(worldX, worldY, event) {}
    handleMouseMove(worldX, worldY, event) {}
    handleMouseUp(worldX, worldY, event) {}
    handleKeyDown(event) {}
    handleDoubleClick(worldX, worldY, event) {}

    snapToGrid(value, spacing = 10, enabled = true) {
        if (!enabled) return value;
        return Math.round(value / spacing) * spacing;
    }

    snapPoint(x, y, gridSpacing, snapEnabled) {
        return {
            x: this.snapToGrid(x, gridSpacing, snapEnabled),
            y: this.snapToGrid(y, gridSpacing, snapEnabled)
        };
    }

    constrainOrtho(x1, y1, x2, y2, enabled = true) {
        if (!enabled) return { x: x2, y: y2 };

        const dx = Math.abs(x2 - x1);
        const dy = Math.abs(y2 - y1);

        if (dx > dy) {
            return { x: x2, y: y1 };
        } else {
            return { x: x1, y: y2 };
        }
    }
}

// Select Tool
class SelectTool extends BaseTool {
    constructor(manager) {
        super(manager);
        this.isDragging = false;
        this.dragStart = { x: 0, y: 0 };
        this.selectionBox = null;
    }

    activate() {
        document.body.style.cursor = 'default';
    }

    handleMouseDown(worldX, worldY, event) {
        if (event.button === 0) {
            this.dragStart = { x: worldX, y: worldY };
            this.isDragging = true;

            const hitEntity = this.renderer.hitTest(worldX, worldY);

            if (hitEntity) {
                this.entityManager.clearSelection();
                this.entityManager.select(hitEntity.id);
                this.manager.updateSelection();
            } else {
                this.entityManager.clearSelection();
                this.manager.updateSelection();
                this.selectionBox = { x1: worldX, y1: worldY, x2: worldX, y2: worldY };
            }
        }
    }

    handleMouseMove(worldX, worldY, event) {
        if (this.isDragging) {
            const selected = this.entityManager.getSelected();

            if (selected.length > 0) {
                const dx = worldX - this.dragStart.x;
                const dy = worldY - this.dragStart.y;

                selected.forEach(entity => {
                    this.moveEntity(entity, dx, dy);
                });

                this.dragStart = { x: worldX, y: worldY };
                this.renderer.render();
            } else if (this.selectionBox) {
                this.selectionBox.x2 = worldX;
                this.selectionBox.y2 = worldY;
                this.renderer.drawSelectionBox(this.selectionBox);
            }
        }
    }

    handleMouseUp(worldX, worldY, event) {
        if (this.isDragging) {
            if (this.selectionBox) {
                const entities = this.renderer.getEntitiesInBox(
                    Math.min(this.selectionBox.x1, this.selectionBox.x2),
                    Math.min(this.selectionBox.y1, this.selectionBox.y2),
                    Math.max(this.selectionBox.x1, this.selectionBox.x2),
                    Math.max(this.selectionBox.y1, this.selectionBox.y2)
                );
                entities.forEach(e => this.entityManager.select(e.id));
                this.manager.updateSelection();
                this.selectionBox = null;
                this.renderer.render();
            } else {
                this.entityManager.saveHistory();
            }
        }
        this.isDragging = false;
    }

    moveEntity(entity, dx, dy) {
        switch (entity.type) {
            case 'line':
                entity.x1 += dx;
                entity.y1 += dy;
                entity.x2 += dx;
                entity.y2 += dy;
                break;
            case 'rectangle':
            case 'text':
                entity.x += dx;
                entity.y += dy;
                break;
            case 'circle':
            case 'arc':
                entity.centerX += dx;
                entity.centerY += dy;
                break;
            case 'polyline':
            case 'hatch':
                const points = entity.points || entity.boundary;
                points.forEach(p => {
                    p[0] += dx;
                    p[1] += dy;
                });
                break;
            case 'dimension':
                entity.x1 += dx;
                entity.y1 += dy;
                entity.x2 += dx;
                entity.y2 += dy;
                break;
        }
    }

    handleKeyDown(event) {
        if (event.key === 'Delete' || event.key === 'Backspace') {
            const selected = this.entityManager.getSelected();
            selected.forEach(entity => this.entityManager.delete(entity.id));
            this.renderer.render();
            this.manager.updateSelection();
        }
    }
}

// Pan Tool
class PanTool extends BaseTool {
    activate() {
        document.body.style.cursor = 'grab';
    }

    deactivate() {
        document.body.style.cursor = '';
    }

    handleMouseDown(worldX, worldY, event) {
        if (event.button === 0) {
            this.renderer.canvas.panStart = { x: event.clientX, y: event.clientY };
            document.body.style.cursor = 'grabbing';
        }
    }

    handleMouseMove(worldX, worldY, event) {
        if (event.buttons === 1) {
            const canvas = this.renderer.canvas;
            const dx = event.clientX - canvas.panStart.x;
            const dy = event.clientY - canvas.panStart.y;

            canvas.state.panX += dx / canvas.state.zoom;
            canvas.state.panY += dy / canvas.state.zoom;

            canvas.panStart = { x: event.clientX, y: event.clientY };
            this.renderer.render();
        }
    }

    handleMouseUp(worldX, worldY, event) {
        document.body.style.cursor = 'grab';
    }
}

// Line Tool
class LineTool extends BaseTool {
    constructor(manager) {
        super(manager);
        this.points = [];
    }

    activate() {
        document.body.style.cursor = 'crosshair';
        this.points = [];
    }

    handleMouseDown(worldX, worldY, event) {
        if (event.button === 0) {
            if (this.points.length === 0) {
                this.points = [{ x: worldX, y: worldY }];
            } else {
                this.manager.createEntity('line', {
                    args: [this.points[0].x, this.points[0].y, worldX, worldY],
                    options: {}
                });
                this.points = [{ x: worldX, y: worldY }];
            }
        }
    }

    handleMouseMove(worldX, worldY, event) {
        if (this.points.length === 1) {
            this.renderer.drawPreview('line', {
                x1: this.points[0].x,
                y1: this.points[0].y,
                x2: worldX,
                y2: worldY
            });
        }
    }

    handleKeyDown(event) {
        if (event.key === 'Escape') {
            this.points = [];
            this.renderer.render();
        }
    }
}

// Rectangle Tool
class RectangleTool extends BaseTool {
    constructor(manager) {
        super(manager);
        this.startPoint = null;
    }

    activate() {
        document.body.style.cursor = 'crosshair';
        this.startPoint = null;
    }

    handleMouseDown(worldX, worldY, event) {
        if (event.button === 0) {
            this.startPoint = { x: worldX, y: worldY };
        }
    }

    handleMouseMove(worldX, worldY, event) {
        if (this.startPoint) {
            const width = worldX - this.startPoint.x;
            const height = worldY - this.startPoint.y;

            this.renderer.drawPreview('rectangle', {
                x: Math.min(this.startPoint.x, worldX),
                y: Math.min(this.startPoint.y, worldY),
                width: Math.abs(width),
                height: Math.abs(height)
            });
        }
    }

    handleMouseUp(worldX, worldY, event) {
        if (this.startPoint && event.button === 0) {
            const width = worldX - this.startPoint.x;
            const height = worldY - this.startPoint.y;

            if (Math.abs(width) > 1 && Math.abs(height) > 1) {
                this.manager.createEntity('rectangle', {
                    args: [
                        Math.min(this.startPoint.x, worldX),
                        Math.min(this.startPoint.y, worldY),
                        Math.abs(width),
                        Math.abs(height)
                    ],
                    options: {}
                });
            }
            this.startPoint = null;
        }
    }
}

// Circle Tool
class CircleTool extends BaseTool {
    constructor(manager) {
        super(manager);
        this.center = null;
    }

    activate() {
        document.body.style.cursor = 'crosshair';
        this.center = null;
    }

    handleMouseDown(worldX, worldY, event) {
        if (event.button === 0) {
            this.center = { x: worldX, y: worldY };
        }
    }

    handleMouseMove(worldX, worldY, event) {
        if (this.center) {
            const radius = Math.sqrt(
                (worldX - this.center.x) ** 2 + (worldY - this.center.y) ** 2
            );

            this.renderer.drawPreview('circle', {
                centerX: this.center.x,
                centerY: this.center.y,
                radius: radius
            });
        }
    }

    handleMouseUp(worldX, worldY, event) {
        if (this.center && event.button === 0) {
            const radius = Math.sqrt(
                (worldX - this.center.x) ** 2 + (worldY - this.center.y) ** 2
            );

            if (radius > 1) {
                this.manager.createEntity('circle', {
                    args: [this.center.x, this.center.y, radius],
                    options: {}
                });
            }
            this.center = null;
        }
    }
}

// Arc Tool
class ArcTool extends BaseTool {
    constructor(manager) {
        super(manager);
        this.center = null;
        this.radius = 0;
        this.startAngle = null;
    }

    activate() {
        document.body.style.cursor = 'crosshair';
        this.center = null;
    }

    handleMouseDown(worldX, worldY, event) {
        if (event.button === 0) {
            if (!this.center) {
                this.center = { x: worldX, y: worldY };
            } else if (this.radius === 0) {
                this.radius = Math.sqrt(
                    (worldX - this.center.x) ** 2 + (worldY - this.center.y) ** 2
                );
                this.startAngle = Math.atan2(
                    worldY - this.center.y,
                    worldX - this.center.x
                );
            }
        }
    }

    handleMouseMove(worldX, worldY, event) {
        if (this.center && this.radius === 0) {
            const radius = Math.sqrt(
                (worldX - this.center.x) ** 2 + (worldY - this.center.y) ** 2
            );
            this.renderer.drawPreview('circle', {
                centerX: this.center.x,
                centerY: this.center.y,
                radius: radius
            });
        } else if (this.center && this.startAngle !== null) {
            const endAngle = Math.atan2(
                worldY - this.center.y,
                worldX - this.center.x
            );
            this.renderer.drawPreview('arc', {
                centerX: this.center.x,
                centerY: this.center.y,
                radius: this.radius,
                startAngle: this.startAngle,
                endAngle: endAngle
            });
        }
    }

    handleMouseUp(worldX, worldY, event) {
        if (this.center && this.startAngle !== null && this.radius > 0 && event.button === 0) {
            const endAngle = Math.atan2(
                worldY - this.center.y,
                worldX - this.center.x
            );

            this.manager.createEntity('arc', {
                args: [
                    this.center.x,
                    this.center.y,
                    this.radius,
                    this.startAngle * (180 / Math.PI),
                    endAngle * (180 / Math.PI)
                ],
                options: {}
            });
            this.center = null;
            this.radius = 0;
            this.startAngle = null;
        }
    }
}

// Dimension Tool
class DimensionTool extends BaseTool {
    constructor(manager) {
        super(manager);
        this.points = [];
    }

    activate() {
        document.body.style.cursor = 'crosshair';
        this.points = [];
    }

    handleMouseDown(worldX, worldY, event) {
        if (event.button === 0) {
            if (this.points.length < 2) {
                this.points.push({ x: worldX, y: worldY });
            }
            if (this.points.length === 2) {
                this.manager.createEntity('dimension', {
                    args: [this.points[0].x, this.points[0].y, this.points[1].x, this.points[1].y, 'linear'],
                    options: {}
                });
                this.points = [];
            }
        }
    }

    handleMouseMove(worldX, worldY, event) {
        if (this.points.length === 1) {
            this.renderer.drawPreview('dimension', {
                x1: this.points[0].x,
                y1: this.points[0].y,
                x2: worldX,
                y2: worldY
            });
        }
    }
}

// Text Tool
class TextTool extends BaseTool {
    constructor(manager) {
        super(manager);
        this.position = null;
    }

    activate() {
        document.body.style.cursor = 'text';
        this.position = null;
    }

    handleMouseDown(worldX, worldY, event) {
        if (event.button === 0) {
            this.manager.createEntity('text', {
                args: [worldX, worldY, 'Text'],
                options: { fontSize: 12 }
            });
        }
    }
}

// Polyline Tool
class PolylineTool extends BaseTool {
    constructor(manager) {
        super(manager);
        this.points = [];
    }

    activate() {
        document.body.style.cursor = 'crosshair';
        this.points = [];
    }

    handleMouseDown(worldX, worldY, event) {
        if (event.button === 0) {
            this.points.push([worldX, worldY]);
        }
    }

    handleMouseMove(worldX, worldY, event) {
        if (this.points.length > 0) {
            this.renderer.drawPreview('polyline', {
                points: [...this.points, [worldX, worldY]],
                closed: false
            });
        }
    }

    handleDoubleClick(worldX, worldY, event) {
        if (this.points.length >= 2) {
            this.manager.createEntity('polyline', {
                args: [this.points],
                options: { closed: false }
            });
            this.points = [];
        }
    }

    handleKeyDown(event) {
        if (event.key === 'Escape' || event.key === 'Enter') {
            if (this.points.length >= 2) {
                this.manager.createEntity('polyline', {
                    args: [this.points],
                    options: { closed: false }
                });
            }
            this.points = [];
            this.renderer.render();
        }
    }
}

// Hatch Tool
class HatchTool extends BaseTool {
    constructor(manager) {
        super(manager);
        this.points = [];
    }

    activate() {
        document.body.style.cursor = 'crosshair';
        this.points = [];
    }

    handleMouseDown(worldX, worldY, event) {
        if (event.button === 0) {
            this.points.push([worldX, worldY]);
        }
    }

    handleMouseMove(worldX, worldY, event) {
        if (this.points.length > 0) {
            this.renderer.drawPreview('polygon', {
                points: [...this.points, [worldX, worldY]]
            });
        }
    }

    handleDoubleClick(worldX, worldY, event) {
        if (this.points.length >= 3) {
            this.manager.createEntity('hatch', {
                args: [this.points],
                options: {}
            });
            this.points = [];
        }
    }
}

// Measure Tool
class MeasureTool extends BaseTool {
    constructor(manager) {
        super(manager);
        this.points = [];
    }

    activate() {
        document.body.style.cursor = 'crosshair';
        this.points = [];
    }

    handleMouseDown(worldX, worldY, event) {
        if (event.button === 0) {
            this.points.push({ x: worldX, y: worldY });
        }
    }

    handleMouseMove(worldX, worldY, event) {
        if (this.points.length === 1) {
            const dx = worldX - this.points[0].x;
            const dy = worldY - this.points[0].y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            document.getElementById('statusMessage').textContent =
                `Distance: ${distance.toFixed(2)}`;
        }
    }
}
