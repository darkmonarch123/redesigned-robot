/**
 * Prodesign CAD - Canvas Module
 * Core canvas handling and coordinate transformations
 */

export class CADCanvas {
    constructor(canvasElement, options = {}) {
        this.canvas = canvasElement;
        this.ctx = canvasElement.getContext('2d');

        this.options = {
            gridSpacing: options.gridSpacing || 10,
            minZoom: options.minZoom || 0.1,
            maxZoom: options.maxZoom || 10,
            ...options
        };

        this.state = {
            zoom: 1,
            panX: 0,
            panY: 0,
            panEnabled: false
        };

        this.panStart = { x: 0, y: 0 };
        this.lastPanPos = { x: 0, y: 0 };

        this.init();
    }

    init() {
        this.setupSize();
        this.setupEventListeners();
        window.addEventListener('resize', () => this.handleResize());
    }

    setupSize() {
        if (this.options.fitParent) {
            this.fitParent();
        }
    }

    fitParent() {
        const parent = this.canvas.parentElement;
        const rect = parent.getBoundingClientRect();

        if (rect.width > 0 && rect.height > 0) {
            this.canvas.width = rect.width;
            this.canvas.height = rect.height;
        }
    }

    setupEventListeners() {
        this.canvas.addEventListener('wheel', (e) => this.handleWheel(e), { passive: false });

        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.canvas.addEventListener('mouseleave', (e) => this.handleMouseLeave(e));
    }

    handleResize() {
        this.fitParent();
        this.render();
    }

    handleWheel(e) {
        e.preventDefault();

        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        const newZoom = Math.max(
            this.options.minZoom,
            Math.min(this.options.maxZoom, this.state.zoom + delta)
        );

        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const worldX = this.screenToWorldX(mouseX);
        const worldY = this.screenToWorldY(mouseY);

        this.state.zoom = newZoom;

        const newWorldX = this.screenToWorldX(mouseX);
        const newWorldY = this.screenToWorldY(mouseY);

        this.state.panX += (newWorldX - worldX);
        this.state.panY += (newWorldY - worldY);

        this.render();
        this.onZoomChange?.(newZoom);
    }

    handleMouseDown(e) {
        if (this.state.panEnabled || e.button === 1 || (e.button === 0 && e.shiftKey)) {
            this.startPan(e);
            this.canvas.style.cursor = 'grabbing';
        }
    }

    handleMouseMove(e) {
        const pos = this.getMousePos(e);

        if (this.panning) {
            this.state.panX += pos.x - this.panStart.x;
            this.state.panY += pos.y - this.panStart.y;
            this.panStart = pos;
            this.render();
        }

        const world = this.screenToWorld(pos.x, pos.y);
        this.onMouseMove?.(world.x, world.y);
    }

    handleMouseUp(e) {
        if (this.panning) {
            this.endPan();
            this.canvas.style.cursor = '';
        }
    }

    handleMouseLeave(e) {
        if (this.panning) {
            this.endPan();
            this.canvas.style.cursor = '';
        }
    }

    startPan(e) {
        this.panning = true;
        this.panStart = this.getMousePos(e);
    }

    endPan() {
        this.panning = false;
    }

    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    // Coordinate transformations
    screenToWorldX(screenX) {
        return (screenX / this.state.zoom) - this.state.panX;
    }

    screenToWorldY(screenY) {
        return (screenY / this.state.zoom) - this.state.panY;
    }

    screenToWorld(screenX, screenY) {
        return {
            x: this.screenToWorldX(screenX),
            y: this.screenToWorldY(screenY)
        };
    }

    worldToScreen(worldX, worldY) {
        return {
            x: (worldX + this.state.panX) * this.state.zoom,
            y: (worldY + this.state.panY) * this.state.zoom
        };
    }

    // Zoom controls
    setZoom(zoom) {
        this.state.zoom = Math.max(this.options.minZoom, Math.min(this.options.maxZoom, zoom));
        this.render();
        this.onZoomChange?.(this.state.zoom);
    }

    zoomIn() {
        this.setZoom(this.state.zoom * 1.2);
    }

    zoomOut() {
        this.setZoom(this.state.zoom / 1.2);
    }

    fitAll(entities) {
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        entities.forEach(entity => {
            const bounds = this.getEntityBounds(entity);
            if (bounds) {
                minX = Math.min(minX, bounds.minX);
                minY = Math.min(minY, bounds.minY);
                maxX = Math.max(maxX, bounds.maxX);
                maxY = Math.max(maxY, bounds.maxY);
            }
        });

        if (minX === Infinity) return;

        const padding = 50;
        const width = maxX - minX + padding * 2;
        const height = maxY - minY + padding * 2;

        const scaleX = this.canvas.width / width;
        const scaleY = this.canvas.height / height;
        this.state.zoom = Math.min(scaleX, scaleY);

        this.state.panX = -minX + padding;
        this.state.panY = -minY + padding;

        this.render();
        this.onZoomChange?.(this.state.zoom);
    }

    getEntityBounds(entity) {
        switch (entity.type) {
            case 'line':
                return {
                    minX: Math.min(entity.x1, entity.x2),
                    minY: Math.min(entity.y1, entity.y2),
                    maxX: Math.max(entity.x1, entity.x2),
                    maxY: Math.max(entity.y1, entity.y2)
                };
            case 'rectangle':
                return {
                    minX: entity.x,
                    minY: entity.y,
                    maxX: entity.x + entity.width,
                    maxY: entity.y + entity.height
                };
            case 'circle':
                return {
                    minX: entity.centerX - entity.radius,
                    minY: entity.centerY - entity.radius,
                    maxX: entity.centerX + entity.radius,
                    maxY: entity.centerY + entity.radius
                };
            case 'arc':
                return {
                    minX: entity.centerX - entity.radius,
                    minY: entity.centerY - entity.radius,
                    maxX: entity.centerX + entity.radius,
                    maxY: entity.centerY + entity.radius
                };
            case 'polyline':
            case 'hatch':
                const pts = entity.points || entity.boundary || [];
                if (pts.length === 0) return null;
                let pxMin = Infinity, pyMin = Infinity, pxMax = -Infinity, pyMax = -Infinity;
                pts.forEach(p => {
                    pxMin = Math.min(pxMin, p[0]);
                    pyMin = Math.min(pyMin, p[1]);
                    pxMax = Math.max(pxMax, p[0]);
                    pyMax = Math.max(pyMax, p[1]);
                });
                return { minX: pxMin, minY: pyMin, maxX: pxMax, maxY: pyMax };
            case 'text':
                return {
                    minX: entity.x,
                    minY: entity.y,
                    maxX: entity.x + entity.fontSize * entity.content.length * 0.5,
                    maxY: entity.y + entity.fontSize
                };
            default:
                return null;
        }
    }

    render(renderFn) {
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.translate(this.state.panX * this.state.zoom, this.state.panY * this.state.zoom);
        this.ctx.scale(this.state.zoom, this.state.zoom);

        if (renderFn) {
            renderFn(this.ctx);
        }
    }

    clear() {
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    enablePan(enabled) {
        this.state.panEnabled = enabled;
        this.canvas.style.cursor = enabled ? 'grab' : '';
    }

    getState() {
        return {
            zoom: this.state.zoom,
            panX: this.state.panX,
            panY: this.state.panY
        };
    }

    setState(state) {
        if (state.zoom !== undefined) this.state.zoom = state.zoom;
        if (state.panX !== undefined) this.state.panX = state.panX;
        if (state.panY !== undefined) this.state.panY = state.panY;
        this.render();
    }
}
